"""
ALTUM PARK — 3 Real Flagship 3D Dollhouse Apartments Builder for Blender 5.3.
Builds apt-23.glb (Lot 21.07, 50.7 m2), apt-35.glb (Lot 32.01, 105.8 m2), and
apt-65.glb (Lot 63.03, 195.1 m2) strictly matching the real Capital Towers SVG
floorplans, renders 3 Cycles verification PNGs per apartment, and writes
public/data/tour-waypoints.json with exact synchronized 3D + 2D mini-plan coordinates.
"""
import json
import math
import os
import sys
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import arch_kit as kit

RAW_MODEL_DIR = r"c:\Помощь\altum-park\raw-assets\models"
RENDER_DIR = r"c:\Помощь\altum-park\raw-assets\renders"
WAYPOINTS_PATH = r"c:\Помощь\altum-park\public\data\tour-waypoints.json"
os.makedirs(RAW_MODEL_DIR, exist_ok=True)
os.makedirs(RENDER_DIR, exist_ok=True)
os.makedirs(os.path.dirname(WAYPOINTS_PATH), exist_ok=True)


def b2t(pt):
    """Converts Blender Z-up (x, y, z) to Three.js Y-up (x, z, -y) matching glTF export_yup=True."""
    return [round(pt[0], 3), round(pt[2], 3), round(-pt[1], 3)]


def norm_2d(x, y, bounds):
    """Maps Blender (x, y) into normalized [0..1] 2D mini-plan SVG coordinates (y inverted for top-down SVG)."""
    x0, x1, y0, y1 = bounds
    u = (x - x0) / (x1 - x0)
    v = 1.0 - (y - y0) / (y1 - y0)
    return [round(u, 4), round(v, 4)]


def serialize_waypoints(stops, bounds):
    out = []
    for s in stops:
        out.append({
            "id": s["id"],
            "nameRu": s["nameRu"],
            "nameEn": s["nameEn"],
            "materialsRu": s["materialsRu"],
            "materialsEn": s["materialsEn"],
            "area": s["area"],
            "pos": b2t(s["pos"]),
            "target": b2t(s["target"]),
            "mapPos": norm_2d(s["pos"][0], s["pos"][1], bounds),
            "mapTarget": norm_2d(s["target"][0], s["target"][1], bounds),
        })
    return out


# ==============================================================================
# APARTMENT 23 — LOT 21.07 (Park Tower · Floor 23 · 50.7 m2 · H = 2.85 m)
# ==============================================================================
def build_apt_23():
    kit.clean_scene()
    palette = kit.build_palette()
    b = kit.MaterialBatcher(palette)
    H = 2.85

    # Architectural plinth & slab (matches real L-contour of 21.07)
    outer_poly = [
        (-4.78, -2.53), (4.78, -2.53), (4.78, 5.03),
        (2.62, 5.03), (2.62, 2.53), (-4.78, 2.53),
    ]
    b.add_prism("plinth", outer_poly, -0.20, -0.01)

    # Oak herringbone floor in living, dining, bedroom, hallway
    oak_poly = [
        (-4.68, -2.44), (4.68, -2.44), (4.68, 2.44),
        (-4.68, 2.44),
    ]
    b.add_prism("oak_floor", oak_poly, -0.01, 0.002)

    # Calacatta marble floor in bathrooms & entry foyer (slightly proud by 2mm)
    b.add_box("marble", -0.35, 1.66, 0.004, 3.85, 1.56, 0.006)
    b.add_box("marble", 3.70, 3.66, 0.004, 1.94, 2.56, 0.006)

    # Exterior solid walls
    b.add_wall_segment(-4.70, -2.45, -4.70, 2.45, 0.22, H)
    b.add_wall_segment(-4.70, 2.45, 2.70, 2.45, 0.22, H)
    b.add_wall_segment(2.70, 2.45, 2.70, 4.95, 0.20, H)
    b.add_wall_with_door(2.70, 4.95, 4.70, 4.95, 0.22, H, door_t=0.45, door_w=0.98)
    b.add_wall_segment(4.70, -2.45, 4.70, 4.95, 0.22, H)

    # Full south panoramic glass curtain wall overlooking Krasnaya Presnya Park
    b.add_curtain_wall(-4.65, -2.45, 4.65, -2.45, H, mullion_step=1.45, include_curtains=True)

    # Structural monolithic pylon (exact blueprint placement between bedroom & lounge)
    b.add_wall_segment(-1.55, -2.42, -1.55, -1.20, 0.36, H)

    # Interior partitions matching park_23_21-07_plan.svg
    # Walk-in closet shaft & sliding partition
    b.add_box("wall_plaster", -2.55, 1.65, H * 0.495, 0.62, 1.54, H - 0.025)
    b.add_box("wall_cap", -2.55, 1.65, H - 0.012, 0.624, 1.544, 0.026)
    b.add_wall_segment(-4.60, 0.88, -3.55, 0.88, 0.10, H)

    # Main bathroom & Guest WC walls
    b.add_wall_with_door(-2.22, 0.88, -0.15, 0.88, 0.11, H, door_t=0.25, door_w=0.78)
    b.add_wall_segment(-0.15, 0.88, -0.15, 2.42, 0.12, H, mat="marble")
    b.add_wall_segment(-0.15, 0.88, 1.55, 0.88, 0.11, H)
    b.add_wall_with_door(1.55, 0.88, 1.55, 2.42, 0.12, H, door_t=0.32, door_w=0.78)

    # Center Lounge walls
    b.add_wall_with_door(-1.45, 0.08, 1.55, 0.08, 0.11, H, door_t=0.72, door_w=0.84)
    b.add_wall_segment(1.55, -2.42, 1.55, 0.08, 0.12, H)
    b.add_wall_segment(-1.52, -1.20, -1.52, 0.08, 0.12, H)

    # ---- FURNITURE (STRICTLY FROM 21.07 PLAN) ----
    # 1. Kitchen & Dining (Right bay X: +1.6..+4.6, Y: -2.3..+2.3)
    kit.add_kitchen_line(b, 4.56, -0.55, length=3.20, rot_z=math.pi * 0.5)
    kit.add_dining_set(b, 2.85, -0.78, w=1.75, d=0.98, oval=True, seats=6, rot_z=math.pi * 0.5)
    kit.add_indoor_tree(b, 2.02, -1.98, height=1.75)
    kit.add_gallery_art(b, 1.63, -0.85, w=1.10, h=1.28, rot_z=-math.pi * 0.5)

    # 2. Entry Foyer (Top-right X: +2.7..+4.6, Y: +2.4..+4.8)
    kit.add_wardrobe(b, 2.30, 2.08, w=1.25, d=0.55, h=2.55, rot_z=0.0)
    kit.add_gallery_art(b, 2.83, 3.65, w=0.95, h=1.25, rot_z=-math.pi * 0.5)
    kit.add_floor_lamp(b, 4.28, 2.38)

    # 3. Living Lounge / Media Salon (Center bay X: -1.4..+1.5, Y: -2.3..+0.0)
    kit.add_rug(b, 0.05, -1.18, w=2.35, d=1.85)
    kit.add_sofa(b, -0.35, -1.25, length=1.95, depth=0.92, rot_z=-math.pi * 0.5)
    kit.add_coffee_table(b, 0.45, -1.25, w=0.82, d=0.56, oval=True, rot_z=math.pi * 0.5)
    kit.add_media_wall(b, 1.46, -1.22, w=1.85, rot_z=math.pi * 0.5)
    kit.add_floor_lamp(b, -0.95, -2.02)

    # 4. Master Bedroom (Left bay X: -4.6..-1.6, Y: -2.3..+0.8)
    kit.add_rug(b, -3.25, -0.95, w=2.55, d=2.35)
    kit.add_bed(b, -3.45, -0.98, w=1.75, l=2.05, rot_z=-math.pi * 0.5)
    kit.add_wardrobe(b, -4.28, 1.65, w=1.45, d=0.58, h=2.55, rot_z=-math.pi * 0.5)
    kit.add_wardrobe(b, -1.85, -0.58, w=1.18, d=0.45, h=2.40, rot_z=math.pi * 0.5)
    kit.add_indoor_tree(b, -2.55, -2.05, height=1.55)

    # 5. Main Bathroom (X: -2.2..-0.15, Y: +0.9..+2.4)
    kit.add_bathroom_suite(
        b,
        vanity_pos=(-1.82, 2.06), vanity_rot=0.0,
        tub_pos=(-0.62, 1.65), tub_rot=math.pi * 0.5,
        wc_pos=(-1.22, 2.08), wc_rot=0.0,
    )
    # Guest Powder Room (X: -0.15..+1.55, Y: +0.9..+2.4)
    kit.add_bathroom_suite(
        b,
        vanity_pos=(0.24, 1.56), vanity_rot=-math.pi * 0.5,
        wc_pos=(0.72, 2.08), wc_rot=0.0,
    )

    objs = b.build_objects(bpy.context.scene.collection, prefix="Apt23")
    glb_path = os.path.join(RAW_MODEL_DIR, "apt-23.glb")
    kit.export_glb(glb_path)

    # Cycles verification renders
    if "--fast" not in sys.argv:
        kit.setup_cycles_cuda(samples=24, width=1280, height=800)
        kit.setup_studio_lighting(center_xy=(0.0, 0.5), span=11.0, sun_dir=(0.6, -1.2, 1.1))
        kit.render_camera("Apt23_Iso", loc=(8.6, -9.8, 9.2), target=(0.0, 0.4, 0.6), filepath=os.path.join(RENDER_DIR, "apt-23_iso.png"), lens=36.0)
        kit.render_camera("Apt23_Living", loc=(3.2, 2.0, 1.55), target=(2.4, -2.4, 1.25), filepath=os.path.join(RENDER_DIR, "apt-23_living.png"), lens=24.0)
        kit.render_camera("Apt23_Bedroom", loc=(-2.05, -1.75, 1.48), target=(-4.15, -0.75, 1.05), filepath=os.path.join(RENDER_DIR, "apt-23_detail.png"), lens=24.0)

    bounds = (-4.8, 4.8, -2.6, 5.1)
    stops = [
        {
            "id": "dining",
            "nameRu": "Кухня и столовая",
            "nameEn": "Kitchen & Dining",
            "materialsRu": "Орех, мрамор Calacatta, дуб «ёлочка»",
            "materialsEn": "Walnut veneer, Calacatta marble, oak herringbone",
            "area": 15.8,
            "pos": (3.25, 1.65, 1.55),
            "target": (2.95, -2.20, 1.15),
        },
        {
            "id": "window",
            "nameRu": "Панорамное окно на парк",
            "nameEn": "Panoramic Park Window",
            "materialsRu": "Тройной стеклопакет, вид на 23 этаже",
            "materialsEn": "Triple-glazed curtain wall, 23rd-floor park view",
            "area": 15.8,
            "pos": (2.35, -0.85, 1.55),
            "target": (1.60, -4.80, 1.35),
        },
        {
            "id": "lounge",
            "nameRu": "Гостиная-лаунж",
            "nameEn": "Media Lounge",
            "materialsRu": "Букле, травертин, шпон ореха",
            "materialsEn": "Ivory boucle, warm travertine, walnut millwork",
            "area": 9.4,
            "pos": (-0.65, -2.05, 1.50),
            "target": (1.35, -1.15, 1.18),
        },
        {
            "id": "foyer",
            "nameRu": "Прихожая и гардероб",
            "nameEn": "Foyer & Wardrobe",
            "materialsRu": "Крупноформатный мрамор, встроенный орех",
            "materialsEn": "Large-format marble, bespoke walnut joinery",
            "area": 6.8,
            "pos": (3.70, 4.15, 1.55),
            "target": (2.95, 0.20, 1.25),
        },
        {
            "id": "bedroom",
            "nameRu": "Мастер-спальня",
            "nameEn": "Master Bedroom",
            "materialsRu": "Реечный орех, натуральный лён, тёплый свет",
            "materialsEn": "Fluted walnut, natural linen, warm globe lamps",
            "area": 11.9,
            "pos": (-1.95, -1.85, 1.50),
            "target": (-4.00, -0.85, 1.05),
        },
        {
            "id": "bath",
            "nameRu": "Ванная комната",
            "nameEn": "Main Bathroom",
            "materialsRu": "Мрамор Calacatta, латунь, зеркало с подсветкой",
            "materialsEn": "Calacatta marble, brushed brass, backlit mirror",
            "area": 4.4,
            "pos": (-1.55, 0.48, 1.52),
            "target": (-0.95, 1.85, 1.05),
        },
    ]

    # Normalized 2D mini-plan wall lines for crisp synchronized HUD map
    walls_2d = [
        [norm_2d(-4.7, -2.45, bounds), norm_2d(-4.7, 2.45, bounds)],
        [norm_2d(-4.7, 2.45, bounds), norm_2d(2.7, 2.45, bounds)],
        [norm_2d(2.7, 2.45, bounds), norm_2d(2.7, 4.95, bounds)],
        [norm_2d(2.7, 4.95, bounds), norm_2d(4.7, 4.95, bounds)],
        [norm_2d(4.7, 4.95, bounds), norm_2d(4.7, -2.45, bounds)],
        [norm_2d(-4.7, 0.88, bounds), norm_2d(1.55, 0.88, bounds)],
        [norm_2d(1.55, -2.45, bounds), norm_2d(1.55, 2.45, bounds)],
        [norm_2d(-1.52, -2.45, bounds), norm_2d(-1.52, 0.08, bounds)],
        [norm_2d(-1.52, 0.08, bounds), norm_2d(1.55, 0.08, bounds)],
        [norm_2d(-0.15, 0.88, bounds), norm_2d(-0.15, 2.45, bounds)],
    ]
    glass_2d = [
        [norm_2d(-4.7, -2.45, bounds), norm_2d(4.7, -2.45, bounds)],
    ]

    return {
        "id": "apt-23",
        "lot": "21.07",
        "floor": 23,
        "panoramaRotationY": 0.0,
        "dollhousePos": b2t((8.4, -9.6, 9.0)),
        "dollhouseTarget": b2t((0.0, 0.4, 0.5)),
        "aspect": round((bounds[1] - bounds[0]) / (bounds[3] - bounds[2]), 3),
        "walls2d": walls_2d,
        "glass2d": glass_2d,
        "stops": serialize_waypoints(stops, bounds),
    }


# ==============================================================================
# APARTMENT 35 — LOT 32.01 (River Tower · Floor 35 · 105.8 m2 · H = 2.95 m)
# ==============================================================================
def build_apt_35():
    kit.clean_scene()
    palette = kit.build_palette()
    b = kit.MaterialBatcher(palette)
    H = 2.95

    # Exact footprint matching river_35_32-01_plan.svg
    outer_poly = [
        (-7.08, -0.68), (-5.28, -0.68), (-5.28, -5.08), (0.38, -5.08),
        (0.38, -2.48), (7.08, -2.48), (7.08, 4.28), (-7.08, 4.28),
    ]
    b.add_prism("plinth", outer_poly, -0.22, -0.01)

    # Single continuous non-overlapping oak herringbone floor polygon (zero floor Z-fighting!)
    oak_poly = [
        (-7.00, -0.60), (-5.20, -0.60), (-5.20, -5.00), (0.30, -5.00),
        (0.30, -2.40), (7.00, -2.40), (7.00, 4.20), (-7.00, 4.20),
    ]
    b.add_prism("oak_floor", oak_poly, -0.01, 0.002)

    # Calacatta marble floor in foyer & 3 bathrooms
    b.add_box("marble", -2.40, -3.20, 0.004, 1.85, 3.60, 0.006)  # Foyer
    b.add_box("marble", -4.25, -1.65, 0.004, 1.85, 2.05, 0.006)  # Master Bath
    b.add_box("marble", -0.60, -2.90, 0.004, 1.75, 2.90, 0.006)  # Guest Bath
    b.add_box("marble", 5.45, -1.50, 0.004, 2.95, 1.80, 0.006)   # Suite 2 Bath

    # Exterior solid walls
    b.add_wall_segment(-7.0, -0.60, -7.0, 4.20, 0.24, H)
    b.add_wall_segment(-7.0, -0.60, -5.20, -0.60, 0.24, H)
    b.add_wall_segment(-5.20, -0.60, -5.20, -5.00, 0.24, H)
    b.add_wall_with_door(-5.20, -5.00, 0.30, -5.00, 0.24, H, door_t=0.52, door_w=1.02)
    b.add_wall_segment(0.30, -5.00, 0.30, -2.40, 0.24, H)
    b.add_wall_segment(0.30, -2.40, 7.00, -2.40, 0.24, H)
    b.add_wall_segment(7.00, -2.40, 7.00, 4.20, 0.24, H)

    # FULL 14.0m Panoramic Glass Curtain Wall on North (+Y) overlooking Moskva River & Center!
    b.add_curtain_wall(-6.95, 4.20, 6.95, 4.20, H, mullion_step=1.45, include_curtains=True)

    # Structural monolithic pylons (exact river_35_32-01 locations)
    b.add_wall_segment(-3.30, 2.95, -3.30, 4.18, 0.42, H)
    b.add_wall_segment(3.30, 2.95, 3.30, 4.18, 0.42, H)

    # Interior partitions
    # Master Suite east wall (with entry door) & south wall to Master Bath
    b.add_wall_segment(-3.30, 0.35, -3.30, 2.95, 0.14, H)
    b.add_wall_with_door(-5.20, -0.60, -3.30, -0.60, 0.12, H, door_t=0.55, door_w=0.82)
    b.add_wall_segment(-3.30, -2.75, -3.30, -0.60, 0.14, H)
    b.add_wall_segment(-5.20, -2.75, -3.30, -2.75, 0.12, H)
    b.add_wall_with_door(-3.30, -5.00, -3.30, -2.75, 0.12, H, door_t=0.55, door_w=0.84)  # Dressing door

    # Guest bath & Kitchen backdrop wall
    b.add_wall_with_door(-1.50, -4.40, -1.50, -1.40, 0.12, H, door_t=0.55, door_w=0.82)
    b.add_wall_segment(-1.50, -1.40, 3.30, -1.40, 0.16, H)

    # Second Suite west wall & south bathroom partitions
    b.add_wall_segment(3.30, 0.45, 3.30, 2.95, 0.14, H)
    b.add_wall_with_door(3.30, -0.60, 4.75, -0.60, 0.12, H, door_t=0.55, door_w=0.82)
    b.add_wall_segment(4.75, -0.60, 7.00, -0.60, 0.12, H)
    b.add_wall_with_door(4.75, -2.40, 4.75, -0.60, 0.12, H, door_t=0.60, door_w=0.80)

    # ---- FURNITURE (STRICTLY FROM 32.01 PLAN) ----
    # 1. Grand Central Panoramic Living, Dining & Kitchen (X: -3.2..+3.2, Y: -1.3..+4.1)
    kit.add_rug(b, -1.45, 2.10, w=3.20, d=2.90)
    kit.add_sofa(b, -0.42, 2.15, length=2.65, depth=0.98, rot_z=math.pi * 0.5)
    kit.add_coffee_table(b, -1.68, 2.15, w=1.22, d=0.72, oval=True, rot_z=math.pi * 0.5)
    kit.add_armchair(b, -2.28, 0.72, rot_z=-0.55)
    kit.add_media_wall(b, -3.18, 2.05, w=2.35, rot_z=-math.pi * 0.5)
    kit.add_floor_lamp(b, -0.45, 3.68)
    kit.add_indoor_tree(b, -2.85, 3.68, height=1.95)

    # Dining zone beside panoramic glass
    kit.add_dining_set(b, 1.85, 2.15, w=2.10, d=1.05, oval=False, seats=6, rot_z=math.pi * 0.5)
    kit.add_gallery_art(b, 3.20, 1.75, w=1.25, h=1.40, rot_z=math.pi * 0.5)

    # Architectural Linear Kitchen along Y = -1.32 facing the river view
    kit.add_kitchen_line(b, 0.85, -1.30, length=4.15, rot_z=0.0)

    # 2. Left Master Suite (X: -6.9..-3.4, Y: -0.5..+4.1)
    kit.add_rug(b, -5.45, 2.05, w=2.85, d=2.85)
    kit.add_bed(b, -5.75, 2.05, w=1.95, l=2.15, rot_z=-math.pi * 0.5)
    kit.add_media_wall(b, -3.44, 1.85, w=1.90, rot_z=math.pi * 0.5)
    kit.add_indoor_tree(b, -3.85, 3.68, height=1.70)
    kit.add_bathroom_suite(
        b,
        vanity_pos=(-4.78, -2.30), vanity_rot=math.pi,
        shower_pos=(-3.88, -2.12),
        wc_pos=(-3.76, -1.05), wc_rot=math.pi * 0.5,
    )

    # 3. Right Bedroom / Study Suite (X: +3.4..+6.9, Y: -0.5..+4.1)
    kit.add_rug(b, 5.40, 2.05, w=2.80, d=2.70)
    kit.add_bed(b, 5.75, 2.05, w=1.80, l=2.10, rot_z=math.pi * 0.5)
    kit.add_wardrobe(b, 3.66, 1.55, w=2.10, d=0.56, h=2.60, rot_z=-math.pi * 0.5)
    kit.add_floor_lamp(b, 4.10, 3.65)
    kit.add_bathroom_suite(
        b,
        vanity_pos=(6.55, -1.18), vanity_rot=math.pi * 0.5,
        shower_pos=(6.25, -1.88),
        wc_pos=(5.25, -1.92), wc_rot=math.pi,
    )

    # 4. Entry Foyer, Dressing Closet & Guest Bathroom
    kit.add_wardrobe(b, -4.65, -3.85, w=1.85, d=0.58, h=2.60, rot_z=-math.pi * 0.5)
    kit.add_wardrobe(b, -1.82, -3.65, w=1.55, d=0.48, h=2.55, rot_z=math.pi * 0.5)
    kit.add_bathroom_suite(
        b,
        vanity_pos=(-0.18, -2.85), vanity_rot=math.pi * 0.5,
        shower_pos=(-0.85, -1.95),
        wc_pos=(-0.65, -3.85), wc_rot=math.pi,
    )

    b.build_objects(bpy.context.scene.collection, prefix="Apt35")
    glb_path = os.path.join(RAW_MODEL_DIR, "apt-35.glb")
    kit.export_glb(glb_path)

    # Cycles verification renders (looking from panoramic glass +Y side!)
    kit.setup_cycles_cuda(samples=16 if "--fast" in sys.argv else 24, width=1280, height=800)
    kit.setup_studio_lighting(center_xy=(0.0, 0.2), span=16.0, sun_dir=(-0.7, 1.2, 1.1))
    kit.render_camera("Apt35_Iso", loc=(10.5, 13.8, 12.6), target=(0.0, 0.2, 0.5), filepath=os.path.join(RENDER_DIR, "apt-35_iso.png"), lens=36.0)
    if "--fast" not in sys.argv:
        kit.render_camera("Apt35_Living", loc=(-1.2, -0.35, 1.55), target=(0.8, 4.4, 1.30), filepath=os.path.join(RENDER_DIR, "apt-35_living.png"), lens=24.0)
        kit.render_camera("Apt35_Master", loc=(-3.8, 0.2, 1.52), target=(-6.2, 2.5, 1.12), filepath=os.path.join(RENDER_DIR, "apt-35_detail.png"), lens=24.0)

    bounds = (-7.2, 7.2, -5.2, 4.4)
    stops = [
        {
            "id": "living",
            "nameRu": "Панорамная гостиная",
            "nameEn": "Panoramic Living Room",
            "materialsRu": "Дуб «ёлочка», букле, травертин, шпон ореха",
            "materialsEn": "Oak herringbone, boucle, travertine, walnut",
            "area": 39.2,
            "pos": (-1.35, -0.35, 1.58),
            "target": (-1.35, 3.80, 1.22),
        },
        {
            "id": "window",
            "nameRu": "Вид на Москву-реку",
            "nameEn": "Moskva River Panorama",
            "materialsRu": "14-метровая линия остекления, 35 этаж",
            "materialsEn": "14m floor-to-ceiling glazing, 35th-floor view",
            "area": 39.2,
            "pos": (0.25, 1.85, 1.58),
            "target": (0.45, 7.50, 1.45),
        },
        {
            "id": "dining",
            "nameRu": "Столовая и кухня",
            "nameEn": "Dining & Chef Kitchen",
            "materialsRu": "Мрамор Calacatta, матовый орех, латунь",
            "materialsEn": "Calacatta marble, matte walnut, brushed brass",
            "area": 39.2,
            "pos": (2.55, 3.35, 1.58),
            "target": (0.85, -0.95, 1.18),
        },
        {
            "id": "foyer",
            "nameRu": "Прихожая и гардеробная",
            "nameEn": "Foyer & Walk-in Closet",
            "materialsRu": "Мраморный пол, система хранения из ореха",
            "materialsEn": "Marble flooring, bespoke walnut wardrobe room",
            "area": 12.4,
            "pos": (-2.42, -4.15, 1.56),
            "target": (-1.20, 1.50, 1.35),
        },
        {
            "id": "guest",
            "nameRu": "Вторая спальня / кабинет",
            "nameEn": "Second Suite / Study",
            "materialsRu": "Светлый дуб, лён, приватный санузел",
            "materialsEn": "Warm oak, natural linen, private en-suite bath",
            "area": 17.8,
            "pos": (4.05, 0.35, 1.54),
            "target": (6.15, 2.75, 1.15),
        },
        {
            "id": "master",
            "nameRu": "Мастер-спальня",
            "nameEn": "Master Suite",
            "materialsRu": "Реечный орех, мягкий лён, вид на центр",
            "materialsEn": "Fluted walnut, soft linen, city-center river view",
            "area": 19.6,
            "pos": (-3.85, 0.25, 1.54),
            "target": (-6.05, 2.45, 1.12),
        },
        {
            "id": "bath",
            "nameRu": "Мастер-ванная",
            "nameEn": "Master Bathroom",
            "materialsRu": "Мрамор Calacatta, душ walk-in, подсветка зеркал",
            "materialsEn": "Calacatta marble, walk-in rain shower, backlit mirror",
            "area": 6.6,
            "pos": (-4.18, -0.35, 1.54),
            "target": (-4.38, -2.10, 1.12),
        },
    ]

    walls_2d = [
        [norm_2d(-7.0, -0.6, bounds), norm_2d(-7.0, 4.2, bounds)],
        [norm_2d(-7.0, -0.6, bounds), norm_2d(-5.2, -0.6, bounds)],
        [norm_2d(-5.2, -0.6, bounds), norm_2d(-5.2, -5.0, bounds)],
        [norm_2d(-5.2, -5.0, bounds), norm_2d(0.3, -5.0, bounds)],
        [norm_2d(0.3, -5.0, bounds), norm_2d(0.3, -2.4, bounds)],
        [norm_2d(0.3, -2.4, bounds), norm_2d(7.0, -2.4, bounds)],
        [norm_2d(7.0, -2.4, bounds), norm_2d(7.0, 4.2, bounds)],
        [norm_2d(-3.3, -5.0, bounds), norm_2d(-3.3, 4.2, bounds)],
        [norm_2d(3.3, -1.4, bounds), norm_2d(3.3, 4.2, bounds)],
        [norm_2d(-1.5, -1.4, bounds), norm_2d(3.3, -1.4, bounds)],
        [norm_2d(-1.5, -4.4, bounds), norm_2d(-1.5, -1.4, bounds)],
        [norm_2d(3.3, -0.6, bounds), norm_2d(7.0, -0.6, bounds)],
        [norm_2d(-5.2, -2.75, bounds), norm_2d(-3.3, -2.75, bounds)],
    ]
    glass_2d = [
        [norm_2d(-7.0, 4.2, bounds), norm_2d(7.0, 4.2, bounds)],
    ]

    return {
        "id": "apt-35",
        "lot": "32.01",
        "floor": 35,
        "panoramaRotationY": round(math.pi, 4),
        "dollhousePos": b2t((10.5, 13.8, 12.6)),
        "dollhouseTarget": b2t((0.0, 0.2, 0.5)),
        "aspect": round((bounds[1] - bounds[0]) / (bounds[3] - bounds[2]), 3),
        "walls2d": walls_2d,
        "glass2d": glass_2d,
        "stops": serialize_waypoints(stops, bounds),
    }


# ==============================================================================
# APARTMENT 65 — LOT 63.03 (Park Tower · Floor 65 · 195.1 m2 · H = 3.15 m)
# ==============================================================================
def build_apt_65():
    kit.clean_scene()
    palette = kit.build_palette()
    b = kit.MaterialBatcher(palette)
    H = 3.15

    # Authentic L-shaped 270-degree curved corner footprint matching park_65_63-03_plan.svg
    outer_poly = [
        (-9.88, -5.58), (9.22, -5.58), (9.74, -1.60), (9.80, 1.80), (9.35, 5.58),
        (1.72, 5.58), (1.72, 3.68), (-2.68, 3.68), (-2.68, 1.58), (-9.88, 1.58),
    ]
    b.add_prism("plinth", outer_poly, -0.24, -0.01)

    # Oak herringbone floor across main residence
    oak_poly = [
        (-9.80, -5.50), (9.16, -5.50), (9.68, -1.60), (9.72, 1.80), (9.28, 5.50),
        (1.80, 5.50), (1.80, 3.60), (-2.60, 3.60), (-2.60, 1.50), (-9.80, 1.50),
    ]
    b.add_prism("oak_floor", oak_poly, -0.01, 0.002)

    # Calacatta marble floor in Master Spa Bath, Guest Powder, Entry Foyer & Family Bath
    b.add_box("marble", 6.58, 4.55, 0.004, 5.45, 1.88, 0.006)    # Windowed Master Spa
    b.add_box("marble", -1.40, 2.05, 0.004, 2.20, 2.95, 0.006)   # Entrance Foyer
    b.add_box("marble", 1.10, 1.15, 0.004, 1.30, 1.85, 0.006)    # Guest Powder
    b.add_box("marble", -8.50, 0.35, 0.004, 2.45, 2.15, 0.006)   # Family Bath

    # Exterior solid walls (West, North core, Master north wall)
    b.add_wall_segment(-9.80, -5.50, -9.80, 1.50, 0.26, H)
    b.add_wall_segment(-9.80, 1.50, -2.60, 1.50, 0.26, H)
    b.add_wall_segment(-2.60, 1.50, -2.60, 3.60, 0.26, H)
    b.add_wall_with_door(-2.60, 3.60, 1.80, 3.60, 0.26, H, door_t=0.30, door_w=1.10)
    b.add_wall_segment(1.80, 3.60, 1.80, 5.50, 0.26, H)
    b.add_wall_segment(1.80, 5.50, 9.28, 5.50, 0.26, H)

    # TRUE 270-DEGREE FLOOR-TO-CEILING PANORAMIC GLASS FACADES:
    # 1. Full 19.0m South facade overlooking Krasnaya Presnya Park & Moskva River
    b.add_curtain_wall(-9.75, -5.50, 9.16, -5.50, H, mullion_step=1.55, include_curtains=True)
    # 2. Iconic gently curved 3-chord East facade overlooking Moscow-City skyscrapers at eye level!
    b.add_curtain_wall(9.16, -5.50, 9.68, -1.60, H, mullion_step=1.45, include_curtains=False)
    b.add_curtain_wall(9.68, -1.60, 9.72, 1.80, H, mullion_step=1.45, include_curtains=False)
    b.add_curtain_wall(9.72, 1.80, 9.28, 5.50, H, mullion_step=1.45, include_curtains=False)

    # Structural monolithic pylons (exact 63.03 corner & facade columns)
    b.add_wall_segment(-6.50, -5.48, -6.50, -4.45, 0.42, H)
    b.add_wall_segment(0.15, -5.48, 0.15, -4.45, 0.42, H)
    b.add_wall_segment(3.45, -5.48, 3.45, -4.45, 0.42, H)
    b.add_box("wall_plaster", 9.35, -0.05, H * 0.495, 0.55, 0.65, H - 0.025)
    b.add_box("wall_cap", 9.35, -0.05, H - 0.012, 0.554, 0.654, 0.026)

    # Interior partitions matching park_65_63-03_plan.svg
    # Corridor & South rooms north wall (Y = -0.95)
    b.add_wall_with_door(-9.80, -0.95, -6.50, -0.95, 0.12, H, door_t=0.78, door_w=0.86)
    b.add_wall_with_door(-6.50, -0.95, -3.20, -0.95, 0.12, H, door_t=0.18, door_w=0.86)
    b.add_wall_with_door(-3.20, -0.95, 0.15, -0.95, 0.12, H, door_t=0.68, door_w=0.88)
    b.add_wall_segment(0.15, -0.95, 1.85, -0.95, 0.12, H)  # Kitchen north wing (wide open archway to living!)

    # Vertical dividers between South rooms
    b.add_wall_segment(-6.50, -4.45, -6.50, -0.95, 0.14, H)
    b.add_wall_segment(-3.20, -5.45, -3.20, -0.95, 0.14, H)
    b.add_wall_segment(0.15, -4.45, 0.15, -0.95, 0.14, H)

    # Family bathroom (top-left)
    b.add_wall_with_door(-7.25, -0.95, -7.25, 1.50, 0.12, H, door_t=0.45, door_w=0.80)

    # Cloakroom & Guest Powder Room in center core
    b.add_wall_segment(-0.45, 0.35, 1.80, 0.35, 0.12, H)
    b.add_wall_with_door(-0.45, 0.35, -0.45, 2.35, 0.12, H, door_t=0.50, door_w=0.82)
    b.add_wall_segment(-0.45, 2.35, 1.80, 2.35, 0.12, H)
    b.add_wall_segment(0.60, 0.35, 0.60, 2.35, 0.12, H)

    # Master Suite Wing (East + North-East)
    b.add_wall_segment(3.75, 0.25, 9.55, 0.25, 0.16, H)  # Living / Master Bedroom divider
    b.add_wall_with_door(3.75, 0.25, 3.75, 3.60, 0.14, H, door_t=0.48, door_w=0.92)  # Dressing -> Master
    b.add_wall_with_door(3.75, 3.60, 9.45, 3.60, 0.14, H, door_t=0.28, door_w=0.86)  # Master -> Windowed Spa Bath
    b.add_wall_segment(3.75, 3.60, 3.75, 5.50, 0.14, H)  # Dressing / Spa Bath wall

    # ---- FURNITURE (STRICTLY FROM 63.03 BLUEPRINT) ----
    # 1. Grand 270° Panoramic Corner Living Room (X: +3.5..+9.5, Y: -5.4..+0.2)
    kit.add_rug(b, 6.45, -2.75, w=4.40, d=4.10)
    kit.add_sofa(b, 6.45, -1.55, length=2.85, depth=1.02, rot_z=math.pi)  # North sofa facing south
    kit.add_sofa(b, 6.45, -3.98, length=2.85, depth=1.02, rot_z=0.0)      # South sofa facing north
    kit.add_coffee_table(b, 6.45, -2.76, w=1.55, d=0.92, oval=False, rot_z=0.0)
    kit.add_armchair(b, 4.35, -2.76, rot_z=-math.pi * 0.5)
    kit.add_indoor_tree(b, 8.48, -0.78, height=2.25)
    kit.add_floor_lamp(b, 8.28, -4.45)
    kit.add_gallery_art(b, 6.45, 0.14, w=1.90, h=1.50, rot_z=math.pi)

    # 2. Dining Room & Architectural Kitchen (X: +0.2..+3.5, Y: -5.4..-0.9)
    kit.add_kitchen_line(b, 0.30, -2.85, length=3.45, rot_z=-math.pi * 0.5)
    kit.add_dining_set(b, 2.25, -3.25, w=2.15, d=1.10, oval=True, seats=6, rot_z=math.pi * 0.5)

    # 3. Executive Study / Library (X: -3.1..+0.1, Y: -5.4..-0.9)
    kit.add_rug(b, -1.55, -3.35, w=2.65, d=2.80)
    kit.add_study_desk(b, -1.55, -3.65, w=1.75, d=0.82, rot_z=0.0)
    kit.add_armchair(b, -2.25, -2.42, rot_z=math.pi - 0.38)
    kit.add_armchair(b, -0.85, -2.42, rot_z=math.pi + 0.38)
    kit.add_wardrobe(b, -3.02, -3.25, w=2.40, d=0.40, h=2.70, rot_z=-math.pi * 0.5)

    # 4. Guest Bedroom 2 (X: -6.4..-3.3, Y: -5.4..-0.9)
    kit.add_rug(b, -4.85, -3.35, w=2.55, d=2.65)
    kit.add_bed(b, -4.45, -3.35, w=1.80, l=2.10, rot_z=math.pi * 0.5)
    kit.add_gallery_art(b, -6.38, -3.35, w=1.20, h=1.30, rot_z=-math.pi * 0.5)

    # 5. Guest Bedroom 3 (X: -9.7..-6.6, Y: -5.4..-0.9)
    kit.add_rug(b, -8.15, -3.35, w=2.55, d=2.65)
    kit.add_bed(b, -8.50, -3.35, w=1.80, l=2.10, rot_z=-math.pi * 0.5)
    kit.add_media_wall(b, -6.64, -3.35, w=1.95, rot_z=math.pi * 0.5)

    # Family Bathroom (Top-left X: -9.7..-7.3, Y: -0.9..+1.4)
    kit.add_bathroom_suite(
        b,
        vanity_pos=(-7.95, 1.12), vanity_rot=0.0,
        tub_pos=(-9.22, 0.25), tub_rot=math.pi * 0.5,
        wc_pos=(-8.55, 1.12), wc_rot=0.0,
    )

    # 6. Entrance Gallery, Cloakroom & Guest Powder Room
    kit.add_wardrobe(b, 0.05, 1.35, w=1.65, d=0.52, h=2.70, rot_z=math.pi * 0.5)
    kit.add_gallery_art(b, -2.44, 2.45, w=1.15, h=1.40, rot_z=-math.pi * 0.5)
    kit.add_bathroom_suite(
        b,
        vanity_pos=(1.42, 1.25), vanity_rot=math.pi * 0.5,
        wc_pos=(1.15, 2.02), wc_rot=0.0,
    )

    # 7. Master Bedroom Suite + Walk-in Dressing Gallery (X: +1.9..+9.5, Y: +0.3..+3.5)
    kit.add_rug(b, 6.75, 1.85, w=3.60, d=2.85)
    kit.add_bed(b, 6.65, 1.48, w=2.05, l=2.20, rot_z=0.0)  # Facing North / East curved Moscow-City glass!
    kit.add_media_wall(b, 6.65, 3.46, w=2.35, rot_z=math.pi)
    kit.add_armchair(b, 8.55, 2.25, rot_z=math.pi * 0.65)
    kit.add_indoor_tree(b, 8.65, 0.88, height=1.85)
    # Walk-in Dressing Gallery wardrobes lining both sides
    kit.add_wardrobe(b, 2.18, 2.95, w=4.40, d=0.58, h=2.75, rot_z=-math.pi * 0.5)
    kit.add_wardrobe(b, 3.42, 4.48, w=1.60, d=0.52, h=2.75, rot_z=math.pi * 0.5)

    # 8. Windowed Master Spa Bathroom (X: +3.8..+9.3, Y: +3.7..+5.4)
    kit.add_bathroom_suite(
        b,
        vanity_pos=(6.55, 3.96), vanity_rot=math.pi,
        tub_pos=(8.42, 4.58), tub_rot=math.pi * 0.5,  # Freestanding soaking tub RIGHT BY THE 65TH-FLOOR PANORAMIC WINDOW!
        shower_pos=(4.45, 4.82),
        wc_pos=(6.95, 5.10), wc_rot=0.0,
        double_vanity=True,
    )

    b.build_objects(bpy.context.scene.collection, prefix="Apt65")
    glb_path = os.path.join(RAW_MODEL_DIR, "apt-65.glb")
    kit.export_glb(glb_path)

    # Cycles verification renders
    if "--fast" not in sys.argv:
        kit.setup_cycles_cuda(samples=24, width=1280, height=800)
        kit.setup_studio_lighting(center_xy=(0.0, 0.0), span=22.0, sun_dir=(1.0, -1.1, 1.0))
        kit.render_camera("Apt65_Iso", loc=(15.5, -16.8, 15.8), target=(0.2, -0.4, 0.6), filepath=os.path.join(RENDER_DIR, "apt-65_iso.png"), lens=36.0)
        kit.render_camera("Apt65_Living", loc=(3.8, -1.6, 1.62), target=(9.4, -3.5, 1.32), filepath=os.path.join(RENDER_DIR, "apt-65_living.png"), lens=23.0)
        kit.render_camera("Apt65_MasterSpa", loc=(4.4, 1.6, 1.58), target=(8.8, 2.2, 1.25), filepath=os.path.join(RENDER_DIR, "apt-65_detail.png"), lens=23.0)

    bounds = (-10.0, 10.0, -5.7, 5.7)
    stops = [
        {
            "id": "living",
            "nameRu": "Угловая гостиная 270°",
            "nameEn": "270° Corner Living Room",
            "materialsRu": "Два дивана букле, травертин, дуб «ёлочка»",
            "materialsEn": "Twin boucle sofas, travertine, oak herringbone",
            "area": 44.6,
            "pos": (3.95, -1.75, 1.62),
            "target": (8.60, -3.20, 1.25),
        },
        {
            "id": "corner",
            "nameRu": "Панорамный угол · Москва-Сити",
            "nameEn": "Panoramic Corner · Moscow-City",
            "materialsRu": "Моллированное панорамное стекло, 65 этаж",
            "materialsEn": "Curved floor-to-ceiling glass, 65th-floor skyline",
            "area": 44.6,
            "pos": (6.95, -2.75, 1.65),
            "target": (12.00, -4.60, 1.55),
        },
        {
            "id": "dining",
            "nameRu": "Столовая и кухня шефа",
            "nameEn": "Dining & Chef Kitchen",
            "materialsRu": "Мрамор Calacatta, американский орех, латунь",
            "materialsEn": "Calacatta marble, American walnut, brushed brass",
            "area": 22.8,
            "pos": (3.85, -3.25, 1.60),
            "target": (0.45, -3.25, 1.18),
        },
        {
            "id": "foyer",
            "nameRu": "Парадный холл и галерея",
            "nameEn": "Grand Foyer & Gallery",
            "materialsRu": "Крупноформатный мрамор, арт-экспозиция",
            "materialsEn": "Large-format marble, curated art gallery",
            "area": 22.4,
            "pos": (-1.45, 2.75, 1.60),
            "target": (1.20, -1.10, 1.35),
        },
        {
            "id": "study",
            "nameRu": "Кабинет и библиотека",
            "nameEn": "Executive Study & Library",
            "materialsRu": "Шпон ореха, кресла букле, панорамный вид",
            "materialsEn": "Walnut desk, boucle lounge chairs, park horizon",
            "area": 16.5,
            "pos": (-1.55, -1.25, 1.58),
            "target": (-1.55, -5.20, 1.18),
        },
        {
            "id": "master",
            "nameRu": "Мастер-спальня с гардеробной",
            "nameEn": "Master Suite & Dressing",
            "materialsRu": "Реечный орех, натуральный лён, вид на Сити",
            "materialsEn": "Fluted walnut, natural linen, Moscow-City view",
            "area": 28.4,
            "pos": (4.25, 1.95, 1.58),
            "target": (9.20, 1.80, 1.25),
        },
        {
            "id": "bath",
            "nameRu": "Мастер-ванная с панорамным окном",
            "nameEn": "Windowed Master Spa Bath",
            "materialsRu": "Отдельностоящая ванна у окна, Calacatta, латунь",
            "materialsEn": "Window-side soaking tub, Calacatta, brushed brass",
            "area": 15.2,
            "pos": (5.25, 4.65, 1.56),
            "target": (9.10, 4.60, 1.08),
        },
    ]

    walls_2d = [
        [norm_2d(-9.8, -5.5, bounds), norm_2d(-9.8, 1.5, bounds)],
        [norm_2d(-9.8, 1.5, bounds), norm_2d(-2.6, 1.5, bounds)],
        [norm_2d(-2.6, 1.5, bounds), norm_2d(-2.6, 3.6, bounds)],
        [norm_2d(-2.6, 3.6, bounds), norm_2d(1.8, 3.6, bounds)],
        [norm_2d(1.8, 3.6, bounds), norm_2d(1.8, 5.5, bounds)],
        [norm_2d(1.8, 5.5, bounds), norm_2d(9.28, 5.5, bounds)],
        [norm_2d(-9.8, -0.95, bounds), norm_2d(1.85, -0.95, bounds)],
        [norm_2d(-6.5, -5.5, bounds), norm_2d(-6.5, -0.95, bounds)],
        [norm_2d(-3.2, -5.5, bounds), norm_2d(-3.2, -0.95, bounds)],
        [norm_2d(0.15, -5.5, bounds), norm_2d(0.15, -0.95, bounds)],
        [norm_2d(3.75, 0.25, bounds), norm_2d(9.55, 0.25, bounds)],
        [norm_2d(3.75, 0.25, bounds), norm_2d(3.75, 5.5, bounds)],
        [norm_2d(3.75, 3.6, bounds), norm_2d(9.45, 3.6, bounds)],
        [norm_2d(-7.25, -0.95, bounds), norm_2d(-7.25, 1.5, bounds)],
        [norm_2d(-0.45, 0.35, bounds), norm_2d(1.8, 0.35, bounds)],
    ]
    glass_2d = [
        [norm_2d(-9.8, -5.5, bounds), norm_2d(9.16, -5.5, bounds)],
        [norm_2d(9.16, -5.5, bounds), norm_2d(9.68, -1.6, bounds)],
        [norm_2d(9.68, -1.6, bounds), norm_2d(9.72, 1.8, bounds)],
        [norm_2d(9.72, 1.8, bounds), norm_2d(9.28, 5.5, bounds)],
    ]

    return {
        "id": "apt-65",
        "lot": "63.03",
        "floor": 65,
        "panoramaRotationY": round(-math.pi * 0.32, 4),
        "dollhousePos": b2t((14.8, -15.6, 15.2)),
        "dollhouseTarget": b2t((0.2, -0.4, 0.5)),
        "aspect": round((bounds[1] - bounds[0]) / (bounds[3] - bounds[2]), 3),
        "walls2d": walls_2d,
        "glass2d": glass_2d,
        "stops": serialize_waypoints(stops, bounds),
    }


def main():
    tours = {}
    tours["apt-23"] = build_apt_23()
    tours["apt-35"] = build_apt_35()
    tours["apt-65"] = build_apt_65()

    with open(WAYPOINTS_PATH, "w", encoding="utf-8") as f:
        json.dump(tours, f, ensure_ascii=False, indent=2)
    print(f"[Waypoints Saved] {WAYPOINTS_PATH}")


if __name__ == "__main__":
    main()
