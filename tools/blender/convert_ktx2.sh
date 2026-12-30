#!/usr/bin/env bash
# SPEED RUSH 3D — Optimize exported GLB models with KTX2 (BasisU) + Meshopt compression.
# Requires: @gltf-transform/cli (`npm i -g @gltf-transform/cli`) and KTX-Software (`toktx`).
# Usage: bash tools/blender/convert_ktx2.sh frontend/assets/cars/bmw_m4_lod0.glb frontend/assets/cars/bmw_m4.glb

set -euo pipefail

IN_GLB="${1:-}"
OUT_GLB="${2:-}"

if [[ -z "$IN_GLB" || -z "$OUT_GLB" ]]; then
  echo "Usage: $0 <input.glb> <output.glb>"
  exit 1
fi

if ! command -v gltf-transform >/dev/null 2>&1; then
  echo "Error: gltf-transform not installed. Install with: npm install -g @gltf-transform/cli"
  exit 1
fi

echo "1/3 Resizing oversized textures to max 1024x1024..."
TMP_A="$(mktemp --suffix=.glb)"
TMP_B="$(mktemp --suffix=.glb)"
trap 'rm -f "$TMP_A" "$TMP_B"' EXIT

gltf-transform resize --width 1024 --height 1024 "$IN_GLB" "$TMP_A"

if command -v toktx >/dev/null 2>&1; then
  echo "2/3 Compressing textures to KTX2 (ETC1S for color, UASTC for normal/ORM)..."
  gltf-transform etc1s "$TMP_A" "$TMP_B" --quality 160
else
  echo "2/3 Note: toktx not found — skipping KTX2 transcoding (keeping PNG/WebP inside GLB)."
  cp "$TMP_A" "$TMP_B"
fi

echo "3/3 Applying Meshopt geometry compression..."
gltf-transform meshopt "$TMP_B" "$OUT_GLB" --level medium

echo "Done -> $OUT_GLB"
