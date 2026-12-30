# Frontend — SPEED RUSH 3D (Three.js Client)

The frontend is a zero-build Vanilla ES6+ + Three.js (`r128`) client served by `frontend-server.js` (port `3000`), which proxies `/api` and `/socket.io` seamlessly to the Express/Socket.IO backend (`http://127.0.0.1:5000`).

## Module Map

| File | Responsibility |
| --- | --- |
| `index.html` | App shell, screens (Main Menu, Modes, Maps, Showroom, Multiplayer, Leaderboard, Profile, Settings, HUD, Touch Controls), CDN loaders (`Three.js`, `GLTFLoader`, `DRACOLoader`, `BasisTextureLoader`, `EffectComposer`, `UnrealBloomPass`). |
| `style.css` | Dark neon racing UI, frosted glass panels, responsive portrait (`≤560px`) & landscape (`max-height: 520px`) touch layouts with zero button overlap. |
| `game.js` | Three.js renderer (`sRGB` + `ACESFilmicToneMapping`), physics, AI rivals, spline wrapping, camera modes, post-processing bloom + filmic pass, GPU tier auto-detection, dynamic resolution scaler, tab-hidden auto-pause, driver badge/HUD identity. |
| `garage.js` | Interactive 360° 3D showroom turntable, camera angles, car purchasing, paint colors, wheel styles, caliper colors, and 5-stat upgrades. |
| `multiplayer.js` | Socket.IO room creation/joining via room codes, Team Red vs Team Blue selection, ready toggles, live car position sync, results & podium display. |
| `leaderboard.js` | Global, Weekly, and Daily leaderboard fetching and table rendering. |

## Assets (`frontend/assets/`)

| File | Responsibility |
| --- | --- |
| `audio.js` | Web Audio studio engine (`DynamicsCompressorNode`, dual-stage lowpass engine synth, pink-noise ambience, `ConvolverNode` tunnel reverb, synthwave music, 5 volume channels). |
| `textures.js` | Cached procedural `sRGB` albedo, Sobel normal, and roughness maps (asphalt, brick, rock, wood, stone, concrete, sidewalk, gantry banner, wet road puddles, contact AO). |
| `effects.js` | Single-draw-call `PooledParticles` (`InstancedMesh`), `RainSystem` (`LineSegments`), raymarched volumetric cloud dome (`High`), and multi-puff billboard clouds (`Medium`/`Low`). |
| `carModels.js` | Merged multi-part clearcoat car meshes, PMREM reflection env maps, Kathmandu traffic vehicles, name tags, and `loadCarGLBWithLOD()` loader hooks. |
| `newariHouse.js` | Single `1024×1024` PBR texture atlas (color + Sobel normal + roughness), 5 modular Newari house variants (`880–1,192` tris on `LOD0`), 3-tier Pagoda temple, open `Pati` rest house, and `InstancedMesh` 3-LOD batching. |
| `kathmanduWorld.js` | Boudhanath Stupa (instanced prayer flags), Pashupatinath Temple, Swayambhunath Hill Stupa, Shikhara & Nyatapola pagodas, 360° Himalayan panorama ring, overhead traffic signals. |
| `kathmanduLife.js` | Articulated Nepali pedestrians, domestic animals with diagonal trot gait, and gliding/scattering birds. |
| `trackEngine.js` | Continuous 3D curved spline road builder, elevations, bridges, tunnels/caves, waterfalls, dense `8 m` Newari street corridors, and distance culling. |

## Quality Settings

- **Auto-detect** chooses `low`, `medium`, or `high` on first visit (manual override persists in `localStorage`).
- **Configurable toggles**: `Sound Effects`, `Racing Music`, 5 volume sliders, `Day / Night Cycle`, `Wet Road Reflections (High)`, `Selective Bloom`, `Volumetric Clouds (High)`, `Mountain Rain`, `Auto-Scale Resolution`, `Graphics Quality`, and `Touch Controls`.
