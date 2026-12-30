/**
 * SPEED RUSH 3D — High-Detail Procedural Textures
 * Asphalt with zebra crossings & drainage, stone footpaths, herringbone brick,
 * varied Newari/modern shops, cafes, and Boudhanath Buddha Eyes.
 */
(function (global) {
  'use strict';

  const texCache = new Map();
  const normCache = new Map();

  function markSRGB(tex) {
    if (tex && typeof THREE.sRGBEncoding !== 'undefined') {
      tex.encoding = THREE.sRGBEncoding;
    }
    return tex;
  }

  /**
   * Generates a tileable tangent-space normal map from a grayscale height canvas using Sobel gradients.
   * Kept in LinearEncoding as required for PBR normal maps.
   */
  function heightCanvasToNormalMap(srcCanvas, strength = 2.4, repeatX = 1, repeatY = 1, key = '') {
    const cacheKey = key ? `${key}:${strength}:${repeatX}x${repeatY}` : '';
    if (cacheKey && normCache.has(cacheKey)) return normCache.get(cacheKey);

    const w = srcCanvas.width;
    const h = srcCanvas.height;
    const srcCtx = srcCanvas.getContext('2d');
    const src = srcCtx.getImageData(0, 0, w, h).data;

    const dstCanvas = document.createElement('canvas');
    dstCanvas.width = w;
    dstCanvas.height = h;
    const dstCtx = dstCanvas.getContext('2d');
    const img = dstCtx.createImageData(w, h);
    const out = img.data;

    const hAt = (x, y) => {
      const wx = ((x % w) + w) % w;
      const wy = ((y % h) + h) % h;
      return src[(wy * w + wx) * 4] / 255;
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const tl = hAt(x - 1, y - 1);
        const t = hAt(x, y - 1);
        const tr = hAt(x + 1, y - 1);
        const l = hAt(x - 1, y);
        const r = hAt(x + 1, y);
        const bl = hAt(x - 1, y + 1);
        const b = hAt(x, y + 1);
        const br = hAt(x + 1, y + 1);

        const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
        const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
        const dZ = 1.0;
        const invLen = 1 / Math.sqrt(dX * dX + dY * dY + dZ * dZ);

        const idx = (y * w + x) * 4;
        out[idx] = Math.round((-dX * invLen * 0.5 + 0.5) * 255);
        out[idx + 1] = Math.round((-dY * invLen * 0.5 + 0.5) * 255);
        out[idx + 2] = Math.round((dZ * invLen * 0.5 + 0.5) * 255);
        out[idx + 3] = 255;
      }
    }
    dstCtx.putImageData(img, 0, 0);

    const tex = new THREE.CanvasTexture(dstCanvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = 4;
    if (typeof THREE.LinearEncoding !== 'undefined') tex.encoding = THREE.LinearEncoding;
    if (cacheKey) normCache.set(cacheKey, tex);
    return tex;
  }

  function makeHeightCanvas(size, drawFn) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    drawFn(ctx, size);
    return c;
  }

  // Deterministic pseudo-random helper so cached textures look consistent & crisp
  function hashRand(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function createRoadTexture(theme = {}) {
    const {
      asphalt = '#252932',
      shoulder = '#e5e7eb',
      accent = '#f59e0b',
      dashColor = '#f8fafc',
      lanes = 4,
      curbStripes = false,
      brickBorder = false,
      zebra = true
    } = theme;
    const key = `road:${asphalt}:${accent}:${lanes}:${curbStripes ? 1 : 0}:${brickBorder ? 1 : 0}:${zebra ? 1 : 0}`;
    if (texCache.has(key)) return texCache.get(key);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = asphalt;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle tire wear track lanes + weathered micrograin
    const step = 512 / lanes;
    for (let i = 0; i < lanes; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(i * step + step * 0.22, 0, step * 0.14, 512);
      ctx.fillRect(i * step + step * 0.64, 0, step * 0.14, 512);
    }
    for (let i = 0; i < 8000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(x, y, 2, 2);
    }

    // Drainage gutter grates along both edges
    for (let y = 24; y < 512; y += 128) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(4, y, 12, 34);
      ctx.fillRect(496, y, 12, 34);
      ctx.fillStyle = '#475569';
      for (let g = 4; g < 32; g += 6) {
        ctx.fillRect(5, y + g, 10, 2);
        ctx.fillRect(497, y + g, 10, 2);
      }
    }

    if (curbStripes) {
      for (let y = 0; y < 512; y += 64) {
        ctx.fillStyle = (y / 64) % 2 === 0 ? '#ef4444' : '#f8fafc';
        ctx.fillRect(16, y, 10, 64);
        ctx.fillRect(486, y, 10, 64);
      }
    } else if (brickBorder) {
      ctx.fillStyle = '#9a3b26';
      ctx.fillRect(16, 0, 10, 512);
      ctx.fillRect(486, 0, 10, 512);
    } else {
      ctx.fillStyle = shoulder;
      ctx.fillRect(18, 0, 8, 512);
      ctx.fillRect(486, 0, 8, 512);
    }

    // Crisp yellow/accent edge lines
    ctx.fillStyle = accent;
    ctx.fillRect(30, 0, 4, 512);
    ctx.fillRect(478, 0, 4, 512);

    // Double yellow center divider on 4-lane roads
    for (let i = 1; i < lanes; i++) {
      const x = i * step;
      if (lanes === 4 && i === 2) {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(x - 6, 0, 4, 512);
        ctx.fillRect(x + 2, 0, 4, 512);
      } else {
        ctx.fillStyle = dashColor;
        for (let y = 16; y < 512; y += 64) ctx.fillRect(x - 4, y, 8, 36);
      }
    }

    // Pedestrian Zebra Crossing stripe band
    if (zebra) {
      ctx.fillStyle = 'rgba(248,250,252,0.82)';
      for (let x = 44; x < 468; x += 28) {
        ctx.fillRect(x, 470, 16, 36);
      }
    }

    const tex = markSRGB(new THREE.CanvasTexture(canvas));
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 1);
    tex.anisotropy = 4;
    texCache.set(key, tex);
    return tex;
  }

  /**
   * Concrete & patterned stone sidewalk texture for raised Kathmandu footpaths!
   */
  function createSidewalkTexture(variant = 'stone') {
    const key = `sidewalk:${variant}`;
    if (texCache.has(key)) return texCache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    if (variant === 'herringbone') {
      // Authentic Kathmandu herringbone red-brick footpath (from user photos!)
      ctx.fillStyle = '#7a3423';
      ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 16) {
        const off = (y / 16) % 2 === 0 ? 0 : 12;
        for (let x = -16; x < 256; x += 24) {
          const shades = ['#b85a40', '#a64d35', '#c2694e', '#99432d'];
          ctx.fillStyle = shades[Math.floor(Math.random() * shades.length)];
          ctx.fillRect(x + off, y + 1, 22, 14);
        }
      }
    } else {
      // Modern stone paver tiles + tactile yellow blind-strip edge
      ctx.fillStyle = '#9ca3af';
      ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) {
        for (let x = 0; x < 256; x += 32) {
          const shade = 148 + Math.floor(Math.random() * 26);
          ctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
          ctx.fillRect(x + 2, y + 2, 28, 28);
        }
      }
      // Subtle yellow tactile paving strip near curb edge
      ctx.fillStyle = '#eab308';
      ctx.fillRect(8, 0, 14, 256);
    }

    const tex = markSRGB(new THREE.CanvasTexture(canvas));
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 1);
    tex.anisotropy = 4;
    texCache.set(key, tex);
    return tex;
  }

  function createTerrainTexture(baseColor = '#2e5d28', variation = 'grass') {
    const key = `terrain:${baseColor}:${variation}`;
    if (texCache.has(key)) return texCache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 256, 256);

    if (variation === 'brick-plaza') {
      // Rich high-contrast Kathmandu courtyard brick pavers with dark mortar lines
      ctx.fillStyle = '#5a2618';
      ctx.fillRect(0, 0, 256, 256);
      const shades = ['#c25c42', '#a84730', '#b85339', '#943c26', '#d16b4d'];
      for (let y = 0; y < 256; y += 32) {
        const offset = (y / 32) % 2 === 0 ? 0 : 32;
        for (let x = -32; x < 256; x += 64) {
          ctx.fillStyle = shades[(Math.abs(x + y) / 32) % shades.length | 0];
          ctx.fillRect(x + offset + 2, y + 2, 60, 28);
        }
      }
    } else if (variation === 'water') {
      for (let y = 0; y < 256; y += 8) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(140,210,255,0.2)' : 'rgba(12,60,90,0.24)';
        ctx.fillRect(Math.random() * 60, y, 160, 4);
      }
    } else {
      for (let i = 0; i < 3400; i++) {
        ctx.fillStyle = variation === 'terrace'
          ? (Math.random() > 0.5 ? 'rgba(134,196,68,0.18)' : 'rgba(30,72,22,0.18)')
          : (Math.random() > 0.5 ? 'rgba(90,220,120,0.1)' : 'rgba(10,35,18,0.12)');
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 5);
      }
    }

    const tex = markSRGB(new THREE.CanvasTexture(canvas));
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    // Keep repeat 1x1 so geometry UV scaling controls exact physical tile size (no mipmap blur!)
    tex.repeat.set(1, 1);
    tex.anisotropy = 4;
    texCache.set(key, tex);
    return tex;
  }

  /**
   * Varied Kathmandu building facades: Newari brick, pink plaster house,
   * modern cafe storefront, handicraft shop (cached across entire track!).
   */
  function createBuildingFacadeTexture(variant = 0) {
    const v = variant % 4;
    const key = `facade:${v}`;
    if (texCache.has(key)) return texCache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    const palettes = [
      { wall: '#a84830', trim: '#3a2214', awning: '#b91c1c', sign: 'CRAFT SHOP' },
      { wall: '#e2a3b3', trim: '#52323b', awning: '#0f766e', sign: 'HIMAL CAFE' },
      { wall: '#e6dccb', trim: '#374151', awning: '#1d4ed8', sign: 'THANGKA ART' },
      { wall: '#d6a35c', trim: '#422006', awning: '#9a3412', sign: 'TEA & SPICE' }
    ];
    const pal = palettes[variant % palettes.length];
    ctx.fillStyle = pal.wall;
    ctx.fillRect(0, 0, 256, 256);

    for (let y = 0; y < 256; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(0, y, 256, 2);
    }

    // Ground floor shopfront + colorful signboard + red valance cloth
    ctx.fillStyle = '#1f1612';
    ctx.fillRect(14, 198, 228, 56);
    ctx.fillStyle = pal.awning;
    ctx.fillRect(8, 178, 240, 22);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pal.sign, 128, 194);

    // Carved windows on upper floors
    for (let row = 0; row < 2; row++) {
      const y = 30 + row * 70;
      ctx.fillStyle = pal.trim;
      ctx.fillRect(0, y + 48, 256, 7);
      for (let col = 0; col < 3; col++) {
        const x = 22 + col * 76;
        ctx.fillStyle = pal.trim;
        ctx.fillRect(x, y, 54, 44);
        ctx.fillStyle = Math.random() > 0.35 ? '#fde68a' : '#1e293b';
        ctx.fillRect(x + 8, y + 7, 16, 29);
        ctx.fillRect(x + 30, y + 7, 16, 29);
      }
    }
    const tex = markSRGB(new THREE.CanvasTexture(canvas));
    tex.anisotropy = 4;
    texCache.set(key, tex);
    return tex;
  }

  function createBuddhaEyesTexture() {
    const key = 'buddhaEyes';
    if (texCache.has(key)) return texCache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#f5c542');
    grad.addColorStop(1, '#d99b1e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ['#dc2626', '#15803d', '#1d4ed8', '#facc15'].forEach((b, i) => {
      ctx.fillStyle = b;
      ctx.fillRect(i * 64, 0, 64, 24);
    });
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(128, 68, 14, 0, Math.PI * 2);
    ctx.fill();
    [76, 180].forEach((ex) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, 118, 34, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0b1020';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath();
      ctx.arc(ex, 118, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(ex, 118, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0b1020';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(ex - 40, 102);
      ctx.quadraticCurveTo(ex, 78, ex + 40, 102);
      ctx.stroke();
    });
    ctx.strokeStyle = '#0b1020';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(128, 166, 14, Math.PI * 1.1, Math.PI * 2.2);
    ctx.quadraticCurveTo(148, 200, 126, 224);
    ctx.stroke();
    const tex = markSRGB(new THREE.CanvasTexture(canvas));
    tex.anisotropy = 4;
    texCache.set(key, tex);
    return tex;
  }

  function createRockTexture(isDark = false) {
    const key = `rock:${isDark ? 'dark' : 'light'}`;
    if (texCache.has(key)) return texCache.get(key);
    const rnd = hashRand(isDark ? 701 : 702);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = isDark ? '#3a3631' : '#5e5850';
    ctx.fillRect(0, 0, 256, 256);

    // Natural wavy Himalayan slate & granite strata (zero harsh criss-cross ink lines!)
    for (let y = 0; y < 256; y += 10) {
      const shade = isDark ? 42 + Math.floor(rnd() * 28) : 72 + Math.floor(rnd() * 38);
      const wave = Math.sin(y * 0.08) * 6;
      ctx.fillStyle = `rgb(${shade + 6}, ${shade + 2}, ${shade - 3})`;
      ctx.beginPath();
      ctx.moveTo(0, y + wave);
      for (let x = 0; x <= 256; x += 32) {
        ctx.lineTo(x, y + Math.sin(x * 0.05 + y * 0.09) * 5);
      }
      ctx.lineTo(256, y + 14);
      ctx.lineTo(0, y + 14);
      ctx.closePath();
      ctx.fill();
    }
    // Fine weathered mineral grain
    for (let i = 0; i < 3800; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,248,235,0.05)' : 'rgba(15,12,10,0.12)';
      ctx.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 3, 2);
    }
    const tex = markSRGB(new THREE.CanvasTexture(canvas));
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.anisotropy = 4;
    texCache.set(key, tex);
    return tex;
  }

  function createTunnelConcreteTexture(isDark = false) {
    const key = `concrete:${isDark ? 'dark' : 'light'}`;
    if (texCache.has(key)) return texCache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = isDark ? '#1e2430' : '#4a5568';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(10,14,22,0.5)';
    ctx.lineWidth = 3;
    for (let x = 0; x <= 256; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke(); }
    for (let y = 0; y <= 256; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke(); }
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    const tex = markSRGB(new THREE.CanvasTexture(canvas));
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 4);
    tex.anisotropy = 4;
    texCache.set(key, tex);
    return tex;
  }

  function createChevronTexture(dir = 'right') {
    const key = `chevron:${dir}`;
    if (texCache.has(key)) return texCache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 128, 96);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 120, 88);
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = dir === 'right' ? '#f97316' : '#facc15';
    [34, 72].forEach((ox) => {
      ctx.beginPath();
      if (dir === 'right') {
        ctx.moveTo(ox - 12, 20);
        ctx.lineTo(ox + 16, 48);
        ctx.lineTo(ox - 12, 76);
      } else {
        ctx.moveTo(ox + 16, 20);
        ctx.lineTo(ox - 12, 48);
        ctx.lineTo(ox + 16, 76);
      }
      ctx.stroke();
    });
    const tex = markSRGB(new THREE.CanvasTexture(canvas));
    tex.anisotropy = 4;
    texCache.set(key, tex);
    return tex;
  }

  function createZebraDecalTexture() {
    const key = 'zebraDecal';
    if (texCache.has(key)) return texCache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(248,250,252,0.88)';
    for (let x = 22; x < 490; x += 38) {
      ctx.fillRect(x, 12, 20, 104);
    }
    const tex = markSRGB(new THREE.CanvasTexture(canvas));
    tex.anisotropy = 4;
    texCache.set(key, tex);
    return tex;
  }

  // ---- Cached PBR Normal Maps (LinearEncoding) ----
  function getRoadNormalMap() {
    const key = 'norm:road';
    if (normCache.has(key)) return normCache.get(key);
    const rnd = hashRand(101);
    const c = makeHeightCanvas(256, (ctx, s) => {
      for (let i = 0; i < 6500; i++) {
        const v = Math.floor(105 + rnd() * 55);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(rnd() * s, rnd() * s, 2, 2);
      }
      // Drainage gutter recesses on road shoulders
      ctx.fillStyle = '#383838';
      for (let y = 12; y < s; y += 64) {
        ctx.fillRect(2, y, 7, 18);
        ctx.fillRect(s - 9, y, 7, 18);
      }
    });
    return heightCanvasToNormalMap(c, 2.2, 1, 1, 'road');
  }

  function getRockNormalMap() {
    const key = 'norm:rock';
    if (normCache.has(key)) return normCache.get(key);
    const rnd = hashRand(202);
    const c = makeHeightCanvas(256, (ctx, s) => {
      for (let y = 0; y < s; y += 12) {
        const v = 95 + Math.floor(rnd() * 68);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= s; x += 32) {
          ctx.lineTo(x, y + Math.sin(x * 0.05 + y * 0.08) * 5);
        }
        ctx.lineTo(s, y + 14);
        ctx.lineTo(0, y + 14);
        ctx.closePath();
        ctx.fill();
      }
      for (let i = 0; i < 2200; i++) {
        const v = 100 + Math.floor(rnd() * 60);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(rnd() * s, rnd() * s, 3, 2);
      }
    });
    return heightCanvasToNormalMap(c, 2.2, 3, 3, 'rock');
  }

  function getRoadRoughnessMap() {
    const key = 'rough:roadWet';
    if (normCache.has(key)) return normCache.get(key);
    const rnd = hashRand(606);
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e0e0e0'; // dry matte asphalt base
    ctx.fillRect(0, 0, 256, 256);
    // Subtle realistic damp asphalt sheen patches (no harsh mirror/ice glare!)
    for (let i = 0; i < 12; i++) {
      const x = 24 + rnd() * 208;
      const y = rnd() * 256;
      const rx = 18 + rnd() * 34;
      const ry = 28 + rnd() * 52;
      const grad = ctx.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
      grad.addColorStop(0, 'rgba(110,110,110,0.85)');
      grad.addColorStop(1, 'rgba(224,224,224,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (typeof THREE.LinearEncoding !== 'undefined') tex.encoding = THREE.LinearEncoding;
    normCache.set(key, tex);
    return tex;
  }

  function getContactAOTexture() {
    const key = 'ao:contact';
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 62);
    grad.addColorStop(0, 'rgba(0,0,0,0.68)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.34)');
    grad.addColorStop(1, 'rgba(0,0,0,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    texCache.set(key, tex);
    return tex;
  }

  function getBrickNormalMap(repeatX = 1, repeatY = 1) {
    const key = `brick:3:${repeatX}x${repeatY}`;
    if (normCache.has(key)) return normCache.get(key);
    const rnd = hashRand(303);
    const c = makeHeightCanvas(256, (ctx, s) => {
      ctx.fillStyle = '#303030'; // recessed mortar
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 16) {
        const off = (y / 16) % 2 === 0 ? 0 : 16;
        for (let x = -16; x < s; x += 32) {
          const v = 185 + Math.floor(rnd() * 45);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x + off + 1, y + 1, 29, 13);
        }
      }
    });
    return heightCanvasToNormalMap(c, 3.0, repeatX, repeatY, 'brick');
  }

  function getWoodNormalMap() {
    const key = 'wood:2.4:2x2';
    if (normCache.has(key)) return normCache.get(key);
    const rnd = hashRand(404);
    const c = makeHeightCanvas(128, (ctx, s) => {
      for (let x = 0; x < s; x += 3) {
        const v = 100 + Math.floor(rnd() * 80);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, 0, 2, s);
      }
      ctx.fillStyle = '#2c2c2c';
      for (let y = 0; y < s; y += 32) ctx.fillRect(0, y, s, 2);
    });
    return heightCanvasToNormalMap(c, 2.4, 2, 2, 'wood');
  }

  function getTempleStoneNormalMap() {
    const key = 'stone:2.8:2x2';
    if (normCache.has(key)) return normCache.get(key);
    const rnd = hashRand(505);
    const c = makeHeightCanvas(256, (ctx, s) => {
      ctx.fillStyle = '#505050';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 32) {
        const off = (y / 32) % 2 === 0 ? 0 : 24;
        for (let x = -24; x < s; x += 48) {
          const v = 160 + Math.floor(rnd() * 55);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x + off + 2, y + 2, 44, 28);
        }
      }
    });
    return heightCanvasToNormalMap(c, 2.8, 2, 2, 'stone');
  }

  function getConcreteNormalMap() {
    const key = 'concrete:2.8:2x4';
    if (normCache.has(key)) return normCache.get(key);
    const c = makeHeightCanvas(256, (ctx, s) => {
      ctx.fillStyle = '#c8c8c8';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#383838';
      ctx.lineWidth = 4;
      for (let x = 0; x <= s; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, s); ctx.stroke(); }
      for (let y = 0; y <= s; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y); ctx.stroke(); }
    });
    return heightCanvasToNormalMap(c, 2.8, 2, 4, 'concrete');
  }

  function getSidewalkNormalMap(variant = 'stone') {
    if (variant === 'herringbone') return getBrickNormalMap(1, 1);
    const key = `sidewalk:${variant}:2.6:1x1`;
    if (normCache.has(key)) return normCache.get(key);
    const c = makeHeightCanvas(256, (ctx, s) => {
      ctx.fillStyle = '#3a3a3a';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#d0d0d0';
      for (let y = 0; y < s; y += 32) {
        for (let x = 0; x < s; x += 32) ctx.fillRect(x + 2, y + 2, 28, 28);
      }
    });
    return heightCanvasToNormalMap(c, 2.6, 1, 1, `sidewalk:${variant}`);
  }

  function createGantryBannerTexture() {
    const key = 'gantryBanner';
    if (texCache.has(key)) return texCache.get(key);
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 1024, 0);
    bg.addColorStop(0, '#071324');
    bg.addColorStop(0.5, '#0f2744');
    bg.addColorStop(1, '#071324');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 128);

    // Checkered racing flags on both outer margins
    for (let side = 0; side < 2; side++) {
      const ox = side === 0 ? 0 : 896;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#0f172a';
          ctx.fillRect(ox + c * 32, r * 32, 32, 32);
        }
      }
    }
    // Neon top & bottom trim bars
    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(128, 0, 768, 8);
    ctx.fillStyle = '#ff7b00';
    ctx.fillRect(128, 120, 768, 8);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 54px "Orbitron", sans-serif';
    ctx.fillStyle = '#00f0ff';
    ctx.fillText('SPEED RUSH 3D', 512, 54);
    ctx.font = '700 22px "Orbitron", sans-serif';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('KATHMANDU VALLEY GRAND PRIX', 512, 98);

    const tex = markSRGB(new THREE.CanvasTexture(canvas));
    tex.anisotropy = 4;
    texCache.set(key, tex);
    return tex;
  }

  function getCacheStats() {
    return { colorTextures: texCache.size, normalTextures: normCache.size };
  }

  function disposeCache() {
    texCache.forEach((t) => t.dispose());
    normCache.forEach((t) => t.dispose());
    texCache.clear();
    normCache.clear();
  }

  global.GameTextures = {
    createRoadTexture,
    createSidewalkTexture,
    createTerrainTexture,
    createGantryBannerTexture,
    createNewariBuildingTexture: () => createBuildingFacadeTexture(0),
    createBuildingFacadeTexture,
    createBuddhaEyesTexture,
    createBuildingTexture: () => createBuildingFacadeTexture(2),
    createRockTexture,
    createTunnelConcreteTexture,
    createChevronTexture,
    createZebraDecalTexture,
    getRoadNormalMap,
    getRockNormalMap,
    getBrickNormalMap,
    getWoodNormalMap,
    getTempleStoneNormalMap,
    getConcreteNormalMap,
    getSidewalkNormalMap,
    getRoadRoughnessMap,
    getContactAOTexture,
    getCacheStats,
    disposeCache,
    markSRGB
  };
})(window);
