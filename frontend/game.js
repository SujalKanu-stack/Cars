/**
 * SPEED RUSH 3D — AAA Winding Himalayan & Kathmandu 3D Racing Engine (V4)
 * Features: Continuous 3D curved roads (S-curves, hairpins, climbs, descents, bridges),
 * 4 Tunnel/Cave types (Concrete, Rock, Dark, Cave) with real ConvolverNode Reverb,
 * Smooth lofted cars with visual damage, intelligent overtaking AI, impulse car-to-car
 * collisions with debris/glass shards, 5-channel audio mixer, and full Multiplayer!
 */
(() => {
  'use strict';

  const SR3D = (window.SR3D = window.SR3D || {});

  const STORAGE_KEYS = {
    BEST_SCORE: 'speedRush3d_bestScore',
    SETTINGS: 'speedRush3d_settings'
  };

  const KATHMANDU_TRACKS = [
    {
      id: 'ktm-city',
      name: 'Kathmandu City Circuit',
      subtitle: 'Curving Urban Boulevard • Bridges, Tunnels & Heritage',
      skyTop: '#16386e',
      skyHorizon: '#b9d4ee',
      sunColor: '#ffe8b6',
      fogColor: 0x9bb8d4,
      fogDensity: 0.0022,
      roadTheme: { asphalt: '#272b34', accent: '#f59e0b', lanes: 4, curbStripes: false, zebra: true },
      terrainColor: '#6d5e50',
      terrainType: 'brick-plaza',
      roadWidth: 14.8,
      lanes: [-5.1, -1.7, 1.7, 5.1],
      scenery: 'ktm-city',
      challenge: 'Score 2,800+ points (+600 🪙)',
      gradient: 'linear-gradient(135deg, #1e3a8a, #b45309)'
    },
    {
      id: 'pashupatinath',
      name: 'Pashupatinath Road',
      subtitle: 'Golden Pagoda • Bagmati Bridge & Rock Cave',
      skyTop: '#243c6a',
      skyHorizon: '#f2b880',
      sunColor: '#ffd166',
      fogColor: 0xcfa985,
      fogDensity: 0.0022,
      roadTheme: { asphalt: '#2c2928', accent: '#f5b925', lanes: 4, brickBorder: true, zebra: true },
      terrainColor: '#2d6a38',
      terrainType: 'grass',
      roadWidth: 14.6,
      lanes: [-5.0, -1.7, 1.7, 5.0],
      scenery: 'pashupatinath',
      challenge: 'Hit 240+ KM/H (+700 🪙)',
      gradient: 'linear-gradient(135deg, #7c2d12, #eab308)'
    },
    {
      id: 'boudhanath',
      name: 'Boudhanath Circuit',
      subtitle: 'Great Stupa • Prayer Flags & Ring Road Tunnel',
      skyTop: '#0e478c',
      skyHorizon: '#9fd1ff',
      sunColor: '#fff5d6',
      fogColor: 0x8dbce3,
      fogDensity: 0.002,
      roadTheme: { asphalt: '#2a2e38', accent: '#ef4444', lanes: 4, brickBorder: true, zebra: true },
      terrainColor: '#6b4735',
      terrainType: 'brick-plaza',
      roadWidth: 14.8,
      lanes: [-5.1, -1.7, 1.7, 5.1],
      scenery: 'boudhanath',
      challenge: 'Reach 1,800m distance (+800 🪙)',
      gradient: 'linear-gradient(135deg, #0284c7, #dc2626)'
    },
    {
      id: 'swayambhunath',
      name: 'Swayambhunath Mountain Road',
      subtitle: 'Sharp Switchbacks • Hill Cave & Rock Tunnel',
      skyTop: '#1c2a54',
      skyHorizon: '#f59e0b',
      sunColor: '#fb7185',
      fogColor: 0x7e6b73,
      fogDensity: 0.0026,
      roadTheme: { asphalt: '#262b33', accent: '#ff7b00', lanes: 3, curbStripes: false, zebra: false },
      terrainColor: '#255c2e',
      terrainType: 'terrace',
      roadWidth: 12.6,
      lanes: [-3.8, 0, 3.8],
      scenery: 'swayambhunath',
      challenge: 'Finish 2,000m climb (+900 🪙)',
      gradient: 'linear-gradient(135deg, #166534, #ea580c)'
    },
    {
      id: 'nagarkot',
      name: 'Nagarkot Mountain Racing',
      subtitle: 'Hairpin Climbs • Waterfalls, Rock Tunnel & Long Cave',
      skyTop: '#0c4a8a',
      skyHorizon: '#ffd29d',
      sunColor: '#fef08a',
      fogColor: 0x92b4d4,
      fogDensity: 0.0019,
      roadTheme: { asphalt: '#232830', accent: '#ffd000', lanes: 3, curbStripes: false, zebra: false },
      terrainColor: '#2f6d2c',
      terrainType: 'terrace',
      roadWidth: 12.6,
      lanes: [-3.8, 0, 3.8],
      scenery: 'nagarkot',
      challenge: 'Win on Nagarkot Highway (+1,100 🪙)',
      gradient: 'linear-gradient(135deg, #15803d, #f97316)'
    },
    {
      id: 'bhaktapur',
      name: 'Bhaktapur Heritage Circuit',
      subtitle: 'Chicanes • Nyatapola Pagoda & Heritage Tunnel',
      skyTop: '#144482',
      skyHorizon: '#c9dff4',
      sunColor: '#fde68a',
      fogColor: 0xa6c2db,
      fogDensity: 0.002,
      roadTheme: { asphalt: '#2b2524', accent: '#f59e0b', lanes: 4, brickBorder: true, zebra: true },
      terrainColor: '#a84d35',
      terrainType: 'brick-plaza',
      roadWidth: 14.6,
      lanes: [-5.1, -1.7, 1.7, 5.1],
      scenery: 'bhaktapur',
      challenge: 'Win Heritage Circuit (+1,200 🪙)',
      gradient: 'linear-gradient(135deg, #9a3412, #0ea5e9)'
    }
  ];

  const QUALITY_PRESETS = {
    high: { pixelRatio: Math.min(window.devicePixelRatio || 1, 2), shadows: true, particleMult: 1.0 },
    medium: { pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5), shadows: true, particleMult: 0.7 },
    low: { pixelRatio: 1, shadows: false, particleMult: 0.4 }
  };

  const DIFFICULTY_SPEED_BOOST = { easy: -18, medium: 0, hard: 22, pro: 42 };
  const STATE = { MENU: 'MENU', COUNTDOWN: 'COUNTDOWN', PLAYING: 'PLAYING', PAUSED: 'PAUSED', GAMEOVER: 'GAMEOVER' };

  const dom = {
    container: document.getElementById('game-container'),
    topBar: document.getElementById('top-account-bar'),
    speedVignette: document.getElementById('speed-vignette'),
    nitroVignette: document.getElementById('nitro-vignette'),
    crashFlash: document.getElementById('crash-flash'),

    mainMenu: document.getElementById('main-menu'),
    modeScreen: document.getElementById('mode-screen'),
    mapScreen: document.getElementById('map-screen'),
    garageScreen: document.getElementById('garage-screen'),
    mpScreen: document.getElementById('multiplayer-screen'),
    lbScreen: document.getElementById('leaderboard-screen'),
    profileScreen: document.getElementById('profile-screen'),
    howToModal: document.getElementById('how-to-play-modal'),
    settingsModal: document.getElementById('settings-modal'),
    countdownOverlay: document.getElementById('countdown-overlay'),
    countdownText: document.getElementById('countdown-text'),
    pauseModal: document.getElementById('pause-modal'),
    gameoverModal: document.getElementById('gameover-modal'),

    menuBestScore: document.getElementById('menu-best-score'),
    mapsGrid: document.getElementById('maps-grid'),
    selectedMapSummary: document.getElementById('selected-map-summary'),
    selectDifficulty: document.getElementById('select-difficulty'),

    toggleSfx: document.getElementById('toggle-sfx'),
    toggleMusic: document.getElementById('toggle-music'),
    toggleCycle: document.getElementById('toggle-cycle'),
    toggleSsr: document.getElementById('toggle-ssr'),
    toggleBloom: document.getElementById('toggle-bloom'),
    toggleClouds: document.getElementById('toggle-clouds'),
    toggleRain: document.getElementById('toggle-rain'),
    toggleDynRes: document.getElementById('toggle-dynres'),
    selectQuality: document.getElementById('select-quality'),
    selectTouch: document.getElementById('select-touch'),
    volMaster: document.getElementById('vol-master'),
    volEngine: document.getElementById('vol-engine'),
    volMusic: document.getElementById('vol-music'),
    volEnv: document.getElementById('vol-env'),
    volSfx: document.getElementById('vol-sfx'),

    hud: document.getElementById('hud'),
    hudDriverName: document.getElementById('hud-driver-name'),
    hudPosPanel: document.getElementById('hud-pos-panel'),
    hudPosition: document.getElementById('hud-position'),
    hudLapPanel: document.getElementById('hud-lap-panel'),
    hudLap: document.getElementById('hud-lap'),
    hudTeamPanel: document.getElementById('hud-team-panel'),
    hudTeamScores: document.getElementById('hud-team-scores'),
    hudScore: document.getElementById('hud-score'),
    hudDistLabel: document.getElementById('hud-dist-label'),
    hudDistance: document.getElementById('hud-distance'),
    hudTimerLabel: document.getElementById('hud-timer-label'),
    hudBest: document.getElementById('hud-best'),
    hudHealthBar: document.getElementById('hud-health-bar'),
    hudNitroTag: document.getElementById('hud-nitro-tag'),
    hudNitroBar: document.getElementById('hud-nitro-bar'),
    turnWarningBanner: document.getElementById('turn-warning-banner'),
    driftBanner: document.getElementById('drift-banner'),
    hudSpeed: document.getElementById('hud-speed'),
    hudGear: document.getElementById('hud-gear'),
    hudRpmBar: document.getElementById('hud-rpm-bar'),
    speedArcFill: document.getElementById('speed-arc-fill'),
    btnHudCam: document.getElementById('btn-hud-cam'),
    btnHudSound: document.getElementById('btn-hud-sound'),
    btnPause: document.getElementById('btn-pause'),

    newRecordBadge: document.getElementById('new-record-badge'),
    rewardBanner: document.getElementById('reward-banner'),
    winningTeamBanner: document.getElementById('winning-team-banner'),
    goTitle: document.getElementById('go-title'),
    goSubtitle: document.getElementById('go-subtitle'),
    goChallengeBox: document.getElementById('go-challenge-box'),
    goScore: document.getElementById('go-score'),
    goBest: document.getElementById('go-best'),
    goDistance: document.getElementById('go-distance'),
    goTopSpeed: document.getElementById('go-top-speed'),
    mpResultsWrap: document.getElementById('mp-results-table-wrap'),
    mpResultsList: document.getElementById('mp-results-list'),

    mobileControls: document.getElementById('mobile-controls'),
    touchLeft: document.getElementById('touch-left'),
    touchRight: document.getElementById('touch-right'),
    touchHandbrake: document.getElementById('touch-handbrake'),
    touchGas: document.getElementById('touch-gas'),
    touchBrake: document.getElementById('touch-brake'),
    touchNitro: document.getElementById('touch-nitro')
  };

  const game = {
    state: STATE.MENU,
    mode: 'endless',
    mapId: 'ktm-city',
    difficulty: 'medium',
    careerStageAttempted: 1,
    targetDistance: 0,
    targetTimeMs: 46000,
    totalLaps: 2,
    bestScore: 0,
    score: 0,
    distance: 0, // Total distance traveled (arc length S)
    playerLat: 0, // Lateral offset on road
    latVel: 0, // Lateral velocity for realistic bounce impulses & drifting!
    speedKmh: 0,
    topSpeedKmh: 0,
    elapsedRaceTime: 0,
    driftSeconds: 0,
    health: 100,
    invulnTimer: 0,
    nitro: 100,
    isNitroActive: false,
    camMode: 0,
    camRoll: 0,
    menuAngle: 0,
    cameraShake: 0,
    spawnTimer: 0,
    countdownTimer: null,
    mpRoom: null,
    mpMySocketId: null,
    mpFinishSent: false,
    settings: {
      sfx: true,
      music: true,
      dayNightCycle: true,
      ssr: true,
      bloom: true,
      clouds: true,
      rain: false,
      autoScaleRes: true,
      quality: 'high',
      touchMode: 'auto',
      volumes: { master: 78, engine: 85, music: 55, env: 65, sfx: 90 }
    }
  };

  const input = { left: false, right: false, up: false, down: false, handbrake: false, nitro: false };
  let smoothSteer = 0;
  let currentGearNum = 0;

  let scene, camera, renderer, dirLight, hemiLight, headLightBeam, skyMesh;
  let trackWorld = null;
  let trackRoadMat = null;
  let trackProfile = null;
  let livingEntities = [];
  let waterfalls = [];
  let culledGroups = [];
  let animatedLandmarks = [];
  let newariLODGroups = [];
  let newariLODTimer = 0;
  const flagAnimDummy = new THREE.Object3D();
  let cycleTime = 0;
  let particlePool = null;
  let rainSystem = null;
  let cloudLayer = null;
  let composer = null;
  let bloomPass = null;
  let playerNameSprite = null;
  let playerCarObj = null;
  let playerCarWorldPos = new THREE.Vector3();
  let trafficList = []; // { mesh, s, lat, width, length, ownSpeed, passed }
  let aiRivals = [];    // { carObj, name, s, lat, targetLat, speedKmh, baseSpeed, laneTimer }
  let remotePlayers = new Map();
  let particles = [];
  let skidTimer = 0;
  let detectedTier = 'high';
  let dynScale = 1.0;
  let fpsWindow = [];
  let dynResCooldown = 0;
  let lastLapIdx = 0;
  const shared = {};

  function detectDefaultQuality() {
    let gpu = '';
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
      if (dbg) gpu = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    } catch (_) {}
    const lowGpu = /swiftshader|llvmpipe|software|mali-4|mali-t|adreno\s*[234]|intel.*hd\s*(2|3|4|5)/i.test(gpu);
    const highGpu = /rtx|gtx|radeon\s*rx|apple\s*m[1-9]|apple\s*gpu|iris\s*xe|arc\s*a/i.test(gpu);
    const isSmallTouch = window.innerWidth <= 900 && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    const mem = navigator.deviceMemory || 4;
    const cores = navigator.hardwareConcurrency || 4;
    if (lowGpu || mem <= 2 || cores <= 2) return 'low';
    if (isSmallTouch || (!highGpu && (mem <= 4 || cores <= 4))) return 'medium';
    return 'high';
  }

  function getActiveMap() {
    return KATHMANDU_TRACKS.find((m) => m.id === game.mapId) || KATHMANDU_TRACKS[0];
  }

  function loadSavedData() {
    detectedTier = detectDefaultQuality();
    let hasSavedQuality = false;
    try {
      const savedBest = parseInt(localStorage.getItem(STORAGE_KEYS.BEST_SCORE), 10);
      if (!Number.isNaN(savedBest) && savedBest >= 0) game.bestScore = savedBest;
      const savedSettings = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || 'null');
      if (savedSettings && typeof savedSettings === 'object') {
        hasSavedQuality = Boolean(savedSettings.quality);
        game.settings = {
          ...game.settings,
          ...savedSettings,
          volumes: { ...game.settings.volumes, ...(savedSettings.volumes || {}) }
        };
      }
    } catch (_) {}
    if (!hasSavedQuality) game.settings.quality = detectedTier;

    dom.menuBestScore.textContent = game.bestScore.toLocaleString();
    dom.hudBest.textContent = game.bestScore.toLocaleString();
    dom.toggleSfx.checked = game.settings.sfx;
    dom.toggleMusic.checked = game.settings.music;
    dom.toggleCycle.checked = game.settings.dayNightCycle;
    if (dom.toggleSsr) dom.toggleSsr.checked = game.settings.ssr !== false;
    if (dom.toggleBloom) dom.toggleBloom.checked = game.settings.bloom !== false;
    if (dom.toggleClouds) dom.toggleClouds.checked = game.settings.clouds !== false;
    if (dom.toggleRain) dom.toggleRain.checked = Boolean(game.settings.rain);
    if (dom.toggleDynRes) dom.toggleDynRes.checked = game.settings.autoScaleRes !== false;
    dom.selectQuality.value = game.settings.quality;
    dom.selectTouch.value = game.settings.touchMode;

    const v = game.settings.volumes;
    if (dom.volMaster) dom.volMaster.value = v.master;
    if (dom.volEngine) dom.volEngine.value = v.engine;
    if (dom.volMusic) dom.volMusic.value = v.music;
    if (dom.volEnv) dom.volEnv.value = v.env;
    if (dom.volSfx) dom.volSfx.value = v.sfx;

    Object.entries(v).forEach(([k, val]) => window.SoundEngine.setVolume(k, val / 100));
    window.SoundEngine.setSfxEnabled(game.settings.sfx);
    window.SoundEngine.setMusicEnabled(game.settings.music);
    updateSoundIcon();
  }

  function saveBestScore() {
    try { localStorage.setItem(STORAGE_KEYS.BEST_SCORE, String(game.bestScore)); } catch (_) {}
  }
  function saveSettings() {
    try { localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(game.settings)); } catch (_) {}
  }

  // ============================================================
  // Three.js Init & Continuous 3D Curved Track Builder
  // ============================================================
  function disposeObjectTree(root) {
    if (!root) return;
    const geos = new Set();
    const mats = new Set();
    root.traverse((obj) => {
      if (obj.geometry && !obj.geometry.userData?.shared) geos.add(obj.geometry);
      if (obj.material) {
        const list = Array.isArray(obj.material) ? obj.material : [obj.material];
        list.forEach((m) => { if (m && !m.userData?.shared) mats.add(m); });
      }
    });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
  }

  function setLoading(visible, status = 'Loading...', pct = 50) {
    const ov = document.getElementById('loading-overlay');
    const st = document.getElementById('loading-status');
    const bar = document.getElementById('loading-bar-fill');
    if (!ov) return;
    if (st) st.textContent = status;
    if (bar) bar.style.width = `${pct}%`;
    ov.classList.toggle('hidden', !visible);
  }

  function initThree() {
    setLoading(true, 'Initializing WebGL renderer...', 25);
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 520);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    if (typeof THREE.sRGBEncoding !== 'undefined') renderer.outputEncoding = THREE.sRGBEncoding;
    dom.container.appendChild(renderer.domElement);

    const envTex = window.CarModels.createReflectionEnvMap(renderer, 'sunset');
    if (envTex) scene.environment = envTex;

    hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x3b4d38, 0.92);
    scene.add(hemiLight);

    dirLight = new THREE.DirectionalLight(0xfff1d6, 1.35);
    dirLight.position.set(45, 72, 30);
    dirLight.shadow.camera.near = 2;
    dirLight.shadow.camera.far = 190;
    const d = 46;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);
    scene.add(dirLight.target);

    // Dynamic headlight sweep illuminating tunnels smoothly without road glare!
    headLightBeam = new THREE.PointLight(0xe6f9ff, 0, 42);
    scene.add(headLightBeam);

    // Pooled GPU-friendly particles & rain (2 draw calls total for ALL VFX!)
    if (window.EffectsEngine) {
      particlePool = new window.EffectsEngine.PooledParticles(scene, 240);
      rainSystem = new window.EffectsEngine.RainSystem(scene, 1100);
    }

    // Subtle selective UnrealBloomPass (High/Medium only; completely bypassed on Low!)
    setupBloomComposer();

    setLoading(true, 'Building Kathmandu Valley track...', 65);
    applyQualitySettings();
    buildEnvironment(game.mapId);
    rebuildPlayerCarMesh();
    window.addEventListener('resize', onWindowResize);
    setLoading(false, 'Ready!', 100);
  }

  function setupBloomComposer() {
    if (!renderer || typeof THREE.EffectComposer !== 'function' || typeof THREE.UnrealBloomPass !== 'function') return;
    composer = new THREE.EffectComposer(renderer);
    composer.addPass(new THREE.RenderPass(scene, camera));
    bloomPass = new THREE.UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.14, // subtle selective bloom strictly on lights, nitro & bright sun glints
      0.18, // tight halo so sky/temples never wash out
      0.97  // strict threshold: tarmac, concrete, brick & white stupa stay crisp!
    );
    composer.addPass(bloomPass);

    // Subtle filmic contrast match without double-gamma lifting sRGB sprites/sky shaders!
    if (typeof THREE.ShaderPass === 'function') {
      const filmicPass = {
        uniforms: {
          tDiffuse: { value: null },
          uGain: { value: 0.98 }
        },
        vertexShader: `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: `
          uniform sampler2D tDiffuse;
          uniform float uGain;
          varying vec2 vUv;
          void main() {
            vec4 tex = texture2D(tDiffuse, vUv);
            // Gentle contrast curve matching ACES direct render while keeping dark UI/road crisp
            vec3 c = clamp(tex.rgb * uGain, 0.0, 1.0);
            c = pow(c, vec3(1.18));
            gl_FragColor = vec4(c, tex.a);
          }
        `
      };
      composer.addPass(new THREE.ShaderPass(filmicPass));
    }
  }

  function getActiveDriverName() {
    if (SR3D.profile?.username) return SR3D.profile.username;
    let guest = localStorage.getItem('sr3d_guest_name');
    if (!guest) {
      guest = `Racer_${Math.floor(100 + Math.random() * 899)}`;
      try { localStorage.setItem('sr3d_guest_name', guest); } catch (_) {}
    }
    return guest;
  }

  function refreshPlayerIdentityUI() {
    const name = getActiveDriverName();
    if (dom.hudDriverName) {
      const icon = (SR3D.AVATAR_ICONS && SR3D.AVATAR_ICONS[SR3D.profile?.avatar]) || '💠';
      dom.hudDriverName.textContent = `${icon} ${name}`;
    }
    if (!playerCarObj) return;
    if (playerNameSprite) {
      playerCarObj.group.remove(playerNameSprite);
      if (playerNameSprite.material?.map) playerNameSprite.material.map.dispose();
      playerNameSprite.material?.dispose();
      playerNameSprite = null;
    }
    const accent = game.mpRoom?.raceMode === 'team'
      ? (game.mpRoom.players?.find((pl) => pl.socketId === game.mpMySocketId)?.teamKey === 'red' ? '#ef4444' : '#00c8ff')
      : '#00f0ff';
    playerNameSprite = window.CarModels.createNameTagSprite(name, accent);
    playerNameSprite.scale.set(2.5, 0.62, 1);
    playerNameSprite.position.set(0, 1.98, 0);
    playerCarObj.group.add(playerNameSprite);
  }
  SR3D.refreshPlayerIdentity = refreshPlayerIdentityUI;

  function rebuildCloudLayer() {
    if (!skyMesh || !window.EffectsEngine) return;
    if (cloudLayer?.group) {
      skyMesh.remove(cloudLayer.group);
      disposeObjectTree(cloudLayer.group);
      cloudLayer = null;
    }
    if (game.settings.clouds === false) return;
    cloudLayer = game.settings.quality === 'high'
      ? window.EffectsEngine.createVolumetricCloudDome()
      : window.EffectsEngine.createBillboardCloudGroup();
    skyMesh.add(cloudLayer.group);
  }

  function applyRenderScale() {
    const preset = QUALITY_PRESETS[game.settings.quality] || QUALITY_PRESETS.medium;
    const effRatio = Math.max(0.6, preset.pixelRatio * dynScale);
    if (renderer) renderer.setPixelRatio(effRatio);
    if (composer) composer.setPixelRatio?.(effRatio);
    if (bloomPass) bloomPass.resolution.set(window.innerWidth * effRatio, window.innerHeight * effRatio);
  }

  function applyQualitySettings() {
    const preset = QUALITY_PRESETS[game.settings.quality] || QUALITY_PRESETS.medium;
    dynScale = 1.0;
    fpsWindow = [];
    dynResCooldown = 2.0;
    if (renderer) {
      applyRenderScale();
      renderer.shadowMap.enabled = preset.shadows;
    }
    if (dirLight) {
      dirLight.castShadow = preset.shadows;
      const sz = game.settings.quality === 'high' ? 2048 : 1024;
      if (dirLight.shadow.mapSize.x !== sz) {
        dirLight.shadow.mapSize.set(sz, sz);
        if (dirLight.shadow.map) { dirLight.shadow.map.dispose(); dirLight.shadow.map = null; }
      }
    }
    if (bloomPass) {
      bloomPass.enabled = game.settings.quality !== 'low' && game.settings.bloom !== false;
      bloomPass.strength = game.settings.quality === 'high' ? 0.14 : 0.09;
    }
    applyWetRoadReflections();
    rebuildCloudLayer();
  }

  function applyWetRoadReflections() {
    if (!trackRoadMat) return;
    const wetOn = game.settings.quality === 'high' && game.settings.ssr !== false;
    trackRoadMat.roughnessMap = wetOn ? window.GameTextures.getRoadRoughnessMap() : null;
    trackRoadMat.roughness = wetOn ? 0.72 : 0.84;
    trackRoadMat.envMapIntensity = wetOn ? 0.78 : 0.32;
    trackRoadMat.needsUpdate = true;
  }

  function attachBlobShadow(group, w = 2.4, len = 5.0) {
    if (!group || group.getObjectByName('blobShadow')) return;
    const mat = new THREE.MeshBasicMaterial({
      map: window.GameTextures.getContactAOTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.78
    });
    mat.userData.shared = false;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, len).rotateX(-Math.PI / 2), mat);
    plane.name = 'blobShadow';
    plane.position.y = 0.04;
    group.add(plane);
  }

  function updateCarFollowingShadow(targetPos) {
    if (!dirLight || !dirLight.castShadow || !targetPos) return;
    // Snap shadow camera center to world texel grid to prevent edge shimmer!
    const snap = 2.0;
    const sx = Math.round(targetPos.x / snap) * snap;
    const sz = Math.round(targetPos.z / snap) * snap;
    dirLight.target.position.set(sx, targetPos.y, sz);
    dirLight.position.set(sx + 38, targetPos.y + 62, sz + 26);
  }

  function rebuildPlayerCarMesh() {
    if (!scene) return;
    if (playerCarObj) {
      scene.remove(playerCarObj.group);
      disposeObjectTree(playerCarObj.group);
    }
    const car = SR3D.getActiveCar ? SR3D.getActiveCar() : { id: 'apex-gtr', paintColor: '#00c8ff' };
    playerCarObj = window.CarModels.buildCarMesh(car.id, car.paintColor, {
      wheelStyle: car.wheelStyle || 'multi-spoke',
      caliperColor: car.caliperColor || '#ff2244'
    });
    playerCarObj.group.rotation.order = 'YXZ';
    attachBlobShadow(playerCarObj.group, 2.45, 5.1);
    refreshPlayerIdentityUI();
    scene.add(playerCarObj.group);
  }
  SR3D.onGarageUpdated = rebuildPlayerCarMesh;

  function buildEnvironment(mapId) {
    game.mapId = mapId;
    const mapCfg = getActiveMap();

    if (trackWorld) {
      scene.remove(trackWorld);
      disposeObjectTree(trackWorld);
    }
    if (skyMesh) {
      scene.remove(skyMesh);
      skyMesh.traverse((o) => { if (o.material?.map) o.material.map.dispose(); });
      disposeObjectTree(skyMesh);
    }

    scene.background = new THREE.Color(mapCfg.fogColor);
    scene.fog = new THREE.FogExp2(mapCfg.fogColor, mapCfg.fogDensity);

    // Sky Dome follows player smoothly so horizon never clips!
    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 16;
    skyCanvas.height = 256;
    const ctx = skyCanvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, mapCfg.skyTop);
    grad.addColorStop(0.36, '#3b82c4');
    grad.addColorStop(0.49, mapCfg.skyHorizon);
    grad.addColorStop(0.55, mapCfg.sunColor);
    grad.addColorStop(0.68, mapCfg.terrainColor || '#3b4d38');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 256);
    const skyTex = new THREE.CanvasTexture(skyCanvas);
    if (typeof THREE.sRGBEncoding !== 'undefined') skyTex.encoding = THREE.sRGBEncoding;
    skyMesh = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(420, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    );
    skyMesh.add(dome);
    // Attach seamless 360° Himalayan Panorama Ring to skyMesh so player NEVER drives into it!
    if (window.KathmanduWorld?.createHimalayanPanoramaRing) {
      const isMtn = mapCfg.scenery === 'nagarkot' || mapCfg.scenery === 'swayambhunath';
      skyMesh.add(window.KathmanduWorld.createHimalayanPanoramaRing('#f1f5f9', isMtn ? '#245229' : '#3a6443', '#566f8f'));
    }
    cloudLayer = null;
    rebuildCloudLayer();
    scene.add(skyMesh);

    // Build entire seamless 3D curved/elevated/tunnel track!
    const built = window.TrackEngine.buildTrackWorld(mapCfg);
    trackProfile = built.profile;
    trackWorld = built.world;
    trackRoadMat = built.roadMat || null;
    applyWetRoadReflections();
    livingEntities = built.livingEntities;
    waterfalls = built.waterfalls;
    culledGroups = built.culledGroups || [];
    animatedLandmarks = built.animatedLandmarks || [];
    newariLODGroups = built.newariLODGroups || [];
    newariLODTimer = 0;
    scene.add(trackWorld);
  }

  function placeEntityOnTrack(obj, s, lat, yawExtra = 0, rollExtra = 0, yExtra = 0) {
    const f = window.TrackEngine.sampleFrame(trackProfile, s);
    obj.position.copy(f.pos).addScaledVector(f.right, lat).add(new THREE.Vector3(0, yExtra, 0));
    obj.rotation.order = 'YXZ';
    obj.rotation.y = f.heading + yawExtra;
    obj.rotation.x = f.pitch;
    obj.rotation.z = rollExtra;
    return f;
  }

  function spinCarWheels(carObj, delta) {
    if (!carObj?.wheels) return;
    for (const w of carObj.wheels) {
      const target = w.userData?.spinner || w;
      target.rotation.x -= delta;
    }
  }

  // ============================================================
  // Traffic, Intelligent AI Racers & Remote Multiplayer Cars
  // ============================================================
  function spawnTrafficAhead() {
    const mapCfg = getActiveMap();
    if (trafficList.length >= 14) return;
    const aheadS = game.distance + 150 + Math.random() * 140;
    const laneX = mapCfg.lanes[Math.floor(Math.random() * mapCfg.lanes.length)];
    if (trafficList.some((t) => Math.abs(t.s - aheadS) < 22 && Math.abs(t.lat - laneX) < 2.3)) return;

    const v = window.CarModels.createKathmanduTraffic();
    attachBlobShadow(v.mesh, v.width * 1.25, v.length * 1.15);
    scene.add(v.mesh);
    placeEntityOnTrack(v.mesh, aheadS, laneX, v.yawOffset || 0);
    trafficList.push({
      mesh: v.mesh,
      s: aheadS,
      lat: laneX,
      latVel: 0,
      width: v.width,
      length: v.length,
      ownSpeed: v.ownSpeed,
      yawOffset: v.yawOffset || 0,
      passed: false,
      hitCooldown: 0
    });
  }

  function spawnAIRivals() {
    clearAIRivals();
    if (game.mode !== 'quick-race' && game.mode !== 'career') return;

    const mapCfg = getActiveMap();
    const diffBoost = DIFFICULTY_SPEED_BOOST[game.difficulty] || 0;
    const careerBoost = game.mode === 'career' ? (game.careerStageAttempted - 1) * 14 : 0;

    const rivalDefs = [
      { id: 'bmw-m4', color: '#1e6bd6', name: 'Bavaria M4', baseSpeed: 174 },
      { id: 'mg-cyberster', color: '#b80f28', name: 'Cyberster EV', baseSpeed: 184 },
      { id: 'denza-z9gt', color: '#0f766e', name: 'Zenith Z9', baseSpeed: 194 },
      { id: 'ferrari-296', color: '#d91424', name: 'Corso 296', baseSpeed: 206 },
      { id: 'lamborghini-temerario', color: '#0066e6', name: 'Temerario', baseSpeed: 216 }
    ];

    rivalDefs.forEach((def, idx) => {
      const carObj = window.CarModels.buildCarMesh(def.id, def.color, { noLight: true });
      attachBlobShadow(carObj.group, 2.4, 5.0);
      carObj.group.add(window.CarModels.createNameTagSprite(def.name, def.color));
      scene.add(carObj.group);
      const lat = mapCfg.lanes[idx % mapCfg.lanes.length];
      const s = 14 + idx * 14;
      placeEntityOnTrack(carObj.group, s, lat);

      aiRivals.push({
        carObj,
        name: def.name,
        s,
        lat,
        targetLat: lat,
        baseSpeed: Math.max(120, def.baseSpeed + diffBoost + careerBoost),
        speedKmh: Math.max(120, def.baseSpeed + diffBoost + careerBoost),
        laneTimer: 1.0 + Math.random() * 1.6
      });
    });
  }

  function clearAIRivals() {
    aiRivals.forEach((r) => {
      scene.remove(r.carObj.group);
      disposeObjectTree(r.carObj.group);
    });
    aiRivals = [];
  }
  function clearRemotePlayers() {
    remotePlayers.forEach((rp) => {
      scene.remove(rp.carObj.group);
      disposeObjectTree(rp.carObj.group);
    });
    remotePlayers.clear();
  }
  function clearDynamicEntities() {
    trafficList.forEach((t) => {
      scene.remove(t.mesh);
      disposeObjectTree(t.mesh);
    });
    trafficList = [];
    clearAIRivals();
    clearRemotePlayers();
  }

  // ============================================================
  // GPU-Friendly Pooled Particles (Sparks, Debris, Glass, Smoke, Drift Dust, Nitro)
  // ============================================================
  function emitCollisionFX(origin, intensity = 1, includeGlass = true) {
    if (!particlePool) return;
    const preset = QUALITY_PRESETS[game.settings.quality] || QUALITY_PRESETS.high;
    const sparkCount = Math.floor(24 * preset.particleMult * intensity);
    const sparkColors = [0xffffff, 0xffd000, 0xff7b00, 0xff3355];
    for (let i = 0; i < sparkCount; i++) {
      particlePool.emit(
        { x: origin.x, y: origin.y + 0.7, z: origin.z },
        { x: (Math.random() - 0.5) * 20, y: 4 + Math.random() * 12, z: (Math.random() - 0.5) * 20 },
        sparkColors[i % sparkColors.length],
        0.14 + Math.random() * 0.16,
        0.45 + Math.random() * 0.35,
        18
      );
    }
    if (includeGlass) {
      for (let g = 0; g < Math.floor(10 * preset.particleMult); g++) {
        particlePool.emit(
          { x: origin.x, y: origin.y + 1.0, z: origin.z },
          { x: (Math.random() - 0.5) * 14, y: 5 + Math.random() * 9, z: (Math.random() - 0.5) * 14 },
          0xbae6fd,
          0.16 + Math.random() * 0.12,
          0.65,
          16
        );
      }
    }
  }

  function emitTireSmoke(isDrift = false) {
    if (!playerCarObj || !particlePool) return;
    const color = isDrift ? 0xf5d0a9 : 0xdbeafe; // warm drift dust vs cool tire smoke
    const f = window.TrackEngine.sampleFrame(trackProfile, Math.max(0, game.distance - 1.5));
    [-0.85, 0.85].forEach((ox) => {
      const pos = new THREE.Vector3().copy(f.pos).addScaledVector(f.right, game.playerLat + ox);
      particlePool.emit(
        { x: pos.x, y: pos.y + 0.16, z: pos.z },
        { x: (Math.random() - 0.5) * 1.4, y: 1.1 + Math.random() * 0.7, z: (Math.random() - 0.5) * 1.4 },
        color,
        0.18 + Math.random() * 0.14,
        0.38,
        -1.2
      );
    });
  }

  function emitNitroEmbers() {
    if (!playerCarObj || !particlePool) return;
    const f = window.TrackEngine.sampleFrame(trackProfile, Math.max(0, game.distance - 2.2));
    const pos = new THREE.Vector3().copy(f.pos).addScaledVector(f.right, game.playerLat);
    particlePool.emit(
      { x: pos.x + (Math.random() - 0.5) * 0.7, y: pos.y + 0.34, z: pos.z },
      { x: (Math.random() - 0.5) * 2.5, y: 0.4 + Math.random(), z: (Math.random() - 0.5) * 2.5 },
      Math.random() < 0.5 ? 0x00f0ff : 0xff7b00,
      0.16 + Math.random() * 0.12,
      0.24,
      0
    );
  }

  function updateParticles(dt) {
    if (particlePool) particlePool.update(dt);
  }

  // ============================================================
  // UI Navigation, Countdown & Lifecycle
  // ============================================================
  function hideAllScreens() {
    [
      dom.mainMenu, dom.modeScreen, dom.mapScreen, dom.garageScreen,
      dom.mpScreen, dom.lbScreen, dom.profileScreen, dom.howToModal,
      dom.settingsModal, dom.countdownOverlay, dom.pauseModal, dom.gameoverModal
    ].forEach((el) => el.classList.add('hidden'));
  }
  function openScreen(el) {
    hideAllScreens();
    if (el) el.classList.remove('hidden');
    dom.topBar.classList.toggle('hidden', el !== dom.mainMenu);
  }
  function renderMapCards() {
    dom.mapsGrid.innerHTML = KATHMANDU_TRACKS.map(
      (m) => `
      <div class="map-card ${m.id === game.mapId ? 'selected' : ''}" data-map-id="${m.id}">
        <div class="map-swatch" style="background:${m.gradient}">
          <span>${m.roadTheme.lanes} LANES</span>
          <span>CURVES & TUNNELS</span>
        </div>
        <h3>${m.name}</h3>
        <p>${m.subtitle}</p>
        <div class="map-challenge-line">🎯 ${m.challenge}</div>
      </div>`
    ).join('');
    const active = getActiveMap();
    dom.selectedMapSummary.innerHTML = `<strong>${active.name}</strong> (${game.mode.toUpperCase()}) — 🎯 ${active.challenge}`;
  }

  function clearAllInputs() {
    input.left = input.right = input.up = input.down = input.handbrake = input.nitro = false;
    smoothSteer = 0;
    document.querySelectorAll('.touch-btn').forEach((b) => b.classList.remove('active'));
  }

  function resetRaceState(initialLat = 0) {
    clearDynamicEntities();
    clearAllInputs();
    game.score = 0;
    game.distance = 0;
    game.playerLat = initialLat;
    game.latVel = 0;
    game.speedKmh = 0;
    game.topSpeedKmh = 0;
    game.elapsedRaceTime = 0;
    game.driftSeconds = 0;
    game.health = 100;
    game.invulnTimer = 0;
    game.nitro = 100;
    game.isNitroActive = false;
    game.camRoll = 0;
    game.cameraShake = 0;
    game.spawnTimer = 0.2;
    game.mpFinishSent = false;
    currentGearNum = 0;
    lastLapIdx = 0;

    window.SoundEngine.setTunnelMode(false);
    if (particlePool) particlePool.clear();
    if (playerCarObj) {
      playerCarObj.setDamage(100);
      playerCarObj.nitroFlames.forEach((f) => (f.visible = false));
      placeEntityOnTrack(playerCarObj.group, 0, initialLat);
    }
    dom.turnWarningBanner.classList.add('hidden');
    dom.driftBanner.classList.add('hidden');
    updateHud();
  }

  function updateTouchControlsVisibility() {
    const mode = game.settings.touchMode;
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900;
    const show = (game.state === STATE.PLAYING || game.state === STATE.COUNTDOWN) && (mode === 'on' || (mode === 'auto' && isTouch));
    dom.mobileControls.classList.toggle('hidden', !show);
  }

  function startSinglePlayerCountdown() {
    if (game.countdownTimer) clearTimeout(game.countdownTimer);
    game.mpRoom = null;
    game.difficulty = dom.selectDifficulty?.value || 'medium';
    if (game.mode === 'quick-race' || game.mode === 'career') {
      game.totalLaps = 2;
      game.targetDistance = 2400; // smooth full winding track run
    } else if (game.mode === 'time-trial') {
      game.totalLaps = 1;
      game.targetDistance = 2200;
      game.targetTimeMs = 52000;
    } else {
      game.totalLaps = 0;
      game.targetDistance = 0;
    }

    buildEnvironment(game.mapId);
    rebuildPlayerCarMesh();
    resetRaceState(0);
    spawnAIRivals();
    setLoading(false, 'Ready!', 100);

    hideAllScreens();
    dom.topBar.classList.add('hidden');
    dom.hud.classList.remove('hidden');
    dom.hudTeamPanel.classList.add('hidden');
    dom.speedVignette.classList.remove('hidden');
    dom.nitroVignette.classList.remove('hidden');
    game.state = STATE.COUNTDOWN;
    updateTouchControlsVisibility();

    let step = 3;
    dom.countdownOverlay.classList.remove('hidden');
    const runStep = () => {
      if (game.state !== STATE.COUNTDOWN) return;
      dom.countdownText.classList.remove('go');
      dom.countdownText.style.animation = 'none';
      void dom.countdownText.offsetWidth;
      dom.countdownText.style.animation = '';
      if (step > 0) {
        dom.countdownText.textContent = String(step);
        window.SoundEngine.playCountdown(false);
        step--;
        game.countdownTimer = setTimeout(runStep, 820);
      } else {
        dom.countdownText.textContent = 'GO!';
        dom.countdownText.classList.add('go');
        window.SoundEngine.playCountdown(true);
        game.state = STATE.PLAYING;
        window.SoundEngine.startRaceAudio(SR3D.getActiveCar().soundProfile || 'supercar');
        game.countdownTimer = setTimeout(() => dom.countdownOverlay.classList.add('hidden'), 620);
      }
    };
    runStep();
  }

  // Multiplayer Hooks
  SR3D.startMultiplayerCountdown = function (room, mySocketId) {
    if (game.countdownTimer) clearTimeout(game.countdownTimer);
    game.mode = 'multiplayer';
    game.mpRoom = room;
    game.mpMySocketId = mySocketId;
    game.mapId = room.mapId;
    game.targetDistance = room.targetDistance;
    game.totalLaps = 1;

    buildEnvironment(game.mapId);
    rebuildPlayerCarMesh();
    const me = room.players.find((p) => p.socketId === mySocketId);
    resetRaceState(me ? me.x : 0);

    room.players.forEach((p) => {
      if (p.socketId === mySocketId) return;
      const carObj = window.CarModels.buildCarMesh(p.carId, p.paintColor, {
        noLight: true,
        wheelStyle: p.wheelStyle || 'multi-spoke',
        caliperColor: p.caliperColor || '#ff2244'
      });
      const tagColor = room.raceMode === 'team' ? (p.teamKey === 'red' ? '#ef4444' : '#00c8ff') : p.paintColor;
      carObj.group.add(window.CarModels.createNameTagSprite(p.username, tagColor));
      scene.add(carObj.group);
      placeEntityOnTrack(carObj.group, 0, p.x);
      remotePlayers.set(p.socketId, {
        carObj, username: p.username, targetX: p.x, targetDist: 0,
        currentX: p.x, currentDist: 0, speedKmh: 0, yaw: 0, nitroActive: false
      });
    });

    hideAllScreens();
    dom.topBar.classList.add('hidden');
    dom.hud.classList.remove('hidden');
    dom.hudTeamPanel.classList.toggle('hidden', room.raceMode !== 'team');
    dom.speedVignette.classList.remove('hidden');
    dom.nitroVignette.classList.remove('hidden');
    game.state = STATE.COUNTDOWN;
    updateTouchControlsVisibility();

    let step = 3;
    dom.countdownOverlay.classList.remove('hidden');
    const tick = () => {
      if (game.state !== STATE.COUNTDOWN) return;
      dom.countdownText.classList.remove('go');
      dom.countdownText.style.animation = 'none';
      void dom.countdownText.offsetWidth;
      dom.countdownText.style.animation = '';
      if (step > 0) {
        dom.countdownText.textContent = String(step);
        window.SoundEngine.playCountdown(false);
        step--;
        game.countdownTimer = setTimeout(tick, 820);
      } else {
        dom.countdownText.textContent = 'GO!';
        dom.countdownText.classList.add('go');
      }
    };
    tick();
  };

  SR3D.startMultiplayerGo = function () {
    if (game.countdownTimer) clearTimeout(game.countdownTimer);
    dom.countdownText.textContent = 'GO!';
    dom.countdownText.classList.add('go');
    window.SoundEngine.playCountdown(true);
    game.state = STATE.PLAYING;
    window.SoundEngine.startRaceAudio(SR3D.getActiveCar().soundProfile || 'supercar');
    setTimeout(() => dom.countdownOverlay.classList.add('hidden'), 600);
  };

  SR3D.onMultiplayerRaceState = function (payload, mySocketId) {
    if (game.mode !== 'multiplayer') return;
    const players = payload.players || [];
    players.forEach((p) => {
      if (p.socketId === mySocketId) {
        dom.hudPosition.textContent = `${ordinal(p.placement)} / ${players.length}`;
        return;
      }
      const rp = remotePlayers.get(p.socketId);
      if (rp) {
        rp.targetX = p.x;
        rp.targetDist = p.distanceM;
        rp.speedKmh = p.speedKmh;
        rp.yaw = p.yaw;
        rp.nitroActive = p.nitroActive;
      }
    });
    if (payload.raceMode === 'team' && payload.teamScores?.length) {
      dom.hudTeamPanel.classList.remove('hidden');
      dom.hudTeamScores.innerHTML = payload.teamScores.map((t) => `<span style="color:${t.color}">${t.name}: ${t.score}</span>`).join(' • ');
    }
  };

  SR3D.onMultiplayerResults = function (payload) {
    const myEntry = payload.results?.find((r) => r.socketId === game.mpMySocketId);
    const won = payload.raceMode === 'team'
      ? Boolean(payload.winningTeam && myEntry?.teamKey === payload.winningTeam.key)
      : myEntry?.placement === 1;
    finishRace({ won, crashed: false, placement: myEntry?.placement || 1, mpResults: payload.results || [], winningTeam: payload.winningTeam || null });
  };

  function pauseGame() {
    if (game.state !== STATE.PLAYING || game.mode === 'multiplayer') return;
    game.state = STATE.PAUSED;
    clearAllInputs();
    window.SoundEngine.stopRaceAudio();
    dom.pauseModal.classList.remove('hidden');
    updateTouchControlsVisibility();
  }

  function resumeGame() {
    if (game.state !== STATE.PAUSED) return;
    game.state = STATE.PLAYING;
    dom.pauseModal.classList.add('hidden');
    window.SoundEngine.startRaceAudio(SR3D.getActiveCar().soundProfile || 'supercar');
    updateTouchControlsVisibility();
  }

  SR3D.returnToMainMenu = function returnToMainMenu() {
    if (game.countdownTimer) clearTimeout(game.countdownTimer);
    if (game.mode === 'multiplayer' && SR3D.leaveMultiplayerRoom) SR3D.leaveMultiplayerRoom();
    game.state = STATE.MENU;
    game.mpRoom = null;
    clearAllInputs();
    window.SoundEngine.stopRaceAudio();
    clearDynamicEntities();
    if (playerCarObj) {
      playerCarObj.setDamage(100);
      playerCarObj.nitroFlames.forEach((f) => (f.visible = false));
      placeEntityOnTrack(playerCarObj.group, 0, 0);
    }
    dom.hud.classList.add('hidden');
    dom.speedVignette.classList.add('hidden');
    dom.nitroVignette.classList.add('hidden');
    dom.mobileControls.classList.add('hidden');
    dom.menuBestScore.textContent = game.bestScore.toLocaleString();
    openScreen(dom.mainMenu);
  };

  async function finishRace({ won = false, crashed = false, placement = 1, mpResults = null, winningTeam = null }) {
    if (game.state === STATE.GAMEOVER) return;
    game.state = STATE.GAMEOVER;
    clearAllInputs();
    window.SoundEngine.stopRaceAudio();

    if (crashed) {
      game.cameraShake = 0.7;
      window.SoundEngine.playCrash('heavy');
      emitCollisionFX(playerCarWorldPos, 1.35, true);
      dom.crashFlash.classList.remove('hidden');
      setTimeout(() => dom.crashFlash.classList.add('hidden'), 480);
    } else if (won) window.SoundEngine.playVictory();

    const finalScore = Math.floor(game.score);
    const finishTimeMs = Math.round(game.elapsedRaceTime * 1000);
    const isNewRecord = finalScore > game.bestScore;
    if (isNewRecord) { game.bestScore = finalScore; saveBestScore(); }

    dom.winningTeamBanner.classList.toggle('hidden', !winningTeam);
    if (winningTeam) {
      dom.winningTeamBanner.textContent = `🏆 WINNING TEAM: ${winningTeam.name.toUpperCase()} (${winningTeam.score} PTS)`;
      dom.winningTeamBanner.style.background = winningTeam.color;
    }

    dom.goTitle.className = `gameover-title ${crashed ? 'crashed' : won ? 'victory' : ''}`;
    dom.goTitle.textContent = crashed ? 'CRASHED!' : game.mode === 'time-trial' ? (won ? 'GOLD TARGET BEAT!' : 'TIME TRIAL COMPLETE') : won ? 'VICTORY!' : `FINISHED ${ordinal(placement)}!`;
    dom.goSubtitle.textContent = crashed ? 'Massive impact on the Himalayan highway!' : `${getActiveMap().name} • ${formatDistance(game.distance)}`;
    dom.newRecordBadge.classList.toggle('hidden', !isNewRecord);
    dom.goScore.textContent = finalScore.toLocaleString();
    dom.goBest.textContent = game.bestScore.toLocaleString();
    dom.goDistance.textContent = formatDistance(game.distance);
    dom.goTopSpeed.textContent = `${Math.round(game.topSpeedKmh)} KM/H`;

    if (mpResults?.length) {
      dom.mpResultsWrap.classList.remove('hidden');
      dom.mpResultsList.innerHTML = mpResults.map((r) => `
        <div class="mp-result-row">
          <span><strong>${ordinal(r.placement)}</strong> ${r.username}${r.teamName ? ` <small style="color:${r.teamColor}">(${r.teamName})</small>` : ''}</span>
          <span>${r.finishTimeMs ? `${(r.finishTimeMs / 1000).toFixed(2)}s` : `${r.distanceM} m`} • +${r.coinsEarned} 🪙</span>
        </div>`).join('');
    } else dom.mpResultsWrap.classList.add('hidden');

    dom.rewardBanner.classList.add('hidden');
    dom.goChallengeBox.classList.add('hidden');

    if (SR3D.token && game.mode !== 'multiplayer') {
      try {
        const res = await SR3D.apiFetch('/api/races/complete', {
          method: 'POST',
          body: JSON.stringify({
            mode: game.mode, mapId: game.mapId, carId: SR3D.getActiveCar().id,
            difficulty: game.difficulty, score: finalScore, distanceM: Math.round(game.distance),
            finishTimeMs: crashed ? null : finishTimeMs, topSpeedKmh: Math.round(game.topSpeedKmh),
            placement, won, driftSeconds: game.driftSeconds,
            careerStageAttempted: game.mode === 'career' ? game.careerStageAttempted : null
          })
        });
        dom.rewardBanner.textContent = `+${res.coinsEarned} 🪙 EARNED!`;
        dom.rewardBanner.classList.remove('hidden');
        if (res.challengeCompleted) {
          dom.goChallengeBox.textContent = `🎯 CHALLENGE: ${res.challengeCompleted.title} (+${res.challengeCompleted.rewardCoins} 🪙)`;
          dom.goChallengeBox.classList.remove('hidden');
        }
        window.SoundEngine.playCoin();
        await SR3D.loadSessionAndGarage();
      } catch (_) {}
    } else if (mpResults && SR3D.token) {
      const meRes = mpResults.find((r) => r.socketId === game.mpMySocketId);
      if (meRes) {
        dom.rewardBanner.textContent = `+${meRes.coinsEarned} 🪙 EARNED!`;
        dom.rewardBanner.classList.remove('hidden');
      }
      await SR3D.loadSessionAndGarage();
    }

    dom.mobileControls.classList.add('hidden');
    setTimeout(() => { if (game.state === STATE.GAMEOVER) dom.gameoverModal.classList.remove('hidden'); }, crashed ? 480 : 220);
  }

  // ============================================================
  // Core 3D Physics, Curves, Tunnels, AI Overtaking & Collisions
  // ============================================================
  function ordinal(n) {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }
  function formatDistance(m) {
    return m >= 1000 ? `${(m / 1000).toFixed(2)} km` : `${Math.floor(m)} m`;
  }

  function updateHud() {
    const car = SR3D.getActiveCar();
    const eff = SR3D.computeEffectiveStats(car);
    const maxKmh = eff.speed + 50;
    const clampedDist = game.targetDistance > 0 ? Math.min(game.distance, game.targetDistance) : game.distance;
    const roundedSpeed = Math.round(game.speedKmh);

    dom.hudScore.textContent = Math.floor(game.score).toLocaleString();
    dom.hudSpeed.textContent = String(roundedSpeed);
    dom.hudDistLabel.textContent = game.targetDistance > 0 ? 'RACE PROGRESS' : 'DISTANCE';
    dom.hudDistance.textContent = game.targetDistance > 0 ? `${Math.floor(clampedDist)} / ${game.targetDistance} m` : formatDistance(clampedDist);

    const ratio = Math.max(0, Math.min(1, game.speedKmh / maxKmh));
    let gear = 'N';
    let rpmPct = 0;
    let gNum = 0;
    if (roundedSpeed > 1) {
      gNum = Math.min(7, Math.max(1, Math.ceil(ratio * 7)));
      gear = String(gNum);
      const inGear = (ratio - (gNum - 1) / 7) / (1 / 7);
      rpmPct = Math.min(100, Math.max(22, inGear * 92 + (input.up ? 10 : 0)));
    }
    currentGearNum = gNum;
    if (dom.hudGear) dom.hudGear.textContent = gear;
    if (dom.hudRpmBar) dom.hudRpmBar.style.width = `${Math.round(rpmPct)}%`;

    if (game.totalLaps > 0 && trackProfile) {
      dom.hudLapPanel.classList.remove('hidden');
      const curLap = Math.min(game.totalLaps, Math.floor(game.distance / (game.targetDistance / game.totalLaps)) + 1);
      dom.hudLap.textContent = `${curLap} / ${game.totalLaps}`;
    } else dom.hudLapPanel.classList.add('hidden');

    if (game.mode === 'time-trial') {
      dom.hudTimerLabel.textContent = 'TIME';
      dom.hudBest.textContent = `${game.elapsedRaceTime.toFixed(1)}s`;
    } else {
      dom.hudTimerLabel.textContent = 'BEST';
      dom.hudBest.textContent = Math.max(game.bestScore, Math.floor(game.score)).toLocaleString();
    }

    dom.hudPosPanel.classList.toggle('hidden', !['quick-race', 'career', 'multiplayer'].includes(game.mode));
    dom.hudHealthBar.style.width = `${Math.max(0, game.health)}%`;
    dom.hudHealthBar.style.background = game.health > 50 ? '#00ff88' : game.health > 25 ? '#ffd000' : '#ff3355';
    dom.hudNitroBar.style.width = `${Math.round(game.nitro)}%`;
    dom.hudNitroTag.textContent = game.isNitroActive ? 'BOOSTING!' : `${Math.round(game.nitro)}%`;
    dom.speedArcFill.style.strokeDashoffset = String(173 - 173 * ratio);
    dom.speedArcFill.style.stroke = game.isNitroActive ? '#ff7b00' : ratio > 0.78 ? '#ff2a85' : ratio > 0.45 ? '#00f0ff' : '#00ff88';
    dom.speedVignette.style.opacity = ratio > 0.52 ? String((ratio - 0.52) * 1.35) : '0';
    dom.nitroVignette.style.opacity = game.isNitroActive ? '0.9' : '0';
  }

  function applyVehicleImpact(otherPos, impulseLat, damageAmt, hitSide, soundType) {
    game.latVel += impulseLat;
    game.health = Math.max(0, game.health - damageAmt);
    game.speedKmh = Math.max(20, game.speedKmh * (soundType === 'heavy' ? 0.52 : 0.78));
    game.cameraShake = soundType === 'heavy' ? 0.55 : 0.25;
    game.invulnTimer = 0.55;
    if (playerCarObj) playerCarObj.setDamage(game.health, hitSide);
    window.SoundEngine.playCrash(soundType);
    emitCollisionFX(otherPos, soundType === 'heavy' ? 1.0 : 0.5, soundType === 'heavy');
    dom.crashFlash.classList.remove('hidden');
    setTimeout(() => dom.crashFlash.classList.add('hidden'), 220);

    if (game.mode === 'endless' && game.health <= 0) {
      finishRace({ won: false, crashed: true });
    } else if (game.health <= 0) {
      game.health = 70;
      if (playerCarObj) playerCarObj.setDamage(70);
      SR3D.showToast('Pit repair applied — keep pushing!', 'error');
    }
  }

  function updateLocationAnimations(focusPos, dt, timeSec) {
    if (window.KathmanduLife) window.KathmanduLife.updateLivingWorld(livingEntities, focusPos, dt);
    newariLODTimer -= dt;
    if (newariLODGroups.length && newariLODTimer <= 0) {
      for (let g = 0; g < newariLODGroups.length; g++) newariLODGroups[g].update(focusPos);
      newariLODTimer = 0.16;
    }
    const cullDistSq = (game.settings.quality === 'low' ? 160 : 250) ** 2;
    for (let c = 0; c < culledGroups.length; c++) {
      const grp = culledGroups[c];
      grp.visible = grp.position.distanceToSquared(focusPos) < cullDistSq;
    }
    if (waterfalls.length && waterfalls[0].stream.material.map) {
      waterfalls[0].stream.material.map.offset.y = (timeSec * 0.85) % 1;
    }
    for (const wf of waterfalls) {
      if (wf.mist) wf.mist.scale.set(1.8 + Math.sin(timeSec * 3.5) * 0.14, 0.55 + Math.cos(timeSec * 2.8) * 0.08, 1.2);
    }
    for (let i = 0; i < animatedLandmarks.length; i++) {
      const lm = animatedLandmarks[i];
      if (!lm.visible) continue;
      if (lm.userData.prayerFlags) {
        const { inst, base } = lm.userData.prayerFlags;
        for (let f = 0; f < base.length; f++) {
          const b = base[f];
          flagAnimDummy.position.set(b.x, b.y + Math.sin(timeSec * 3.2 + b.phase) * 0.035, b.z);
          flagAnimDummy.rotation.set(Math.sin(timeSec * 4.2 + b.phase) * 0.22, b.ry, Math.cos(timeSec * 2.8 + b.phase) * 0.16);
          flagAnimDummy.scale.setScalar(1);
          flagAnimDummy.updateMatrix();
          inst.setMatrixAt(f, flagAnimDummy.matrix);
        }
        inst.instanceMatrix.needsUpdate = true;
      }
      if (lm.userData.signalMats) {
        const goPhase = Math.floor(timeSec / 3.5) % 2 === 0;
        lm.userData.signalMats.forEach((s) => {
          s.greenMat.color.setHex(goPhase ? 0x22c55e : 0x052e16);
          s.redMat.color.setHex(goPhase ? 0x450a0a : 0xef4444);
        });
      }
    }
  }

  function updatePlaying(dt) {
    game.elapsedRaceTime += dt;
    if (game.invulnTimer > 0) game.invulnTimer -= dt;

    const mapCfg = getActiveMap();
    const car = SR3D.getActiveCar();
    const eff = SR3D.computeEffectiveStats(car);

    const maxSpeedBase = eff.speed;
    const accelRate = 66 + eff.accel * 0.78;
    const brakeRate = 98 + eff.braking * 0.92;
    const steerCapability = 8.6 + eff.handling * 0.055;

    const wantsNitro = input.nitro && game.nitro > 4 && !input.down;
    if (wantsNitro && !game.isNitroActive) window.SoundEngine.playNitro();
    game.isNitroActive = wantsNitro;
    game.nitro = game.isNitroActive ? Math.max(0, game.nitro - 28 * dt) : Math.min(100, game.nitro + 6.5 * dt);

    const effectiveMaxKmh = maxSpeedBase + (game.isNitroActive ? 48 : 0);
    if (input.up || game.isNitroActive) game.speedKmh += accelRate * (game.isNitroActive ? 1.85 : 1.0) * dt;
    else if (input.down || input.handbrake) game.speedKmh -= (input.handbrake ? brakeRate * 1.25 : brakeRate) * dt;
    else game.speedKmh -= (18 + game.speedKmh * 0.14) * dt;

    game.speedKmh = Math.max(0, Math.min(effectiveMaxKmh, game.speedKmh));
    if (game.speedKmh > game.topSpeedKmh) game.topSpeedKmh = game.speedKmh;

    const speedRatio = game.speedKmh / Math.max(250, effectiveMaxKmh);
    const metersThisFrame = (game.speedKmh / 3.6) * dt;
    const prevDist = game.distance;
    game.distance += metersThisFrame;
    game.score += metersThisFrame * (1 + speedRatio * 1.6);
    const curLapIdx = trackProfile ? Math.floor(game.distance / trackProfile.trackLen) : 0;
    const wrappedLap = trackProfile && curLapIdx > lastLapIdx && (game.targetDistance === 0 || game.distance < game.targetDistance);
    if (wrappedLap) {
      lastLapIdx = curLapIdx;
      SR3D.showToast?.(`🏁 LAP ${curLapIdx + 1}! Track Loop`, 'info');
    }

    // Steering + centrifugal pull on sharp curves + impulse velocity damping!
    const fNow = window.TrackEngine.sampleFrame(trackProfile, game.distance);
    let rawSteer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
    smoothSteer += (rawSteer - smoothSteer) * Math.min(1, dt * 11);

    const isDrifting = input.handbrake && Math.abs(rawSteer) > 0 && game.speedKmh > 60;
    dom.driftBanner.classList.toggle('hidden', !isDrifting);
    if (isDrifting) {
      game.driftSeconds += dt;
      game.nitro = Math.min(100, game.nitro + 18 * dt);
      game.score += 38 * dt;
    }

    const centrifugal = fNow.curvature * game.speedKmh * game.speedKmh * 0.018;
    const steerRate = steerCapability * (isDrifting ? 1.32 : 1.0) * Math.min(1.15, game.speedKmh / 85);
    game.latVel *= Math.max(0, 1 - dt * 7);
    game.playerLat += (smoothSteer * steerRate + centrifugal + game.latVel) * dt;

    // Hard physical barrier / mountain / tunnel wall clamp with bounce & sparks!
    const maxLat = mapCfg.roadWidth / 2 - 1.25;
    if (game.playerLat < -maxLat || game.playerLat > maxLat) {
      const hitSide = game.playerLat < -maxLat ? 'left' : 'right';
      game.playerLat = Math.max(-maxLat, Math.min(maxLat, game.playerLat));
      game.latVel = hitSide === 'left' ? 5.5 : -5.5;
      if (game.speedKmh > 65 && game.invulnTimer <= 0) {
        applyVehicleImpact(playerCarWorldPos, game.latVel * 0.4, 8, hitSide, 'barrier');
      }
    }

    // Place Player on 3D spline frame + body roll + suspension + wheel spin
    const roll = -smoothSteer * (isDrifting ? 0.12 : 0.075);
    const yaw = -smoothSteer * (isDrifting ? 0.24 : 0.1);
    const bob = Math.sin(game.elapsedRaceTime * 38) * 0.014 * speedRatio;
    placeEntityOnTrack(playerCarObj.group, game.distance, game.playerLat, yaw, roll, bob);
    playerCarWorldPos.copy(playerCarObj.group.position);

    if (playerCarObj.wheels.length >= 2) {
      playerCarObj.wheels[0].rotation.y = -smoothSteer * 0.28;
      playerCarObj.wheels[1].rotation.y = -smoothSteer * 0.28;
    }
    spinCarWheels(playerCarObj, metersThisFrame * 0.9);
    playerCarObj.taillights.forEach((m) => m.color.setHex((input.down || input.handbrake) ? 0xff7799 : 0xff1a40));
    playerCarObj.nitroFlames.forEach((f) => {
      f.visible = game.isNitroActive;
      if (f.visible) f.scale.setScalar(0.85 + Math.random() * 0.45);
    });

    if (input.down || isDrifting) {
      skidTimer += dt;
      if (skidTimer > 0.045) { emitTireSmoke(isDrifting); skidTimer = 0; }
    }
    if (game.isNitroActive) emitNitroEmbers();

    // Tunnel Darkness + Real ConvolverNode Reverb Echo + Headlight Beam!
    const inTunnel = Boolean(fNow.tunnel);
    window.SoundEngine.setTunnelMode(inTunnel);
    const targetDir = inTunnel ? (fNow.tunnel === 'dark' ? 0.18 : 0.35) : 1.35;
    const targetHemi = inTunnel ? (fNow.tunnel === 'dark' ? 0.2 : 0.36) : 0.92;
    dirLight.intensity += (targetDir - dirLight.intensity) * Math.min(1, dt * 6);
    hemiLight.intensity += (targetHemi - hemiLight.intensity) * Math.min(1, dt * 6);
    headLightBeam.position.copy(playerCarWorldPos).addScaledVector(fNow.fwd, 11).add(new THREE.Vector3(0, 1.65, 0));
    headLightBeam.intensity = inTunnel ? 1.9 : 0;

    // Sharp turn warning banner ONLY (tunnel/cave name popup disabled per player preference!)
    const fAhead = window.TrackEngine.sampleFrame(trackProfile, game.distance + 45);
    if (!inTunnel && fAhead.warning) {
      dom.turnWarningBanner.textContent = fAhead.warning === 'right' ? '⚠ SHARP RIGHT TURN >>>' : '<<< ⚠ SHARP LEFT TURN';
      dom.turnWarningBanner.classList.remove('hidden');
    } else dom.turnWarningBanner.classList.add('hidden');

    // Audio update (gear shifts, RPM pitch, wind rush, braking screech)
    window.SoundEngine.updateEngine(speedRatio, input.up, game.isNitroActive, currentGearNum);
    window.SoundEngine.setBraking(input.down || isDrifting, speedRatio);

    // Living Kathmandu pedestrians, animals, birds, waterfalls, prayer flags & traffic signals
    updateLocationAnimations(playerCarWorldPos, dt, game.elapsedRaceTime);

    // Traffic spawn, spline movement, Doppler pass-by & collision impulses
    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) { spawnTrafficAhead(); game.spawnTimer = game.mode === 'multiplayer' ? 1.8 : 1.15; }

    for (let i = trafficList.length - 1; i >= 0; i--) {
      const t = trafficList[i];
      if (t.hitCooldown > 0) t.hitCooldown -= dt;
      t.s -= t.ownSpeed * dt;
      if (t.latVel) {
        t.lat += t.latVel * dt;
        t.latVel *= Math.max(0, 1 - dt * 4.5);
        const tMaxLat = mapCfg.roadWidth / 2 - t.width * 0.52;
        if (t.lat < -tMaxLat || t.lat > tMaxLat) {
          t.lat = Math.max(-tMaxLat, Math.min(tMaxLat, t.lat));
          t.latVel *= -0.35;
        }
      }
      placeEntityOnTrack(t.mesh, t.s, t.lat, (t.yawOffset || 0) + (t.hitCooldown > 0 ? Math.sin(t.hitCooldown * 24) * 0.14 : 0));

      const ds = t.s - game.distance;
      if (!t.passed && ds < 4 && ds > -4 && game.speedKmh > 60) {
        t.passed = true;
        window.SoundEngine.playDopplerPass();
      }
      if (t.hitCooldown <= 0 && Math.abs(ds) < (t.length + 3.8) * 0.45 && Math.abs(t.lat - game.playerLat) < (t.width + 1.85) * 0.46) {
        const pushDir = game.playerLat <= t.lat ? -10.5 : 10.5;
        const side = game.playerLat <= t.lat ? 'right' : 'left';
        t.latVel = -pushDir * 0.85;
        t.lat += (pushDir < 0 ? 1 : -1) * 1.1;
        t.hitCooldown = 0.7;
        t.ownSpeed = Math.max(3, t.ownSpeed * 0.5);
        applyVehicleImpact(playerCarWorldPos, pushDir, game.mode === 'endless' ? 50 : 28, side, 'heavy');
        if (game.state === STATE.GAMEOVER) return;
        continue;
      }
      if (ds < -26) { scene.remove(t.mesh); trafficList.splice(i, 1); }
    }

    // Intelligent AI Rivals: follow road curves, overtake traffic & collide with impulses!
    if (aiRivals.length) {
      let rank = 1;
      for (const r of aiRivals) {
        r.laneTimer -= dt;
        // Look ahead for traffic blocking rival lane -> overtake into open lane!
        const blocked = trafficList.some((t) => t.s > r.s && t.s - r.s < 32 && Math.abs(t.lat - r.lat) < 2.2);
        if (blocked || r.laneTimer <= 0) {
          const openLanes = mapCfg.lanes.filter((lx) => !trafficList.some((t) => Math.abs(t.s - r.s) < 28 && Math.abs(t.lat - lx) < 2.1));
          if (openLanes.length) {
            // Aggressively defend near player if player is close behind!
            if (Math.abs(game.distance - r.s) < 25 && game.distance < r.s && Math.random() < 0.35) {
              r.targetLat = openLanes.reduce((a, b) => Math.abs(b - game.playerLat) < Math.abs(a - game.playerLat) ? b : a);
            } else {
              r.targetLat = openLanes[Math.floor(Math.random() * openLanes.length)];
            }
          }
          r.laneTimer = 1.4 + Math.random() * 2.0;
        }
        r.lat += (r.targetLat - r.lat) * Math.min(1, dt * 3.8);
        // Subtle rubberbanding so racing battles stay exciting!
        const targetS = r.baseSpeed + (game.distance > r.s + 40 ? 18 : game.distance < r.s - 60 ? -15 : 0);
        r.speedKmh += (targetS - r.speedKmh) * Math.min(1, dt * 2.0);
        r.s += (r.speedKmh / 3.6) * dt;
        if (r.s > game.distance) rank++;

        placeEntityOnTrack(r.carObj.group, r.s, r.lat, -(r.targetLat - r.lat) * 0.05);
        spinCarWheels(r.carObj, (r.speedKmh / 3.6) * dt * 0.9);

        // Car-to-Car impulse bounce against player!
        const dsR = r.s - game.distance;
        const dLat = r.lat - game.playerLat;
        if (Math.abs(dsR) < 4.1 && Math.abs(dLat) < 1.95) {
          const sep = dLat >= 0 ? -1 : 1;
          r.lat += -sep * 1.4;
          r.targetLat = r.lat;
          game.playerLat += sep * 0.7;
          if (game.invulnTimer <= 0) {
            applyVehicleImpact(playerCarWorldPos, sep * 8.5, 10, sep > 0 ? 'left' : 'right', 'light');
          }
        }
      }
      dom.hudPosition.textContent = `${ordinal(rank)} / ${aiRivals.length + 1}`;
    }

    // Multiplayer sync along 3D spline
    if (game.mode === 'multiplayer') {
      SR3D.emitRaceUpdate({
        x: game.playerLat, distanceM: game.distance, speedKmh: game.speedKmh,
        yaw, nitroActive: game.isNitroActive, drifting: isDrifting
      });
      remotePlayers.forEach((rp) => {
        rp.currentX += (rp.targetX - rp.currentX) * Math.min(1, dt * 12);
        rp.currentDist += (rp.targetDist - rp.currentDist) * Math.min(1, dt * 12);
        placeEntityOnTrack(rp.carObj.group, rp.currentDist, rp.currentX, rp.yaw);
        rp.carObj.nitroFlames.forEach((f) => (f.visible = rp.nitroActive));
        spinCarWheels(rp.carObj, (rp.speedKmh / 3.6) * dt * 0.9);

        if (Math.abs(rp.currentDist - game.distance) < 3.8 && Math.abs(rp.currentX - game.playerLat) < 1.9) {
          const push = game.playerLat < rp.currentX ? -6.5 : 6.5;
          game.latVel += push;
          if (game.invulnTimer <= 0) applyVehicleImpact(playerCarWorldPos, push, 6, push > 0 ? 'left' : 'right', 'light');
        }
      });
    }

    if (game.targetDistance > 0 && game.distance >= game.targetDistance) {
      game.distance = game.targetDistance;
      if (game.mode === 'multiplayer') {
        if (!game.mpFinishSent) {
          game.mpFinishSent = true;
          SR3D.emitRaceUpdate({
            x: game.playerLat, distanceM: game.targetDistance, speedKmh: game.speedKmh,
            yaw, nitroActive: game.isNitroActive, drifting: false
          }, true);
          SR3D.showToast('🏁 Finish line crossed! Calculating standings...', 'reward');
        }
      } else if (game.mode === 'time-trial') {
        const beat = game.elapsedRaceTime * 1000 <= game.targetTimeMs;
        return finishRace({ won: beat, crashed: false, placement: beat ? 1 : 2 });
      } else {
        let rank = 1;
        for (const r of aiRivals) if (r.s > game.distance) rank++;
        return finishRace({ won: rank === 1, crashed: false, placement: rank });
      }
    }

    // Keep Sky Dome & 360° Himalayan horizon ring centered on player + car-following snapped shadow map
    if (skyMesh) skyMesh.position.copy(playerCarWorldPos);
    updateCarFollowingShadow(playerCarWorldPos);

    // Subtle Day / Night Himalayan Sun Cycle when enabled in Settings
    if (game.settings.dayNightCycle && !inTunnel) {
      cycleTime += dt * 0.025;
      const sunFactor = Math.sin(cycleTime) * 0.5 + 0.5; // 0 = cool twilight, 1 = crisp noon
      const mapCfg = getActiveMap();
      const baseFog = new THREE.Color(mapCfg.fogColor);
      const twilightFog = new THREE.Color(0x1f2d4d);
      scene.fog.color.copy(twilightFog).lerp(baseFog, 0.45 + 0.55 * sunFactor);
      scene.background.copy(scene.fog.color);
      dirLight.color.setHex(sunFactor < 0.35 ? 0xfdba74 : 0xfff3d8);
      hemiLight.intensity = 0.48 + 0.46 * sunFactor;
    }

    // Professional 3D Chase Camera aligned directly along curved spline & elevation!
    const fLook = window.TrackEngine.sampleFrame(trackProfile, game.distance + (game.camMode === 2 ? 26 : 16));
    const backDist = game.camMode === 2 ? -0.4 : (game.camMode === 1 ? 10.6 : 7.6) + speedRatio * 1.6 + (game.isNitroActive ? 0.9 : 0);
    const camHeight = game.camMode === 2 ? 1.48 : (game.camMode === 1 ? 4.8 : 3.5) + speedRatio * 0.35;
    const targetCamPos = new THREE.Vector3()
      .copy(playerCarWorldPos)
      .addScaledVector(fNow.fwd, -backDist)
      .add(new THREE.Vector3(0, camHeight, 0));

    if (wrappedLap) {
      camera.position.copy(targetCamPos);
      if (skyMesh) skyMesh.position.copy(playerCarWorldPos);
      updateCarFollowingShadow(playerCarWorldPos);
    } else {
      camera.position.lerp(targetCamPos, Math.min(1, dt * 10));
    }
    const lookTarget = new THREE.Vector3().copy(fLook.pos).addScaledVector(fLook.right, game.playerLat * 0.52).add(new THREE.Vector3(0, 1.25, 0));
    camera.lookAt(lookTarget);

    // Subtle camera horizon bank/tilt during sharp turns & drifting!
    const targetTilt = -smoothSteer * (isDrifting ? 0.055 : 0.025) * speedRatio;
    game.camRoll += (targetTilt - game.camRoll) * Math.min(1, dt * 6);
    camera.rotateZ(game.camRoll);

    const targetFov = (game.camMode === 2 ? 70 : 60) + speedRatio * 16 + (game.isNitroActive ? 9 : 0);
    if (Math.abs(camera.fov - targetFov) > 0.1) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 7);
      camera.updateProjectionMatrix();
    }

    updateHud();
  }

  let lastTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    const timeSec = now * 0.001;
    if (game.state === STATE.MENU) {
      if (typeof game.previewTrackS === 'number') {
        const f = window.TrackEngine.sampleFrame(trackProfile, game.previewTrackS);
        const fLook = window.TrackEngine.sampleFrame(trackProfile, game.previewTrackS + 26);
        placeEntityOnTrack(playerCarObj.group, game.previewTrackS, 0);
        if (skyMesh) skyMesh.position.copy(f.pos);
        updateCarFollowingShadow(f.pos);
        const inTunnel = Boolean(f.tunnel);
        dirLight.intensity = inTunnel ? (f.tunnel === 'dark' ? 0.22 : 0.38) : 1.35;
        hemiLight.intensity = inTunnel ? (f.tunnel === 'dark' ? 0.24 : 0.42) : 0.92;
        headLightBeam.position.copy(playerCarObj.group.position).addScaledVector(f.fwd, 6).add(new THREE.Vector3(0, 1.4, 0));
        headLightBeam.intensity = inTunnel ? 3.5 : 0;
        camera.position.copy(playerCarObj.group.position).addScaledVector(f.fwd, -8.2).add(new THREE.Vector3(0, 3.3, 0));
        camera.lookAt(fLook.pos.x, fLook.pos.y + 1.2, fLook.pos.z);
        updateLocationAnimations(f.pos, dt, timeSec);
      } else {
        // Smooth cinematic establishing sweep showcasing BOTH the sports car AND the iconic Kathmandu temple/skyline!
        game.menuAngle += dt * 0.34;
        const f = window.TrackEngine.sampleFrame(trackProfile, 6);
        const fAhead = window.TrackEngine.sampleFrame(trackProfile, 38);
        placeEntityOnTrack(playerCarObj.group, 6, 0);
        if (skyMesh) skyMesh.position.copy(f.pos);
        dirLight.intensity = 1.35;
        hemiLight.intensity = 0.92;
        headLightBeam.intensity = 0;
        const swayX = Math.sin(game.menuAngle) * 4.2;
        const swayY = 2.6 + Math.sin(game.menuAngle * 0.7) * 0.35;
        camera.position.set(f.pos.x + swayX, f.pos.y + swayY, f.pos.z + 8.6);
        camera.lookAt(fAhead.pos.x + Math.sin(game.menuAngle * 0.5) * 1.4, fAhead.pos.y + 2.4, fAhead.pos.z);
        updateLocationAnimations(f.pos, dt, timeSec);
      }
    } else if (game.state === STATE.COUNTDOWN) {
      const f = window.TrackEngine.sampleFrame(trackProfile, 0);
      placeEntityOnTrack(playerCarObj.group, 0, game.playerLat);
      if (skyMesh) skyMesh.position.copy(f.pos);
      const isPortrait = window.innerWidth < window.innerHeight;
      camera.position.copy(playerCarObj.group.position).addScaledVector(f.fwd, isPortrait ? -10.8 : -7.8).add(new THREE.Vector3(0, isPortrait ? 4.3 : 3.6, 0));
      const cLook = new THREE.Vector3().copy(f.pos).addScaledVector(f.fwd, 16).add(new THREE.Vector3(0, 1.2, 0));
      camera.lookAt(cLook);
      updateLocationAnimations(f.pos, dt, timeSec);
    } else if (game.state === STATE.PLAYING) {
      updatePlaying(dt);
      // Dynamic resolution scaler when FPS drops during live racing!
      if (dt > 0 && dt < 0.25) {
        fpsWindow.push(dt);
        if (fpsWindow.length > 45) fpsWindow.shift();
      }
      if (dynResCooldown > 0) dynResCooldown -= dt;
      if (game.settings.autoScaleRes !== false && fpsWindow.length >= 30 && dynResCooldown <= 0) {
        const avgDt = fpsWindow.reduce((a, b) => a + b, 0) / fpsWindow.length;
        const avgFps = 1 / avgDt;
        if (avgFps < 42 && dynScale > 0.65) {
          dynScale = Math.max(0.65, Number((dynScale - 0.12).toFixed(2)));
          applyRenderScale();
          dynResCooldown = 2.5;
          fpsWindow = [];
        } else if (avgFps > 57 && dynScale < 1.0) {
          dynScale = Math.min(1.0, Number((dynScale + 0.10).toFixed(2)));
          applyRenderScale();
          dynResCooldown = 3.5;
          fpsWindow = [];
        }
      }
    }

    if (game.cameraShake > 0) {
      camera.position.x += (Math.random() - 0.5) * game.cameraShake;
      camera.position.y += (Math.random() - 0.5) * game.cameraShake;
      game.cameraShake = Math.max(0, game.cameraShake - dt * 1.4);
    }
    updateParticles(dt);
    if (cloudLayer) cloudLayer.update(timeSec);
    if (rainSystem) {
      const fRain = trackProfile ? window.TrackEngine.sampleFrame(trackProfile, game.distance) : null;
      rainSystem.update(playerCarWorldPos, dt, Boolean(game.settings.rain), Boolean(fRain?.tunnel));
    }
    if (composer && bloomPass?.enabled && game.settings.quality !== 'low' && game.settings.bloom !== false) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  function onWindowResize() {
    if (!camera || !renderer) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (composer) composer.setSize(window.innerWidth, window.innerHeight);
    if (bloomPass) bloomPass.resolution.set(window.innerWidth, window.innerHeight);
    updateTouchControlsVisibility();
  }

  function updateSoundIcon() {
    const anyOn = !window.SoundEngine.isAllMuted();
    dom.btnHudSound.textContent = anyOn ? '🔊 ON' : '🔇 OFF';
    dom.btnHudSound.classList.toggle('muted', !anyOn);
  }

  function bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      const k = e.key.toLowerCase();
      if (k === 'a' || e.key === 'ArrowLeft') input.left = true;
      if (k === 'd' || e.key === 'ArrowRight') input.right = true;
      if (k === 'w' || e.key === 'ArrowUp') input.up = true;
      if (k === 's' || e.key === 'ArrowDown') input.down = true;
      if (k === 'n' || e.key === 'Shift') input.nitro = true;
      if (e.code === 'Space') { input.handbrake = true; if (game.state === STATE.PLAYING) e.preventDefault(); }
      if (k === 'c' && !e.repeat && game.state === STATE.PLAYING) game.camMode = (game.camMode + 1) % 3;
      if (k === 'p' && !e.repeat) { if (game.state === STATE.PLAYING) pauseGame(); else if (game.state === STATE.PAUSED) resumeGame(); }
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'a' || e.key === 'ArrowLeft') input.left = false;
      if (k === 'd' || e.key === 'ArrowRight') input.right = false;
      if (k === 'w' || e.key === 'ArrowUp') input.up = false;
      if (k === 's' || e.key === 'ArrowDown') input.down = false;
      if (k === 'n' || e.key === 'Shift') input.nitro = false;
      if (e.code === 'Space') input.handbrake = false;
    });
    window.addEventListener('blur', clearAllInputs);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        clearAllInputs();
        if (game.state === STATE.PLAYING && game.mode !== 'multiplayer') pauseGame();
      }
    });

    const bindTouch = (el, prop) => {
      if (!el) return;
      const set = (v, ev) => { if (ev) ev.preventDefault(); input[prop] = v; el.classList.toggle('active', v); };
      el.addEventListener('pointerdown', (e) => set(true, e));
      el.addEventListener('pointerup', (e) => set(false, e));
      el.addEventListener('pointercancel', (e) => set(false, e));
      el.addEventListener('pointerleave', (e) => set(false, e));
    };
    bindTouch(dom.touchLeft, 'left');
    bindTouch(dom.touchRight, 'right');
    bindTouch(dom.touchHandbrake, 'handbrake');
    bindTouch(dom.touchGas, 'up');
    bindTouch(dom.touchBrake, 'down');
    bindTouch(dom.touchNitro, 'nitro');

    document.getElementById('btn-brand-home').addEventListener('click', () => { if (game.state === STATE.MENU) SR3D.returnToMainMenu(); });
    document.getElementById('btn-play-modes').addEventListener('click', () => { window.SoundEngine.playClick(); openScreen(dom.modeScreen); });
    document.getElementById('btn-quick-endless').addEventListener('click', () => {
      window.SoundEngine.playClick(); game.mode = 'endless'; startSinglePlayerCountdown();
    });
    document.getElementById('btn-open-garage').addEventListener('click', () => { window.SoundEngine.playClick(); openScreen(dom.garageScreen); SR3D.openGarage(); });
    document.getElementById('btn-top-garage').addEventListener('click', () => { if (game.state === STATE.MENU) { window.SoundEngine.playClick(); openScreen(dom.garageScreen); SR3D.openGarage(); } });
    document.getElementById('btn-open-multiplayer').addEventListener('click', () => { window.SoundEngine.playClick(); openScreen(dom.mpScreen); SR3D.connectMultiplayer(); });
    document.getElementById('btn-open-leaderboard').addEventListener('click', () => { window.SoundEngine.playClick(); openScreen(dom.lbScreen); SR3D.loadLeaderboard('global'); });
    const openProf = () => { window.SoundEngine.playClick(); openScreen(dom.profileScreen); SR3D.syncAccountUI(); };
    document.getElementById('btn-open-profile').addEventListener('click', openProf);
    document.getElementById('user-badge-btn').addEventListener('click', openProf);
    document.querySelectorAll('.btn-back-menu').forEach((b) => b.addEventListener('click', () => { window.SoundEngine.playClick(); openScreen(dom.mainMenu); }));

    document.querySelectorAll('.mode-card').forEach((card) => card.addEventListener('click', () => {
      window.SoundEngine.playClick();
      const mode = card.dataset.mode;
      if (mode === 'multiplayer') { openScreen(dom.mpScreen); return SR3D.connectMultiplayer(); }
      game.mode = mode;
      if (mode === 'career') {
        const st = SR3D.profile?.career_stage || 1;
        game.careerStageAttempted = st;
        game.mapId = KATHMANDU_TRACKS[Math.min(st - 1, KATHMANDU_TRACKS.length - 1)].id;
      }
      renderMapCards();
      openScreen(dom.mapScreen);
    }));
    document.getElementById('btn-back-to-modes').addEventListener('click', () => { window.SoundEngine.playClick(); openScreen(dom.modeScreen); });
    dom.mapsGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.map-card');
      if (!card) return;
      window.SoundEngine.playClick();
      game.mapId = card.dataset.mapId;
      buildEnvironment(game.mapId);
      renderMapCards();
    });
    document.getElementById('btn-launch-race').addEventListener('click', () => { window.SoundEngine.playClick(); startSinglePlayerCountdown(); });

    document.getElementById('btn-how-to-play').addEventListener('click', () => { window.SoundEngine.playClick(); dom.howToModal.classList.remove('hidden'); });
    const closeHow = () => { window.SoundEngine.playClick(); dom.howToModal.classList.add('hidden'); };
    document.getElementById('btn-close-howto').addEventListener('click', closeHow);
    document.getElementById('btn-howto-ok').addEventListener('click', closeHow);

    document.getElementById('btn-settings').addEventListener('click', () => { window.SoundEngine.playClick(); dom.settingsModal.classList.remove('hidden'); });
    const closeSet = () => { window.SoundEngine.playClick(); dom.settingsModal.classList.add('hidden'); };
    document.getElementById('btn-close-settings').addEventListener('click', closeSet);
    document.getElementById('btn-settings-ok').addEventListener('click', closeSet);

    dom.toggleSfx.addEventListener('change', () => { game.settings.sfx = dom.toggleSfx.checked; window.SoundEngine.setSfxEnabled(game.settings.sfx); updateSoundIcon(); saveSettings(); });
    dom.toggleMusic.addEventListener('change', () => { game.settings.music = dom.toggleMusic.checked; window.SoundEngine.setMusicEnabled(game.settings.music); updateSoundIcon(); saveSettings(); });
    dom.toggleCycle.addEventListener('change', () => { game.settings.dayNightCycle = dom.toggleCycle.checked; saveSettings(); });
    if (dom.toggleSsr) dom.toggleSsr.addEventListener('change', () => { game.settings.ssr = dom.toggleSsr.checked; applyWetRoadReflections(); saveSettings(); });
    if (dom.toggleBloom) dom.toggleBloom.addEventListener('change', () => { game.settings.bloom = dom.toggleBloom.checked; applyQualitySettings(); saveSettings(); });
    if (dom.toggleClouds) dom.toggleClouds.addEventListener('change', () => { game.settings.clouds = dom.toggleClouds.checked; rebuildCloudLayer(); saveSettings(); });
    if (dom.toggleRain) dom.toggleRain.addEventListener('change', () => { game.settings.rain = dom.toggleRain.checked; saveSettings(); });
    if (dom.toggleDynRes) dom.toggleDynRes.addEventListener('change', () => { game.settings.autoScaleRes = dom.toggleDynRes.checked; if (!game.settings.autoScaleRes) { dynScale = 1.0; applyRenderScale(); } saveSettings(); });
    dom.selectQuality.addEventListener('change', () => { game.settings.quality = dom.selectQuality.value; applyQualitySettings(); saveSettings(); });
    dom.selectTouch.addEventListener('change', () => { game.settings.touchMode = dom.selectTouch.value; updateTouchControlsVisibility(); saveSettings(); });

    [['master', dom.volMaster], ['engine', dom.volEngine], ['music', dom.volMusic], ['env', dom.volEnv], ['sfx', dom.volSfx]].forEach(([key, el]) => {
      if (!el) return;
      el.addEventListener('input', () => {
        const val = parseInt(el.value, 10);
        game.settings.volumes[key] = val;
        window.SoundEngine.setVolume(key, val / 100);
        saveSettings();
      });
    });

    document.getElementById('btn-reset-score').addEventListener('click', () => { game.bestScore = 0; saveBestScore(); dom.menuBestScore.textContent = '0'; dom.hudBest.textContent = '0'; });
    dom.btnHudCam.addEventListener('click', () => { window.SoundEngine.playClick(); game.camMode = (game.camMode + 1) % 3; });
    dom.btnPause.addEventListener('click', () => { window.SoundEngine.playClick(); if (game.state === STATE.PLAYING) pauseGame(); else if (game.state === STATE.PAUSED) resumeGame(); });
    dom.btnHudSound.addEventListener('click', () => {
      const nextMuted = !window.SoundEngine.isAllMuted();
      game.settings.sfx = !nextMuted;
      game.settings.music = !nextMuted;
      dom.toggleSfx.checked = !nextMuted;
      dom.toggleMusic.checked = !nextMuted;
      window.SoundEngine.setAllMuted(nextMuted);
      updateSoundIcon();
      saveSettings();
    });

    document.getElementById('btn-resume').addEventListener('click', () => { window.SoundEngine.playClick(); resumeGame(); });
    document.getElementById('btn-restart-pause').addEventListener('click', () => { window.SoundEngine.playClick(); startSinglePlayerCountdown(); });
    document.getElementById('btn-menu-pause').addEventListener('click', () => { window.SoundEngine.playClick(); SR3D.returnToMainMenu(); });
    document.getElementById('btn-restart').addEventListener('click', () => {
      window.SoundEngine.playClick();
      if (game.mode === 'multiplayer') { SR3D.returnToMainMenu(); openScreen(dom.mpScreen); SR3D.connectMultiplayer(); }
      else startSinglePlayerCountdown();
    });
    document.getElementById('btn-main-menu').addEventListener('click', () => { window.SoundEngine.playClick(); SR3D.returnToMainMenu(); });
  }

  SR3D.previewTrackAt = function (mapId, s) {
    if (game.state !== STATE.MENU) return false;
    if (mapId && mapId !== game.mapId) buildEnvironment(mapId);
    game.previewTrackS = (typeof s === 'number') ? s : null;
    newariLODTimer = 0; // force immediate InstancedMesh LOD switch for preview camera!
    return true;
  };
  SR3D.getTextureCacheStats = () => (window.GameTextures?.getCacheStats ? window.GameTextures.getCacheStats() : {});
  SR3D.getRaceState = function () {
    const f = trackProfile ? window.TrackEngine.sampleFrame(trackProfile, game.distance) : null;
    return {
      state: game.state,
      mode: game.mode,
      mapId: game.mapId,
      distance: game.distance,
      playerLat: game.playerLat,
      latVel: game.latVel,
      speedKmh: game.speedKmh,
      health: game.health,
      nitro: game.nitro,
      gear: currentGearNum,
      inTunnel: Boolean(f?.tunnel),
      tunnelType: f?.tunnel || null,
      bridge: Boolean(f?.bridge),
      trafficCount: trafficList.length,
      rivalCount: aiRivals.length,
      particleCount: particlePool ? particlePool.activeCount() : 0,
      driverName: getActiveDriverName(),
      hasCloudLayer: Boolean(cloudLayer),
      bloomEnabled: Boolean(bloomPass?.enabled),
      detectedTier,
      quality: game.settings.quality,
      dynScale,
      avgFps: fpsWindow.length ? Number((fpsWindow.length / fpsWindow.reduce((a, b) => a + b, 0)).toFixed(1)) : 0,
      newariBatches: newariLODGroups.map((g) => ({ name: g.name, total: g.placements.length, lod0: g.m0.count, lod1: g.m1.count, lod2: g.m2.count }))
    };
  };

  function boot() {
    loadSavedData();
    initThree();
    bindEvents();
    requestAnimationFrame(animate);
  }
  boot();
})();
