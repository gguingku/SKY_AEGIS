import bpy
import math
import random
import os

OUT_DIR = r"C:\Users\KJS\work\SKY_AEGIS\www\assets\sprites"
os.makedirs(OUT_DIR, exist_ok=True)

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def setup_studio(res_x=1536, res_y=1024, cam_z=16.5, lens=52):
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Very High Contrast'

    # Subtle slight heroic tilt (top-down with monumental 3D deck height!)
    cam_d = bpy.data.cameras.new("ColossalCam")
    cam_d.lens = lens
    cam = bpy.data.objects.new("ColossalCam", cam_d)
    scene.collection.objects.link(cam)
    cam.location = (0, -1.65, cam_z)
    cam.rotation_euler = (math.radians(6.2), 0, 0)
    scene.camera = cam

    import mathutils
    def add_area(name, loc, energy, col, sz=6.0):
        ld = bpy.data.lights.new(name, type='AREA')
        ld.energy = energy
        ld.color = col
        ld.size = sz
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = mathutils.Vector((-loc[0], -loc[1], -loc[2])).to_track_quat('-Z', 'Y').to_euler()

    # Dramatic military-aviation cinematic 4-point lighting
    add_area("SunKey",   (-9.5,  7.0, 12.0), 4200, (0.95, 0.96, 1.0), 5.5)
    add_area("RimCool",  (10.0, -6.5,  5.5), 1800, (0.35, 0.78, 1.0), 5.0)
    add_area("EngineRim",( 0.0,  9.5,  3.5), 1400, (1.0,  0.52, 0.18), 6.0)
    add_area("UnderFill",( 0.0, -8.5,  4.0),  650, (0.75, 0.85, 0.98), 7.0)

    w = bpy.data.worlds.new("MilWorld")
    scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.018, 0.024, 0.034, 1.0)
        bg.inputs[1].default_value = 0.65

def make_weathered_armor(name, col_dark, col_light, met=0.92, rough_base=0.34, panel_scale=14.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Metallic"].default_value = met

    tc = nt.nodes.new("ShaderNodeTexCoord")
    # Brick-like armor plate seams
    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.offset = 0.5
    brick.inputs["Scale"].default_value = panel_scale
    brick.inputs["Mortar Size"].default_value = 0.025
    brick.inputs["Mortar Smooth"].default_value = 0.2
    brick.inputs["Color1"].default_value = (*col_dark, 1.0)
    brick.inputs["Color2"].default_value = (*col_light, 1.0)
    brick.inputs["Mortar"].default_value = (0.012, 0.015, 0.02, 1.0)

    # Soot / oil weathering grime noise
    grime = nt.nodes.new("ShaderNodeTexNoise")
    grime.inputs["Scale"].default_value = 6.5
    grime.inputs["Detail"].default_value = 10.0
    grime.inputs["Roughness"].default_value = 0.72

    # Ambient Occlusion for dark recessed crevices (gives 10x mechanical depth!)
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 8
    ao.inputs["Distance"].default_value = 0.85

    mix_col = nt.nodes.new("ShaderNodeMix")
    mix_col.data_type = 'RGBA'
    mix_col.blend_type = 'MULTIPLY'
    mix_col.inputs["Factor"].default_value = 0.72

    # Roughness variation (worn metal vs matte paint)
    rough_map = nt.nodes.new("ShaderNodeMapRange")
    rough_map.inputs["From Min"].default_value = 0.25
    rough_map.inputs["From Max"].default_value = 0.78
    rough_map.inputs["To Min"].default_value = max(0.14, rough_base - 0.14)
    rough_map.inputs["To Max"].default_value = min(0.75, rough_base + 0.22)

    # Multi-layer bump (plate seams + fine metal grain)
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.36
    bump.inputs["Distance"].default_value = 0.03

    nt.links.new(tc.outputs["Object"], brick.inputs["Vector"])
    nt.links.new(tc.outputs["Object"], grime.inputs["Vector"])
    nt.links.new(brick.outputs["Color"], ao.inputs["Color"])
    nt.links.new(brick.outputs["Color"], mix_col.inputs["A"])
    nt.links.new(ao.outputs["Color"], mix_col.inputs["B"])
    nt.links.new(mix_col.outputs["Result"], bsdf.inputs["Base Color"])
    nt.links.new(grime.outputs["Fac"], rough_map.inputs["Value"])
    nt.links.new(rough_map.outputs["Result"], bsdf.inputs["Roughness"])
    nt.links.new(brick.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m

def make_emit(name, col, strength=14.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*col, 1.0)
    bsdf.inputs["Emission Color"].default_value = (*col, 1.0)
    bsdf.inputs["Emission Strength"].default_value = strength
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

def cyl(loc, r, h, mat, verts=16, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.data.materials.append(mat)
    return o

def build_naval_turret(cx, cy, cz, scale, steel, dark, brass, glow):
    # Heavy battleship dual-barrel turret with armored shield & recoil cylinders
    cyl((cx, cy, cz), 0.48 * scale, 0.28 * scale, dark, 12)
    box((cx, cy + 0.08 * scale, cz + 0.24 * scale), (0.72 * scale, 0.76 * scale, 0.34 * scale), steel, bev=0.04 * scale)
    box((cx, cy + 0.22 * scale, cz + 0.44 * scale), (0.44 * scale, 0.36 * scale, 0.14 * scale), dark, bev=0.02 * scale)
    for bx in (-0.18, 0.18):
        cyl((cx + bx * scale, cy - 0.62 * scale, cz + 0.26 * scale), 0.075 * scale, 1.05 * scale, dark, 12, (math.radians(90), 0, 0))
        cyl((cx + bx * scale, cy - 0.26 * scale, cz + 0.26 * scale), 0.11 * scale, 0.28 * scale, brass, 12, (math.radians(90), 0, 0))
        cyl((cx + bx * scale, cy - 1.14 * scale, cz + 0.26 * scale), 0.09 * scale, 0.10 * scale, glow, 12, (math.radians(90), 0, 0))

def render_to(fname):
    path = os.path.join(OUT_DIR, fname)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("RENDERED:", path)

# ============================================================================
# 1. 100배 웅장한 초거대 공중 요새 항공모함 (boss_v1_military.png — 1536x1024)
#    Ace Combat Arsenal Bird + Sky Force Reloaded Battleship Carrier Fusion!
# ============================================================================
def build_colossal_dreadnought():
    clear_scene()
    setup_studio(1536, 1024, cam_z=21.2, lens=50)
    rng = random.Random(777)

    hull_steel = make_weathered_armor("HullSteel", (0.08, 0.095, 0.115), (0.14, 0.16, 0.19), 0.92, 0.34, 10.0)
    dark_armor = make_weathered_armor("DarkArmor", (0.035, 0.042, 0.052), (0.065, 0.075, 0.09), 0.95, 0.40, 14.0)
    deck_slate = make_weathered_armor("DeckSlate", (0.06, 0.07, 0.08), (0.09, 0.10, 0.115), 0.78, 0.52, 8.0)
    mil_olive  = make_weathered_armor("MilOlive",  (0.11, 0.13, 0.10), (0.16, 0.18, 0.14), 0.82, 0.42, 12.0)
    hazard_yel = make_weathered_armor("HazardYel", (0.72, 0.50, 0.06), (0.86, 0.62, 0.08), 0.50, 0.38, 20.0)
    brass      = make_weathered_armor("Brass",     (0.45, 0.33, 0.16), (0.58, 0.44, 0.22), 0.94, 0.26, 16.0)
    amber_burn = make_emit("AmberBurn", (1.0, 0.46, 0.06), 18.0)
    red_alert  = make_emit("RedAlert",  (1.0, 0.10, 0.08), 14.0)
    bridge_lit = make_emit("BridgeLit", (1.0, 0.76, 0.28), 10.0)
    cyan_radar = make_emit("CyanRadar", (0.20, 0.88, 1.0), 12.0)

    # ---- A) MASSIVE CENTRAL BATTLESHIP SPINE & STEPPED CITADEL ----
    box((0,  0.15, 0.0),  (3.2, 5.2, 0.95), hull_steel, bev=0.09)
    box((0, -2.55, -0.08),(2.1, 1.3, 0.72), dark_armor, bev=0.07) # Armored prow ram!
    box((0,  0.35, 0.58), (2.4, 3.8, 0.45), dark_armor, bev=0.06)
    box((0,  0.55, 0.96), (1.65, 2.5, 0.42), mil_olive, bev=0.05)
    # Multi-tier armored command bridge tower (high altitude visual depth!)
    box((0,  0.85, 1.38), (1.15, 1.45, 0.46), hull_steel, bev=0.04)
    box((0,  0.85, 1.72), (0.78, 0.85, 0.30), dark_armor, bev=0.03)
    # Glowing armored bridge windows & rotating radar array on top
    box((0,  0.40, 1.66), (0.68, 0.08, 0.09), bridge_lit, bev=0.01)
    box((0,  0.85, 1.98), (0.95, 0.14, 0.16), hull_steel, (0, 0, 0.35), 0.01)
    cyl((0,  0.85, 1.90), 0.12, 0.24, brass, 12)
    # Bridge flank red navigation beacons
    for sx in (-1, 1):
        box((sx * 0.62, 0.85, 1.62), (0.12, 0.22, 0.12), red_alert, bev=0.01)

    # ---- B) COLOSSAL SWEPT CARRIER WINGS & ARMORED RUNWAY DECKS ----
    for sx in (-1, 1):
        # Inner heavy carrier deck wing
        box((sx * 2.95, -0.10, -0.06), (3.1, 3.85, 0.68), hull_steel, (0, 0, sx * -0.07), 0.07)
        # Outer swept stealth fortress wingtip
        box((sx * 5.25, -0.68, -0.18), (2.45, 2.75, 0.48), dark_armor, (0, 0, sx * -0.18), 0.06)
        box((sx * 6.65, -1.18, -0.26), (0.95, 1.85, 0.30), mil_olive,  (0, 0, sx * -0.26), 0.04)

        # Twin Runway Flight Decks with yellow hazard stripes & catapult rails!
        box((sx * 2.85, -0.15, 0.30), (1.75, 3.35, 0.08), deck_slate, (0, 0, sx * -0.07), 0.02)
        for ry in (-1.35, -0.55, 0.25, 1.05):
            box((sx * 2.85, ry, 0.36), (0.14, 0.42, 0.03), hazard_yel, (0, 0, sx * -0.07), 0.005)
        # Wing leading-edge heavy armor bumper
        box((sx * 3.15, -2.02, 0.02), (3.2, 0.36, 0.42), dark_armor, (0, 0, sx * -0.07), 0.04)
        # Exposed radiator vents with glowing amber heat cores
        for vy in (-0.8, -0.2, 0.4, 1.0):
            box((sx * 1.48, vy, 0.84), (0.34, 0.32, 0.14), dark_armor, bev=0.01)
            box((sx * 1.48, vy, 0.90), (0.22, 0.22, 0.06), amber_burn, bev=0.005)

        # 4 Massive Rear Afterburner Jet Turbines per wing (8 TOTAL!)
        for ex, ey, er in [(0.88, 2.72, 0.38), (1.82, 2.48, 0.36), (2.82, 2.02, 0.34), (4.15, 1.25, 0.30)]:
            cyl((sx * ex, ey, -0.02), er, 0.95, dark_armor, 16, (math.radians(90), 0, 0))
            cyl((sx * ex, ey + 0.44, -0.02), er * 0.72, 0.24, amber_burn, 16, (math.radians(90), 0, 0))

        # Wingtip cyan tactical strobe & armored stabilizer fins
        box((sx * 6.95, -1.65, -0.10), (0.22, 0.45, 0.14), cyan_radar, bev=0.01)

        # 2 Heavy Battleship Dual Turrets mounted on each wing deck (4 outer turrets)
        build_naval_turret(sx * 4.45, -0.55, 0.20, 0.92, hull_steel, dark_armor, brass, amber_burn)
        build_naval_turret(sx * 2.15, -1.35, 0.44, 0.88, hull_steel, dark_armor, brass, amber_burn)

        # VLS Vertical Missile Silo Battery Bay (6 glowing silo cells per side!)
        box((sx * 3.65, 0.65, 0.28), (1.15, 1.25, 0.26), dark_armor, bev=0.03)
        for mx in (-0.30, 0.0, 0.30):
            for my in (-0.30, 0.30):
                cyl((sx * 3.65 + mx, 0.65 + my, 0.44), 0.11, 0.12, red_alert, 10)

    # ---- C) CENTRAL PROW HEAVY SIEGE CANNON & REACTOR CORE BAY ----
    build_naval_turret(0.0, -1.65, 0.62, 1.15, hull_steel, dark_armor, brass, amber_burn)
    # Recessed glowing armored main reactor core in center deck
    cyl((0, -0.45, 0.92), 0.58, 0.22, dark_armor, 16)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.42, location=(0, -0.45, 1.02))
    bpy.context.active_object.data.materials.append(amber_burn)
    # Armored shutter ribs over reactor
    for i in range(6):
        a = i * math.pi / 3
        box((math.cos(a) * 0.48, -0.45 + math.sin(a) * 0.48, 1.08), (0.28, 0.10, 0.14), dark_armor, (0, 0, a), 0.01)

    # ---- D) 160+ SYMMETRIC MICRO-GREEBLES (Armor plates, AA nests, comms, conduits) ----
    for _ in range(85):
        gx = rng.uniform(0.35, 5.4)
        gy = rng.uniform(-1.55, 1.65)
        if gx > 4.2 and gy > 0.6: continue
        gz = 0.36 if gx > 1.8 else 0.82
        gw = rng.uniform(0.14, 0.45)
        gh = rng.uniform(0.16, 0.58)
        gd = rng.uniform(0.06, 0.20)
        mat = dark_armor if rng.random() < 0.5 else (mil_olive if rng.random() < 0.5 else hull_steel)
        box((gx, gy, gz + gd * 0.5), (gw, gh, gd), mat, bev=0.012)
        box((-gx, gy, gz + gd * 0.5), (gw, gh, gd), mat, bev=0.012)

    render_to("boss_v1_military.png")

# ============================================================================
# 2. SEPARATE HIGH-DETAIL DETACHABLE TURRET & VLS POD SPRITES FOR BOSS HARDPOINTS
# ============================================================================
def build_detachable_parts():
    # Heavy rotating naval turret sprite
    clear_scene()
    setup_studio(256, 256, cam_z=5.2, lens=55)
    steel = make_weathered_armor("S", (0.10, 0.12, 0.15), (0.18, 0.21, 0.25), 0.94, 0.28, 12.0)
    dark  = make_weathered_armor("D", (0.04, 0.05, 0.06), (0.08, 0.09, 0.11), 0.95, 0.36, 14.0)
    brass = make_weathered_armor("B", (0.55, 0.40, 0.18), (0.68, 0.52, 0.24), 0.94, 0.24, 16.0)
    glow  = make_emit("G", (1.0, 0.48, 0.08), 14.0)
    build_naval_turret(0, 0.1, 0, 1.35, steel, dark, brass, glow)
    render_to("v11_turret_heavy.png")

if __name__ == "__main__":
    build_colossal_dreadnought()
    build_detachable_parts()
    print("V11_COLOSSAL_DREADNOUGHT_DONE")
