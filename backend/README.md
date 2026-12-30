# Backend — SPEED RUSH 3D (Node.js, Express, Socket.IO & PostgreSQL)

The backend exposes the REST API, handles authentication and transactional economy updates in PostgreSQL, runs the real-time Socket.IO multiplayer server, and also serves `frontend/` as a static fallback on port `5000`.

## Directory Layout

- `server.js` — Express + HTTP + Socket.IO entrypoint, CORS, `/api/health`, `/api/network-info`, static fallback.
- `config/`
  - `db.js` — PostgreSQL connection pool (`DATABASE_URL` or `PG*` env vars).
  - `initDb.js` / `runInit.js` — Idempotent schema creation and 14-car catalog seeding.
  - `authMiddleware.js` — `requireAuth` and `optionalAuth` JWT verification helpers.
  - `carCatalog.js` — Canonical 14-car showroom specs, upgrade costs, wheel styles, map IDs, and track challenges.
- `models/`
  - `userModel.js` — Registration, login (`bcryptjs`), profiles, XP/levels, avatar selection.
  - `garageModel.js` — Car ownership checks, purchases, paint/wheel customization, and 5-stat upgrades.
  - `raceModel.js` — Race completion rewards, career progression, challenge payouts, and race history.
  - `leaderboardModel.js` — Global, Weekly, and Daily SQL leaderboard queries.
- `routes/` — Thin Express routers mapping REST endpoints to models.
- `sockets/multiplayerSocket.js` — Real-time room lifecycle, invite codes, Team Red vs Team Blue scoring, server-authoritative speed/distance validation, countdown sync, results, and host migration.

## REST API Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | API status check |
| `GET` | `/api/network-info` | Public | LAN IPv4 invite URLs (reads `x-forwarded-host` behind proxy) |
| `POST` | `/api/auth/register` | Public | Create player account (returns JWT + profile) |
| `POST` | `/api/auth/login` | Public | Sign in (returns JWT + profile) |
| `GET` | `/api/auth/me` | Required | Fetch current authenticated profile |
| `GET` | `/api/profile` | Required | Full player profile, stats, and achievements |
| `PATCH` | `/api/profile/avatar` | Required | Update avatar icon |
| `GET` | `/api/garage` | Optional | 14-car catalog + player's owned cars, upgrades & coins |
| `POST` | `/api/garage/buy` | Required | Purchase a car inside a PostgreSQL transaction |
| `POST` | `/api/garage/select` | Required | Select an owned car |
| `POST` | `/api/garage/color` | Required | Update paint color on an owned car |
| `POST` | `/api/garage/wheels` | Required | Update wheel style / caliper color on an owned car |
| `POST` | `/api/garage/upgrade` | Required | Upgrade `engine`, `accel`, `speed`, `handling`, or `braking` |
| `GET` | `/api/races/challenges` | Public | List per-track challenge definitions |
| `POST` | `/api/races/complete` | Required | Record race result, award coins/XP & track challenges |
| `GET` | `/api/leaderboard` | Public | Query rankings (`?period=global\|weekly\|daily`) |

## Socket.IO Multiplayer Events

Client → Server events handled in `sockets/multiplayerSocket.js`:
- `auth:refresh` — Refresh socket identity with JWT
- `room:list` — List active public rooms
- `room:create` — Create a public/private room (group FFA or Team Red vs Team Blue) with generated code
- `room:join` — Join an existing room by code
- `room:leave` — Leave room (triggers automatic host migration if needed)
- `room:update-team` — Switch team in Team Race mode
- `room:toggle-ready` — Toggle player ready state
- `room:update-player` — Sync selected owned car, color, wheel style, or guest name
- `room:start` — Host starts countdown
- `race:update` — Real-time car position, distance, speed, yaw, nitro, and finish validation

## Environment Variables

See root [`.env.example`](../.env.example): `PORT`, `FRONTEND_PORT`, `CORS_ORIGIN`, `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` (or `DATABASE_URL`), `JWT_SECRET`, and `JWT_EXPIRES_IN`.
