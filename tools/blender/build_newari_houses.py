"""
SPEED RUSH 3D — Blender bpy Generator for ALL Traditional Nepali Newari Assets
(5 modular Bhaktapur/Patan house variants, Tiered Pagoda Temple, and Pati Rest House).
Each asset exports LOD0 / LOD1 / LOD2 sharing ONE material slot for a single PBR atlas.

Usage (headless):
  blender --background --python tools/blender/build_newari_houses.py -- \
      --out-dir frontend/assets/buildings
"""
import argparse
import math
import os
import sys

try:
    import bpy
    import bmesh
except ImportError:
    print("Run inside Blender: blender --background --python tools/blender/build_newari_houses.py")
    sys.exit(0)


HOUSE_VARIANTS = [
    ("newari_house_01", 6.8, 5.8, 3, True,  2.75, 1.85),
    ("newari_house_02", 6.6, 5.5, 2, True,  2.90, 1.75),
    ("newari_house_03", 6.4, 6.0, 4, True,  2.65, 1.95),
    ("newari_house_04", 6.6, 5.6, 3, False, 2.45, 1.70),
    ("newari_house_05", 7.0, 5.8, 3, True,  2.85, 1.90),
]


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--out-dir", default="frontend/assets/buildings")
    return p.parse_args(argv)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_shared_atlas_material():
    mat = bpy.data.materials.new("NewariAtlasMat")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.72, 0.30, 0.19, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.84
    return mat


def add_box(bm, cx, cy, cz, sx, sy, sz, rot_x=0.0):
    ret = bmesh.ops.create_cube(bm, size=1.0)
    for v in ret["verts"]:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
        if rot_x != 0.0:
            ny = v.co.y * math.cos(rot_x) - v.co.z * math.sin(rot_x)
            nz = v.co.y * math.sin(rot_x) + v.co.z * math.cos(rot_x)
            v.co.y, v.co.z = ny, nz
        v.co.x += cx
        v.co.y += cy
        v.co.z += cz


def finish_obj(name, bm, mat):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    print(f"[Newari] {name}: {tris} tris")
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    return obj


def export_glb(out_path):
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=out_path, export_format="GLB", export_apply=True)
    print(f"[Newari] Exported {out_path}")


def build_house_variant(slug, W, D, floors, has_awning, floor_h, roof_h, out_dir):
    clear_scene()
    mat = make_shared_atlas_material()
    for detail in (0, 1, 2):
        bm = bmesh.new()
        total_h = 0.56 + 2.86 + (floors - 1) * floor_h
        if detail == 2:
            add_box(bm, 0, 0, total_h / 2, W, D, total_h)
            add_box(bm, 0, 0, total_h + roof_h * 0.45, W + 0.8, D + 1.3, roof_h)
        else:
            add_box(bm, 0, -0.15, 0.28, W + 0.5, D + 0.7, 0.56)
            add_box(bm, 0, 0.35, 1.99, W, D - 0.7, 2.86)
            if has_awning:
                add_box(bm, 0, -(D / 2 + 0.68), 3.76, W + 0.7, 1.55, 0.16, rot_x=0.38)
            z = 3.42
            for fl in range(1, floors):
                fh = floor_h - 0.18 if fl == floors - 1 else floor_h
                add_box(bm, 0, 0, z + fh / 2, W, D, fh)
                if fl == floors - 1 or fl == 1:
                    add_box(bm, 0, -(D / 2 + 0.26), z + fh / 2, min(3.45, W * 0.56), 0.54, min(1.88, fh * 0.72))
                z += fh
            add_box(bm, 0, -(D / 4 + 0.55), z + roof_h * 0.45, W + 1.0, D / 2 + 1.5, 0.22, rot_x=0.45)
            add_box(bm, 0, (D / 4 + 0.55), z + roof_h * 0.45, W + 1.0, D / 2 + 1.5, 0.22, rot_x=-0.45)
            if detail == 0:
                for px in (-W * 0.43, -W * 0.16, W * 0.16, W * 0.43):
                    add_box(bm, px, -(D / 2 + 0.16), 1.92, 0.28, 0.28, 2.72)
        finish_obj(f"{slug}_LOD{detail}", bm, mat)
    export_glb(os.path.join(out_dir, f"{slug}.glb"))


def build_pagoda(out_dir):
    clear_scene()
    mat = make_shared_atlas_material()
    for detail in (0, 1, 2):
        bm = bmesh.new()
        if detail == 2:
            add_box(bm, 0, 0, 3.0, 6.2, 6.2, 6.0)
            add_box(bm, 0, 0, 8.2, 7.6, 7.6, 4.2)
        else:
            add_box(bm, 0, 0, 1.0, 9.4, 9.4, 2.0)
            z = 2.0
            for w, h in ((5.2, 3.1), (4.0, 2.3), (2.8, 1.9)):
                add_box(bm, 0, 0, z + h / 2, w, w, h)
                add_box(bm, 0, 0, z + h + 0.3, w + 2.6, w + 2.6, 0.5)
                z += h + 0.5
        finish_obj(f"newari_pagoda_LOD{detail}", bm, mat)
    export_glb(os.path.join(out_dir, "newari_pagoda.glb"))


def build_pati(out_dir):
    clear_scene()
    mat = make_shared_atlas_material()
    for detail in (0, 1, 2):
        bm = bmesh.new()
        add_box(bm, 0, 0, 0.36, 7.8, 4.2, 0.72)
        add_box(bm, 0, 1.66, 2.1, 7.4, 0.42, 2.8)
        if detail < 2:
            for px in (-3.2, -1.08, 1.08, 3.2):
                add_box(bm, px, -1.62, 2.12, 0.26, 0.26, 2.85)
        add_box(bm, 0, 0, 4.35, 8.6, 5.4, 0.5)
        finish_obj(f"newari_pati_LOD{detail}", bm, mat)
    export_glb(os.path.join(out_dir, "newari_pati.glb"))


def main():
    args = parse_args()
    for slug, W, D, floors, aw, fh, rh in HOUSE_VARIANTS:
        build_house_variant(slug, W, D, floors, aw, fh, rh, args.out_dir)
    build_pagoda(args.out_dir)
    build_pati(args.out_dir)


if __name__ == "__main__":
    main()
