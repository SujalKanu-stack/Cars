# SPEED RUSH 3D — Kathmandu Valley Edition

A full-stack 3D highway & circuit racing game set across **Kathmandu Valley, Nepal**, featuring **14 showroom vehicles**, **6 distinct curved 3D tracks with tunnels & mountain passes**, **authentic Bhaktapur/Patan-style Newari architecture**, **animated Nepali street life**, **studio-synthesized Web Audio**, **global leaderboards**, and **real-time online group & team multiplayer**.

Built with **Three.js (r128)**, **HTML5 / CSS3 / Vanilla ES6+ JavaScript**, **Node.js**, **Express**, **Socket.IO**, and **PostgreSQL**.

---

## Highlights

- **14 Showroom Vehicles (`backend/config/carCatalog.js`)**:
  - Starter & Sports: `Apex GT-R`, `Bavaria M4 Comp`, `Bavaria M5 CS`, `Valkyr RS7 Sportback`, `Bavaria M8 Gran`
  - Electric: `SR Cyberster EV`, `Zenith Z9 GT`
  - Supercars: `Valkyr R8 V10`, `Corso 296 GTB`, `Toro Temerario`
  - Hypercars: `Corso SF90 Stradale`, `Toro Revuelto V12`
  - Formula Racing: `Volt Formula Pro`, `Apex F1-26`
  - 360° interactive showroom turntable, custom metallic/neon paint, 5 wheel styles, caliper colors, and 5 upgradeable performance stats (`Engine`, `Acceleration`, `Max Speed`, `Handling`, `Braking`).
- **6 Distinct Kathmandu Valley Tracks**:
  1. `Kathmandu City Circuit` (`ktm-city`) — dense traditional urban avenue with traffic signals & temples
  2. `Pashupatinath Road` (`pashupatinath`) — riverside sacred temple architecture & heritage rows
  3. `Boudhanath Circuit` (`boudhanath`) — iconic white stupa with animated prayer flags & brick courtyards
  4. `Swayambhunath Mountain Road` (`swayambhunath`) — uphill curves & hilltop stupa vistas
  5. `Nagarkot Mountain Highway` (`nagarkot`) — sweeping hairpins, waterfalls, rock/dark tunnels & Himalayan panorama
  6. `Bhaktapur Heritage Circuit` (`bhaktapur`) — Nyatapola pagoda, Shikhara temple, dense Newari townhouses & patis
- **Traditional Nepali Newari Architecture Kit (`frontend/assets/newariHouse.js`)**:
  - One shared **`1024×1024` PBR texture atlas** (`sRGB` color + Sobel normal + roughness) with `dachi appa` brickwork, `jhingati` clay-tile roofs, 3-bay `sanjhya` lattice windows, carved `tikhi jhya` + `torana` crests, sal wood colonnade & `tundal` struts, stone plinths, red scalloped valance, Nepali shop sign (`नेवारी कला`), hanging corn, prayer flags, marigold pots, and `gagri` jars.
  - **5 modular house variants** (2 to 4 floors, subtle brick tint variations, `880`–`1,192` tris on `LOD0`), plus a **3-tier Pagoda temple** (`448` tris) and open **Pati rest house** (`412` tris).
  - Rendered as dense `8 m`-spaced street corridors via **`InstancedMesh` with 3 dynamic LOD levels** (`LOD0` / `LOD1` / `LOD2`).
- **Living Kathmandu World (`frontend/assets/kathmanduLife.js`)**:
  - Articulated Nepali pedestrians (Daura Suruwal & patterned Dhaka topi, Gunyu Cholo, sarees, children with backpacks, elders) walking along raised stone/herringbone footpaths.
  - Domestic animals (spotted cows, goats, dogs, buffaloes, cats, chickens, ducks) with diagonal quadruped trotting gait parallel to the sidewalks.
  - Flying & perched birds (pigeons, crows, sparrows, parrots, eagles) that scatter when cars approach, plus scrolling waterfalls, fluttering prayer flags, and cycling overhead traffic signals.
- **Graphics, VFX & Performance Engine (Phases 1–6)**:
  - `sRGB` color pipeline + `ACESFilmicToneMapping`, cached procedural Sobel normal maps, car-following snapped directional shadow map (`2048` High / `1024` Medium / off Low), contact AO skirts, and blob car shadows.
  - High-tier Fresnel wet-road puddle reflections (`roughnessMap`), raymarched volumetric cloud dome (`High`) vs soft billboard clouds (`Medium`/`Low`), pooled `InstancedMesh` particles (tire smoke, drift dust, nitro embers, collision sparks, glass shards), slanted `LineSegments` rain streaks (hidden inside tunnels), and subtle selective `UnrealBloomPass`.
  - GPU tier auto-detection (`Low` / `Medium` / `High`), dynamic resolution scaler (`#toggle-dynres`), tab-hidden auto-pause, loading overlay, and zero-overlap mobile landscape (`844×390`) & portrait (`390×844`) touch controls.
- **Dynamic Web Audio Studio Engine (`frontend/assets/audio.js`)**:
  - Master `DynamicsCompressorNode`, dual-stage lowpass engine synthesis per car profile (`supercar`, `muscle`, `electric`, `formula`), pink-filtered wind/ambience, `ConvolverNode` tunnel reverb echo, Doppler pass-by, tire screech, nitro boost, synthwave soundtrack, and 5 independent volume sliders + instant master mute.
- **Real-Time Group & Team Multiplayer (`backend/sockets/multiplayerSocket.js`)**:
  - Public/private rooms with shareable invite codes (e.g., `KTM829`), Team Red vs Team Blue mode, ready status, live car position sync, server-authoritative speed/distance validation, podium results, rewards, and automatic disconnect/host-migration handling.
- **Player Accounts, Economy & Leaderboards**:
  - `bcryptjs` password hashing + JWT auth, PostgreSQL-backed coins, car ownership, upgrades, wheel styles, XP/levels, achievements, career stages, and Daily/Weekly/Global leaderboards.

---

## Project Structure

```text
speed-rush-3d/
├── package.json
├── .env.example
├── .gitignore
├── frontend-server.js          # Static server + /api & /socket.io reverse proxy (port 3000)
├── README.md
├── frontend/                   # Client-side Three.js game (see frontend/README.md)
│   ├── README.md
│   ├── index.html
│   ├── style.css
│   ├── game.js                 # Main loop, physics, camera, HUD, post-processing, presets
│   ├── garage.js               # 3D showroom turntable, purchases, paint, wheels, upgrades
│   ├── multiplayer.js          # Socket.IO client, room codes, lobbies & team selection
│   ├── leaderboard.js          # Daily / Weekly / Global leaderboard UI
│   └── assets/
│       ├── audio.js            # Web Audio engine & tunnel reverb
│       ├── carModels.js        # Car meshes, reflections, LOD/GLB/Draco/Basis loaders
│       ├── effects.js          # Pooled particles, rain streaks, volumetric & billboard clouds
│       ├── kathmanduLife.js    # Pedestrians, domestic animals & birds
│       ├── kathmanduWorld.js   # Stupas, temples, panorama ring, overhead signals
│       ├── newariHouse.js      # 1024x1024 PBR atlas, 5 house variants, pagoda, pati & 3-LOD instancing
│       ├── textures.js         # Cached albedo/normal/roughness maps & gantry banner
│       ├── trackEngine.js      # 3D curved spline roads, bridges, tunnels & street builder
│       └── logo.svg
├── backend/                    # Express + Socket.IO + PostgreSQL API (see backend/README.md)
│   ├── README.md
│   ├── server.js
│   ├── config/
│   │   ├── authMiddleware.js
│   │   ├── carCatalog.js
│   │   ├── db.js
│   │   ├── initDb.js
│   │   └── runInit.js
│   ├── models/
│   │   ├── garageModel.js
│   │   ├── leaderboardModel.js
│   │   ├── raceModel.js
│   │   └── userModel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── garageRoutes.js
│   │   ├── leaderboardRoutes.js
│   │   ├── profileRoutes.js
│   │   └── raceRoutes.js
│   └── sockets/
│       └── multiplayerSocket.js
└── tools/
    └── blender/                # Optional local Blender bpy pipeline scripts
        ├── README.md
        ├── build_newari_houses.py
        ├── optimize_export_glb.py
        ├── bake_ao_lightmap.py
        └── convert_ktx2.sh
```

---

## Quick Start

### Prerequisites
- **Node.js** 18+ (tested with v22)
- **PostgreSQL** 14+ (tested with PostgreSQL 16)

### 1. Clone & Install
```bash
git clone <your-repo-url>
cd speed-rush-3d
npm install
```

### 2. Configure Environment
Copy `.env.example` to `.env` and update your PostgreSQL credentials and `JWT_SECRET`:
```bash
cp .env.example .env
```

### 3. Initialize Database & Run
```bash
# Optional — backend also initializes tables and the 14-car catalog automatically on startup
npm run db:init

# Starts Backend API & Socket.IO (port 5000) + Frontend & Proxy (port 3000)
npm run dev
```

- **Game URL (Local)**: `http://localhost:3000`
- **Backend API & Socket.IO**: `http://localhost:5000`
- **Cross-Device LAN Multiplayer**: Open the LAN URL shown inside the **Multiplayer** lobby (e.g., `http://<your-lan-ip>:3000`) from phones or other computers on the same Wi-Fi network.

### Scripts
| Command | Description |
| --- | --- |
| `npm run dev` | Run both API (`:5000`) and proxied Frontend (`:3000`) with `concurrently` |
| `npm start` | Start backend API + static fallback server on `:5000` |
| `npm run backend` | Start backend only |
| `npm run frontend` | Start frontend proxy server only |
| `npm run db:init` | Create/update PostgreSQL tables and seed the 14-car catalog |

---

## Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Accelerate | `W` / `↑` | `GAS` button |
| Brake | `S` / `↓` | `BRAKE` button |
| Steer Left / Right | `A`/`←` and `D`/`→` | `◀` / `▶` buttons |
| Handbrake / Drift | `Space` | `DRIFT` button |
| Nitro Boost | `Shift` / `N` | `NITRO` button |
| Switch Camera | `C` | `CAM` HUD button |
| Pause / Resume | `P` | `⏸` HUD button |

---

## REST API & Socket.IO Overview

- **REST**: `/api/health`, `/api/network-info`, `/api/auth/*`, `/api/profile/*`, `/api/garage/*`, `/api/races/*`, `/api/leaderboard` (full details in [backend/README.md](backend/README.md)).
- **Socket.IO Events**: `auth:refresh`, `room:list`, `room:create`, `room:join`, `room:leave`, `room:update-team`, `room:toggle-ready`, `room:update-player`, `room:start`, `race:update`.

---

## Blender GLB Pipeline (Optional)

The live game runs out-of-the-box using its procedural atlas/PBR geometry. To generate/export `.glb` assets locally with Blender 3.6+/4.x:

```bash
blender --background --python tools/blender/build_newari_houses.py -- --out-dir frontend/assets/buildings
```

See [tools/blender/README.md](tools/blender/README.md) for LOD optimization, AO baking, and texture conversion scripts.

---

## License

MIT
