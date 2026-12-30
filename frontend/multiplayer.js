/**
 * SPEED RUSH 3D — Group & Team Online Multiplayer (Socket.IO)
 * Supports KTM### Room Codes, Team Red vs Team Blue Selection, Ready Toggle,
 * Cross-Device LAN URL Display, and Live Team Race Score Synchronization.
 */
(function (global) {
  'use strict';

  const SR3D = (global.SR3D = global.SR3D || {});

  let socket = null;
  let currentRoom = null;
  let lastEmitTime = 0;

  function updateConnBadge(status, text) {
    const el = document.getElementById('mp-conn-status');
    if (!el) return;
    el.className = `conn-badge ${status}`;
    el.textContent = text;
  }

  async function loadLanInviteInfo() {
    try {
      const info = await SR3D.apiFetch('/api/network-info');
      const el = document.getElementById('mp-lan-info');
      if (el && info.inviteUrls?.length) {
        el.textContent = `LAN: ${info.inviteUrls[0]}`;
        el.classList.remove('hidden');
      }
    } catch (_) {}
  }

  function renderPublicRooms(rooms = []) {
    const list = document.getElementById('mp-rooms-list');
    if (!list) return;
    if (!rooms.length) {
      list.innerHTML = `<p class="empty-msg">No public rooms open yet. Create one to invite friends!</p>`;
      return;
    }
    list.innerHTML = rooms
      .map(
        (r) => `
      <div class="room-item">
        <div>
          <strong>${escapeHtml(r.name)}</strong>
          <div class="muted">
            Code: <span class="neon-gold">${r.code}</span> • ${r.raceMode === 'team' ? 'TEAM RACE' : 'GROUP FFA'} • ${r.mapId} • ${r.targetDistance}m
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <span class="lvl-tag">${r.playerCount}/${r.maxPlayers}</span>
          <button class="btn btn-primary btn-sm btn-join-listed" data-code="${r.code}" ${r.status !== 'waiting' ? 'disabled' : ''}>
            ${r.status === 'waiting' ? 'JOIN' : 'RACING'}
          </button>
        </div>
      </div>`
      )
      .join('');
  }

  function renderRoomState(room) {
    currentRoom = room;
    const lobbyView = document.getElementById('mp-lobby-view');
    const roomView = document.getElementById('mp-room-view');
    if (!room) {
      lobbyView.classList.remove('hidden');
      roomView.classList.add('hidden');
      return;
    }

    lobbyView.classList.add('hidden');
    roomView.classList.remove('hidden');

    document.getElementById('mp-active-code').textContent = room.code;
    document.getElementById('mp-active-name').textContent = room.name;
    document.getElementById('mp-active-details').textContent =
      `${room.raceMode === 'team' ? 'TEAM VS TEAM' : 'GROUP RACE'} • ${room.mapId} • ${room.targetDistance.toLocaleString()}m • ${room.players.length}/${room.maxPlayers}`;

    const isHost = socket && room.hostSocketId === socket.id;
    const startBtn = document.getElementById('btn-mp-start-race');
    startBtn.classList.toggle('hidden', !isHost);
    startBtn.disabled = room.status !== 'waiting';

    // Team Selection Panel
    const teamPanel = document.getElementById('mp-team-panel');
    if (room.raceMode === 'team') {
      teamPanel.classList.remove('hidden');
      const redCfg = room.teamsConfig?.find((t) => t.key === 'red') || { name: 'Team Red', color: '#ff2a55' };
      const blueCfg = room.teamsConfig?.find((t) => t.key === 'blue') || { name: 'Team Blue', color: '#00c8ff' };
      document.getElementById('team-red-title').textContent = redCfg.name;
      document.getElementById('team-blue-title').textContent = blueCfg.name;

      const redMembers = room.players.filter((p) => p.teamKey === 'red');
      const blueMembers = room.players.filter((p) => p.teamKey === 'blue');
      document.getElementById('team-red-members').innerHTML = redMembers.length
        ? redMembers.map((m) => `<span class="team-member-chip">${escapeHtml(m.username)}</span>`).join('')
        : `<span class="muted">No drivers yet</span>`;
      document.getElementById('team-blue-members').innerHTML = blueMembers.length
        ? blueMembers.map((m) => `<span class="team-member-chip">${escapeHtml(m.username)}</span>`).join('')
        : `<span class="muted">No drivers yet</span>`;
    } else {
      teamPanel.classList.add('hidden');
    }

    const grid = document.getElementById('mp-players-grid');
    grid.innerHTML = room.players
      .map((p) => {
        const hostTag = p.socketId === room.hostSocketId ? '👑 HOST' : p.ready ? '✓ READY' : 'WAITING';
        const icon = (SR3D.AVATAR_ICONS && SR3D.AVATAR_ICONS[p.avatar]) || '💠';
        const teamBadge = room.raceMode === 'team' ? ` • ${p.teamKey.toUpperCase()}` : '';
        return `
        <div class="mp-player-card ${p.socketId === room.hostSocketId ? 'is-host' : ''}">
          <div class="mp-car-dot" style="background:${p.paintColor}"></div>
          <div>
            <strong>${icon} ${escapeHtml(p.username)}</strong>
            <div class="muted">${p.carId}${teamBadge} • ${hostTag}</div>
          </div>
        </div>`;
      })
      .join('');
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (m) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[m]));
  }

  SR3D.connectMultiplayer = function connectMultiplayer() {
    loadLanInviteInfo();
    if (typeof global.io !== 'function') {
      updateConnBadge('offline', 'Socket.IO unavailable');
      return;
    }
    if (socket && socket.connected) {
      socket.emit('room:list', (res) => renderPublicRooms(res?.rooms || []));
      return;
    }
    if (socket) socket.disconnect();

    const guestName = localStorage.getItem('sr3d_guest_name') || `Racer_${Math.floor(100 + Math.random() * 899)}`;
    localStorage.setItem('sr3d_guest_name', guestName);

    socket = global.io({
      auth: { token: SR3D.token || '', guestName }
    });
    SR3D.socket = socket;

    socket.on('connect', () => {
      updateConnBadge('online', 'Connected (Live)');
      socket.emit('room:list', (res) => renderPublicRooms(res?.rooms || []));
    });
    socket.on('disconnect', () => updateConnBadge('offline', 'Disconnected'));
    socket.on('connect_error', () => updateConnBadge('offline', 'Connection Error'));
    socket.on('rooms:updated', (rooms) => renderPublicRooms(rooms));
    socket.on('room:state', (room) => renderRoomState(room));
    socket.on('room:player-left', (info) => {
      if (info?.username) SR3D.showToast(`${info.username} left the room`, 'info');
    });
    socket.on('race:countdown', (room) => {
      currentRoom = room;
      if (SR3D.startMultiplayerCountdown) SR3D.startMultiplayerCountdown(room, socket.id);
    });
    socket.on('race:start', (payload) => {
      if (SR3D.startMultiplayerGo) SR3D.startMultiplayerGo(payload.room, socket.id);
    });
    socket.on('race:state', (payload) => {
      if (SR3D.onMultiplayerRaceState) SR3D.onMultiplayerRaceState(payload, socket.id);
    });
    socket.on('race:player-finished', (info) => {
      SR3D.showToast(`🏁 ${info.username} crossed the finish line!`, 'reward');
    });
    socket.on('race:results', (payload) => {
      currentRoom = null;
      renderRoomState(null);
      if (SR3D.onMultiplayerResults) SR3D.onMultiplayerResults(payload);
    });
  };

  SR3D.refreshSocketAuth = function refreshSocketAuth() {
    if (socket && socket.connected && SR3D.token) {
      socket.emit('auth:refresh', SR3D.token);
    } else if (socket) {
      socket.disconnect();
      socket = null;
      SR3D.connectMultiplayer();
    }
  };

  SR3D.emitRaceUpdate = function emitRaceUpdate(statePayload, force = false) {
    if (!socket || !socket.connected) return;
    const now = performance.now();
    if (!force && now - lastEmitTime < 45) return;
    lastEmitTime = now;
    socket.emit('race:update', statePayload);
  };

  SR3D.leaveMultiplayerRoom = function leaveMultiplayerRoom() {
    if (socket && socket.connected) socket.emit('room:leave');
    currentRoom = null;
    renderRoomState(null);
  };

  function getPlayerLoadout() {
    const car = SR3D.getActiveCar();
    return {
      carId: car.id,
      paintColor: car.paintColor,
      wheelStyle: car.wheelStyle || 'multi-spoke',
      caliperColor: car.caliperColor || '#ff2244',
      upgrades: car.upgrades,
      avatar: SR3D.profile?.avatar || 'helmet-cyan'
    };
  }

  document.addEventListener('DOMContentLoaded', () => {
    const raceModeSel = document.getElementById('mp-room-race-mode');
    raceModeSel.addEventListener('change', () => {
      document.getElementById('mp-team-names-row').classList.toggle('hidden', raceModeSel.value !== 'team');
    });

    document.getElementById('btn-mp-refresh').addEventListener('click', () => {
      global.SoundEngine.playClick();
      if (socket && socket.connected) socket.emit('room:list', (res) => renderPublicRooms(res?.rooms || []));
      else SR3D.connectMultiplayer();
    });

    document.getElementById('btn-mp-create').addEventListener('click', () => {
      global.SoundEngine.playClick();
      if (!socket || !socket.connected) {
        SR3D.connectMultiplayer();
        return SR3D.showToast('Connecting to multiplayer server...', 'info');
      }
      socket.emit(
        'room:create',
        {
          name: document.getElementById('mp-room-name').value,
          raceMode: raceModeSel.value,
          teamRedName: document.getElementById('mp-team-red-name').value,
          teamBlueName: document.getElementById('mp-team-blue-name').value,
          mapId: document.getElementById('mp-room-map').value,
          targetDistance: parseInt(document.getElementById('mp-room-distance').value, 10),
          maxPlayers: parseInt(document.getElementById('mp-room-max').value, 10),
          isPrivate: document.getElementById('mp-room-private').checked,
          ...getPlayerLoadout()
        },
        (res) => {
          if (!res?.ok) SR3D.showToast(res?.error || 'Could not create room', 'error');
          else {
            renderRoomState(res.room);
            SR3D.showToast(`Room ${res.room.code} created! Share code with friends.`, 'reward');
          }
        }
      );
    });

    const joinByCode = (code) => {
      if (!socket || !socket.connected) {
        SR3D.connectMultiplayer();
        return SR3D.showToast('Connecting to server...', 'info');
      }
      const clean = String(code || '').trim().toUpperCase();
      if (!clean) return SR3D.showToast('Enter a room code (e.g. KTM829)', 'error');
      socket.emit('room:join', { code: clean, ...getPlayerLoadout() }, (res) => {
        if (!res?.ok) SR3D.showToast(res?.error || 'Unable to join room', 'error');
        else {
          renderRoomState(res.room);
          SR3D.showToast(`Joined room ${res.room.code}!`, 'info');
        }
      });
    };

    document.getElementById('btn-mp-join-code').addEventListener('click', () => {
      global.SoundEngine.playClick();
      joinByCode(document.getElementById('mp-join-code').value);
    });

    document.getElementById('mp-rooms-list').addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-join-listed');
      if (!btn) return;
      global.SoundEngine.playClick();
      joinByCode(btn.dataset.code);
    });

    document.getElementById('btn-join-red').addEventListener('click', () => {
      global.SoundEngine.playClick();
      if (socket) socket.emit('room:update-team', { teamKey: 'red' });
    });
    document.getElementById('btn-join-blue').addEventListener('click', () => {
      global.SoundEngine.playClick();
      if (socket) socket.emit('room:update-team', { teamKey: 'blue' });
    });

    document.getElementById('btn-mp-ready').addEventListener('click', () => {
      global.SoundEngine.playClick();
      if (socket) socket.emit('room:toggle-ready');
    });

    document.getElementById('btn-copy-code').addEventListener('click', async () => {
      if (!currentRoom) return;
      try {
        await navigator.clipboard.writeText(currentRoom.code);
        SR3D.showToast(`Copied code: ${currentRoom.code}`, 'info');
      } catch (_) {
        SR3D.showToast(`Room code: ${currentRoom.code}`, 'info');
      }
    });

    document.getElementById('btn-mp-start-race').addEventListener('click', () => {
      global.SoundEngine.playClick();
      if (socket) socket.emit('room:start', (res) => {
        if (!res?.ok) SR3D.showToast(res?.error || 'Cannot start race', 'error');
      });
    });

    document.getElementById('btn-mp-leave-room').addEventListener('click', () => {
      global.SoundEngine.playClick();
      SR3D.leaveMultiplayerRoom();
    });

    document.getElementById('btn-mp-back').addEventListener('click', () => {
      global.SoundEngine.playClick();
      SR3D.leaveMultiplayerRoom();
      if (SR3D.returnToMainMenu) SR3D.returnToMainMenu();
    });
  });
})(window);
