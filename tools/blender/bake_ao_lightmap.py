#!/usr/bin/env python3
"""
SPEED RUSH 3D — Static Scenery Ambient Occlusion (AO) / Lightmap Baker
Bakes a clean UV2 Ambient Occlusion texture for static Kathmandu temples,
buildings, and rock tunnels so Three.js achieves soft GI-like grounding
without expensive real-time GI!

Run headless in Blender 3.6+ / 4.x:
    blender --background path/to/temple_or_building.blend \
        --python tools/blender/bake_ao_lightmap.py -- \
        --out frontend/assets/models/boudhanath_ao.png \
        --size 1024 --samples 32
"""
import argparse
import os
import sys

try:
    import bpy
except ImportError as exc:
    raise SystemExit("This script must be run inside Blender (bpy not found).") from exc


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description="Bake AO/lightmap PNG onto UV2.")
    parser.add_argument("--out", required=True, help="Output PNG path")
    parser.add_argument("--size", type=int, default=1024, help="Lightmap resolution (512/1024)")
    parser.add_argument("--samples", type=int, default=32, help="Cycles AO bake samples")
    return parser.parse_args(argv)


def main():
    args = parse_args()
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not meshes:
        raise SystemExit("No mesh objects found to bake.")

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = args.samples
    scene.render.bake.margin = 4
    scene.render.bake.use_clear = True

    img = bpy.data.images.new("SR3D_AO_Lightmap", width=args.size, height=args.size, alpha=False)
    img.colorspace_settings.name = "Non-Color"

    # Ensure UV2 lightmap layer exists + add active Image Texture node on every material
    bpy.ops.object.select_all(action="DESELECT")
    for obj in meshes:
        obj.select_set(True)
        uv_layers = obj.data.uv_layers
        if len(uv_layers) < 2:
            uv2 = uv_layers.new(name="UVMap_Lightmap")
            uv2.active = True
        else:
            uv_layers[1].active = True

        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.02)
        bpy.ops.object.mode_set(mode="OBJECT")

        for mat in obj.data.materials:
            if not mat:
                continue
            mat.use_nodes = True
            nodes = mat.node_tree.nodes
            tex_node = nodes.new("ShaderNodeTexImage")
            tex_node.name = "SR3D_BAKE_TARGET"
            tex_node.image = img
            for n in nodes:
                n.select = False
            tex_node.select = True
            nodes.active = tex_node

    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.bake(type="AO")

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    img.filepath_raw = os.path.abspath(args.out)
    img.file_format = "PNG"
    img.save()
    print(f"[BAKED AO] {args.out} ({args.size}x{args.size}, {args.samples} samples)")


if __name__ == "__main__":
    main()
