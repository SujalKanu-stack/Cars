# SPEED RUSH 3D — Blender Asset Pipeline

> These scripts are provided ready for you to run locally in **Blender 3.6+ / 4.x** (Blender Lab MCP is not connected in this environment, so no external `.glb` files have been generated here yet).

## 1. Naming Contract (for animations in Three.js)
Name animated child objects inside Blender before exporting so `CarModels.loadCarGLBWithLOD()` automatically binds them:
- `Wheel_FL`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR` — spinning/steering wheels
- `SteeringWheel` — cockpit steering wheel
- `Headlights`, `BrakeLights` — emissive light meshes
- `BodyPaint` — main clearcoat paint material (customizable in the Showroom)

## 2. Clean, Normalize, Build LOD0/1/2 & Export Draco GLB
```bash
blender --background my_bmw_m4.blend \
  --python tools/blender/optimize_export_glb.py -- \
  --out frontend/assets/cars/bmw_m4.glb \
  --target-length 4.5 \
  --lod1-ratio 0.45 \
  --lod2-ratio 0.18 \
  --draco
```
This exports `bmw_m4_lod0.glb`, `bmw_m4_lod1.glb`, and `bmw_m4_lod2.glb` with Y-up orientation, meters scale (`1 BU = 1 m`), merged doubles, outward normals, smooth shading, and Draco compression.

Target filenames supported by `frontend/assets/carModels.js`:
- `bmw_m4.glb`
- `lamborghini_style.glb`
- `ferrari_style.glb`
- `mg_cyberster.glb`
- `audi_r8.glb`
- `denza_z9_gt.glb`
- `formula_racing.glb`

## 3. Bake Static Ambient Occlusion / Lightmap (UV2)
```bash
blender --background boudhanath_stupa.blend \
  --python tools/blender/bake_ao_lightmap.py -- \
  --out frontend/assets/models/boudhanath_ao.png \
  --size 1024 \
  --samples 32
```

## 4. Convert Textures to KTX2 & Apply Meshopt
Install `@gltf-transform/cli` and `KTX-Software` (`toktx`), then run:
```bash
bash tools/blender/convert_ktx2.sh \
  frontend/assets/cars/bmw_m4_lod0.glb \
  frontend/assets/cars/bmw_m4.glb
```
