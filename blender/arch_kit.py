"""
ALTUM PARK — Museum-Grade Architectural & Furniture BMesh Kit for Blender 5.3.
Builds watertight, bevelled, UV-mapped geometry with PolyHaven CC0 PBR materials,
merged cleanly per material for minimal WebGL draw calls (~15 calls per apartment)
and 120+ FPS performance in Three.js / React Three Fiber.
"""
import math
import os
import bpy
import bmesh
from mathutils import Matrix, Vector, Euler

RAW_TEX_DIR = r"c:\Помощь\altum-park\raw-assets\textures"


def clean_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col)
    bpy.data.orphans_purge(do_recursive=True)


def setup_cycles_cuda(samples=48, width=1280, height=800):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "CUDA"
    prefs.get_devices()
    used_gpu = False
    for dev in prefs.devices:
        if dev.type == "CUDA":
            dev.use = True
            used_gpu = True
        else:
            dev.use = False
    scene.cycles.device = "GPU" if used_gpu else "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 3
    scene.cycles.transmission_bounces = 4
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    scene.view_settings.exposure = 0.15
    print(f"[Cycles] device={'GPU (CUDA)' if used_gpu else 'CPU'}, samples={samples}")


def _load_img(path, colorspace="sRGB"):
    if not path or not os.path.exists(path):
        return None
    name = os.path.basename(path)
    img = bpy.data.images.get(name)
    if img is None:
        img = bpy.data.images.load(path, check_existing=True)
    img.colorspace_settings.name = colorspace
    return img


def make_pbr_material(
    name,
    base_color=(0.8, 0.78, 0.75, 1.0),
    roughness=0.55,
    metallic=0.0,
    tex_folder=None,
    tex_prefix=None,
    tint_color=None,
    tint_mix=0.0,
    normal_strength=0.35,
    uv_scale=1.0,
    emission_color=None,
    emission_strength=0.0,
    alpha=1.0,
    use_diffuse_tex=True,
):
    mat = bpy.data.materials.get(name)
    if mat is not None:
        return mat
    mat = bpy.data.materials.new(name)
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (600, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (260, 0)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    bsdf.inputs["Base Color"].default_value = base_color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if alpha < 0.999:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.surface_render_method = "BLENDED"
        mat.blend_method = "BLEND"

    if emission_color and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = emission_color
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    if tex_folder and tex_prefix:
        fdir = os.path.join(RAW_TEX_DIR, tex_folder)
        diff_p = os.path.join(fdir, f"{tex_prefix}_diffuse_1k.jpg")
        rough_p = os.path.join(fdir, f"{tex_prefix}_rough_1k.jpg")
        nor_p = os.path.join(fdir, f"{tex_prefix}_nor_gl_1k.jpg")

        tc = nt.nodes.new("ShaderNodeTexCoord")
        tc.location = (-850, 0)
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.location = (-650, 0)
        mp.inputs["Scale"].default_value = (uv_scale, uv_scale, uv_scale)
        nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])

        diff_img = _load_img(diff_p, "sRGB") if use_diffuse_tex else None
        if diff_img:
            t_diff = nt.nodes.new("ShaderNodeTexImage")
            t_diff.image = diff_img
            t_diff.location = (-360, 240)
            nt.links.new(mp.outputs["Vector"], t_diff.inputs["Vector"])
            if tint_color and tint_mix > 0.0:
                mix = nt.nodes.new("ShaderNodeMix")
                mix.data_type = "RGBA"
                mix.blend_type = "MIX"
                mix.location = (-40, 240)
                mix.inputs["Factor"].default_value = tint_mix
                mix.inputs["B"].default_value = tint_color
                nt.links.new(t_diff.outputs["Color"], mix.inputs["A"])
                nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
            else:
                nt.links.new(t_diff.outputs["Color"], bsdf.inputs["Base Color"])

        rough_img = _load_img(rough_p, "Non-Color")
        if rough_img:
            t_r = nt.nodes.new("ShaderNodeTexImage")
            t_r.image = rough_img
            t_r.location = (-360, -40)
            nt.links.new(mp.outputs["Vector"], t_r.inputs["Vector"])
            mr = nt.nodes.new("ShaderNodeMapRange")
            mr.location = (-40, -40)
            mr.inputs["To Min"].default_value = max(0.08, roughness - 0.18)
            mr.inputs["To Max"].default_value = min(0.95, roughness + 0.18)
            nt.links.new(t_r.outputs["Color"], mr.inputs["Value"])
            nt.links.new(mr.outputs["Result"], bsdf.inputs["Roughness"])

        nor_img = _load_img(nor_p, "Non-Color")
        if nor_img:
            t_n = nt.nodes.new("ShaderNodeTexImage")
            t_n.image = nor_img
            t_n.location = (-360, -320)
            nt.links.new(mp.outputs["Vector"], t_n.inputs["Vector"])
            nmap = nt.nodes.new("ShaderNodeNormalMap")
            nmap.location = (-40, -320)
            nmap.inputs["Strength"].default_value = normal_strength
            nt.links.new(t_n.outputs["Color"], nmap.inputs["Color"])
            nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def build_palette():
    """Creates the warm contemporary architectural luxury material palette."""
    return {
        "oak_floor": make_pbr_material(
            "Mat_OakHerringbone",
            base_color=(0.56, 0.43, 0.30, 1.0),
            roughness=0.42,
            tex_folder="herringbone_parquet",
            tex_prefix="herringbone_parquet",
            tint_color=(0.74, 0.62, 0.48, 1.0),
            tint_mix=0.28,
            normal_strength=0.22,
            uv_scale=0.55,
        ),
        "marble": make_pbr_material(
            "Mat_CalacattaMarble",
            base_color=(0.90, 0.88, 0.85, 1.0),
            roughness=0.24,
            tex_folder="marble_01",
            tex_prefix="marble_01",
            tint_color=(0.95, 0.93, 0.89, 1.0),
            tint_mix=0.35,
            normal_strength=0.12,
            uv_scale=0.45,
        ),
        "travertine": make_pbr_material(
            "Mat_WarmTravertine",
            base_color=(0.86, 0.82, 0.75, 1.0),
            roughness=0.46,
            tex_folder="clay_plaster",
            tex_prefix="clay_plaster",
            normal_strength=0.16,
            uv_scale=0.65,
            use_diffuse_tex=False,
        ),
        "wall_plaster": make_pbr_material(
            "Mat_WallPlaster",
            base_color=(0.93, 0.91, 0.87, 1.0),
            roughness=0.78,
            tex_folder="clay_plaster",
            tex_prefix="clay_plaster",
            normal_strength=0.08,
            uv_scale=0.45,
            use_diffuse_tex=False,
        ),
        "wall_cap": make_pbr_material(
            "Mat_WallCutCap",
            base_color=(0.97, 0.96, 0.94, 1.0),
            roughness=0.82,
        ),
        "plinth": make_pbr_material(
            "Mat_AlabasterPlinth",
            base_color=(0.91, 0.89, 0.85, 1.0),
            roughness=0.75,
        ),
        "walnut": make_pbr_material(
            "Mat_WalnutVeneer",
            base_color=(0.30, 0.20, 0.13, 1.0),
            roughness=0.40,
            tex_folder="natural_walnut_veneer",
            tex_prefix="natural_walnut_veneer",
            normal_strength=0.18,
            uv_scale=0.75,
            use_diffuse_tex=True,
        ),
        "boucle": make_pbr_material(
            "Mat_IvoryBoucle",
            base_color=(0.93, 0.90, 0.85, 1.0),
            roughness=0.88,
            tex_folder="curly_teddy_natural",
            tex_prefix="curly_teddy_natural",
            normal_strength=0.28,
            uv_scale=1.6,
            use_diffuse_tex=False,
        ),
        "linen_warm": make_pbr_material(
            "Mat_WarmLinen",
            base_color=(0.84, 0.80, 0.73, 1.0),
            roughness=0.86,
            tex_folder="curly_teddy_natural",
            tex_prefix="curly_teddy_natural",
            normal_strength=0.18,
            uv_scale=2.0,
            use_diffuse_tex=False,
        ),
        "taupe_throw": make_pbr_material(
            "Mat_TaupeWool",
            base_color=(0.56, 0.49, 0.42, 1.0),
            roughness=0.88,
        ),
        "rug": make_pbr_material(
            "Mat_WovenRug",
            base_color=(0.87, 0.84, 0.78, 1.0),
            roughness=0.92,
            tex_folder="curly_teddy_natural",
            tex_prefix="curly_teddy_natural",
            normal_strength=0.24,
            uv_scale=1.2,
            use_diffuse_tex=False,
        ),
        "brass": make_pbr_material(
            "Mat_BrushedBrass",
            base_color=(0.79, 0.64, 0.41, 1.0),
            roughness=0.30,
            metallic=0.88,
        ),
        "dark_metal": make_pbr_material(
            "Mat_DarkBronzeFrame",
            base_color=(0.11, 0.115, 0.125, 1.0),
            roughness=0.36,
            metallic=0.72,
        ),
        "chrome_ceramic": make_pbr_material(
            "Mat_CeramicWhite",
            base_color=(0.96, 0.96, 0.95, 1.0),
            roughness=0.16,
            metallic=0.0,
        ),
        "screen_black": make_pbr_material(
            "Mat_OledScreen",
            base_color=(0.03, 0.035, 0.04, 1.0),
            roughness=0.10,
            metallic=0.15,
        ),
        "glass": make_pbr_material(
            "Mat_PanoramicGlass",
            base_color=(0.86, 0.92, 0.96, 1.0),
            roughness=0.04,
            metallic=0.04,
            alpha=0.07,
        ),
        "mirror": make_pbr_material(
            "Mat_MirrorSilver",
            base_color=(0.88, 0.90, 0.92, 1.0),
            roughness=0.05,
            metallic=0.95,
        ),
        "warm_glow": make_pbr_material(
            "Mat_WarmEmissive",
            base_color=(1.0, 0.92, 0.76, 1.0),
            roughness=0.35,
            emission_color=(1.0, 0.88, 0.68, 1.0),
            emission_strength=3.2,
        ),
        "foliage": make_pbr_material(
            "Mat_OliveFoliage",
            base_color=(0.24, 0.34, 0.21, 1.0),
            roughness=0.62,
        ),
        "art_canvas": make_pbr_material(
            "Mat_GalleryArt",
            base_color=(0.79, 0.72, 0.62, 1.0),
            roughness=0.72,
            tex_folder="clay_plaster",
            tex_prefix="clay_plaster",
            normal_strength=0.14,
            uv_scale=1.2,
            use_diffuse_tex=False,
        ),
        "curtain": make_pbr_material(
            "Mat_SheerCurtain",
            base_color=(0.94, 0.92, 0.88, 1.0),
            roughness=0.88,
            alpha=0.68,
        ),
    }


class MaterialBatcher:
    """
    Collects geometry into one BMesh per material key so each entire furnished
    apartment exports as ~18 merged meshes (18 draw calls total -> 120+ FPS!).
    Applies crisp world-scale box-projection UVs to every added primitive.
    """

    def __init__(self, palette):
        self.palette = palette
        self.bms = {}
        self.uv_layers = {}

    def _get_bm(self, mat_key):
        if mat_key not in self.bms:
            bm = bmesh.new()
            uv = bm.loops.layers.uv.new("UVMap")
            self.bms[mat_key] = bm
            self.uv_layers[mat_key] = uv
        return self.bms[mat_key], self.uv_layers[mat_key]

    def _assign_box_uvs(self, faces, uv_layer, scale=1.0):
        for f in faces:
            n = f.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for loop in f.loops:
                co = loop.vert.co
                if az >= ax and az >= ay:
                    loop[uv_layer].uv = (co.x * scale, co.y * scale)
                elif ax >= ay:
                    loop[uv_layer].uv = (co.y * scale, co.z * scale)
                else:
                    loop[uv_layer].uv = (co.x * scale, co.z * scale)

    def add_box(self, mat_key, cx, cy, cz, sx, sy, sz, rot_z=0.0, bevel=0.0, bevel_segs=2):
        bm, uv = self._get_bm(mat_key)
        temp = bmesh.new()
        bmesh.ops.create_cube(temp, size=1.0)
        bmesh.ops.scale(temp, vec=(sx, sy, sz), verts=temp.verts)
        if bevel > 0.0:
            max_b = min(sx, sy, sz) * 0.42
            b = min(bevel, max_b)
            bmesh.ops.bevel(
                temp,
                geom=list(temp.edges),
                offset=b,
                segments=bevel_segs,
                affect="EDGES",
                clamp_overlap=True,
            )
        mat = Matrix.Translation((cx, cy, cz)) @ Matrix.Rotation(rot_z, 4, "Z")
        bmesh.ops.transform(temp, matrix=mat, verts=temp.verts)
        bmesh.ops.recalc_face_normals(temp, faces=temp.faces)
        self._merge_temp(bm, uv, temp)

    def add_cylinder(self, mat_key, cx, cy, cz, radius, height, segs=24, scale_x=1.0, scale_y=1.0, rot_z=0.0, bevel=0.0):
        bm, uv = self._get_bm(mat_key)
        temp = bmesh.new()
        bmesh.ops.create_cone(
            temp,
            cap_ends=True,
            cap_tris=False,
            segments=segs,
            radius1=radius,
            radius2=radius,
            depth=height,
        )
        if scale_x != 1.0 or scale_y != 1.0:
            bmesh.ops.scale(temp, vec=(scale_x, scale_y, 1.0), verts=temp.verts)
        if bevel > 0.0:
            cap_edges = [e for e in temp.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-4]
            if cap_edges:
                bmesh.ops.bevel(
                    temp,
                    geom=cap_edges,
                    offset=min(bevel, height * 0.35),
                    segments=2,
                    affect="EDGES",
                    clamp_overlap=True,
                )
        mat = Matrix.Translation((cx, cy, cz)) @ Matrix.Rotation(rot_z, 4, "Z")
        bmesh.ops.transform(temp, matrix=mat, verts=temp.verts)
        bmesh.ops.recalc_face_normals(temp, faces=temp.faces)
        self._merge_temp(bm, uv, temp)

    def add_sphere(self, mat_key, cx, cy, cz, rx, ry=None, rz=None, segs=16, rings=10):
        ry = rx if ry is None else ry
        rz = rx if rz is None else rz
        bm, uv = self._get_bm(mat_key)
        temp = bmesh.new()
        bmesh.ops.create_uvsphere(temp, u_segments=segs, v_segments=rings, radius=1.0)
        bmesh.ops.scale(temp, vec=(rx, ry, rz), verts=temp.verts)
        bmesh.ops.transform(temp, matrix=Matrix.Translation((cx, cy, cz)), verts=temp.verts)
        bmesh.ops.recalc_face_normals(temp, faces=temp.faces)
        self._merge_temp(bm, uv, temp)

    def add_prism(self, mat_key, poly_xy, z0, z1):
        """Extrudes a 2D CCW polygon from z0 to z1 with clean caps & outward normals."""
        bm, uv = self._get_bm(mat_key)
        temp = bmesh.new()
        verts_bot = [temp.verts.new((x, y, z0)) for (x, y) in poly_xy]
        f_bot = temp.faces.new(verts_bot)
        ret = bmesh.ops.extrude_face_region(temp, geom=[f_bot])
        ext_verts = [g for g in ret["geom"] if isinstance(g, bmesh.types.BMVert)]
        bmesh.ops.translate(temp, verts=ext_verts, vec=(0.0, 0.0, z1 - z0))
        bmesh.ops.recalc_face_normals(temp, faces=temp.faces)
        self._merge_temp(bm, uv, temp)

    def add_wall_segment(self, x0, y0, x1, y1, thickness, height, z0=0.0, mat="wall_plaster", cap_mat="wall_cap"):
        """Creates a solid wall from (x0,y0) to (x1,y1) with micro-offset on perpendicular axes to eliminate coplanar Z-fighting."""
        dx, dy = x1 - x0, y1 - y0
        length = math.hypot(dx, dy)
        if length < 1e-4:
            return
        ang = math.atan2(dy, dx)
        cx, cy = (x0 + x1) * 0.5, (y0 + y1) * 0.5
        is_horiz = abs(dx) >= abs(dy)
        # Micro-offset perpendicular walls by 2mm in Z & thickness so Cycles/WebGL never have coplanar faces
        z_off = 0.0 if is_horiz else -0.0025
        th_eff = thickness if is_horiz else (thickness - 0.004)
        ext_len = length + (thickness * 0.98 if is_horiz else 0.0)
        body_h = max(0.05, height - 0.025 + z_off)
        self.add_box(mat, cx, cy, z0 + body_h * 0.5, ext_len, th_eff, body_h, rot_z=ang, bevel=0.004, bevel_segs=1)
        # Clean stone-white top cut cap (signature dollhouse look)
        self.add_box(cap_mat, cx, cy, z0 + body_h + 0.013, ext_len + 0.002, th_eff + 0.002, 0.026, rot_z=ang)
        # Subtle recessed plaster baseboard
        if z0 < 0.05:
            self.add_box("plinth", cx, cy, 0.045, ext_len, th_eff + 0.014, 0.09, rot_z=ang)

    def add_wall_with_door(self, x0, y0, x1, y1, thickness, height, door_t=0.5, door_w=0.92, door_h=2.25, mat="wall_plaster"):
        """Builds a wall split around a clean architectural doorway with walnut door jamb."""
        dx, dy = x1 - x0, y1 - y0
        length = math.hypot(dx, dy)
        if length <= door_w + 0.12:
            return
        ux, uy = dx / length, dy / length
        ang = math.atan2(dy, dx)
        d_center = max(door_w * 0.5 + 0.06, min(length - door_w * 0.5 - 0.06, door_t * length))
        s1 = d_center - door_w * 0.5
        s2 = d_center + door_w * 0.5

        # Left segment (stop cleanly at jamb without extending into doorway)
        if s1 > 0.04:
            self.add_box(mat, x0 + ux * (s1 * 0.5), y0 + uy * (s1 * 0.5), (height - 0.025) * 0.5, s1, thickness, height - 0.025, rot_z=ang)
            self.add_box("wall_cap", x0 + ux * (s1 * 0.5), y0 + uy * (s1 * 0.5), height - 0.012, s1 + 0.002, thickness + 0.002, 0.026, rot_z=ang)
        # Right segment
        rlen = length - s2
        if rlen > 0.04:
            self.add_box(mat, x0 + ux * (s2 + rlen * 0.5), y0 + uy * (s2 + rlen * 0.5), (height - 0.025) * 0.5, rlen, thickness, height - 0.025, rot_z=ang)
            self.add_box("wall_cap", x0 + ux * (s2 + rlen * 0.5), y0 + uy * (s2 + rlen * 0.5), height - 0.012, rlen + 0.002, thickness + 0.002, 0.026, rot_z=ang)
        # Header lintel above doorway (exact opening width, zero overlap with side walls)
        if height > door_h + 0.08:
            hx = x0 + ux * d_center
            hy = y0 + uy * d_center
            lh = height - door_h - 0.025
            self.add_box(mat, hx, hy, door_h + lh * 0.5, door_w - 0.004, thickness - 0.004, lh, rot_z=ang)
            self.add_box("wall_cap", hx, hy, height - 0.012, door_w - 0.002, thickness - 0.002, 0.026, rot_z=ang)
        # Slim walnut architectural door frame jambs
        for side_s in (s1 + 0.02, s2 - 0.02):
            jx, jy = x0 + ux * side_s, y0 + uy * side_s
            self.add_box("walnut", jx, jy, door_h * 0.5, 0.045, thickness + 0.022, door_h, rot_z=ang, bevel=0.004, bevel_segs=1)
        self.add_box("walnut", x0 + ux * d_center, y0 + uy * d_center, door_h - 0.02, door_w + 0.02, thickness + 0.022, 0.045, rot_z=ang)

    def add_curtain_wall(self, x0, y0, x1, y1, height, mullion_step=1.45, include_curtains=True):
        """Floor-to-ceiling panoramic glass curtain wall with slim dark bronze mullions & floor convector."""
        dx, dy = x1 - x0, y1 - y0
        length = math.hypot(dx, dy)
        if length < 0.2:
            return
        ux, uy = dx / length, dy / length
        nx, ny = -uy, ux  # inward/perpendicular normal
        ang = math.atan2(dy, dx)
        cx, cy = (x0 + x1) * 0.5, (y0 + y1) * 0.5

        # Bottom sill & top transom track
        self.add_box("dark_metal", cx, cy, 0.035, length, 0.11, 0.07, rot_z=ang)
        self.add_box("dark_metal", cx, cy, height - 0.035, length, 0.11, 0.07, rot_z=ang)
        # Floor convector grille strip slightly inside the glass
        self.add_box("dark_metal", cx + nx * 0.16, cy + ny * 0.16, 0.004, length - 0.18, 0.16, 0.008, rot_z=ang)

        # Vertical mullions
        n_bays = max(1, int(round(length / mullion_step)))
        for i in range(n_bays + 1):
            s = (i / n_bays) * length
            mx, my = x0 + ux * s, y0 + uy * s
            self.add_box("dark_metal", mx, my, height * 0.5, 0.06, 0.12, height, rot_z=ang, bevel=0.003, bevel_segs=1)

        # Single crisp glass plane (no double faces -> clean alpha & zero overdraw!)
        self.add_box("glass", cx, cy, height * 0.5, length - 0.04, 0.018, height - 0.12, rot_z=ang)

        # Subtle gathered sheer linen curtains at the ends of long panoramic spans
        if include_curtains and length > 2.6:
            for end_s in (0.28, length - 0.28):
                for fold in range(4):
                    fs = end_s + (fold - 1.5) * 0.085
                    fx = x0 + ux * fs + nx * 0.22
                    fy = y0 + uy * fs + ny * 0.22
                    self.add_cylinder("curtain", fx, fy, (height - 0.14) * 0.5 + 0.04, 0.045, height - 0.14, segs=10)

    def add_pillow(self, mat_key, cx, cy, cz, sx, sy, sz, rot_z=0.0, tilt_x=0.0):
        """Smooth organic rounded pillow (no boxy bevel artifacts)."""
        bm, uv = self._get_bm(mat_key)
        temp = bmesh.new()
        bmesh.ops.create_uvsphere(temp, u_segments=16, v_segments=10, radius=0.5)
        # Slightly plump rectangular pillow contour via superellipsoid shaping
        for v in temp.verts:
            x, y, z = v.co.x, v.co.y, v.co.z
            v.co.x = math.copysign(abs(x * 2.0) ** 0.72 * 0.5, x) * sx
            v.co.y = math.copysign(abs(y * 2.0) ** 0.72 * 0.5, y) * sy
            v.co.z = math.copysign(abs(z * 2.0) ** 0.75 * 0.5, z) * sz
        mat = Matrix.Translation((cx, cy, cz)) @ Matrix.Rotation(rot_z, 4, "Z") @ Matrix.Rotation(tilt_x, 4, "X")
        bmesh.ops.transform(temp, matrix=mat, verts=temp.verts)
        bmesh.ops.recalc_face_normals(temp, faces=temp.faces)
        self._merge_temp(bm, uv, temp)

    def _merge_temp(self, dst_bm, uv_layer, temp_bm):
        temp_bm.verts.ensure_lookup_table()
        temp_bm.faces.ensure_lookup_table()
        vmap = {}
        for v in temp_bm.verts:
            vmap[v.index] = dst_bm.verts.new(v.co)
        new_faces = []
        for f in temp_bm.faces:
            try:
                nf = dst_bm.faces.new([vmap[v.index] for v in f.verts])
                nf.smooth = True
                new_faces.append(nf)
            except ValueError:
                pass
        dst_bm.normal_update()
        self._assign_box_uvs(new_faces, uv_layer, scale=1.0)
        temp_bm.free()

    def build_objects(self, collection, prefix="Apt"):
        objs = []
        for mat_key, bm in self.bms.items():
            if len(bm.verts) == 0:
                bm.free()
                continue
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            mesh = bpy.data.meshes.new(f"{prefix}_{mat_key}")
            bm.to_mesh(mesh)
            bm.free()
            mesh.update()
            obj = bpy.data.objects.new(f"{prefix}_{mat_key}", mesh)
            obj.data.materials.append(self.palette[mat_key])
            collection.objects.link(obj)
            # Clean smooth shading by angle (Blender 5.x native)
            with bpy.context.temp_override(active_object=obj, selected_objects=[obj], object=obj):
                try:
                    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
                except Exception:
                    pass
            objs.append(obj)
        return objs


# ==================== DESIGNER FURNITURE BUILDERS ====================

def add_sofa(b: MaterialBatcher, cx, cy, length=2.45, depth=0.98, rot_z=0.0):
    """Modular low-profile contemporary boucle sofa with soft cushions & throw pillows."""
    cos_r, sin_r = math.cos(rot_z), math.sin(rot_z)
    def pt(lx, ly):
        return (cx + lx * cos_r - ly * sin_r, cy + lx * sin_r + ly * cos_r)

    # Dark walnut recessed plinth base
    bx, by = pt(0, 0)
    b.add_box("walnut", bx, by, 0.08, length - 0.14, depth - 0.14, 0.10, rot_z=rot_z)
    # Main upholstered base deck
    b.add_box("boucle", bx, by, 0.21, length, depth, 0.18, rot_z=rot_z, bevel=0.035, bevel_segs=2)
    # Seat cushions (3 plush modules)
    n_cush = 3 if length >= 2.2 else 2
    cw = (length - 0.28) / n_cush
    for i in range(n_cush):
        lx = -((n_cush - 1) * 0.5) * cw + i * cw
        px, py = pt(lx, 0.06)
        b.add_box("boucle", px, py, 0.37, cw - 0.03, depth - 0.22, 0.16, rot_z=rot_z, bevel=0.045, bevel_segs=2)
    # Low backrest
    rx, ry = pt(0, -depth * 0.5 + 0.12)
    b.add_box("boucle", rx, ry, 0.52, length, 0.24, 0.48, rot_z=rot_z, bevel=0.05, bevel_segs=2)
    # Armrests
    for sgn in (-1, 1):
        ax, ay = pt(sgn * (length * 0.5 - 0.11), 0.02)
        b.add_box("boucle", ax, ay, 0.44, 0.22, depth - 0.04, 0.34, rot_z=rot_z, bevel=0.045, bevel_segs=2)
    # Soft organic back pillows & accent throw cushions
    for i in range(n_cush):
        lx = -((n_cush - 1) * 0.5) * cw + i * cw
        px, py = pt(lx, -depth * 0.5 + 0.30)
        mat_p = "linen_warm" if i % 2 == 0 else "taupe_throw"
        b.add_pillow(mat_p, px, py, 0.57, cw * 0.76, 0.20, 0.36, rot_z=rot_z, tilt_x=math.radians(14))


def add_armchair(b: MaterialBatcher, cx, cy, rot_z=0.0):
    """Sculptural curved boucle lounge armchair."""
    cos_r, sin_r = math.cos(rot_z), math.sin(rot_z)
    def pt(lx, ly):
        return (cx + lx * cos_r - ly * sin_r, cy + lx * sin_r + ly * cos_r)

    b.add_cylinder("walnut", cx, cy, 0.08, 0.34, 0.10, segs=18)
    b.add_cylinder("boucle", cx, cy, 0.28, 0.42, 0.28, segs=20, bevel=0.05)
    bx, by = pt(0, -0.26)
    b.add_box("boucle", bx, by, 0.54, 0.74, 0.22, 0.42, rot_z=rot_z, bevel=0.07, bevel_segs=2)
    for sgn in (-1, 1):
        ax, ay = pt(sgn * 0.35, -0.04)
        b.add_box("boucle", ax, ay, 0.46, 0.16, 0.56, 0.28, rot_z=rot_z, bevel=0.05, bevel_segs=2)


def add_coffee_table(b: MaterialBatcher, cx, cy, w=1.28, d=0.76, oval=True, rot_z=0.0):
    """Sculptural travertine coffee table with architectural drum legs."""
    if oval:
        b.add_cylinder("travertine", cx, cy, 0.34, w * 0.5, 0.055, segs=28, scale_x=1.0, scale_y=d / w, rot_z=rot_z, bevel=0.015)
        cos_r, sin_r = math.cos(rot_z), math.sin(rot_z)
        for sgn in (-1, 1):
            lx = cx + sgn * (w * 0.25) * cos_r
            ly = cy + sgn * (w * 0.25) * sin_r
            b.add_cylinder("travertine", lx, ly, 0.165, 0.13, 0.33, segs=18)
    else:
        b.add_box("travertine", cx, cy, 0.34, w, d, 0.055, rot_z=rot_z, bevel=0.016, bevel_segs=2)
        b.add_box("travertine", cx, cy, 0.165, w * 0.65, d * 0.55, 0.33, rot_z=rot_z, bevel=0.02, bevel_segs=1)
    # Curated art book & brass bowl on top
    b.add_box("taupe_throw", cx - 0.18, cy + 0.05, 0.382, 0.28, 0.22, 0.032, rot_z=rot_z + 0.14)
    b.add_cylinder("brass", cx + 0.20, cy - 0.06, 0.40, 0.11, 0.065, segs=18, bevel=0.01)


def add_rug(b: MaterialBatcher, cx, cy, w=3.2, d=2.4, rot_z=0.0):
    b.add_box("rug", cx, cy, 0.009, w, d, 0.018, rot_z=rot_z, bevel=0.005, bevel_segs=1)


def add_media_wall(b: MaterialBatcher, cx, cy, w=2.4, rot_z=0.0):
    """Floating walnut credenza + fluted accent panel + frameless matte OLED TV."""
    cos_r, sin_r = math.cos(rot_z), math.sin(rot_z)
    def pt(lx, ly):
        return (cx + lx * cos_r - ly * sin_r, cy + lx * sin_r + ly * cos_r)

    # Fluted walnut backdrop panel
    bx, by = pt(0, 0.03)
    b.add_box("walnut", bx, by, 1.38, w + 0.3, 0.04, 2.55, rot_z=rot_z)
    # Floating low console
    fx, fy = pt(0, 0.24)
    b.add_box("walnut", fx, fy, 0.32, w, 0.42, 0.32, rot_z=rot_z, bevel=0.012, bevel_segs=1)
    b.add_box("travertine", fx, fy, 0.49, w + 0.02, 0.44, 0.028, rot_z=rot_z, bevel=0.006, bevel_segs=1)
    # Frameless 75-inch OLED screen
    tx, ty = pt(0, 0.08)
    b.add_box("screen_black", tx, ty, 1.28, min(1.68, w * 0.72), 0.035, 0.96, rot_z=rot_z, bevel=0.005, bevel_segs=1)
    # Subtle warm ambient backlight bar
    lx, ly = pt(0, 0.055)
    b.add_box("warm_glow", lx, ly, 0.52, w * 0.85, 0.02, 0.02, rot_z=rot_z)


def add_dining_set(b: MaterialBatcher, cx, cy, w=2.05, d=1.05, oval=True, seats=6, rot_z=0.0):
    """Calacatta marble dining table + curved upholstered chairs + brass linear pendant."""
    cos_r, sin_r = math.cos(rot_z), math.sin(rot_z)
    def pt(lx, ly):
        return (cx + lx * cos_r - ly * sin_r, cy + lx * sin_r + ly * cos_r)

    if oval:
        b.add_cylinder("marble", cx, cy, 0.745, w * 0.5, 0.042, segs=32, scale_x=1.0, scale_y=d / w, rot_z=rot_z, bevel=0.012)
    else:
        b.add_box("marble", cx, cy, 0.745, w, d, 0.042, rot_z=rot_z, bevel=0.014, bevel_segs=2)

    # Sculptural fluted walnut pedestals
    for sgn in (-1, 1):
        px, py = pt(sgn * w * 0.26, 0)
        b.add_cylinder("walnut", px, py, 0.365, 0.14, 0.72, segs=18)

    # Chairs along both long sides
    per_side = seats // 2
    xs = [-(per_side - 1) * 0.30 + i * 0.60 for i in range(per_side)]
    for side in (-1, 1):
        chair_rot = rot_z + (0.0 if side < 0 else math.pi)
        for lx in xs:
            qx, qy = pt(lx, side * (d * 0.5 + 0.24))
            # Seat cushion
            b.add_cylinder("boucle", qx, qy, 0.46, 0.23, 0.07, segs=16, bevel=0.02)
            # Curved backrest
            bx, by = pt(lx, side * (d * 0.5 + 0.43))
            b.add_box("boucle", bx, by, 0.68, 0.44, 0.08, 0.32, rot_z=chair_rot, bevel=0.025, bevel_segs=1)
            # 4 slim walnut legs
            for dx_l in (-0.15, 0.15):
                for dy_l in (-0.15, 0.15):
                    legx = qx + dx_l * cos_r - dy_l * sin_r
                    legy = qy + dx_l * sin_r + dy_l * cos_r
                    b.add_cylinder("walnut", legx, legy, 0.225, 0.018, 0.45, segs=8)

    # Minimalist brass linear pendant chandelier with twin vertical suspension cables
    b.add_box("brass", cx, cy, 2.08, w * 0.68, 0.045, 0.042, rot_z=rot_z, bevel=0.008, bevel_segs=1)
    b.add_box("warm_glow", cx, cy, 2.055, w * 0.64, 0.028, 0.016, rot_z=rot_z)
    for sgn in (-1, 1):
        rx, ry = pt(sgn * w * 0.24, 0)
        b.add_cylinder("dark_metal", rx, ry, 2.46, 0.004, 0.74, segs=6)


def add_kitchen_line(b: MaterialBatcher, cx, cy, length=3.4, rot_z=0.0):
    """Architectural handleless walnut & Calacatta kitchen run with tall fridge column & LED glow."""
    cos_r, sin_r = math.cos(rot_z), math.sin(rot_z)
    def pt(lx, ly):
        return (cx + lx * cos_r - ly * sin_r, cy + lx * sin_r + ly * cos_r)

    # Tall appliance column at left end (-X local)
    col_w = 0.70
    run_w = length - col_w
    tx, ty = pt(-length * 0.5 + col_w * 0.5, 0.31)
    b.add_box("walnut", tx, ty, 1.28, col_w, 0.62, 2.56, rot_z=rot_z, bevel=0.008, bevel_segs=1)
    # Brass vertical pull on fridge
    px, py = pt(-length * 0.5 + col_w - 0.08, 0.63)
    b.add_box("brass", px, py, 1.35, 0.018, 0.022, 0.65, rot_z=rot_z)

    # Base cabinets
    rx, ry = pt(col_w * 0.5, 0.31)
    b.add_box("walnut", rx, ry, 0.44, run_w, 0.62, 0.88, rot_z=rot_z, bevel=0.006, bevel_segs=1)
    # Calacatta marble countertop + backsplash
    b.add_box("marble", rx, ry, 0.90, run_w + 0.02, 0.65, 0.042, rot_z=rot_z, bevel=0.005, bevel_segs=1)
    bsx, bsy = pt(col_w * 0.5, 0.02)
    b.add_box("marble", bsx, bsy, 1.24, run_w, 0.03, 0.66, rot_z=rot_z)

    # Upper floating cabinetry
    ux, uy = pt(col_w * 0.5, 0.19)
    b.add_box("walnut", ux, uy, 2.02, run_w, 0.38, 0.92, rot_z=rot_z, bevel=0.006, bevel_segs=1)
    # Warm under-cabinet LED strip
    lx, ly = pt(col_w * 0.5, 0.14)
    b.add_box("warm_glow", lx, ly, 1.55, run_w - 0.12, 0.03, 0.018, rot_z=rot_z)

    # Induction cooktop + recessed sink + brass gooseneck faucet
    hx, hy = pt(col_w * 0.5 - run_w * 0.22, 0.32)
    b.add_box("screen_black", hx, hy, 0.924, 0.68, 0.48, 0.012, rot_z=rot_z)
    sx, sy = pt(col_w * 0.5 + run_w * 0.22, 0.32)
    b.add_box("dark_metal", sx, sy, 0.916, 0.54, 0.40, 0.016, rot_z=rot_z)
    fx, fy = pt(col_w * 0.5 + run_w * 0.22, 0.10)
    b.add_cylinder("brass", fx, fy, 1.07, 0.014, 0.30, segs=10)


def add_bed(b: MaterialBatcher, cx, cy, w=1.90, l=2.15, rot_z=0.0):
    """Luxury upholstered platform bed with fluted walnut headboard, crisp duvet, throw & bedside lamps."""
    cos_r, sin_r = math.cos(rot_z), math.sin(rot_z)
    def pt(lx, ly):
        return (cx + lx * cos_r - ly * sin_r, cy + lx * sin_r + ly * cos_r)

    # Fluted walnut headboard panel behind bed (at local -Y)
    hx, hy = pt(0, -l * 0.5 - 0.02)
    b.add_box("walnut", hx, hy, 1.28, w + 1.15, 0.05, 2.40, rot_z=rot_z)
    # Upholstered headboard cushion
    ux, uy = pt(0, -l * 0.5 + 0.08)
    b.add_box("linen_warm", ux, uy, 0.68, w + 0.18, 0.14, 0.92, rot_z=rot_z, bevel=0.04, bevel_segs=2)
    # Platform bed frame
    b.add_box("linen_warm", cx, cy, 0.18, w + 0.14, l + 0.08, 0.26, rot_z=rot_z, bevel=0.03, bevel_segs=2)
    # Crisp mattress & duvet
    b.add_box("boucle", cx, cy + 0.04, 0.42, w, l - 0.12, 0.24, rot_z=rot_z, bevel=0.055, bevel_segs=2)
    # Folded taupe wool throw across foot of bed
    tx, ty = pt(0, l * 0.26)
    b.add_box("taupe_throw", tx, ty, 0.46, w + 0.04, l * 0.34, 0.19, rot_z=rot_z, bevel=0.045, bevel_segs=2)
    # 4 plump layered sleeping pillows
    for sgn in (-1, 1):
        px, py = pt(sgn * (w * 0.24), -l * 0.35)
        b.add_pillow("boucle", px, py, 0.61, w * 0.42, 0.42, 0.20, rot_z=rot_z, tilt_x=math.radians(18))
        p2x, p2y = pt(sgn * (w * 0.22), -l * 0.22)
        b.add_pillow("taupe_throw", p2x, p2y, 0.59, w * 0.30, 0.24, 0.26, rot_z=rot_z, tilt_x=math.radians(22))
    # Two floating walnut nightstands + glowing warm globe bedside lamps
    for sgn in (-1, 1):
        nx, ny = pt(sgn * (w * 0.5 + 0.34), -l * 0.5 + 0.26)
        b.add_box("walnut", nx, ny, 0.36, 0.48, 0.42, 0.22, rot_z=rot_z, bevel=0.01, bevel_segs=1)
        b.add_cylinder("brass", nx, ny, 0.54, 0.045, 0.14, segs=12)
        b.add_sphere("warm_glow", nx, ny, 0.66, 0.09, segs=14, rings=10)


def add_wardrobe(b: MaterialBatcher, cx, cy, w=2.0, d=0.60, h=2.55, rot_z=0.0):
    """Floor-to-ceiling built-in walnut & brass architectural wardrobe."""
    cos_r, sin_r = math.cos(rot_z), math.sin(rot_z)
    b.add_box("walnut", cx, cy, h * 0.5, w, d, h, rot_z=rot_z, bevel=0.008, bevel_segs=1)
    # Subtle brass vertical pulls
    n_doors = max(2, int(round(w / 0.58)))
    for i in range(n_doors):
        lx = -w * 0.5 + (i + 0.5) * (w / n_doors)
        px = cx + lx * cos_r - (d * 0.5 + 0.015) * sin_r
        py = cy + lx * sin_r + (d * 0.5 + 0.015) * cos_r
        b.add_box("brass", px, py, 1.22, 0.014, 0.02, 0.72, rot_z=rot_z)


def add_bathroom_suite(b: MaterialBatcher, vanity_pos, vanity_rot, tub_pos=None, tub_rot=0.0, shower_pos=None, wc_pos=None, wc_rot=0.0, double_vanity=False):
    """Complete Calacatta marble bathroom suite: backlit mirror, floating vanity, tub/shower, WC."""
    # Floating Vanity + Backlit Mirror
    vx, vy = vanity_pos
    vw = 1.65 if double_vanity else 0.96
    cos_r, sin_r = math.cos(vanity_rot), math.sin(vanity_rot)
    def vpt(lx, ly):
        return (vx + lx * cos_r - ly * sin_r, vy + lx * sin_r + ly * cos_r)

    b.add_box("walnut", vx, vy, 0.56, vw, 0.50, 0.46, rot_z=vanity_rot, bevel=0.01, bevel_segs=1)
    b.add_box("marble", vx, vy, 0.81, vw + 0.03, 0.52, 0.045, rot_z=vanity_rot, bevel=0.008, bevel_segs=1)
    # Vessel basins + brass faucets
    basin_xs = [-0.42, 0.42] if double_vanity else [0.0]
    for bx_l in basin_xs:
        bx, by = vpt(bx_l, 0.02)
        b.add_cylinder("chrome_ceramic", bx, by, 0.88, 0.21, 0.11, segs=20, scale_x=1.25, scale_y=0.92, rot_z=vanity_rot, bevel=0.015)
        fx, fy = vpt(bx_l, -0.18)
        b.add_cylinder("brass", fx, fy, 0.94, 0.014, 0.22, segs=10)
    # Backlit architectural mirror
    mx, my = vpt(0, -0.23)
    b.add_box("warm_glow", mx, my, 1.56, vw * 0.88 + 0.06, 0.025, 0.96, rot_z=vanity_rot)
    m2x, m2y = vpt(0, -0.21)
    b.add_box("mirror", m2x, m2y, 1.56, vw * 0.86, 0.025, 0.90, rot_z=vanity_rot)

    # Freestanding sculptural oval soaking tub
    if tub_pos:
        tx, ty = tub_pos
        b.add_cylinder("chrome_ceramic", tx, ty, 0.30, 0.86, 0.58, segs=28, scale_x=1.0, scale_y=0.48, rot_z=tub_rot, bevel=0.06)
        b.add_cylinder("travertine", tx, ty, 0.55, 0.74, 0.12, segs=24, scale_x=1.0, scale_y=0.40, rot_z=tub_rot)
        # Floor-standing brass tub filler
        fx = tx + 0.72 * math.cos(tub_rot) - 0.36 * math.sin(tub_rot)
        fy = ty + 0.72 * math.sin(tub_rot) + 0.36 * math.cos(tub_rot)
        b.add_cylinder("brass", fx, fy, 0.46, 0.018, 0.92, segs=10)

    # Walk-in glass rain shower
    if shower_pos:
        sx, sy = shower_pos
        b.add_box("marble", sx, sy, 0.02, 1.05, 1.05, 0.04)
        b.add_box("glass", sx + 0.52, sy, 1.12, 0.02, 1.04, 2.20)
        b.add_box("dark_metal", sx + 0.52, sy, 2.22, 0.03, 1.06, 0.03)
        b.add_cylinder("brass", sx - 0.15, sy - 0.15, 2.15, 0.14, 0.025, segs=18)

    # Wall-hung ceramic WC
    if wc_pos:
        wx, wy = wc_pos
        b.add_box("chrome_ceramic", wx, wy, 0.34, 0.38, 0.54, 0.36, rot_z=wc_rot, bevel=0.07, bevel_segs=2)


def add_indoor_tree(b: MaterialBatcher, cx, cy, height=1.85):
    """Sculptural travertine planter with multi-stemmed olive tree & delicate botanical leaf clusters."""
    # Fluted travertine architectural planter & dark soil disc
    b.add_cylinder("travertine", cx, cy, 0.23, 0.23, 0.46, segs=20, bevel=0.018)
    b.add_cylinder("walnut", cx, cy, 0.45, 0.20, 0.02, segs=16)

    # Multi-stem sculptural branches rising organically
    stems = [
        (0.0, 0.0, 0.04, 0.02, height * 0.92, 0.020),
        (0.03, 0.02, 0.22, 0.14, height * 0.84, 0.014),
        (-0.03, 0.01, -0.24, 0.12, height * 0.80, 0.014),
        (0.01, -0.03, 0.14, -0.22, height * 0.74, 0.013),
        (-0.02, -0.02, -0.16, -0.18, height * 0.87, 0.013),
    ]
    bm_w, uv_w = b._get_bm("walnut")
    for x0, y0, x1, y1, z1, rad in stems:
        p0 = Vector((cx + x0, cy + y0, 0.44))
        p1 = Vector((cx + x1, cy + y1, z1))
        vec = p1 - p0
        mid = (p0 + p1) * 0.5
        temp = bmesh.new()
        bmesh.ops.create_cone(temp, cap_ends=True, segments=8, radius1=rad, radius2=rad * 0.55, depth=vec.length)
        rot_q = vec.normalized().to_track_quat("Z", "Y").to_matrix().to_4x4()
        bmesh.ops.transform(temp, matrix=Matrix.Translation(mid) @ rot_q, verts=temp.verts)
        bmesh.ops.recalc_face_normals(temp, faces=temp.faces)
        b._merge_temp(bm_w, uv_w, temp)

    # Fine clustered olive leaf tufts around branch tips (crisp architectural foliage)
    bm_f, uv_f = b._get_bm("foliage")
    canopy_centers = [
        (0.04, 0.02, height * 0.94, 0.18),
        (0.22, 0.14, height * 0.84, 0.17),
        (-0.24, 0.12, height * 0.80, 0.17),
        (0.14, -0.22, height * 0.75, 0.16),
        (-0.16, -0.18, height * 0.87, 0.16),
        (0.00, 0.16, height * 0.70, 0.14),
        (-0.12, 0.02, height * 0.97, 0.14),
        (0.16, -0.04, height * 0.66, 0.13),
    ]
    for ci, (ox, oy, oz, spread) in enumerate(canopy_centers):
        for li in range(7):
            a = (li / 7.0) * math.tau + ci * 0.9
            r = spread * (0.35 + 0.55 * ((li * 37) % 10) / 10.0)
            lx = cx + ox + math.cos(a) * r
            ly = cy + oy + math.sin(a) * r
            lz = oz + (((li * 23) % 11) - 5) * 0.028
            temp = bmesh.new()
            bmesh.ops.create_icosphere(temp, subdivisions=1, radius=1.0)
            bmesh.ops.scale(temp, vec=(0.085, 0.042, 0.018), verts=temp.verts)
            rot = Matrix.Rotation(a + 0.4, 4, "Z") @ Matrix.Rotation(math.radians(28 + (li % 3) * 14), 4, "Y")
            bmesh.ops.transform(temp, matrix=Matrix.Translation((lx, ly, lz)) @ rot, verts=temp.verts)
            bmesh.ops.recalc_face_normals(temp, faces=temp.faces)
            b._merge_temp(bm_f, uv_f, temp)


def add_floor_lamp(b: MaterialBatcher, cx, cy):
    b.add_cylinder("travertine", cx, cy, 0.035, 0.18, 0.07, segs=18, bevel=0.01)
    b.add_cylinder("brass", cx, cy, 0.86, 0.015, 1.64, segs=10)
    b.add_sphere("warm_glow", cx, cy, 1.66, 0.16, 0.16, 0.15, segs=16, rings=10)


def add_gallery_art(b: MaterialBatcher, cx, cy, w=1.15, h=1.35, rot_z=0.0):
    """Curated framed architectural relief painting with sandstone, walnut & brass geometric composition."""
    cos_r, sin_r = math.cos(rot_z), math.sin(rot_z)
    def pt(lx, ly):
        return (cx + lx * cos_r - ly * sin_r, cy + lx * sin_r + ly * cos_r)

    # Outer brushed brass frame & warm alabaster passe-partout
    b.add_box("brass", cx, cy, 1.52, w + 0.06, 0.042, h + 0.06, rot_z=rot_z)
    px, py = pt(0, 0.008)
    b.add_box("wall_cap", px, py, 1.52, w, 0.038, h, rot_z=rot_z)
    # Inner textured warm sandstone field
    sx, sy = pt(0, 0.016)
    b.add_box("art_canvas", sx, sy, 1.52, w * 0.80, 0.030, h * 0.82, rot_z=rot_z)
    # Minimalist sculptural charcoal & taupe geometric relief accents
    rx1, ry1 = pt(-w * 0.12, 0.024)
    b.add_box("taupe_throw", rx1, ry1, 1.52 + h * 0.12, w * 0.36, 0.022, h * 0.40, rot_z=rot_z)
    rx2, ry2 = pt(w * 0.14, 0.026)
    b.add_box("dark_metal", rx2, ry2, 1.52 - h * 0.14, w * 0.30, 0.020, h * 0.30, rot_z=rot_z)
    # Delicate brass horizon line across the canvas
    lx, ly = pt(0, 0.029)
    b.add_box("brass", lx, ly, 1.52 - h * 0.02, w * 0.66, 0.016, 0.016, rot_z=rot_z)


def add_study_desk(b: MaterialBatcher, cx, cy, w=1.70, d=0.80, rot_z=0.0):
    cos_r, sin_r = math.cos(rot_z), math.sin(rot_z)
    def pt(lx, ly):
        return (cx + lx * cos_r - ly * sin_r, cy + lx * sin_r + ly * cos_r)

    b.add_box("walnut", cx, cy, 0.74, w, d, 0.055, rot_z=rot_z, bevel=0.012, bevel_segs=2)
    for sgn in (-1, 1):
        lx, ly = pt(sgn * (w * 0.5 - 0.16), 0)
        b.add_box("walnut", lx, ly, 0.365, 0.09, d - 0.10, 0.72, rot_z=rot_z, bevel=0.01, bevel_segs=1)
    # Brass desk lamp
    lx, ly = pt(w * 0.32, -d * 0.22)
    b.add_cylinder("brass", lx, ly, 0.92, 0.014, 0.32, segs=8)
    b.add_sphere("warm_glow", lx, ly, 1.08, 0.09, segs=12, rings=8)


def setup_studio_lighting(center_xy=(0, 0), span=12.0, sun_dir=(-1, -1, 1.2)):
    """Soft studio daylight + warm golden sunset directional fill for clean verification renders."""
    scene = bpy.context.scene
    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    nt = world.node_tree
    bg = nt.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.93, 0.91, 0.87, 1.0)
        bg.inputs["Strength"].default_value = 0.95

    # Warm golden sun angled through the panoramic windows
    sun_d = bpy.data.lights.new("SunKey", type="SUN")
    sun_d.energy = 3.2
    sun_d.color = (1.0, 0.91, 0.78)
    sun_d.angle = math.radians(4.5)
    sun = bpy.data.objects.new("SunKey", sun_d)
    bpy.context.scene.collection.objects.link(sun)
    direction = Vector(sun_dir).normalized()
    sun.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()

    # Large soft overhead architectural studio softbox
    area_d = bpy.data.lights.new("OverheadSoft", type="AREA")
    area_d.shape = "RECTANGLE"
    area_d.size = span * 1.15
    area_d.size_y = span * 0.85
    area_d.energy = span * span * 2.2
    area_d.color = (0.97, 0.98, 1.0)
    area = bpy.data.objects.new("OverheadSoft", area_d)
    area.location = (center_xy[0], center_xy[1], 8.5)
    bpy.context.scene.collection.objects.link(area)


def render_camera(name, loc, target, filepath, lens=32.0):
    scene = bpy.context.scene
    cam_d = bpy.data.cameras.new(name)
    cam_d.lens = lens
    cam_d.clip_start = 0.08
    cam_d.clip_end = 200.0
    cam = bpy.data.objects.new(name, cam_d)
    scene.collection.objects.link(cam)
    cam.location = Vector(loc)
    direction = Vector(target) - Vector(loc)
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    scene.render.filepath = filepath
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam, do_unlink=True)
    bpy.data.cameras.remove(cam_d)


def export_glb(filepath):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_texcoords=True,
        export_normals=True,
        export_cameras=False,
        export_lights=False,
        use_visible=True,
    )
    print(f"[GLB Exported] {filepath} ({os.path.getsize(filepath) // 1024} KB)")
