"""
ALTUM PARK — Architectural 3-Tower Model ('tower-anatomy.glb') for Screen 4.
Builds the authentic Capital Towers / Altum Park 3-tower ensemble (Park, River, City)
on a shared 4-level stone-and-glass stylobate podium with distinct named groups:
  - podium       (Levels 01-04 + park terrace)
  - park_tower   (70 floors, faceted chevron west + gently curved east profile)
  - river_tower  (67 floors, chevron profile)
  - city_tower   (65 floors, faceted profile)
  - crown        (Upper residences 65-70 & illuminated architectural crowns)
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import arch_kit as kit

OUT_DIR = r"c:\Помощь\altum-park\raw-assets\models"
PREVIEW_DIR = r"c:\Помощь\altum-park\raw-assets\renders"
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(PREVIEW_DIR, exist_ok=True)


def make_tower_mats():
    return {
        "podium_stone": kit.make_pbr_material("T_PodiumStone", (0.20, 0.21, 0.23, 1.0), roughness=0.62, metallic=0.08),
        "podium_glass": kit.make_pbr_material("T_PodiumGlass", (0.14, 0.19, 0.24, 1.0), roughness=0.14, metallic=0.35),
        "platinum_fin": kit.make_pbr_material("T_PlatinumFin", (0.76, 0.74, 0.70, 1.0), roughness=0.32, metallic=0.72),
        "tower_glass": kit.make_pbr_material("T_TowerGlass", (0.11, 0.16, 0.21, 1.0), roughness=0.12, metallic=0.45),
        "brass_accent": kit.make_pbr_material("T_CrownBrass", (0.82, 0.67, 0.44, 1.0), roughness=0.28, metallic=0.88),
        "warm_window": kit.make_pbr_material(
            "T_WarmLitGlass",
            (0.95, 0.80, 0.56, 1.0),
            roughness=0.20,
            emission_color=(1.0, 0.82, 0.55, 1.0),
            emission_strength=1.8,
        ),
        "park_base": kit.make_pbr_material("T_SiteBase", (0.09, 0.10, 0.11, 1.0), roughness=0.85),
    }


def add_faceted_tower(batcher, cx, cy, z_base, z_top, w, d, rot_z=0.0, is_crown=False, n_floors=60):
    """Builds a slender platinum-fin & glass skyscraper volume matching Capital Towers footprint."""
    cos_r, sin_r = math.cos(rot_z), math.sin(rot_z)
    def xf(lx, ly):
        return (cx + lx * cos_r - ly * sin_r, cy + lx * sin_r + ly * cos_r)

    # Authentic Capital Towers chamfered / chevron footprint polygon (CCW)
    hw, hd = w * 0.5, d * 0.5
    poly = [
        xf(-hw, -hd),
        xf(hw * 0.94, -hd),
        xf(hw, 0.0),
        xf(hw * 0.94, hd),
        xf(-hw, hd),
        xf(-hw * 0.88, 0.0),
    ]
    # Glass core volume
    batcher.add_prism("tower_glass", poly, z_base, z_top)

    # Floor slab bands (subtle horizontal platinum spandrels)
    step = (z_top - z_base) / max(2, n_floors // 4)
    z = z_base + step
    while z < z_top - 0.08:
        batcher.add_prism("platinum_fin", [xf(x * 1.018, y * 1.018) for (x, y) in [
            (-hw, -hd), (hw * 0.94, -hd), (hw, 0.0), (hw * 0.94, hd), (-hw, hd), (-hw * 0.88, 0.0)
        ]], z - 0.035, z + 0.035)
        z += step

    # Vertical platinum architectural fins along North & South long facades
    n_fins = 11
    fin_mat = "brass_accent" if is_crown else "platinum_fin"
    for side in (-1, 1):
        for i in range(n_fins):
            u = -0.92 + (i / (n_fins - 1)) * 1.84
            lx = u * hw
            ly = side * (hd + 0.04)
            fx, fy = xf(lx, ly)
            batcher.add_box(fin_mat, fx, fy, (z_base + z_top) * 0.5, 0.055, 0.11, z_top - z_base + (0.28 if is_crown else 0.0), rot_z=rot_z)

    # Side chevron fins
    for i in range(5):
        v = -0.82 + (i / 4.0) * 1.64
        ly = v * hd
        fx_r, fy_r = xf(hw * (1.0 - 0.06 * abs(v)) + 0.04, ly)
        batcher.add_box(fin_mat, fx_r, fy_r, (z_base + z_top) * 0.5, 0.10, 0.055, z_top - z_base, rot_z=rot_z)
        fx_l, fy_l = xf(-hw * (0.88 + 0.12 * abs(v)) - 0.04, ly)
        batcher.add_box(fin_mat, fx_l, fy_l, (z_base + z_top) * 0.5, 0.10, 0.055, z_top - z_base, rot_z=rot_z)

    # Crown cornice & warm penthouses glow
    if is_crown:
        batcher.add_prism("brass_accent", [xf(x * 1.03, y * 1.03) for (x, y) in [
            (-hw, -hd), (hw * 0.94, -hd), (hw, 0.0), (hw * 0.94, hd), (-hw, hd), (-hw * 0.88, 0.0)
        ]], z_top - 0.12, z_top + 0.16)
        # Warm backlit sky-level band
        batcher.add_prism("warm_window", [xf(x * 1.01, y * 1.01) for (x, y) in [
            (-hw, -hd), (hw * 0.94, -hd), (hw, 0.0), (hw * 0.94, hd), (-hw, hd), (-hw * 0.88, 0.0)
        ]], z_top - 0.95, z_top - 0.35)


def build_tower_anatomy():
    kit.clean_scene()
    mats = make_tower_mats()

    # Scale: 1 unit = 10 meters (so 295m tower = 29.5 units -> let's use 1 unit = 20m -> ~14.75 units tall!)
    # That fits camera nicely around height 0..15 with base radius ~7.
    scene = bpy.context.scene
    root = bpy.data.objects.new("TowerEnsembleRoot", None)
    scene.collection.objects.link(root)

    def make_group(name):
        grp = bpy.data.objects.new(name, None)
        grp.parent = root
        scene.collection.objects.link(grp)
        b = kit.MaterialBatcher(mats)
        return grp, b

    def finalize_group(grp, b, prefix):
        objs = b.build_objects(scene.collection, prefix=prefix)
        for o in objs:
            o.parent = grp

    # 1. PODIUM (Levels 01-04 + site architectural plinth)
    podium_grp, pb = make_group("podium")
    # Dark architectural presentation base disc/plinth
    pb.add_cylinder("park_base", 0, 0, -0.25, 8.2, 0.50, segs=48, bevel=0.05)
    # 4-story shared stylobate podium spanning all 3 towers
    pb.add_box("podium_stone", 0.0, 0.0, 0.45, 11.4, 5.4, 0.90, bevel=0.06, bevel_segs=2)
    pb.add_box("podium_glass", 0.0, 0.0, 0.48, 11.52, 5.20, 0.52)
    # Brass entrance canopy along south park side
    pb.add_box("brass_accent", 0.0, -2.95, 0.56, 7.6, 0.65, 0.08, bevel=0.01, bevel_segs=1)
    # Subtle podium terrace rim
    pb.add_box("platinum_fin", 0.0, 0.0, 0.93, 11.55, 5.55, 0.07)
    finalize_group(podium_grp, pb, "podium")

    # Tower positions & heights (scale 1 unit = 20m => 295m = 14.75u, podium top = 0.96u)
    towers_spec = [
        ("park_tower",  -3.6, -0.35, 13.40, 14.75, 2.35, 1.35, math.radians(-6)),   # 70 fl / 295m
        ("river_tower",  0.1,  0.40, 12.60, 13.90, 2.45, 1.32, math.radians(4)),    # 67 fl / 278m
        ("city_tower",   3.7, -0.20, 12.00, 13.25, 2.25, 1.30, math.radians(10)),   # 65 fl / 265m
    ]

    crown_grp, cb = make_group("crown")

    for tname, tx, ty, z_mid_top, z_crown_top, tw, td, trot in towers_spec:
        tgrp, tb = make_group(tname)
        add_faceted_tower(tb, tx, ty, 0.95, z_mid_top, tw, td, rot_z=trot, is_crown=False, n_floors=58)
        # Scattered warm residential glowing strips for architectural life
        for fz in (3.4, 5.8, 8.2, 10.6):
            tb.add_box("warm_window", tx, ty, fz, tw * 0.92, td * 1.03, 0.14, rot_z=trot)
        finalize_group(tgrp, tb, tname)

        # Upper residences 65-70 + illuminated crown inside the `crown` group
        add_faceted_tower(cb, tx, ty, z_mid_top, z_crown_top, tw, td, rot_z=trot, is_crown=True, n_floors=8)

    finalize_group(crown_grp, cb, "crown")

    # Export GLB
    glb_path = os.path.join(OUT_DIR, "tower-anatomy.glb")
    kit.export_glb(glb_path)

    # Render Cycles preview for visual QA
    kit.setup_cycles_cuda(samples=36, width=1024, height=1024)
    world = bpy.data.worlds.new("DarkTowerWorld")
    scene.world = world
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.04, 0.045, 0.055, 1.0)
        bg.inputs["Strength"].default_value = 0.8

    sun_d = bpy.data.lights.new("RimSun", type="SUN")
    sun_d.energy = 3.8
    sun_d.color = (1.0, 0.87, 0.72)
    sun = bpy.data.objects.new("RimSun", sun_d)
    scene.collection.objects.link(sun)
    sun.rotation_euler = Vector((-1.0, 0.6, -0.7)).to_track_quat("-Z", "Y").to_euler()

    fill_d = bpy.data.lights.new("CoolFill", type="AREA")
    fill_d.size = 16.0
    fill_d.energy = 280.0
    fill_d.color = (0.65, 0.78, 1.0)
    fill = bpy.data.objects.new("CoolFill", fill_d)
    fill.location = (-12, -14, 12)
    fill.rotation_euler = (Vector((0, 0, 7)) - fill.location).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(fill)

    kit.render_camera(
        "TowerPreview",
        loc=(11.5, -18.5, 9.8),
        target=(0.0, 0.0, 6.8),
        filepath=os.path.join(PREVIEW_DIR, "tower-anatomy_preview.png"),
        lens=42.0,
    )


if __name__ == "__main__":
    build_tower_anatomy()
