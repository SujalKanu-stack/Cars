const { verifyToken } = require('../config/authMiddleware');
const { query } = require('../config/db');
const { CARS_CATALOG, VALID_MAPS, computeEffectiveMaxSpeed } = require('../config/carCatalog');
const { recordRaceResult } = require('../models/raceModel');

const rooms = new Map();

const CODE_PREFIXES = ['KTM', 'NPL', 'HML', 'RSH'];

function generateRoomCode() {
  const prefix = Math.random() < 0.7 ? 'KTM' : CODE_PREFIXES[Math.floor(Math.random() * CODE_PREFIXES.length)];
  const digits = String(Math.floor(100 + Math.random() * 900));
  const code = `${prefix}${digits}`;
  return rooms.has(code) ? generateRoomCode() : code;
}

function defaultTeamsConfig() {
  return [
    { key: 'red', name: 'Team Red', color: '#ff2a55' },
    { key: 'blue', name: 'Team Blue', color: '#00c8ff' }
  ];
}

function computeTeamScores(room) {
  if (room.raceMode !== 'team') return [];
  const arr = Array.from(room.players.values());
  return room.teamsConfig.map((team) => {
    const members = arr.filter((p) => p.teamKey === team.key);
    // Points scale by placement & distance traveled so scores update live every frame!
    let score = 0;
    for (const m of members) {
      const placePts = Math.max(1, 9 - m.placement) * 20;
      const distPts = Math.floor(m.distanceM / 12);
      const finishBonus = m.finished ? 100 : 0;
      score += placePts + distPts + finishBonus;
    }
    return {
      key: team.key,
      name: team.name,
      color: team.color,
      score,
      memberCount: members.length,
      memberNames: members.map((m) => m.username)
    };
  }).sort((a, b) => b.score - a.score);
}

function serializeRoom(room) {
  return {
    code: room.code,
    name: room.name,
    mapId: room.mapId,
    raceMode: room.raceMode,
    targetDistance: room.targetDistance,
    maxPlayers: room.maxPlayers,
    isPrivate: room.isPrivate,
    status: room.status,
    hostSocketId: room.hostSocketId,
    hostUsername: room.hostUsername,
    teamsConfig: room.teamsConfig,
    teamScores: computeTeamScores(room),
    players: Array.from(room.players.values()).map((p) => ({
      socketId: p.socketId,
      userId: p.userId,
      username: p.username,
      avatar: p.avatar,
      carId: p.carId,
      paintColor: p.paintColor,
      wheelStyle: p.wheelStyle || 'multi-spoke',
      caliperColor: p.caliperColor || '#ff2244',
      teamKey: p.teamKey,
      ready: p.ready,
      x: p.x,
      distanceM: Math.round(p.distanceM),
      speedKmh: Math.round(p.speedKmh),
      yaw: p.yaw,
      nitroActive: p.nitroActive,
      drifting: p.drifting,
      finished: p.finished,
      finishTimeMs: p.finishTimeMs,
      placement: p.placement
    }))
  };
}

function getPublicRoomsList() {
  const list = [];
  for (const room of rooms.values()) {
    if (!room.isPrivate && room.status !== 'finished') {
      list.push({
        code: room.code,
        name: room.name,
        hostUsername: room.hostUsername,
        mapId: room.mapId,
        raceMode: room.raceMode,
        targetDistance: room.targetDistance,
        playerCount: room.players.size,
        maxPlayers: room.maxPlayers,
        status: room.status
      });
    }
  }
  return list;
}

async function resolveVerifiedCar(userId, requestedCarId, requestedColor, requestedWheel, requestedCaliper) {
  const fallbackCar = CARS_CATALOG[0]; // apex-gtr
  let carDef = CARS_CATALOG.find((c) => c.id === requestedCarId) || fallbackCar;
  let paintColor = requestedColor || carDef.defaultColor;
  let wheelStyle = requestedWheel || 'multi-spoke';
  let caliperColor = requestedCaliper || '#ff2244';
  let maxAllowedSpeed = computeEffectiveMaxSpeed(carDef, null) + 60;

  if (userId) {
    // Enforce locked-car check strictly for authenticated users!
    const ownRes = await query(
      `SELECT paint_color, wheel_style, caliper_color FROM purchased_cars WHERE user_id = $1 AND car_id = $2`,
      [userId, carDef.id]
    );
    if (ownRes.rows.length === 0) {
      carDef = fallbackCar;
      const starterOwn = await query(
        `SELECT paint_color, wheel_style, caliper_color FROM purchased_cars WHERE user_id = $1 AND car_id = $2`,
        [userId, fallbackCar.id]
      );
      paintColor = starterOwn.rows[0]?.paint_color || fallbackCar.defaultColor;
      wheelStyle = starterOwn.rows[0]?.wheel_style || 'multi-spoke';
      caliperColor = starterOwn.rows[0]?.caliper_color || '#ff2244';
    } else {
      paintColor = ownRes.rows[0].paint_color || paintColor;
      wheelStyle = ownRes.rows[0].wheel_style || wheelStyle;
      caliperColor = ownRes.rows[0].caliper_color || caliperColor;
    }

    const upgRes = await query(
      `SELECT * FROM car_upgrades WHERE user_id = $1 AND car_id = $2`,
      [userId, carDef.id]
    );
    maxAllowedSpeed = computeEffectiveMaxSpeed(carDef, upgRes.rows[0]) + 60;
  } else if (carDef.price > 0) {
    // Guests can only drive the unlocked starter car!
    carDef = fallbackCar;
    paintColor = fallbackCar.defaultColor;
  }

  return { carDef, paintColor, wheelStyle, caliperColor, maxAllowedSpeed };
}

async function persistRoomMetadata(room) {
  try {
    await query(
      `INSERT INTO multiplayer_rooms (code, name, host_user_id, map_id, race_mode, target_distance, max_players, is_private, status, teams_config)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)
       ON CONFLICT (code) DO UPDATE SET
         status = EXCLUDED.status,
         map_id = EXCLUDED.map_id,
         race_mode = EXCLUDED.race_mode,
         teams_config = EXCLUDED.teams_config`,
      [
        room.code,
        room.name,
        room.hostUserId || null,
        room.mapId,
        room.raceMode,
        room.targetDistance,
        room.maxPlayers,
        room.isPrivate,
        room.status,
        JSON.stringify(room.teamsConfig || [])
      ]
    );
  } catch (err) {
    console.error('[Socket Room DB Sync Warning]', err.message);
  }
}

async function persistTeamsResult(room, teamScores) {
  if (room.raceMode !== 'team' || !teamScores.length) return;
  try {
    const winningScore = teamScores[0].score;
    for (const t of teamScores) {
      await query(
        `INSERT INTO teams (room_code, team_key, name, color, score, member_names, is_winner)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)`,
        [
          room.code,
          t.key,
          t.name,
          t.color,
          t.score,
          JSON.stringify(t.memberNames || []),
          t.score === winningScore && t.score > 0
        ]
      );
    }
  } catch (err) {
    console.error('[Teams DB Save Warning]', err.message);
  }
}

function computePlacements(room) {
  const arr = Array.from(room.players.values());
  arr.sort((a, b) => {
    if (a.finished && b.finished) return (a.finishTimeMs || 0) - (b.finishTimeMs || 0);
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.distanceM - a.distanceM;
  });
  arr.forEach((p, idx) => {
    p.placement = idx + 1;
  });
  return arr;
}

async function finalizeMultiplayerRace(io, room) {
  if (room.status === 'finished') return;
  room.status = 'finished';
  if (room.finishGraceTimer) {
    clearTimeout(room.finishGraceTimer);
    room.finishGraceTimer = null;
  }

  const ranked = computePlacements(room);
  const teamScores = computeTeamScores(room);
  const winningTeam = room.raceMode === 'team' && teamScores.length > 0 ? teamScores[0] : null;

  await persistRoomMetadata(room);
  await persistTeamsResult(room, teamScores);

  const results = [];
  for (const p of ranked) {
    const teamObj = room.teamsConfig.find((t) => t.key === p.teamKey);
    const won =
      room.raceMode === 'team'
        ? Boolean(winningTeam && p.teamKey === winningTeam.key)
        : p.placement === 1 && p.finished;
    let rewardData = { coinsEarned: won ? 650 : 180 };

    if (p.userId && p.distanceM > 30) {
      try {
        rewardData = await recordRaceResult(p.userId, {
          mode: 'multiplayer',
          mapId: room.mapId,
          carId: p.carId,
          teamName: room.raceMode === 'team' ? (teamObj?.name || p.teamKey) : null,
          score: Math.round(p.distanceM * 1.6 + (won ? 1200 : 350)),
          distanceM: p.distanceM,
          finishTimeMs: p.finishTimeMs,
          topSpeedKmh: p.topSpeedKmh || p.speedKmh,
          placement: p.placement,
          won,
          driftSeconds: 0
        });
      } catch (err) {
        console.error('[MP Race Save Error]', err.message);
      }
    }

    results.push({
      socketId: p.socketId,
      userId: p.userId,
      username: p.username,
      carId: p.carId,
      teamKey: p.teamKey,
      teamName: teamObj?.name || null,
      teamColor: teamObj?.color || null,
      placement: p.placement,
      finished: p.finished,
      finishTimeMs: p.finishTimeMs,
      distanceM: Math.round(p.distanceM),
      topSpeedKmh: Math.round(p.topSpeedKmh || 0),
      coinsEarned: rewardData.coinsEarned,
      newBalance: rewardData.newBalance ?? null
    });
  }

  io.to(room.code).emit('race:results', {
    roomCode: room.code,
    mapId: room.mapId,
    raceMode: room.raceMode,
    winningTeam,
    teamScores,
    results
  });
  io.emit('rooms:updated', getPublicRoomsList());
}

function setupMultiplayerSockets(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        const decoded = verifyToken(token);
        socket.user = {
          userId: decoded.userId,
          username: decoded.username,
          isGuest: false
        };
        return next();
      } catch (_) {}
    }
    const guestName = String(socket.handshake.auth?.guestName || '').trim().slice(0, 18);
    socket.user = {
      userId: null,
      username: guestName || `Driver_${socket.id.slice(0, 4).toUpperCase()}`,
      isGuest: true
    };
    return next();
  });

  io.on('connection', (socket) => {
    socket.currentRoomCode = null;

    socket.on('auth:refresh', (token) => {
      try {
        const decoded = verifyToken(token);
        socket.user = {
          userId: decoded.userId,
          username: decoded.username,
          isGuest: false
        };
      } catch (_) {}
    });

    socket.on('room:list', (ack) => {
      const list = getPublicRoomsList();
      if (typeof ack === 'function') ack({ rooms: list });
      else socket.emit('rooms:updated', list);
    });

    socket.on('room:create', async (payload = {}, ack) => {
      try {
        leaveCurrentRoom(io, socket);

        const code = generateRoomCode();
        const mapId = VALID_MAPS.has(payload.mapId) ? payload.mapId : 'ktm-city';
        const raceMode = payload.raceMode === 'team' ? 'team' : 'ffa';
        const targetDistance = Math.min(Math.max(1000, parseInt(payload.targetDistance, 10) || 2200), 5000);
        const maxPlayers = Math.min(Math.max(2, parseInt(payload.maxPlayers, 10) || 6), 8);
        const name = String(payload.name || `${socket.user.username}'s Kathmandu Room`).trim().slice(0, 40);
        const isPrivate = Boolean(payload.isPrivate);

        const teamsConfig = defaultTeamsConfig();
        if (payload.teamRedName) teamsConfig[0].name = String(payload.teamRedName).trim().slice(0, 24) || 'Team Red';
        if (payload.teamBlueName) teamsConfig[1].name = String(payload.teamBlueName).trim().slice(0, 24) || 'Team Blue';

        const verified = await resolveVerifiedCar(
          socket.user.userId,
          payload.carId,
          payload.paintColor,
          payload.wheelStyle,
          payload.caliperColor
        );

        const room = {
          code,
          name,
          mapId,
          raceMode,
          targetDistance,
          maxPlayers,
          isPrivate,
          status: 'waiting',
          hostSocketId: socket.id,
          hostUserId: socket.user.userId,
          hostUsername: socket.user.username,
          teamsConfig,
          raceStartTime: null,
          finishGraceTimer: null,
          players: new Map()
        };

        room.players.set(socket.id, {
          socketId: socket.id,
          userId: socket.user.userId,
          username: socket.user.username,
          avatar: payload.avatar || 'helmet-cyan',
          carId: verified.carDef.id,
          paintColor: verified.paintColor,
          wheelStyle: verified.wheelStyle,
          caliperColor: verified.caliperColor,
          teamKey: 'red',
          maxAllowedSpeed: verified.maxAllowedSpeed,
          ready: true,
          x: -3.2,
          distanceM: 0,
          speedKmh: 0,
          topSpeedKmh: 0,
          yaw: 0,
          nitroActive: false,
          drifting: false,
          finished: false,
          finishTimeMs: null,
          placement: 1,
          lastUpdateAt: Date.now()
        });

        rooms.set(code, room);
        socket.join(code);
        socket.currentRoomCode = code;

        await persistRoomMetadata(room);
        io.emit('rooms:updated', getPublicRoomsList());

        const state = serializeRoom(room);
        if (typeof ack === 'function') ack({ ok: true, room: state });
        io.to(code).emit('room:state', state);
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    socket.on('room:join', async (payload = {}, ack) => {
      try {
        const code = String(payload.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          return typeof ack === 'function' && ack({ ok: false, error: `Room "${code}" not found` });
        }
        if (room.status !== 'waiting') {
          return typeof ack === 'function' && ack({ ok: false, error: 'Race already in progress or finished' });
        }
        if (room.players.size >= room.maxPlayers) {
          return typeof ack === 'function' && ack({ ok: false, error: 'Room is full' });
        }

        leaveCurrentRoom(io, socket);

        const verified = await resolveVerifiedCar(
          socket.user.userId,
          payload.carId,
          payload.paintColor,
          payload.wheelStyle,
          payload.caliperColor
        );

        // Auto-balance team assignment for Team Race mode
        const arr = Array.from(room.players.values());
        const redCount = arr.filter((pl) => pl.teamKey === 'red').length;
        const blueCount = arr.filter((pl) => pl.teamKey === 'blue').length;
        const autoTeam = redCount <= blueCount ? 'red' : 'blue';

        const slotIdx = room.players.size;
        const laneStartOffsets = [-4.8, -1.6, 1.6, 4.8, -3.2, 3.2, -0.5, 0.5];
        room.players.set(socket.id, {
          socketId: socket.id,
          userId: socket.user.userId,
          username: socket.user.username,
          avatar: payload.avatar || 'helmet-pink',
          carId: verified.carDef.id,
          paintColor: verified.paintColor,
          wheelStyle: verified.wheelStyle,
          caliperColor: verified.caliperColor,
          teamKey: autoTeam,
          maxAllowedSpeed: verified.maxAllowedSpeed,
          ready: true,
          x: laneStartOffsets[slotIdx % laneStartOffsets.length],
          distanceM: 0,
          speedKmh: 0,
          topSpeedKmh: 0,
          yaw: 0,
          nitroActive: false,
          drifting: false,
          finished: false,
          finishTimeMs: null,
          placement: slotIdx + 1,
          lastUpdateAt: Date.now()
        });

        socket.join(code);
        socket.currentRoomCode = code;

        const state = serializeRoom(room);
        io.emit('rooms:updated', getPublicRoomsList());
        io.to(code).emit('room:state', state);
        if (typeof ack === 'function') ack({ ok: true, room: state });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    socket.on('room:leave', () => {
      leaveCurrentRoom(io, socket);
    });

    socket.on('room:update-team', (payload = {}) => {
      const room = rooms.get(socket.currentRoomCode);
      if (!room || room.status !== 'waiting') return;
      const p = room.players.get(socket.id);
      if (!p) return;

      if (payload.teamKey === 'red' || payload.teamKey === 'blue') {
        p.teamKey = payload.teamKey;
      }

      // Host can also rename/recolor teams
      if (room.hostSocketId === socket.id) {
        if (payload.teamKey === 'red' || payload.teamKey === 'blue') {
          const team = room.teamsConfig.find((t) => t.key === payload.teamKey);
          if (team && payload.teamName) team.name = String(payload.teamName).trim().slice(0, 24) || team.name;
          if (team && /^#[0-9a-fA-F]{6}$/.test(String(payload.teamColor || ''))) {
            team.color = payload.teamColor;
          }
        }
        if (payload.raceMode === 'team' || payload.raceMode === 'ffa') {
          room.raceMode = payload.raceMode;
        }
      }

      io.to(room.code).emit('room:state', serializeRoom(room));
    });

    socket.on('room:toggle-ready', () => {
      const room = rooms.get(socket.currentRoomCode);
      if (!room || room.status !== 'waiting') return;
      const p = room.players.get(socket.id);
      if (!p) return;
      p.ready = !p.ready;
      io.to(room.code).emit('room:state', serializeRoom(room));
    });

    socket.on('room:update-player', async (payload = {}) => {
      const room = rooms.get(socket.currentRoomCode);
      if (!room || room.status !== 'waiting') return;
      const p = room.players.get(socket.id);
      if (!p) return;

      if (payload.carId) {
        const verified = await resolveVerifiedCar(
          socket.user.userId,
          payload.carId,
          payload.paintColor,
          payload.wheelStyle,
          payload.caliperColor
        );
        p.carId = verified.carDef.id;
        p.paintColor = verified.paintColor;
        p.wheelStyle = verified.wheelStyle;
        p.caliperColor = verified.caliperColor;
        p.maxAllowedSpeed = verified.maxAllowedSpeed;
      }
      if (typeof payload.ready === 'boolean') p.ready = payload.ready;

      io.to(room.code).emit('room:state', serializeRoom(room));
    });

    socket.on('room:start', async (ack) => {
      const room = rooms.get(socket.currentRoomCode);
      if (!room) return typeof ack === 'function' && ack({ ok: false, error: 'Not in a room' });
      if (room.hostSocketId !== socket.id) {
        return typeof ack === 'function' && ack({ ok: false, error: 'Only host can start race' });
      }
      if (room.status !== 'waiting') {
        return typeof ack === 'function' && ack({ ok: false, error: 'Race already started' });
      }

      room.status = 'countdown';
      await persistRoomMetadata(room);
      io.emit('rooms:updated', getPublicRoomsList());

      const laneGrid = [-4.8, -1.6, 1.6, 4.8, -3.2, 3.2, -0.5, 0.5];
      let idx = 0;
      for (const p of room.players.values()) {
        p.x = laneGrid[idx % laneGrid.length];
        p.distanceM = 0;
        p.speedKmh = 0;
        p.topSpeedKmh = 0;
        p.finished = false;
        p.finishTimeMs = null;
        p.placement = idx + 1;
        p.lastUpdateAt = Date.now();
        idx++;
      }

      io.to(room.code).emit('race:countdown', serializeRoom(room));

      setTimeout(async () => {
        const activeRoom = rooms.get(room.code);
        if (!activeRoom || activeRoom.status !== 'countdown') return;
        activeRoom.status = 'racing';
        activeRoom.raceStartTime = Date.now();
        for (const p of activeRoom.players.values()) {
          p.lastUpdateAt = activeRoom.raceStartTime;
        }
        await persistRoomMetadata(activeRoom);
        io.to(activeRoom.code).emit('race:start', {
          roomCode: activeRoom.code,
          startTime: activeRoom.raceStartTime,
          room: serializeRoom(activeRoom)
        });
      }, 2650);

      if (typeof ack === 'function') ack({ ok: true });
    });

    socket.on('race:update', (payload = {}) => {
      const room = rooms.get(socket.currentRoomCode);
      if (!room || room.status !== 'racing') return;
      const p = room.players.get(socket.id);
      if (!p || p.finished) return;

      const now = Date.now();
      const dt = Math.max(0.016, Math.min(0.5, (now - p.lastUpdateAt) / 1000));
      p.lastUpdateAt = now;

      // Server-authoritative speed & distance validation
      const reportedSpeed = Math.max(0, Math.min(p.maxAllowedSpeed, Number(payload.speedKmh) || 0));
      const maxPlausibleDelta = (p.maxAllowedSpeed / 3.6) * dt * 1.25 + 6;
      const reportedDist = Math.max(p.distanceM, Number(payload.distanceM) || 0);
      const validDist = Math.min(reportedDist, p.distanceM + maxPlausibleDelta);

      p.x = Math.max(-6.4, Math.min(6.4, Number(payload.x) || 0));
      p.speedKmh = reportedSpeed;
      p.topSpeedKmh = Math.max(p.topSpeedKmh, reportedSpeed);
      p.distanceM = validDist;
      p.yaw = Math.max(-0.5, Math.min(0.5, Number(payload.yaw) || 0));
      p.nitroActive = Boolean(payload.nitroActive);
      p.drifting = Boolean(payload.drifting);

      if (p.distanceM >= room.targetDistance && !p.finished) {
        p.finished = true;
        p.distanceM = room.targetDistance;
        p.finishTimeMs = Math.max(1000, now - room.raceStartTime);
        io.to(room.code).emit('race:player-finished', {
          socketId: p.socketId,
          username: p.username,
          finishTimeMs: p.finishTimeMs
        });
      }

      const ranked = computePlacements(room);
      const teamScores = computeTeamScores(room);

      io.to(room.code).emit('race:state', {
        roomCode: room.code,
        raceMode: room.raceMode,
        teamScores,
        players: ranked.map((pl) => ({
          socketId: pl.socketId,
          username: pl.username,
          carId: pl.carId,
          paintColor: pl.paintColor,
          wheelStyle: pl.wheelStyle,
          caliperColor: pl.caliperColor,
          teamKey: pl.teamKey,
          x: pl.x,
          distanceM: pl.distanceM,
          speedKmh: pl.speedKmh,
          yaw: pl.yaw,
          nitroActive: pl.nitroActive,
          drifting: pl.drifting,
          finished: pl.finished,
          finishTimeMs: pl.finishTimeMs,
          placement: pl.placement
        }))
      });

      const allFinished = ranked.every((pl) => pl.finished);
      const anyFinished = ranked.some((pl) => pl.finished);
      if (allFinished) {
        finalizeMultiplayerRace(io, room);
      } else if (anyFinished && !room.finishGraceTimer) {
        room.finishGraceTimer = setTimeout(() => {
          finalizeMultiplayerRace(io, room);
        }, 12000);
      }
    });

    socket.on('disconnect', () => {
      leaveCurrentRoom(io, socket);
    });
  });
}

function leaveCurrentRoom(io, socket) {
  const code = socket.currentRoomCode;
  if (!code) return;
  socket.leave(code);
  socket.currentRoomCode = null;

  const room = rooms.get(code);
  if (!room) return;

  room.players.delete(socket.id);

  if (room.players.size === 0) {
    if (room.finishGraceTimer) clearTimeout(room.finishGraceTimer);
    rooms.delete(code);
    io.emit('rooms:updated', getPublicRoomsList());
    return;
  }

  if (room.hostSocketId === socket.id) {
    const nextHost = room.players.values().next().value;
    room.hostSocketId = nextHost.socketId;
    room.hostUserId = nextHost.userId;
    room.hostUsername = nextHost.username;
  }

  io.to(code).emit('room:player-left', {
    socketId: socket.id,
    username: socket.user?.username
  });
  io.to(code).emit('room:state', serializeRoom(room));
  io.emit('rooms:updated', getPublicRoomsList());

  if (room.status === 'racing') {
    const ranked = computePlacements(room);
    if (ranked.length > 0 && ranked.every((p) => p.finished)) {
      finalizeMultiplayerRace(io, room);
    }
  }
}

module.exports = { setupMultiplayerSockets };
