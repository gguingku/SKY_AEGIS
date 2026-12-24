import bpy
import math
import os

OUT_DIR = r"C:\Users\KJS\work\SKY_AEGIS\www\assets\sprites"
os.makedirs(OUT_DIR, exist_ok=True)

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def setup_studio(size=256):
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x = size
    scene.render.resolution_y = size
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Very High Contrast'

    cam_d = bpy.data.cameras.new("CapCam")
    cam_d.lens = 58
    cam = bpy.data.objects.new("CapCam", cam_d)
    scene.collection.objects.link(cam)
    cam.location = (0, -0.35, 5.4)
    cam.rotation_euler = (math.radians(4.0), 0, 0)
    scene.camera = cam

    import mathutils
    for name, loc, e, col in [
        ("Key", (-3.5, 3.0, 5.0), 900, (0.95, 0.97, 1.0)),
        ("Rim", ( 3.8,-2.8, 3.0), 650, (0.45, 0.88, 1.0)),
        ("Top", ( 0.0, 2.5, 4.5), 400, (1.0,  0.90, 0.78))
    ]:
        ld = bpy.data.lights.new(name, type='AREA')
        ld.energy = e; ld.color = col; ld.size = 2.5
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = mathutils.Vector((-loc[0], -loc[1], -loc[2])).to_track_quat('-Z', 'Y').to_euler()

    w = bpy.data.worlds.new("W")
    scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.02, 0.03, 0.05, 1.0)
        bg.inputs[1].default_value = 0.7

def make_mat(name, col, met=0.95, rough=0.20, emit=None, emit_s=0.0):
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

def build_luxury_capsule(fname, core_col, trim_col):
    clear_scene()
    setup_studio(256)
    titanium = make_mat("Titanium", (0.14, 0.17, 0.22), 0.96, 0.22)
    dark     = make_mat("Obsidian", (0.04, 0.05, 0.07), 0.94, 0.30)
    trim     = make_mat("Trim", trim_col, 0.96, 0.18)
    core     = make_mat("Core", core_col, 0.15, 0.08, core_col, 15.0)

    # Hexagonal luxury armored containment ring
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=1.28, depth=0.42, location=(0, 0, 0))
    base = bpy.context.active_object
    b = base.modifiers.new("B", 'BEVEL'); b.width = 0.08; b.segments = 3
    base.data.materials.append(dark)

    # Outer brushed titanium segmented armor clamps (6 precision fins)
    for i in range(6):
        a = i * math.pi / 3
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(math.cos(a)*1.12, math.sin(a)*1.12, 0.16), rotation=(0, 0, a))
        fin = bpy.context.active_object
        fin.scale = (0.42, 0.26, 0.36)
        bpy.ops.object.transform_apply(scale=True)
        fb = fin.modifiers.new("B", 'BEVEL'); fb.width = 0.03; fb.segments = 2
        fin.data.materials.append(titanium)

    # Machined metallic bezel torus
    bpy.ops.mesh.primitive_torus_add(major_segments=36, minor_segments=16, major_radius=0.86, minor_radius=0.11, location=(0, 0, 0.22))
    bpy.context.active_object.data.materials.append(trim)

    # Glowing faceted crystal energy core in center
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.64, location=(0, 0, 0.26))
    bpy.context.active_object.data.materials.append(core)

    # Inner glowing energy halo ring
    bpy.ops.mesh.primitive_torus_add(major_segments=36, minor_segments=12, major_radius=1.06, minor_radius=0.04, location=(0, 0, 0.28))
    bpy.context.active_object.data.materials.append(core)

    path = os.path.join(OUT_DIR, fname)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("RENDERED:", path)

if __name__ == "__main__":
    # 1) Emerald Nanite Shield Repair Core (replaces old green '+' box!)
    build_luxury_capsule("pickup_shield_core.png",   (0.18, 0.98, 0.58), (0.78, 0.86, 0.92))
    # 2) Blazing Amber Weapon Overcharge Core
    build_luxury_capsule("pickup_weapon_core.png",   (1.00, 0.52, 0.12), (0.90, 0.72, 0.26))
    # 3) Royal Gold Tactical Skill Charge Core
    build_luxury_capsule("pickup_tactical_core.png", (0.28, 0.88, 1.00), (0.92, 0.76, 0.28))
    print("ALL_LUXURY_CAPSULES_DONE")
