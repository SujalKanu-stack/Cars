/**
 * SPEED RUSH 3D — Daily, Weekly & Global Leaderboards
 */
(function (global) {
  'use strict';

  const SR3D = (global.SR3D = global.SR3D || {});
  let activePeriod = 'global';

  function formatRaceTime(ms) {
    if (!ms || ms <= 0) return '—';
    const secs = ms / 1000;
    const mins = Math.floor(secs / 60);
    const rem = (secs % 60).toFixed(2).padStart(5, '0');
    return mins > 0 ? `${mins}:${rem}` : `${rem}s`;
  }

  SR3D.loadLeaderboard = async function loadLeaderboard(period = activePeriod) {
    activePeriod = period;
    const tbody = document.getElementById('lb-tbody');
    if (!tbody) return;
    tbody.innerHTML = `<tr><td colspan="6" class="empty-msg">Loading ${period} leaderboard...</td></tr>`;

    try {
      const data = await SR3D.apiFetch(`/api/leaderboard?period=${encodeURIComponent(period)}&limit=30`);
      const rows = data.entries || [];
      if (!rows.length) {
        tbody.innerHTML = `<tr><td colspan="6" class="empty-msg">No races recorded for this period yet.</td></tr>`;
        return;
      }

      tbody.innerHTML = rows
        .map((r) => {
          const rankClass = r.rank <= 3 ? `rank-${r.rank}` : '';
          const icon = (SR3D.AVATAR_ICONS && SR3D.AVATAR_ICONS[r.avatar]) || '💠';
          return `
            <tr>
              <td class="${rankClass}">#${r.rank}</td>
              <td>${icon} <strong>${escapeHtml(r.username)}</strong> <span class="lvl-tag">LV ${r.level}</span></td>
              <td>${r.total_wins}</td>
              <td>${formatRaceTime(r.best_time_ms)}</td>
              <td class="neon-cyan">${Number(r.highest_score).toLocaleString()}</td>
              <td class="neon-gold">${Number(r.total_coins).toLocaleString()} 🪙</td>
            </tr>
          `;
        })
        .join('');
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="6" class="form-error">Failed to load leaderboard: ${escapeHtml(err.message)}</td></tr>`;
    }
  };

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (m) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[m]));
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.lb-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        global.SoundEngine.playClick();
        document.querySelectorAll('.lb-tab').forEach((b) => b.classList.toggle('active', b === btn));
        SR3D.loadLeaderboard(btn.dataset.period);
      });
    });

    document.getElementById('btn-lb-refresh').addEventListener('click', () => {
      global.SoundEngine.playClick();
      SR3D.loadLeaderboard(activePeriod);
    });
  });
})(window);
