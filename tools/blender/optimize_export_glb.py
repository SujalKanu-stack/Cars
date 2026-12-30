#!/usr/bin/env python3
"""
SPEED RUSH 3D — Blender Asset Cleanup, LOD0/1/2 Generator & Draco GLB Exporter
Run headless in Blender 3.6+ / 4.x:
    blender --background path/to/car_source.blend \
        --python tools/blender/optimize_export_glb.py -- \
        --out frontend/assets/cars/bmw_m4.glb \
        --target-length 4.5 \
        --draco
"""
import argparse
import math
import os
import sys

try:
    import bpy
    import bmesh
    from mathutils import Vector
except ImportError as exc:
    raise SystemExit("This script must be run inside Blender (bpy not found).") from exc


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description="Clean, normalize, generate LOD0/1/2, and export GLB.")
    parser.add_argument("--out", required=True, help="Output GLB path (e.g. frontend/assets/cars/bmw_m4.glb)")
    parser.add_argument("--target-length", type=float, default=4.5, help="Target Z-length in meters (cars ~4.5m)")
    parser.add_argument("--lod1-ratio", type=float, default=0.45, help="Decimate ratio for LOD1")
    parser.add_argument("--lod2-ratio", type=float, default=0.18, help="Decimate ratio for LOD2")
    parser.add_argument("--draco", action="store_true", help="Enable Draco mesh compression on export")
    parser.add_argument("--skip-lods", action="store_true", help="Export only cleaned LOD0")
    return parser.parse_args(argv)


def clean_mesh_object(obj):
    if obj.type != "MESH" or obj.data.users == 0:
        return
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    # Apply scale & rotation so 1 Blender unit = 1 Three.js meter
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    # Merge duplicate verts, delete loose geometry, recalculate outward normals
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
    loose_verts = [v for v in bm.verts if not v.link_edges]
    if loose_verts:
        bmesh.ops.delete(bm, geom=loose_verts, context="VERTS")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()

    # Smooth shading (compatible with Blender 3.x and 4.x)
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    if hasattr(obj.data, "use_auto_smooth"):
        obj.data.use_auto_smooth = True
        obj.data.auto_smooth_angle = math.radians(38)
    obj.data.update()


def normalize_scene_bounds(meshes, target_length):
    if not meshes:
        return
    mins = Vector((1e9, 1e9, 1e9))
    maxs = Vector((-1e9, -1e9, -1e9))
    for obj in meshes:
        for corner in obj.bound_box:
            wc = obj.matrix_world @ Vector(corner)
            mins.x, mins.y, mins.z = min(mins.x, wc.x), min(mins.y, wc.y), min(mins.z, wc.z)
            maxs.x, maxs.y, maxs.z = max(maxs.x, wc.x), max(maxs.y, wc.y), max(maxs.z, wc.z)

    size = maxs - mins
    max_horiz = max(size.x, size.y, 1e-4)  # Blender Y-forward before glTF Y-up conversion
    scale_factor = target_length / max_horiz
    cx = (mins.x + maxs.x) * 0.5
    cy = (mins.y + maxs.y) * 0.5
    z_floor = mins.z

    for obj in meshes:
        obj.location.x = (obj.location.x - cx) * scale_factor
        obj.location.y = (obj.location.y - cy) * scale_factor
        obj.location.z = (obj.location.z - z_floor) * scale_factor
        obj.scale *= scale_factor
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)


def export_glb(out_path, use_draco):
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    kwargs = dict(
        filepath=os.path.abspath(out_path),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="EXPORT",
        export_draco_mesh_compression_enable=bool(use_draco),
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
    )
    bpy.ops.export_scene.gltf(**kwargs)
    print(f"[EXPORTED] {out_path} (draco={use_draco})")


def build_decimated_copy(meshes, suffix, ratio):
    copies = []
    for obj in meshes:
        dup = obj.copy()
        dup.data = obj.data.copy()
        dup.name = f"{obj.name}_{suffix}"
        bpy.context.collection.objects.link(dup)
        if len(dup.data.polygons) > 120:
            mod = dup.modifiers.new(name="LOD_Decimate", type="DECIMATE")
            mod.ratio = ratio
            bpy.ops.object.select_all(action="DESELECT")
            dup.select_set(True)
            bpy.context.view_layer.objects.active = dup
            bpy.ops.object.modifier_apply(modifier=mod.name)
        copies.append(dup)
    return copies


def main():
    args = parse_args()
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not meshes:
        raise SystemExit("No mesh objects found in scene.")

    for obj in meshes:
        clean_mesh_object(obj)
    normalize_scene_bounds(meshes, args.target_length)

    base, ext = os.path.splitext(args.out)
    ext = ext or ".glb"

    # Export LOD0
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
    export_glb(f"{base}{ext}" if args.skip_lods else f"{base}_lod0{ext}", args.draco)

    if not args.skip_lods:
        for suffix, ratio in [("lod1", args.lod1_ratio), ("lod2", args.lod2_ratio)]:
            copies = build_decimated_copy(meshes, suffix, ratio)
            bpy.ops.object.select_all(action="DESELECT")
            for c in copies:
                c.select_set(True)
            export_glb(f"{base}_{suffix}{ext}", args.draco)
            for c in copies:
                bpy.data.objects.remove(c, do_unlink=True)


if __name__ == "__main__":
    main()
