/**
 * SPEED RUSH 3D — Account, Profile, Economy & Premium 3D Car Showroom
 * Features PMREM studio reflections, 360° drag rotation, zoom, camera presets,
 * brand filtering, paint/wheel/caliper customization, upgrades, and locked-car enforcement.
 */
(function (global) {
  'use strict';

  const AVATAR_ICONS = {
    'helmet-cyan': '💠',
    'helmet-pink': '⚡',
    'helmet-gold': '👑',
    'helmet-green': '🐉',
    'flame-orange': '🔥',
    'cyber-visor': '🕶️'
  };

  const UPGRADE_LABELS = {
    engine: 'Engine Performance',
    accel: 'Acceleration',
    speed: 'Maximum Speed',
    handling: 'Handling',
    braking: 'Braking'
  };

  const SR3D = (global.SR3D = global.SR3D || {});
  SR3D.AVATAR_ICONS = AVATAR_ICONS;
  SR3D.token = localStorage.getItem('sr3d_token') || null;
  SR3D.profile = null;
  SR3D.garage = {
    coins: 3000,
    selectedCarId: 'apex-gtr',
    cars: [],
    upgradeCosts: { 1: 450, 2: 900, 3: 1600, 4: 2800 }
  };

  SR3D.showToast = function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3400);
  };

  SR3D.apiFetch = async function apiFetch(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (SR3D.token) headers.Authorization = `Bearer ${SR3D.token}`;
    const res = await fetch(path, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  };

  SR3D.getActiveCar = function getActiveCar() {
    const list = SR3D.garage.cars || [];
    const found = list.find((c) => c.id === SR3D.garage.selectedCarId && c.unlocked);
    return (
      found ||
      list.find((c) => c.unlocked) || {
        id: 'apex-gtr',
        name: 'Apex GT-R',
        brand: 'Speed Rush',
        category: 'Sports',
        soundProfile: 'supercar',
        paintColor: '#00c8ff',
        wheelStyle: 'multi-spoke',
        caliperColor: '#ff2244',
        baseStats: { speed: 248, accel: 64, handling: 72, braking: 70, engine: 62 },
        upgrades: { engine: 1, accel: 1, speed: 1, handling: 1, braking: 1 },
        unlocked: true
      }
    );
  };

  SR3D.computeEffectiveStats = function computeEffectiveStats(car) {
    const u = car.upgrades || { engine: 1, accel: 1, speed: 1, handling: 1, braking: 1 };
    const b = car.baseStats || { speed: 248, accel: 64, handling: 72, braking: 70, engine: 62 };
    return {
      speed: b.speed + (u.speed - 1) * 10 + (u.engine - 1) * 5,
      accel: Math.min(100, b.accel + (u.accel - 1) * 5 + (u.engine - 1) * 2),
      handling: Math.min(100, b.handling + (u.handling - 1) * 5),
      braking: Math.min(100, b.braking + (u.braking - 1) * 5),
      engine: Math.min(100, b.engine + (u.engine - 1) * 6)
    };
  };

  // ============================================================
  // Account Bar & Profile UI Sync
  // ============================================================
  SR3D.syncAccountUI = function syncAccountUI() {
    const coinsVal = SR3D.profile ? SR3D.profile.coins : SR3D.garage.coins;
    const topCoins = document.getElementById('top-coins');
    const garageCoins = document.getElementById('garage-coins');
    if (topCoins) topCoins.textContent = Number(coinsVal || 0).toLocaleString();
    if (garageCoins) garageCoins.textContent = Number(coinsVal || 0).toLocaleString();

    const activeCar = SR3D.getActiveCar();
    const topCar = document.getElementById('top-car-name');
    if (topCar) topCar.textContent = activeCar.name;

    const btnOpenAuth = document.getElementById('btn-open-auth');
    const userBadgeBtn = document.getElementById('user-badge-btn');
    const careerBadge = document.getElementById('career-stage-badge');

    if (SR3D.profile) {
      btnOpenAuth.classList.add('hidden');
      userBadgeBtn.classList.remove('hidden');
      document.getElementById('top-avatar').textContent = AVATAR_ICONS[SR3D.profile.avatar] || '💠';
      document.getElementById('top-username').textContent = SR3D.profile.username;
      document.getElementById('top-level').textContent = `LV ${SR3D.profile.level}`;
      if (careerBadge) careerBadge.textContent = `STAGE ${SR3D.profile.career_stage} / 6`;
    } else {
      btnOpenAuth.classList.remove('hidden');
      userBadgeBtn.classList.add('hidden');
      if (careerBadge) careerBadge.textContent = 'STAGE 1 / 6';
    }

    renderProfileScreen();
    if (SR3D.refreshPlayerIdentity) SR3D.refreshPlayerIdentity();
  };

  function renderProfileScreen() {
    const guestNotice = document.getElementById('profile-guest-notice');
    const content = document.getElementById('profile-content');
    if (!guestNotice || !content) return;

    if (!SR3D.profile) {
      guestNotice.classList.remove('hidden');
      content.classList.add('hidden');
      return;
    }

    guestNotice.classList.add('hidden');
    content.classList.remove('hidden');

    const p = SR3D.profile;
    document.getElementById('profile-avatar-preview').textContent = AVATAR_ICONS[p.avatar] || '💠';
    document.getElementById('profile-username').textContent = p.username;
    document.getElementById('profile-level-badge').textContent = `LEVEL ${p.level} • ${p.xp} XP`;
    document.getElementById('profile-email').textContent = p.email;
    document.getElementById('pstat-races').textContent = String(p.total_races);
    document.getElementById('pstat-wins').textContent = String(p.total_wins);
    document.getElementById('pstat-coins').textContent = Number(p.coins).toLocaleString();
    document.getElementById('pstat-career').textContent = `Stage ${p.career_stage}/6`;

    document.querySelectorAll('.avatar-opt').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.avatar === p.avatar);
    });

    const achBox = document.getElementById('profile-achievements');
    const achs = Array.isArray(p.achievements) ? p.achievements : [];
    achBox.innerHTML = achs.length
      ? achs.map((a) => `<div class="ach-pill">🏅 ${a}</div>`).join('')
      : `<span class="empty-msg">Win races or hit 250+ KM/H to unlock achievements!</span>`;

    const histBox = document.getElementById('profile-history');
    const races = Array.isArray(p.recent_races) ? p.recent_races : [];
    histBox.innerHTML = races.length
      ? races
          .map(
            (r) =>
              `<div class="history-row">
                <span><strong>${r.mode.toUpperCase()}</strong> • ${r.map_id}${r.team_name ? ` (${r.team_name})` : ''}</span>
                <span>${r.score.toLocaleString()} pts (+${r.coins_earned} 🪙)</span>
              </div>`
          )
          .join('')
      : `<span class="empty-msg">No races recorded yet.</span>`;
  }

  SR3D.loadSessionAndGarage = async function loadSessionAndGarage() {
    if (SR3D.token) {
      try {
        const me = await SR3D.apiFetch('/api/auth/me');
        SR3D.profile = me.profile;
      } catch (_) {
        SR3D.token = null;
        localStorage.removeItem('sr3d_token');
        SR3D.profile = null;
      }
    }

    try {
      const garageData = await SR3D.apiFetch('/api/garage');
      SR3D.garage = garageData;
      if (SR3D.profile) {
        SR3D.profile.coins = garageData.coins;
        SR3D.profile.selected_car_id = garageData.selectedCarId;
      }
    } catch (err) {
      console.warn('[Showroom Fetch Warning]', err.message);
    }

    SR3D.syncAccountUI();
    if (SR3D.onGarageUpdated) SR3D.onGarageUpdated();
  };

  // ============================================================
  // Premium 3D Reflective Showroom Studio
  // ============================================================
  let gScene, gCamera, gRenderer, gCarWrapper;
  let gCurrentCarObj = null;
  let gInspectedCarId = 'apex-gtr';
  let gBrandFilter = 'ALL';
  let gCamMode = 'auto';
  let gOrbitYaw = Math.PI * 0.78;
  let gOrbitPitch = 0.2;
  let gZoomDist = 7.4;
  let gDragging = false;
  let gLastX = 0;
  let gLastY = 0;
  let gInitialized = false;
  let gAnimFrame = null;

  function initGarage3D() {
    if (gInitialized) return;
    const container = document.getElementById('garage-canvas-container');
    if (!container) return;

    gScene = new THREE.Scene();
    gScene.background = new THREE.Color(0x0a0e1a);

    const w = container.clientWidth || 680;
    const h = container.clientHeight || 420;
    gCamera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);

    gRenderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    gRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    gRenderer.setSize(w, h);
    gRenderer.shadowMap.enabled = true;
    gRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    gRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    gRenderer.toneMappingExposure = 1.08;
    if (typeof THREE.sRGBEncoding !== 'undefined') gRenderer.outputEncoding = THREE.sRGBEncoding;
    container.appendChild(gRenderer.domElement);

    // Apply procedural studio PMREM reflection map for glossy clearcoat paint!
    const envTex = global.CarModels.createReflectionEnvMap(gRenderer, 'showroom');
    if (envTex) gScene.environment = envTex;

    // Showroom studio lighting
    gScene.add(new THREE.AmbientLight(0xb8d4ff, 0.45));
    const keySpot = new THREE.SpotLight(0xffffff, 2.1, 28, Math.PI / 4, 0.45);
    keySpot.position.set(5, 9, 6);
    keySpot.castShadow = true;
    gScene.add(keySpot);

    const cyanRim = new THREE.PointLight(0x00d8ff, 1.4, 18);
    cyanRim.position.set(-6, 3.2, -5);
    gScene.add(cyanRim);

    const warmRim = new THREE.PointLight(0xff6b00, 1.15, 16);
    warmRim.position.set(6, 2.6, -4);
    gScene.add(warmRim);

    // Reflective showroom turntable floor & neon ring
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(14, 64).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x0e1322, metalness: 0.82, roughness: 0.2 })
    );
    floor.position.y = -0.18;
    floor.receiveShadow = true;
    gScene.add(floor);

    const stage = new THREE.Mesh(
      new THREE.CylinderGeometry(3.55, 3.72, 0.18, 64),
      new THREE.MeshStandardMaterial({ color: 0x161e36, metalness: 0.85, roughness: 0.16 })
    );
    stage.position.y = -0.09;
    stage.receiveShadow = true;
    gScene.add(stage);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(3.46, 3.6, 64).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff, side: THREE.DoubleSide })
    );
    ring.position.y = 0.01;
    gScene.add(ring);

    // Showroom neon backdrop wall panels
    const wall = new THREE.Mesh(
      new THREE.CylinderGeometry(11.5, 11.5, 6.5, 32, 1, true, Math.PI * 0.7, Math.PI * 1.6),
      new THREE.MeshStandardMaterial({ color: 0x11172a, roughness: 0.6, side: THREE.BackSide })
    );
    wall.position.y = 3.0;
    gScene.add(wall);

    // Glowing overhead light bar
    const lightBar = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 0.1, 0.55),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    lightBar.position.set(0, 4.6, 0);
    gScene.add(lightBar);

    gCarWrapper = new THREE.Group();
    gScene.add(gCarWrapper);

    // 360° drag rotation + wheel zoom
    const domEl = gRenderer.domElement;
    domEl.addEventListener('pointerdown', (e) => {
      gDragging = true;
      gCamMode = 'manual';
      document.querySelectorAll('.cam-btn').forEach((b) => b.classList.remove('active'));
      gLastX = e.clientX;
      gLastY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (!gDragging) return;
      gOrbitYaw -= (e.clientX - gLastX) * 0.01;
      gOrbitPitch = Math.max(0.08, Math.min(1.2, gOrbitPitch + (e.clientY - gLastY) * 0.008));
      gLastX = e.clientX;
      gLastY = e.clientY;
    });
    window.addEventListener('pointerup', () => { gDragging = false; });

    domEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      gZoomDist = Math.max(4.0, Math.min(11.5, gZoomDist + e.deltaY * 0.004));
    }, { passive: false });

    window.addEventListener('resize', resizeGarage3D);
    gInitialized = true;
  }

  function resizeGarage3D() {
    if (!gInitialized) return;
    const container = document.getElementById('garage-canvas-container');
    if (!container || container.clientWidth === 0) return;
    gCamera.aspect = container.clientWidth / (container.clientHeight || 420);
    gCamera.updateProjectionMatrix();
    gRenderer.setSize(container.clientWidth, container.clientHeight || 420);
  }

  function renderGarageLoop() {
    if (!document.getElementById('garage-screen').classList.contains('hidden')) {
      if (gCamMode === 'auto') gOrbitYaw += 0.0065;

      const dist =
        gCamMode === 'interior' ? 2.15 :
        gCamMode === 'top' ? Math.max(6.2, gZoomDist + 1.2) :
        gZoomDist;
      const pitch =
        gCamMode === 'front' ? 0.16 :
        gCamMode === 'side' ? 0.14 :
        gCamMode === 'rear' ? 0.2 :
        gCamMode === 'interior' ? 0.42 :
        gCamMode === 'top' ? 1.25 : gOrbitPitch;
      const yaw =
        gCamMode === 'front' ? Math.PI :
        gCamMode === 'side' ? Math.PI / 2 :
        gCamMode === 'rear' ? 0 :
        gCamMode === 'interior' ? 0.55 : gOrbitYaw;

      gCamera.position.x = Math.sin(yaw) * Math.cos(pitch) * dist;
      gCamera.position.y = Math.sin(pitch) * dist + (gCamMode === 'interior' ? 0.6 : 0.45);
      gCamera.position.z = Math.cos(yaw) * Math.cos(pitch) * dist;
      gCamera.lookAt(0, gCamMode === 'interior' ? 0.72 : 0.55, 0);

      gRenderer.render(gScene, gCamera);
      gAnimFrame = requestAnimationFrame(renderGarageLoop);
    } else {
      gAnimFrame = null;
    }
  }

  function displayCarIn3D(car) {
    if (!gInitialized) initGarage3D();
    while (gCarWrapper.children.length > 0) {
      const old = gCarWrapper.children[0];
      gCarWrapper.remove(old);
      old.traverse((obj) => {
        if (obj.geometry && !obj.geometry.userData?.shared) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => { if (m && !m.userData?.shared) m.dispose(); });
        }
      });
    }
    gCurrentCarObj = global.CarModels.buildCarMesh(car.id, car.paintColor, {
      wheelStyle: car.wheelStyle || 'multi-spoke',
      caliperColor: car.caliperColor || '#ff2244'
    });
    gCarWrapper.add(gCurrentCarObj.group);
  }

  function renderGarageDetails() {
    const allCars = SR3D.garage.cars || [];
    const filtered = gBrandFilter === 'ALL'
      ? allCars
      : allCars.filter((c) => c.brand.includes(gBrandFilter) || c.category === gBrandFilter);
    const car = allCars.find((c) => c.id === gInspectedCarId) || filtered[0] || allCars[0];
    if (!car) return;

    gInspectedCarId = car.id;
    displayCarIn3D(car);

    document.getElementById('garage-car-category').textContent = `${car.brand.toUpperCase()} • ${car.category.toUpperCase()}`;
    document.getElementById('garage-car-name').textContent = car.name;
    document.getElementById('garage-car-inspired').textContent = car.inspiredBy || '';
    document.getElementById('garage-car-desc').textContent = car.description;
    document.getElementById('garage-coins').textContent = Number(
      SR3D.profile ? SR3D.profile.coins : SR3D.garage.coins
    ).toLocaleString();

    const eff = SR3D.computeEffectiveStats(car);
    document.getElementById('stat-speed-val').textContent = `${eff.speed}`;
    document.getElementById('stat-speed-bar').style.width = `${Math.min(100, (eff.speed / 430) * 100)}%`;
    document.getElementById('stat-accel-val').textContent = `${eff.accel}`;
    document.getElementById('stat-accel-bar').style.width = `${eff.accel}%`;
    document.getElementById('stat-handling-val').textContent = `${eff.handling}`;
    document.getElementById('stat-handling-bar').style.width = `${eff.handling}%`;
    document.getElementById('stat-braking-val').textContent = `${eff.braking}`;
    document.getElementById('stat-braking-bar').style.width = `${eff.braking}%`;
    document.getElementById('stat-engine-val').textContent = `${eff.engine}`;
    document.getElementById('stat-engine-bar').style.width = `${eff.engine}%`;

    document.querySelectorAll('#garage-color-swatches .swatch').forEach((s) => {
      s.classList.toggle('active', s.dataset.color.toLowerCase() === (car.paintColor || '').toLowerCase());
    });
    document.getElementById('garage-custom-color').value = car.paintColor || '#00c8ff';
    document.getElementById('select-wheel-style').value = car.wheelStyle || 'multi-spoke';
    document.getElementById('picker-caliper-color').value = car.caliperColor || '#ff2244';

    const upgList = document.getElementById('garage-upgrades-list');
    const costs = SR3D.garage.upgradeCosts || { 1: 450, 2: 900, 3: 1600, 4: 2800 };
    upgList.innerHTML = Object.entries(UPGRADE_LABELS)
      .map(([key, label]) => {
        const lvl = car.upgrades[key] || 1;
        const isMax = lvl >= 5;
        const cost = costs[lvl] || 0;
        const pips = [1, 2, 3, 4, 5].map((n) => `<span class="pip ${n <= lvl ? 'filled' : ''}"></span>`).join('');
        return `
          <div class="upgrade-row">
            <div class="upgrade-meta">
              <span>${label} (Lv ${lvl}/5)</span>
              <div class="upgrade-pips">${pips}</div>
            </div>
            <button class="btn btn-sm ${isMax ? 'btn-outline' : 'btn-secondary'} btn-upgrade-stat"
              data-stat="${key}" ${!car.unlocked || isMax ? 'disabled' : ''}>
              ${isMax ? 'MAXED' : `${cost} 🪙`}
            </button>
          </div>`;
      })
      .join('');

    const ctaBtn = document.getElementById('btn-garage-action');
    if (!car.unlocked) {
      ctaBtn.textContent = `🛒 BUY NOW — ${car.price.toLocaleString()} 🪙`;
      ctaBtn.className = 'btn btn-orange btn-glow full-width';
      ctaBtn.disabled = false;
    } else if (car.selected) {
      ctaBtn.textContent = '✓ EQUIPPED FOR RACING';
      ctaBtn.className = 'btn btn-secondary full-width';
      ctaBtn.disabled = true;
    } else {
      ctaBtn.textContent = 'SELECT CAR FOR RACE';
      ctaBtn.className = 'btn btn-primary btn-glow full-width';
      ctaBtn.disabled = false;
    }

    const strip = document.getElementById('garage-car-strip');
    strip.innerHTML = filtered
      .map(
        (c) => `
      <div class="car-thumb ${c.id === gInspectedCarId ? 'active' : ''}" data-car-id="${c.id}">
        <div class="car-thumb-top">
          <span>${c.category}</span>
          <span>${c.baseStats.speed}</span>
        </div>
        <strong>${c.name}</strong>
        <span class="car-thumb-status ${c.unlocked ? 'owned' : ''}">
          ${c.selected ? '★ EQUIPPED' : c.unlocked ? 'OWNED' : `🔒 ${c.price.toLocaleString()} 🪙`}
        </span>
      </div>`
      )
      .join('');
  }

  SR3D.openGarage = async function openGarage() {
    if (!SR3D.garage.cars.length) await SR3D.loadSessionAndGarage();
    gInspectedCarId = SR3D.garage.selectedCarId || 'apex-gtr';
    initGarage3D();
    renderGarageDetails();
    setTimeout(() => {
      resizeGarage3D();
      if (!gAnimFrame) renderGarageLoop();
    }, 30);
  };

  function bindGarageAndAuthEvents() {
    document.getElementById('brand-filter-bar').addEventListener('click', (e) => {
      const btn = e.target.closest('.brand-pill');
      if (!btn) return;
      global.SoundEngine.playClick();
      gBrandFilter = btn.dataset.brand;
      document.querySelectorAll('.brand-pill').forEach((b) => b.classList.toggle('active', b === btn));
      const all = SR3D.garage.cars || [];
      const firstMatch = gBrandFilter === 'ALL' ? all[0] : all.find((c) => c.brand.includes(gBrandFilter) || c.category === gBrandFilter);
      if (firstMatch) gInspectedCarId = firstMatch.id;
      renderGarageDetails();
    });

    document.getElementById('btn-zoom-in').addEventListener('click', () => {
      gZoomDist = Math.max(4.0, gZoomDist - 0.8);
    });
    document.getElementById('btn-zoom-out').addEventListener('click', () => {
      gZoomDist = Math.min(11.5, gZoomDist + 0.8);
    });

    document.querySelectorAll('.cam-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        global.SoundEngine.playClick();
        gCamMode = btn.dataset.cam;
        document.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    document.getElementById('garage-car-strip').addEventListener('click', (e) => {
      const card = e.target.closest('.car-thumb');
      if (!card) return;
      global.SoundEngine.playClick();
      gInspectedCarId = card.dataset.carId;
      renderGarageDetails();
    });

    const applyPaint = async (color) => {
      const car = SR3D.garage.cars.find((c) => c.id === gInspectedCarId);
      if (!car) return;
      if (gCurrentCarObj) gCurrentCarObj.setColor(color);
      if (!SR3D.token) return SR3D.showToast('Previewing paint — Sign in to save!', 'info');
      if (!car.unlocked) return SR3D.showToast('Purchase this car first to save paint!', 'error');
      try {
        SR3D.garage = await SR3D.apiFetch('/api/garage/color', {
          method: 'POST',
          body: JSON.stringify({ carId: car.id, color })
        });
        renderGarageDetails();
        SR3D.syncAccountUI();
        if (SR3D.onGarageUpdated) SR3D.onGarageUpdated();
      } catch (err) {
        SR3D.showToast(err.message, 'error');
      }
    };

    document.querySelectorAll('#garage-color-swatches .swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        global.SoundEngine.playClick();
        applyPaint(btn.dataset.color);
      });
    });
    document.getElementById('garage-custom-color').addEventListener('change', (e) => applyPaint(e.target.value));

    const applyWheels = async () => {
      const car = SR3D.garage.cars.find((c) => c.id === gInspectedCarId);
      if (!car) return;
      const wheelStyle = document.getElementById('select-wheel-style').value;
      const caliperColor = document.getElementById('picker-caliper-color').value;
      car.wheelStyle = wheelStyle;
      car.caliperColor = caliperColor;
      displayCarIn3D(car);
      if (!SR3D.token) return SR3D.showToast('Previewing wheels — Sign in to save!', 'info');
      if (!car.unlocked) return SR3D.showToast('Purchase car first to save custom wheels!', 'error');
      try {
        SR3D.garage = await SR3D.apiFetch('/api/garage/wheels', {
          method: 'POST',
          body: JSON.stringify({ carId: car.id, wheelStyle, caliperColor })
        });
        renderGarageDetails();
        if (SR3D.onGarageUpdated) SR3D.onGarageUpdated();
        SR3D.showToast('Wheels & calipers saved!', 'info');
      } catch (err) {
        SR3D.showToast(err.message, 'error');
      }
    };
    document.getElementById('select-wheel-style').addEventListener('change', applyWheels);
    document.getElementById('picker-caliper-color').addEventListener('change', applyWheels);

    document.getElementById('garage-upgrades-list').addEventListener('click', async (e) => {
      const btn = e.target.closest('.btn-upgrade-stat');
      if (!btn || btn.disabled) return;
      if (!SR3D.token) {
        SR3D.showToast('Sign in to buy performance upgrades!', 'error');
        return SR3D.openAuthModal('login');
      }
      try {
        SR3D.garage = await SR3D.apiFetch('/api/garage/upgrade', {
          method: 'POST',
          body: JSON.stringify({ carId: gInspectedCarId, stat: btn.dataset.stat })
        });
        if (SR3D.profile) SR3D.profile.coins = SR3D.garage.coins;
        global.SoundEngine.playCoin();
        SR3D.showToast('Performance upgrade installed!', 'reward');
        renderGarageDetails();
        SR3D.syncAccountUI();
        if (SR3D.onGarageUpdated) SR3D.onGarageUpdated();
      } catch (err) {
        SR3D.showToast(err.message, 'error');
      }
    });

    document.getElementById('btn-garage-action').addEventListener('click', async () => {
      const car = SR3D.garage.cars.find((c) => c.id === gInspectedCarId);
      if (!car) return;
      if (!SR3D.token) {
        SR3D.showToast('Sign in or create an account to purchase cars!', 'error');
        return SR3D.openAuthModal('login');
      }
      try {
        if (!car.unlocked) {
          SR3D.garage = await SR3D.apiFetch('/api/garage/buy', {
            method: 'POST',
            body: JSON.stringify({ carId: car.id })
          });
          global.SoundEngine.playCoin();
          SR3D.showToast(`Purchased ${car.name}!`, 'reward');
        } else {
          SR3D.garage = await SR3D.apiFetch('/api/garage/select', {
            method: 'POST',
            body: JSON.stringify({ carId: car.id })
          });
          global.SoundEngine.playClick();
          SR3D.showToast(`Equipped ${car.name}!`, 'info');
        }
        if (SR3D.profile) {
          SR3D.profile.coins = SR3D.garage.coins;
          SR3D.profile.selected_car_id = SR3D.garage.selectedCarId;
        }
        renderGarageDetails();
        SR3D.syncAccountUI();
        if (SR3D.onGarageUpdated) SR3D.onGarageUpdated();
      } catch (err) {
        SR3D.showToast(err.message, 'error');
      }
    });

    // Auth Modal & Forms
    const authModal = document.getElementById('auth-modal');
    const loginForm = document.getElementById('login-form');
    const regForm = document.getElementById('register-form');
    const tabLogin = document.getElementById('tab-login');
    const tabReg = document.getElementById('tab-register');

    SR3D.openAuthModal = (tab = 'login') => {
      authModal.classList.remove('hidden');
      const isLogin = tab === 'login';
      tabLogin.classList.toggle('active', isLogin);
      tabReg.classList.toggle('active', !isLogin);
      loginForm.classList.toggle('hidden', !isLogin);
      regForm.classList.toggle('hidden', isLogin);
      document.getElementById('login-error').classList.add('hidden');
      document.getElementById('reg-error').classList.add('hidden');
    };

    document.getElementById('btn-open-auth').addEventListener('click', () => SR3D.openAuthModal('login'));
    document.getElementById('btn-profile-auth').addEventListener('click', () => SR3D.openAuthModal('register'));
    document.getElementById('btn-close-auth').addEventListener('click', () => authModal.classList.add('hidden'));
    tabLogin.addEventListener('click', () => SR3D.openAuthModal('login'));
    tabReg.addEventListener('click', () => SR3D.openAuthModal('register'));

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('login-error');
      errBox.classList.add('hidden');
      try {
        const res = await SR3D.apiFetch('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            identifier: document.getElementById('login-identifier').value,
            password: document.getElementById('login-password').value
          })
        });
        SR3D.token = res.token;
        localStorage.setItem('sr3d_token', res.token);
        SR3D.profile = res.profile;
        authModal.classList.add('hidden');
        await SR3D.loadSessionAndGarage();
        if (SR3D.refreshSocketAuth) SR3D.refreshSocketAuth();
        SR3D.showToast(`Welcome back, ${res.profile.username}!`, 'info');
      } catch (err) {
        errBox.textContent = err.message.includes('Invalid')
          ? `${err.message} — New here? Click the REGISTER tab above!`
          : err.message;
        errBox.classList.remove('hidden');
      }
    });

    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('reg-error');
      errBox.classList.add('hidden');
      try {
        const res = await SR3D.apiFetch('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            username: document.getElementById('reg-username').value,
            email: document.getElementById('reg-email').value,
            password: document.getElementById('reg-password').value
          })
        });
        SR3D.token = res.token;
        localStorage.setItem('sr3d_token', res.token);
        SR3D.profile = res.profile;
        authModal.classList.add('hidden');
        await SR3D.loadSessionAndGarage();
        if (SR3D.refreshSocketAuth) SR3D.refreshSocketAuth();
        global.SoundEngine.playCoin();
        SR3D.showToast('Account created! +3,000 starter coins', 'reward');
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
      }
    });

    document.getElementById('avatar-picker').addEventListener('click', async (e) => {
      const btn = e.target.closest('.avatar-opt');
      if (!btn || !SR3D.token) return;
      try {
        const res = await SR3D.apiFetch('/api/profile/avatar', {
          method: 'PATCH',
          body: JSON.stringify({ avatar: btn.dataset.avatar })
        });
        SR3D.profile = res.profile;
        SR3D.syncAccountUI();
        global.SoundEngine.playClick();
      } catch (err) {
        SR3D.showToast(err.message, 'error');
      }
    });

    document.getElementById('btn-logout').addEventListener('click', async () => {
      SR3D.token = null;
      SR3D.profile = null;
      localStorage.removeItem('sr3d_token');
      await SR3D.loadSessionAndGarage();
      if (SR3D.refreshSocketAuth) SR3D.refreshSocketAuth();
      SR3D.showToast('Signed out', 'info');
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindGarageAndAuthEvents();
    SR3D.loadSessionAndGarage();
  });
})(window);
