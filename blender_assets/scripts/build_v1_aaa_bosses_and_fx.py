import bpy
import math
import random
import os

OUT_BOSS = r"C:\Users\KJS\work\SKY_AEGIS\www\assets\sprites"
OUT_VFX  = r"C:\Users\KJS\work\SKY_AEGIS\www\assets\vfx"
os.makedirs(OUT_BOSS, exist_ok=True)
os.makedirs(OUT_VFX, exist_ok=True)

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def setup_scene(size=768, cam_z=12.5):
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x = size
    scene.render.resolution_y = size
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Very High Contrast'

    cam_d = bpy.data.cameras.new("Cam")
    cam_d.lens = 55
    cam = bpy.data.objects.new("Cam", cam_d)
    scene.collection.objects.link(cam)
    cam.location = (0, -0.5, cam_z)
    cam.rotation_euler = (math.radians(2.2), 0, 0)
    scene.camera = cam

    import mathutils
    def add_light(name, loc, energy, color, lsize=4.5):
        ld = bpy.data.lights.new(name, type='AREA')
        ld.energy = energy
        ld.color = color
        ld.size = lsize
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = mathutils.Vector((-loc[0], -loc[1], -loc[2])).to_track_quat('-Z', 'Y').to_euler()

    add_light("Key", (-6.0, 5.5, 9.5), 2200, (0.90, 0.95, 1.0), 5.0)
    add_light("Rim", (6.5, -5.0, 4.5), 1100, (0.30, 0.82, 1.0), 4.0)
    add_light("Warm", (0.0, 6.5, 4.0), 650,  (1.0, 0.72, 0.45), 4.0)

    w = bpy.data.worlds.new("W")
    scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.015, 0.022, 0.032, 1.0)
        bg.inputs[1].default_value = 0.55

def make_metal(name, col, met=0.94, rough=0.30, emit=None, emit_s=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*col, 1.0)
    bsdf.inputs["Metallic"].default_value = met
    bsdf.inputs["Roughness"].default_value = rough

    tc = nt.nodes.new("ShaderNodeTexCoord")
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.feature = 'DISTANCE_TO_EDGE'
    vor.inputs["Scale"].default_value = 18.0
    noi = nt.nodes.new("ShaderNodeTexNoise")
    noi.inputs["Scale"].default_value = 42.0
    noi.inputs["Detail"].default_value = 10.0

    # Mix voronoi panel seams + fine brushed metal bump for dense realistic armor plates!
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = 'FLOAT'
    mix.inputs["Factor"].default_value = 0.45
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.28
    bump.inputs["Distance"].default_value = 0.025

    nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])
    nt.links.new(tc.outputs["Object"], noi.inputs["Vector"])
    nt.links.new(vor.outputs["Distance"], mix.inputs["A"])
    nt.links.new(noi.outputs["Fac"], mix.inputs["B"])
    nt.links.new(mix.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    if emit and emit_s > 0:
        bsdf.inputs["Emission Color"].default_value = (*emit, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_s
    return m

def box(loc, scale, mat, rot=(0,0,0), bev=0.03):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if bev > 0:
        b = o.modifiers.new("B", 'BEVEL')
        b.width = bev; b.segments = 2
    o.data.materials.append(mat)
    return o

def cyl(loc, r, h, mat, verts=12, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.data.materials.append(mat)
    return o

def add_greebles(rng, count, x_range, y_range, z, mat_a, mat_b, sym=True):
    for _ in range(count):
        gx = rng.uniform(x_range[0], x_range[1])
        gy = rng.uniform(y_range[0], y_range[1])
        gw = rng.uniform(0.14, 0.42)
        gh = rng.uniform(0.16, 0.55)
        gz = rng.uniform(0.08, 0.24)
        m = mat_a if rng.random() < 0.6 else mat_b
        box((gx, gy, z + gz * 0.5), (gw, gh, gz), m, bev=0.015)
        if sym and gx > 0.12:
            box((-gx, gy, z + gz * 0.5), (gw, gh, gz), m, bev=0.015)

def render_file(folder, fname):
    p = os.path.join(folder, fname)
    bpy.context.scene.render.filepath = p
    bpy.ops.render.render(write_still=True)
    print("RENDERED:", p)

# ============================================================================
# VERSION A BOSS: Heavy Military-SF Armored Battleship Dreadnought (120+ greebles, turrets, armor decks)
# ============================================================================
def build_boss_v1_military():
    clear_scene()
    setup_scene(768, 12.8)
    rng = random.Random(101)
    steel = make_metal("NavalSteel", (0.10, 0.12, 0.14), 0.94, 0.34)
    dark  = make_metal("HeavyArmor", (0.045, 0.055, 0.068), 0.96, 0.40)
    olive = make_metal("MilPlate",   (0.14, 0.16, 0.13), 0.86, 0.38)
    amber = make_metal("Reactor",    (1.0, 0.45, 0.05), 0.1, 0.1, (1.0, 0.38, 0.04), 14.0)
    warn  = make_metal("WarnRed",    (0.85, 0.12, 0.08), 0.4, 0.3, (1.0, 0.15, 0.08), 5.0)

    # Massive layered battleship fortress hull
    box((0, 0.0, 0.0), (2.4, 3.8, 0.7), steel, bev=0.07)
    box((0, 0.2, 0.42), (1.7, 2.9, 0.35), dark, bev=0.05)
    box((0, -0.5, 0.68), (1.1, 1.8, 0.26), olive, bev=0.04)

    for sx in (-1, 1):
        # Swept armored wing decks
        box((sx * 2.15, -0.15, -0.05), (2.2, 2.9, 0.55), steel, (0, 0, sx * -0.08), 0.06)
        box((sx * 2.15, 0.25, 0.28), (1.6, 2.1, 0.22), olive, (0, 0, sx * -0.08), 0.03)
        box((sx * 3.35, -0.55, -0.15), (0.75, 2.1, 0.36), dark, (0, 0, sx * -0.14), 0.04)
        # 4 Heavy Twin-Barrel Naval Artillery Turrets!
        for ty in (0.75, -0.95):
            cyl((sx * 1.95, ty, 0.55), 0.42, 0.32, dark, 8)
            box((sx * 1.95, ty + 0.08, 0.72), (0.58, 0.56, 0.24), steel, bev=0.03)
            for bx in (-0.14, 0.14):
                cyl((sx * 1.95 + bx, ty - 0.52, 0.72), 0.065, 0.85, dark, 10, (math.radians(90), 0, 0))
        # Recessed amber furnace exhaust vents
        for vy in (0.9, 0.4, -0.1):
            box((sx * 0.98, vy, 0.60), (0.28, 0.26, 0.14), amber, bev=0.01)
        # Rear quad heavy jet turbines
        for ex in (0.65, 1.35):
            cyl((sx * ex, 1.95, 0.0), 0.30, 0.65, dark, 12, (math.radians(90), 0, 0))
            cyl((sx * ex, 2.22, 0.0), 0.19, 0.18, amber, 12, (math.radians(90), 0, 0))

    # Central fortified command bridge + missile silos
    for my in (-1.45, -1.75):
        for mx in (-0.42, 0.0, 0.42):
            cyl((mx, my, 0.42), 0.13, 0.24, warn, 8)

    # Dense mechanical greebles (70+ symmetric armor sub-plates & radar masts)
    add_greebles(rng, 42, (0.2, 2.8), (-1.4, 1.4), 0.38, dark, olive, sym=True)
    render_file(OUT_BOSS, "boss_v1_military.png")

# ============================================================================
# VERSION B BOSS: Dark Cyberpunk Orbital Railgun Spire Fortress
# ============================================================================
def build_boss_v1_cyberpunk():
    clear_scene()
    setup_scene(768, 12.8)
    rng = random.Random(202)
    carbon = make_metal("Carbon", (0.04, 0.045, 0.06), 0.96, 0.26)
    tit    = make_metal("Titanium", (0.14, 0.16, 0.21), 0.92, 0.24)
    cyan   = make_metal("CyanPlasma", (0.12, 0.92, 1.0), 0.1, 0.08, (0.10, 0.90, 1.0), 16.0)
    mag    = make_metal("MagentaNeon", (1.0, 0.12, 0.72), 0.1, 0.08, (1.0, 0.10, 0.68), 14.0)

    cyl((0, 0, -0.3), 2.85, 0.65, carbon, 8)
    cyl((0, 0, 0.25), 2.15, 0.55, tit, 8)
    bpy.ops.mesh.primitive_torus_add(major_segments=32, minor_segments=12, major_radius=2.45, minor_radius=0.08, location=(0, 0, 0.18))
    bpy.context.active_object.data.materials.append(cyan)
    bpy.ops.mesh.primitive_torus_add(major_segments=32, minor_segments=12, major_radius=1.55, minor_radius=0.07, location=(0, 0, 0.62))
    bpy.context.active_object.data.materials.append(mag)

    # Twin forward orbital railgun prongs
    for sx in (-1, 1):
        box((sx * 0.72, -1.65, 0.45), (0.44, 2.8, 0.42), carbon, bev=0.04)
        box((sx * 0.48, -1.75, 0.55), (0.10, 2.5, 0.18), cyan, bev=0.01)
        # Angular stealth drone bays
        box((sx * 2.55, 0.15, 0.15), (1.35, 1.85, 0.45), carbon, (0, 0, sx * 0.35), 0.04)
        box((sx * 2.65, 0.15, 0.42), (0.85, 0.14, 0.12), mag, (0, 0, sx * 0.35), 0.01)

    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.68, location=(0, 0, 0.92))
    bpy.context.active_object.data.materials.append(cyan)
    add_greebles(rng, 38, (0.3, 2.4), (-1.5, 1.5), 0.32, carbon, tit, sym=True)
    render_file(OUT_BOSS, "boss_v1_cyberpunk.png")

# ============================================================================
# VERSION C BOSS: Crimson Seraphim Sovereign (High-Speed Bullet-Hell Flagship)
# ============================================================================
def build_boss_v1_bullethell():
    clear_scene()
    setup_scene(768, 12.8)
    rng = random.Random(303)
    obs  = make_metal("Obsidian", (0.04, 0.03, 0.04), 0.96, 0.22)
    crim = make_metal("CrimsonArmor", (0.45, 0.04, 0.07), 0.92, 0.24)
    gold = make_metal("RoyalGold", (0.88, 0.68, 0.24), 0.95, 0.18)
    core = make_metal("SolarCrimson", (1.0, 0.22, 0.18), 0.1, 0.08, (1.0, 0.18, 0.14), 18.0)

    # Sharp razor-swept obsidian & crimson multi-tier wings
    box((0, 0.0, 0.15), (1.35, 3.6, 0.55), obs, bev=0.06)
    box((0, -0.35, 0.52), (0.65, 2.5, 0.28), gold, bev=0.03)
    for sx in (-1, 1):
        box((sx * 1.85, -0.25, 0.05), (2.4, 1.35, 0.34), crim, (0, 0, sx * -0.42), 0.04)
        box((sx * 2.55, 0.45, -0.05), (2.1, 0.85, 0.26), obs, (0, 0, sx * 0.28), 0.03)
        box((sx * 1.95, -0.25, 0.26), (1.9, 0.18, 0.12), gold, (0, 0, sx * -0.42), 0.01)
        # 3 radial plasma emitter pods per side
        for idx, (px, py) in enumerate([(1.35, -1.1), (2.45, -0.3), (2.15, 0.95)]):
            cyl((sx * px, py, 0.35), 0.28, 0.36, obs, 8)
            cyl((sx * px, py, 0.56), 0.16, 0.14, core, 12)

    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.58, location=(0, -0.15, 0.88))
    bpy.context.active_object.data.materials.append(core)
    add_greebles(rng, 32, (0.2, 2.1), (-1.2, 1.2), 0.30, obs, crim, sym=True)
    render_file(OUT_BOSS, "boss_v1_bullethell.png")

# ============================================================================
# CINEMATIC 8-FRAME PROCEDURAL VOLUMETRIC FIREBALL + SMOKE EXPLOSION SEQUENCE
# ============================================================================
def build_fireball_sequence():
    for f in range(8):
        clear_scene()
        setup_scene(256, 6.5)
        t = f / 7.0 # 0.0 (blinding white-hot flash) -> 1.0 (dissipating dark smoke + embers)

        # Build volumetric-style multi-layered procedural fire & soot shader on displaced icosphere
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1.1 + t * 1.15, location=(0, 0, 0))
        obj = bpy.context.active_object
        # Organic billowing displacement
        tex = bpy.data.textures.new("Billow", type='CLOUDS')
        tex.noise_scale = 0.55 + t * 0.4
        disp = obj.modifiers.new("Disp", 'DISPLACE')
        disp.texture = tex
        disp.strength = 0.35 + t * 0.85

        m = bpy.data.materials.new("FireballMat")
        m.use_nodes = True
        nt = m.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        mix_sh = nt.nodes.new("ShaderNodeMixShader")
        transp = nt.nodes.new("ShaderNodeBsdfTransparent")
        emit = nt.nodes.new("ShaderNodeEmission")

        tc = nt.nodes.new("ShaderNodeTexCoord")
        lw = nt.nodes.new("ShaderNodeLayerWeight")
        lw.inputs["Blend"].default_value = 0.42
        noi = nt.nodes.new("ShaderNodeTexNoise")
        noi.inputs["Scale"].default_value = 3.2 + t * 2.0
        noi.inputs["Detail"].default_value = 8.0
        noi.inputs["Roughness"].default_value = 0.68

        ramp = nt.nodes.new("ShaderNodeValToRGB")
        cr = ramp.color_ramp
        # Color evolves from incandescent white-yellow -> fiery orange -> crimson -> dark gunpowder smoke
        if t < 0.35:
            cr.elements[0].position = 0.15; cr.elements[0].color = (1.0, 0.32, 0.02, 1.0)
            cr.elements[1].position = 0.72; cr.elements[1].color = (1.0, 0.96, 0.78, 1.0)
            emit.inputs["Strength"].default_value = 10.0 - t * 8.0
        elif t < 0.70:
            cr.elements[0].position = 0.25; cr.elements[0].color = (0.08, 0.05, 0.04, 1.0)
            e_mid = cr.elements.new(0.55);  e_mid.color = (1.0, 0.28, 0.02, 1.0)
            cr.elements[1].position = 0.85; cr.elements[1].color = (1.0, 0.82, 0.28, 1.0)
            emit.inputs["Strength"].default_value = 5.5 - (t - 0.35) * 8.0
        else:
            cr.elements[0].position = 0.20; cr.elements[0].color = (0.04, 0.04, 0.05, 1.0)
            cr.elements[1].position = 0.85; cr.elements[1].color = (0.45, 0.14, 0.04, 1.0)
            emit.inputs["Strength"].default_value = max(0.8, 2.4 - (t - 0.7) * 5.0)

        # Fade edges with Fresnel + noise for soft cloud-like alpha
        math_mul = nt.nodes.new("ShaderNodeMath")
        math_mul.operation = 'MULTIPLY'
        inv_f = nt.nodes.new("ShaderNodeMath")
        inv_f.operation = 'SUBTRACT'
        inv_f.inputs[0].default_value = 1.0
        fade = nt.nodes.new("ShaderNodeMath")
        fade.operation = 'MULTIPLY'
        fade.inputs[1].default_value = max(0.08, 1.0 - t * 0.88)

        nt.links.new(tc.outputs["Object"], noi.inputs["Vector"])
        nt.links.new(noi.outputs["Fac"], ramp.inputs["Fac"])
        nt.links.new(ramp.outputs["Color"], emit.inputs["Color"])
        nt.links.new(lw.outputs["Facing"], inv_f.inputs[1])
        nt.links.new(inv_f.outputs["Value"], math_mul.inputs[0])
        nt.links.new(noi.outputs["Fac"], math_mul.inputs[1])
        nt.links.new(math_mul.outputs["Value"], fade.inputs[0])
        nt.links.new(fade.outputs["Value"], mix_sh.inputs["Fac"])
        nt.links.new(transp.outputs["BSDF"], mix_sh.inputs[1])
        nt.links.new(emit.outputs["Emission"], mix_sh.inputs[2])
        nt.links.new(mix_sh.outputs["Shader"], out.inputs["Surface"])

        obj.data.materials.append(m)
        render_file(OUT_VFX, f"fx_exp_{f}.png")

if __name__ == "__main__":
    build_boss_v1_military()
    build_boss_v1_cyberpunk()
    build_boss_v1_bullethell()
    build_fireball_sequence()
    print("ALL_V1_AAA_BOSSES_AND_VFX_DONE")
