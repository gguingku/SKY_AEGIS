import bpy
import math
import os

OUT_SPR = r"C:\Users\KJS\work\SKY_AEGIS\www\assets\sprites"
OUT_VFX = r"C:\Users\KJS\work\SKY_AEGIS\www\assets\vfx"
os.makedirs(OUT_SPR, exist_ok=True)
os.makedirs(OUT_VFX, exist_ok=True)

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def setup_cam(size=512, z=6.2):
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
    cam.location = (0, 0, z)
    cam.rotation_euler = (0, 0, 0)
    scene.camera = cam

    w = bpy.data.worlds.new("W")
    scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.015, 0.02, 0.03, 1.0)
        bg.inputs[1].default_value = 0.6

def add_lights():
    import mathutils
    for name, loc, e, col in [
        ("K", (-3.5, 3.0, 5.5), 1100, (0.95, 0.97, 1.0)),
        ("R", ( 4.0,-3.0, 3.5),  750, (0.35, 0.85, 1.0)),
        ("W", ( 0.0, 3.5, 3.5),  500, (1.0,  0.65, 0.35))
    ]:
        ld = bpy.data.lights.new(name, type='AREA')
        ld.energy = e; ld.color = col; ld.size = 2.6
        lo = bpy.data.objects.new(name, ld)
        bpy.context.scene.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = mathutils.Vector((-loc[0], -loc[1], -loc[2])).to_track_quat('-Z', 'Y').to_euler()

def make_mat(name, col, met=0.94, rough=0.25, emit=None, emit_s=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*col, 1.0)
    bsdf.inputs["Metallic"].default_value = met
    bsdf.inputs["Roughness"].default_value = rough
    if emit and emit_s > 0:
        bsdf.inputs["Emission Color"].default_value = (*emit, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_s
    return m

# ============================================================================
# 1. DEDICATED BOSS LASER EMITTER CANNON (v14_laser_cannon.png)
# ============================================================================
def build_laser_cannon():
    clear_scene()
    setup_cam(256, 5.2)
    add_lights()
    dark = make_mat("Dark", (0.05, 0.06, 0.08), 0.96, 0.28)
    steel = make_mat("Steel", (0.16, 0.19, 0.24), 0.94, 0.24)
    brass = make_mat("Brass", (0.72, 0.54, 0.22), 0.95, 0.20)
    lens = make_mat("Lens", (1.0, 0.38, 0.06), 0.1, 0.05, (1.0, 0.35, 0.05), 18.0)

    # Armored circular turret ring
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.92, depth=0.45, location=(0, 0.2, 0))
    bpy.context.active_object.data.materials.append(dark)
    # Central housing
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0.15, 0.32))
    h = bpy.context.active_object; h.scale = (1.15, 1.35, 0.48); bpy.ops.object.transform_apply(scale=True)
    b = h.modifiers.new("B", 'BEVEL'); b.width = 0.06; b.segments = 2
    h.data.materials.append(steel)
    # Twin magnetic focusing rails pointing forward (-Y)
    for sx in (-0.34, 0.34):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx, -0.88, 0.32))
        r = bpy.context.active_object; r.scale = (0.24, 1.45, 0.34); bpy.ops.object.transform_apply(scale=True)
        rb = r.modifiers.new("B", 'BEVEL'); rb.width = 0.03; rb.segments = 2
        r.data.materials.append(dark)
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx * 0.65, -0.92, 0.36))
        c = bpy.context.active_object; c.scale = (0.08, 1.25, 0.14); bpy.ops.object.transform_apply(scale=True)
        c.data.materials.append(brass)
    # Glowing focusing emitter lens at the exact front tip (-Y)
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.26, depth=0.42, location=(0, -1.25, 0.32), rotation=(math.radians(90), 0, 0))
    bpy.context.active_object.data.materials.append(lens)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=0.22, location=(0, -1.48, 0.32))
    bpy.context.active_object.data.materials.append(lens)

    p = os.path.join(OUT_SPR, "v14_laser_cannon.png")
    bpy.context.scene.render.filepath = p
    bpy.ops.render.render(write_still=True)
    print("RENDERED:", p)

# ============================================================================
# 2. 100x GORGEOUS BLENDER PROCEDURAL ELEMENTAL GROUND FIELDS (512x512 RGBA)
# ============================================================================
def build_elemental_field(fname, kind):
    clear_scene()
    setup_cam(512, 5.8)

    bpy.ops.mesh.primitive_plane_add(size=4.6, location=(0, 0, 0))
    plane = bpy.context.active_object

    m = bpy.data.materials.new(f"Field_{kind}")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix_sh = nt.nodes.new("ShaderNodeMixShader")
    transp = nt.nodes.new("ShaderNodeBsdfTransparent")
    emit = nt.nodes.new("ShaderNodeEmission")

    tc = nt.nodes.new("ShaderNodeTexCoord")
    # Radial distance mask from center (0 at center -> 1 at edge)
    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = 'QUADRATIC_SPHERE'
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Location"].default_value = (0.0, 0.0, 0.0)
    mp.inputs["Scale"].default_value = (1.05, 1.05, 1.05)

    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], grad.inputs["Vector"])

    # Element-specific rich procedural texture (caustics / magma cracks / plasma lattice)
    if kind == 'water':
        # Crystalline sapphire caustic water vortex
        vor = nt.nodes.new("ShaderNodeTexVoronoi")
        vor.feature = 'DISTANCE_TO_EDGE'
        vor.inputs["Scale"].default_value = 6.5
        noi = nt.nodes.new("ShaderNodeTexNoise")
        noi.inputs["Scale"].default_value = 4.2
        noi.inputs["Detail"].default_value = 8.0
        noi.inputs["Distortion"].default_value = 2.4

        mix_f = nt.nodes.new("ShaderNodeMix")
        mix_f.data_type = 'FLOAT'; mix_f.inputs["Factor"].default_value = 0.45
        nt.links.new(tc.outputs["Object"], noi.inputs["Vector"])
        nt.links.new(noi.outputs["Color"], vor.inputs["Vector"])
        nt.links.new(vor.outputs["Distance"], mix_f.inputs["A"])
        nt.links.new(noi.outputs["Fac"], mix_f.inputs["B"])

        ramp = nt.nodes.new("ShaderNodeValToRGB")
        cr = ramp.color_ramp
        cr.elements[0].position = 0.04; cr.elements[0].color = (0.85, 0.99, 1.0, 1.0)
        e1 = cr.elements.new(0.22);     e1.color = (0.12, 0.85, 1.0, 1.0)
        cr.elements[1].position = 0.78; cr.elements[1].color = (0.02, 0.16, 0.42, 1.0)
        emit.inputs["Strength"].default_value = 3.2
        nt.links.new(mix_f.outputs["Result"], ramp.inputs["Fac"])
        alpha_src = grad.outputs["Fac"]

    elif kind == 'fire':
        # Incandescent volcanic magma caldera fissures & lava veins
        vor = nt.nodes.new("ShaderNodeTexVoronoi")
        vor.feature = 'DISTANCE_TO_EDGE'
        vor.inputs["Scale"].default_value = 5.2
        noi = nt.nodes.new("ShaderNodeTexNoise")
        noi.inputs["Scale"].default_value = 5.5
        noi.inputs["Detail"].default_value = 10.0
        noi.inputs["Distortion"].default_value = 1.6

        nt.links.new(tc.outputs["Object"], noi.inputs["Vector"])
        nt.links.new(noi.outputs["Color"], vor.inputs["Vector"])

        ramp = nt.nodes.new("ShaderNodeValToRGB")
        cr = ramp.color_ramp
        cr.elements[0].position = 0.03; cr.elements[0].color = (1.0, 0.96, 0.65, 1.0)
        e1 = cr.elements.new(0.16);     e1.color = (1.0, 0.34, 0.02, 1.0)
        e2 = cr.elements.new(0.45);     e2.color = (0.45, 0.05, 0.01, 1.0)
        cr.elements[1].position = 0.82; cr.elements[1].color = (0.04, 0.01, 0.01, 1.0)
        emit.inputs["Strength"].default_value = 4.2
        nt.links.new(vor.outputs["Distance"], ramp.inputs["Fac"])
        alpha_src = grad.outputs["Fac"]

    else:
        # High-voltage electromagnetic plasma storm vortex (gold + electric violet-cyan)
        wave = nt.nodes.new("ShaderNodeTexWave")
        wave.wave_type = 'RINGS'
        wave.rings_direction = 'SPHERICAL'
        wave.inputs["Scale"].default_value = 4.2
        wave.inputs["Distortion"].default_value = 7.5
        wave.inputs["Detail"].default_value = 9.0
        nt.links.new(tc.outputs["Object"], wave.inputs["Vector"])

        ramp = nt.nodes.new("ShaderNodeValToRGB")
        cr = ramp.color_ramp
        cr.elements[0].position = 0.12; cr.elements[0].color = (0.06, 0.02, 0.22, 1.0)
        e1 = cr.elements.new(0.52);     e1.color = (0.45, 0.22, 1.0, 1.0)
        e2 = cr.elements.new(0.76);     e2.color = (0.25, 0.92, 1.0, 1.0)
        cr.elements[1].position = 0.92; cr.elements[1].color = (1.0, 0.94, 0.58, 1.0)
        emit.inputs["Strength"].default_value = 3.6
        nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
        alpha_src = grad.outputs["Fac"]

    # Soft radial alpha mask so edges dissolve seamlessly into the satellite map
    a_mul = nt.nodes.new("ShaderNodeMath")
    a_mul.operation = 'MULTIPLY'
    a_mul.inputs[1].default_value = 0.82
    nt.links.new(alpha_src, a_mul.inputs[0])

    nt.links.new(ramp.outputs["Color"], emit.inputs["Color"])
    nt.links.new(a_mul.outputs["Value"], mix_sh.inputs["Fac"])
    nt.links.new(transp.outputs["BSDF"], mix_sh.inputs[1])
    nt.links.new(emit.outputs["Emission"], mix_sh.inputs[2])
    nt.links.new(mix_sh.outputs["Shader"], out.inputs["Surface"])

    plane.data.materials.append(m)
    p = os.path.join(OUT_VFX, fname)
    bpy.context.scene.render.filepath = p
    bpy.ops.render.render(write_still=True)
    print("RENDERED:", p)

if __name__ == "__main__":
    build_laser_cannon()
    build_elemental_field("field_water.png", "water")
    build_elemental_field("field_fire.png", "fire")
    build_elemental_field("field_lightning.png", "lightning")
    print("ALL_V14_ASSETS_DONE")
