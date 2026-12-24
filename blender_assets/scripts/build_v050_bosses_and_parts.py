import bpy
import bmesh
import math
import os

OUT_DIR = r"C:\Users\KJS\work\SKY_AEGIS\www\assets\sprites"
os.makedirs(OUT_DIR, exist_ok=True)

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def setup_render(size=512):
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE'
    scene.render.resolution_x = size
    scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - High Contrast'

    # Camera: consistent top-down with slight 3D perspective
    cam_data = bpy.data.cameras.new("TopCam")
    cam_data.lens = 58
    cam = bpy.data.objects.new("TopCam", cam_data)
    scene.collection.objects.link(cam)
    cam.location = (0, -0.65, 11.5)
    cam.rotation_euler = (math.radians(3.5), 0, 0)
    scene.camera = cam

    # Consistent 3-point PBR aerospace lighting (cool top-left key + cyan rim + warm fill)
    def add_light(name, ltype, loc, energy, color, size=3.0):
        ld = bpy.data.lights.new(name, type=ltype)
        ld.energy = energy
        ld.color = color
        if ltype == 'AREA':
            ld.size = size
        lo = bpy.data.objects.new(name, ld)
        scene.collection.objects.link(lo)
        lo.location = loc
        direction = (-loc[0], -loc[1], -loc[2])
        rot_quat = bpy.data.objects.new("tmp", None)
        import mathutils
        lo.rotation_euler = mathutils.Vector(direction).to_track_quat('-Z', 'Y').to_euler()
        bpy.data.objects.remove(rot_quat)
        return lo

    add_light("KeyLight", 'AREA', (-5.5, 4.5, 9.0), 1600, (0.85, 0.93, 1.0), 5.0)
    add_light("RimCyan",  'AREA', (6.0, -5.0, 5.0), 900,  (0.25, 0.88, 1.0), 4.0)
    add_light("FillBack", 'AREA', (0.0, 6.0, 4.5),  450,  (1.0, 0.85, 0.72), 4.0)

    # Dark metallic world reflection
    world = bpy.data.worlds.new("AegisWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.02, 0.035, 0.055, 1.0)
        bg.inputs[1].default_value = 0.6

def make_pbr_mat(name, base_color, metallic=0.88, roughness=0.32, emit_color=None, emit_strength=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness

    # Procedural micro-panel bump for real aerospace metal feel (no plastic/toy look)
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 28.0
    noise.inputs["Detail"].default_value = 8.0
    noise.inputs["Roughness"].default_value = 0.65
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.14
    bump.inputs["Distance"].default_value = 0.02
    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    if emit_color and emit_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emit_color, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    return mat

def add_box(name, loc, scale, mat, rot=(0,0,0), bevel=0.04):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", 'BEVEL')
        mod.width = bevel
        mod.segments = 2
    obj.data.materials.append(mat)
    return obj

def add_cyl(name, loc, r, h, mat, verts=8, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj

def add_torus(name, loc, maj_r, min_r, mat, segs=32):
    bpy.ops.mesh.primitive_torus_add(major_segments=segs, minor_segments=12, major_radius=maj_r, minor_radius=min_r, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj

def render_to(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("RENDERED:", path)

# ============================================================================
# 1. 거대 적 모함 본체 (mothership_hull.png) — 분리 파츠 장착 소켓이 있는 쌍동 중장갑 전함
# ============================================================================
def build_mothership_hull():
    clear_scene()
    setup_render(512)
    gunmetal = make_pbr_mat("Gunmetal", (0.11, 0.13, 0.16), 0.92, 0.30)
    dark_steel = make_pbr_mat("DarkSteel", (0.05, 0.06, 0.08), 0.95, 0.36)
    bronze = make_pbr_mat("Bronze", (0.36, 0.25, 0.14), 0.90, 0.28)
    amber = make_pbr_mat("AmberGlow", (1.0, 0.52, 0.08), 0.2, 0.1, (1.0, 0.45, 0.05), 8.0)

    # Central heavy armored spine
    add_box("MainHull", (0, 0, 0), (2.2, 3.0, 0.7), gunmetal, bevel=0.08)
    add_box("UpperDeck", (0, 0.15, 0.42), (1.55, 2.2, 0.32), dark_steel, bevel=0.05)
    # Twin heavy catamaran wings
    for sx in (-1, 1):
        add_box(f"Wing_{sx}", (sx * 1.95, -0.1, -0.05), (1.65, 2.55, 0.52), gunmetal, bevel=0.07)
        add_box(f"WingTrim_{sx}", (sx * 1.95, 0.3, 0.26), (1.2, 1.7, 0.16), bronze, bevel=0.03)
        add_box(f"WingTip_{sx}", (sx * 2.85, -0.45, -0.12), (0.45, 1.85, 0.32), dark_steel, bevel=0.04)
        # Engine exhaust bays at top
        add_cyl(f"Engine_{sx}", (sx * 0.85, 1.55, 0.0), 0.36, 0.55, dark_steel, 12, (math.radians(90), 0, 0))
        add_cyl(f"EngineCore_{sx}", (sx * 0.85, 1.72, 0.0), 0.22, 0.25, amber, 12, (math.radians(90), 0, 0))
        # Empty recessed socket rings for shield generators & turrets
        add_torus(f"ShieldSocket_{sx}", (sx * 2.05, 0.2, 0.38), 0.42, 0.06, dark_steel, 16)
        add_torus(f"TurretSocket_{sx}", (sx * 1.25, -0.85, 0.42), 0.36, 0.06, bronze, 16)
    # Central reactor recessed bay
    add_torus("CoreSocket", (0, -0.35, 0.60), 0.52, 0.08, dark_steel, 24)
    render_to("mothership_hull.png")

# ============================================================================
# 2. 분리 파츠 3종 (방어막 생성기 / 회전 포탑 / 중앙 원자로 코어)
# ============================================================================
def build_part_shield_gen():
    clear_scene()
    setup_render(192)
    bpy.context.scene.camera.location = (0, -0.2, 4.8)
    dark = make_pbr_mat("Dark", (0.08, 0.11, 0.16), 0.92, 0.28)
    cyan = make_pbr_mat("CyanCore", (0.2, 0.85, 1.0), 0.1, 0.1, (0.15, 0.85, 1.0), 12.0)
    add_cyl("Base", (0, 0, 0), 1.05, 0.5, dark, 8)
    add_torus("Ring", (0, 0, 0.32), 0.82, 0.14, cyan, 24)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.48, location=(0, 0, 0.45))
    bpy.context.active_object.data.materials.append(cyan)
    for i in range(4):
        a = i * math.pi / 2 + math.pi / 4
        add_box(f"Fin_{i}", (math.cos(a)*0.85, math.sin(a)*0.85, 0.32), (0.35, 0.22, 0.38), dark, (0, 0, a), 0.03)
    render_to("part_shield_gen.png")

def build_part_turret():
    clear_scene()
    setup_render(192)
    bpy.context.scene.camera.location = (0, -0.2, 4.8)
    gun = make_pbr_mat("Gun", (0.14, 0.16, 0.20), 0.94, 0.26)
    gold = make_pbr_mat("Gold", (0.78, 0.58, 0.22), 0.92, 0.24)
    glow = make_pbr_mat("Glow", (1.0, 0.72, 0.18), 0.2, 0.1, (1.0, 0.65, 0.1), 9.0)
    add_cyl("TurretBase", (0, 0, 0), 0.95, 0.45, gun, 8)
    add_box("Housing", (0, 0.15, 0.35), (1.1, 1.05, 0.45), gold, bevel=0.06)
    # Twin barrels pointing down (-Y = forward toward player)
    for sx in (-0.32, 0.32):
        add_cyl(f"Barrel_{sx}", (sx, -0.85, 0.35), 0.13, 1.35, gun, 12, (math.radians(90), 0, 0))
        add_cyl(f"Muzzle_{sx}", (sx, -1.52, 0.35), 0.16, 0.16, glow, 12, (math.radians(90), 0, 0))
    render_to("part_turret.png")

def build_part_reactor_core():
    clear_scene()
    setup_render(224)
    bpy.context.scene.camera.location = (0, -0.2, 4.8)
    dark = make_pbr_mat("Dark", (0.09, 0.08, 0.10), 0.95, 0.30)
    orange = make_pbr_mat("OrangeCore", (1.0, 0.42, 0.05), 0.1, 0.1, (1.0, 0.38, 0.04), 16.0)
    add_cyl("Collar", (0, 0, 0), 1.15, 0.45, dark, 12)
    add_torus("Cage", (0, 0, 0.35), 0.88, 0.14, dark, 16)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.68, location=(0, 0, 0.42))
    bpy.context.active_object.data.materials.append(orange)
    for i in range(6):
        a = i * math.pi / 3
        add_box(f"Shutter_{i}", (math.cos(a)*0.92, math.sin(a)*0.92, 0.42), (0.36, 0.18, 0.32), dark, (0, 0, a), 0.02)
    render_to("part_reactor_core.png")

# ============================================================================
# 3. 신부동 타워 보스 (boss_tower_yauri.png) — 도심 네온 오벨리스크 이동 요새 탑
# ============================================================================
def build_tower_yauri():
    clear_scene()
    setup_render(512)
    steel = make_pbr_mat("Steel", (0.09, 0.11, 0.15), 0.94, 0.28)
    slate = make_pbr_mat("Slate", (0.17, 0.20, 0.25), 0.88, 0.32)
    cyan = make_pbr_mat("NeonCyan", (0.12, 0.88, 1.0), 0.1, 0.1, (0.12, 0.88, 1.0), 14.0)
    add_cyl("OctBase", (0, 0, -0.4), 2.55, 0.75, steel, 8)
    add_cyl("MidTier", (0, 0, 0.25), 1.85, 0.75, slate, 8)
    add_cyl("TopSpire", (0, 0, 1.05), 0.95, 1.15, steel, 4, (0, 0, math.pi/4))
    add_torus("NeonRing1", (0, 0, 0.05), 2.15, 0.09, cyan, 32)
    add_torus("NeonRing2", (0, 0, 0.72), 1.35, 0.08, cyan, 32)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.52, location=(0, 0, 1.72))
    bpy.context.active_object.data.materials.append(cyan)
    for i in range(4):
        a = i * math.pi / 2
        add_box(f"Bastion_{i}", (math.cos(a)*2.25, math.sin(a)*2.25, 0.1), (0.85, 0.55, 0.65), slate, (0, 0, a), 0.04)
        add_box(f"Rail_{i}", (math.cos(a)*2.72, math.sin(a)*2.72, 0.25), (0.65, 0.18, 0.22), cyan, (0, 0, a), 0.02)
    render_to("boss_tower_yauri.png")

# ============================================================================
# 4. 천호지 타워 보스 (boss_tower_cheonhoji.png) — 수력 빙결 결정 첨탑
# ============================================================================
def build_tower_cheonhoji():
    clear_scene()
    setup_render(512)
    hull = make_pbr_mat("FrostSteel", (0.14, 0.19, 0.24), 0.90, 0.26)
    ice = make_pbr_mat("CryoCrystal", (0.45, 0.94, 1.0), 0.15, 0.08, (0.35, 0.92, 1.0), 11.0)
    dark = make_pbr_mat("TurbineDark", (0.06, 0.09, 0.13), 0.94, 0.34)
    add_cyl("HexBase", (0, 0, -0.4), 2.50, 0.7, dark, 6)
    add_torus("CryoTurbine", (0, 0, 0.12), 2.05, 0.24, hull, 24)
    add_cyl("IceCore", (0, 0, 0.85), 1.05, 1.5, ice, 6)
    for i in range(6):
        a = i * math.pi / 3
        add_box(f"Blade_{i}", (math.cos(a)*2.35, math.sin(a)*2.35, 0.18), (1.1, 0.28, 0.42), hull, (0, 0, a + 0.35), 0.03)
        add_cyl(f"Spike_{i}", (math.cos(a)*1.45, math.sin(a)*1.45, 0.72), 0.28, 1.1, ice, 6, (0.25*math.sin(a), -0.25*math.cos(a), 0))
    render_to("boss_tower_cheonhoji.png")

# ============================================================================
# 5. 독립기념관 상공 SF 쌍날개 기념탑 — 잠식 버전(corrupt) & 원복 정화 버전(pure)
#    (저작권 100% 안전한 오리지널 SF 재해석 쌍날개 아치 타워!)
# ============================================================================
def build_tower_independence(corrupt=True):
    clear_scene()
    setup_render(512)
    if corrupt:
        body = make_pbr_mat("CorruptArmor", (0.09, 0.07, 0.10), 0.94, 0.32)
        trim = make_pbr_mat("CorruptTrim", (0.22, 0.06, 0.08), 0.88, 0.28)
        glow = make_pbr_mat("CorruptGlow", (1.0, 0.16, 0.18), 0.1, 0.1, (1.0, 0.12, 0.15), 15.0)
        sub_glow = make_pbr_mat("CorruptSub", (0.85, 0.22, 0.95), 0.1, 0.1, (0.85, 0.18, 0.95), 10.0)
    else:
        body = make_pbr_mat("PureTitanium", (0.82, 0.86, 0.92), 0.78, 0.20)
        trim = make_pbr_mat("RoyalGold", (0.88, 0.70, 0.26), 0.94, 0.18)
        glow = make_pbr_mat("SolarPure", (1.0, 0.90, 0.48), 0.1, 0.08, (1.0, 0.86, 0.38), 14.0)
        sub_glow = make_pbr_mat("PureCyan", (0.45, 0.95, 1.0), 0.1, 0.08, (0.42, 0.94, 1.0), 10.0)

    # Monumental octagonal memorial pedestal
    add_cyl("BasePlaza", (0, 0, -0.5), 2.55, 0.65, body, 8)
    add_torus("HaloRing", (0, 0, 0.05), 2.20, 0.12, trim, 32)
    add_torus("EnergyRing", (0, 0, 0.22), 1.75, 0.08, glow, 32)

    # Original SF Twin Soaring Wing Arches (symbolic monument reinterpretation)
    for sx in (-1, 1):
        add_box(f"WingPillar_{sx}", (sx * 1.15, 0, 0.65), (0.62, 1.75, 1.85), body, (0, sx * math.radians(-22), 0), 0.06)
        add_box(f"WingEdge_{sx}", (sx * 1.48, 0, 0.85), (0.22, 1.95, 1.75), trim, (0, sx * math.radians(-22), 0), 0.03)
        add_box(f"WingVein_{sx}", (sx * 0.95, 0, 0.95), (0.14, 1.45, 1.45), glow, (0, sx * math.radians(-22), 0), 0.02)
        if corrupt:
            # Dark parasitic corruption spikes clamping onto the wings
            add_box(f"Claw_{sx}_1", (sx * 2.15, 0.65, 0.4), (0.95, 0.32, 0.55), trim, (0, 0, sx * 0.4), 0.03)
            add_box(f"Claw_{sx}_2", (sx * 2.15, -0.65, 0.4), (0.95, 0.32, 0.55), trim, (0, 0, -sx * 0.4), 0.03)

    # Central soaring core crown
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.62, location=(0, 0, 1.35))
    bpy.context.active_object.data.materials.append(glow)
    add_torus("CrownRing", (0, 0, 1.35), 0.92, 0.08, sub_glow, 24)

    render_to("boss_tower_independence_corrupt.png" if corrupt else "boss_tower_independence_pure.png")

if __name__ == "__main__":
    build_mothership_hull()
    build_part_shield_gen()
    build_part_turret()
    build_part_reactor_core()
    build_tower_yauri()
    build_tower_cheonhoji()
    build_tower_independence(corrupt=True)
    build_tower_independence(corrupt=False)
    print("ALL_V050_BLENDER_ASSETS_DONE")
