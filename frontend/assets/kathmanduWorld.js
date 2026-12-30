/**
 * SPEED RUSH 3D — Kathmandu Valley 3D Heritage Monuments,
 * Himalayan Mountain Range & Urban Street Props
 */
(function (global) {
  'use strict';

  let sharedMatsCache = null;
  function getSharedMats() {
    if (sharedMatsCache) return sharedMatsCache;
    const tex = global.GameTextures;
    const stoneNorm = tex.getTempleStoneNormalMap();
    const brickNorm = tex.getBrickNormalMap(2, 2);
    const woodNorm = tex.getWoodNormalMap();
    const rockNorm = tex.getRockNormalMap();
    const tagShared = (m) => { m.userData.shared = true; return m; };

    sharedMatsCache = {
      whiteStucco: tagShared(new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.72, normalMap: stoneNorm, normalScale: new THREE.Vector2(0.28, 0.28) })),
      gold: tagShared(new THREE.MeshStandardMaterial({ color: 0xf5b925, metalness: 0.88, roughness: 0.22 })),
      terracotta: tagShared(new THREE.MeshStandardMaterial({ color: 0xa4452f, roughness: 0.82, normalMap: brickNorm, normalScale: new THREE.Vector2(0.6, 0.6) })),
      tileRoof: tagShared(new THREE.MeshStandardMaterial({ color: 0x5c2e22, roughness: 0.78, normalMap: brickNorm, normalScale: new THREE.Vector2(0.45, 0.45) })),
      darkWood: tagShared(new THREE.MeshStandardMaterial({ color: 0x3b2114, roughness: 0.85, normalMap: woodNorm, normalScale: new THREE.Vector2(0.65, 0.65) })),
      sandstone: tagShared(new THREE.MeshStandardMaterial({ color: 0xc2b29b, roughness: 0.85, normalMap: stoneNorm, normalScale: new THREE.Vector2(0.6, 0.6) })),
      buddhaEyes: tagShared(new THREE.MeshStandardMaterial({ map: tex.createBuddhaEyesTexture(), roughness: 0.45, metalness: 0.25 })),
      newariBrick: tagShared(new THREE.MeshStandardMaterial({ map: tex.createNewariBuildingTexture(), roughness: 0.8, normalMap: brickNorm, normalScale: new THREE.Vector2(0.48, 0.48) })),
      greenHill: tagShared(new THREE.MeshStandardMaterial({ color: 0x2d6a32, roughness: 0.92 })),
      snow: tagShared(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6, metalness: 0.05 })),
      stoneRock: tagShared(new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.95, normalMap: rockNorm, normalScale: new THREE.Vector2(0.8, 0.8) }))
    };
    return sharedMatsCache;
  }

  /**
   * Boudhanath Stupa — massive white dome, 3-tier plinth, golden Buddha Eyes harmika,
   * 13-step golden spire, and 8 colorful radiating prayer flag lines.
   */
  function createBoudhanathStupa(scale = 1) {
    const m = getSharedMats();
    const g = new THREE.Group();

    // 3-tier white mandala terrace plinth
    const tier1 = new THREE.Mesh(new THREE.BoxGeometry(16, 1.3, 16), m.whiteStucco);
    tier1.position.y = 0.65;
    tier1.castShadow = true;
    g.add(tier1);
    const tier2 = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.0, 13.2), m.whiteStucco);
    tier2.position.y = 1.8;
    g.add(tier2);
    const tier3 = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.7, 10.8), m.whiteStucco);
    tier3.position.y = 2.65;
    g.add(tier3);

    // Massive white hemisphere dome
    const domeGeo = new THREE.SphereGeometry(5.1, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const dome = new THREE.Mesh(domeGeo, m.whiteStucco);
    dome.position.y = 2.8;
    dome.castShadow = true;
    g.add(dome);

    // Golden Harmika cube with painted Buddha Eyes on all 4 sides
    const harmika = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.7, 2.3), m.buddhaEyes);
    harmika.position.y = 8.4;
    g.add(harmika);

    // 13-step golden spire (chhatri)
    for (let i = 0; i < 9; i++) {
      const rTop = 1.05 - i * 0.085;
      const rBot = rTop + 0.09;
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 0.38, 16), m.gold);
      ring.position.y = 9.5 + i * 0.38;
      g.add(ring);
    }

    // Golden pinnacle canopy umbrella
    const umbrella = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.72, 0.45, 16), m.gold);
    umbrella.position.y = 13.15;
    g.add(umbrella);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.1, 12), m.gold);
    tip.position.y = 13.9;
    g.add(tip);

    // Colorful radiating Tibetan prayer flags (1 InstancedMesh instead of 64 separate draw calls!)
    const flagColors = [0x1d4ed8, 0xf8fafc, 0xdc2626, 0x16a34a, 0xfacc15];
    const flagGeo = new THREE.BoxGeometry(0.36, 0.42, 0.06);
    const flagMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const flagInst = new THREE.InstancedMesh(flagGeo, flagMat, 64);
    const ropeMat = new THREE.MeshBasicMaterial({ color: 0xe5e7eb });
    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();
    const flagBase = [];
    let fIdx = 0;

    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const endX = Math.cos(angle) * 7.8;
      const endZ = Math.sin(angle) * 7.8;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 12.6, 0),
        new THREE.Vector3(endX * 0.55, 6.2, endZ * 0.55),
        new THREE.Vector3(endX, 1.6, endZ)
      ]);
      const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.04, 4, false), ropeMat);
      g.add(rope);

      for (let f = 1; f <= 8; f++) {
        const pt = curve.getPoint(f / 9);
        dummy.position.set(pt.x, pt.y - 0.16, pt.z);
        dummy.rotation.set(0, -angle, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        flagInst.setMatrixAt(fIdx, dummy.matrix);
        flagBase.push({ x: pt.x, y: pt.y - 0.16, z: pt.z, ry: -angle, phase: i * 0.8 + f * 0.45 });
        tmpColor.setHex(flagColors[(f + i) % flagColors.length]);
        flagInst.setColorAt(fIdx, tmpColor);
        fIdx++;
      }
    }
    flagInst.instanceMatrix.needsUpdate = true;
    if (flagInst.instanceColor) flagInst.instanceColor.needsUpdate = true;
    g.add(flagInst);
    g.userData.prayerFlags = { inst: flagInst, base: flagBase };

    g.scale.setScalar(scale);
    return g;
  }

  /**
   * Pashupatinath Temple complex — white sanctuary walls, gleaming golden 2-tier pagoda roof,
   * and smaller white riverside shikhara shrines.
   */
  function createPashupatinathTemple(scale = 1) {
    const m = getSharedMats();
    const g = new THREE.Group();

    // Stone ghat terrace base
    const base = new THREE.Mesh(new THREE.BoxGeometry(14, 1.2, 12), m.sandstone);
    base.position.y = 0.6;
    g.add(base);

    // White sanctuary courtyard building
    const wall = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.2, 9.2), m.whiteStucco);
    wall.position.y = 3.2;
    wall.castShadow = true;
    g.add(wall);

    // Carved gold/wood doors trim
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 0.25), m.gold);
    door.position.set(0, 2.3, 4.65);
    g.add(door);

    // Lower golden pagoda roof
    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(8.8, 2.6, 4), m.gold);
    roof1.position.y = 6.2;
    roof1.rotation.y = Math.PI / 4;
    roof1.castShadow = true;
    g.add(roof1);

    // Upper core + upper golden pagoda roof
    const upper = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.4, 5.2), m.whiteStucco);
    upper.position.y = 7.8;
    g.add(upper);

    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(5.8, 2.5, 4), m.gold);
    roof2.position.y = 9.9;
    roof2.rotation.y = Math.PI / 4;
    g.add(roof2);

    // Golden pinnacle gajur
    const gajur = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.42, 2.0, 10), m.gold);
    gajur.position.y = 11.7;
    g.add(gajur);

    // Row of 3 iconic white riverside shikhara shrines
    [-5.2, 0, 5.2].forEach((sx) => {
      const shrine = new THREE.Group();
      const sBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.2), m.whiteStucco);
      sBase.position.y = 1.1;
      shrine.add(sBase);
      const sDome = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.6, 4), m.whiteStucco);
      sDome.position.y = 3.4;
      sDome.rotation.y = Math.PI / 4;
      shrine.add(sDome);
      const sFin = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), m.gold);
      sFin.position.y = 4.75;
      shrine.add(sFin);
      shrine.position.set(sx, 0, 7.6);
      g.add(shrine);
    });

    g.scale.setScalar(scale);
    return g;
  }

  /**
   * Classic Multi-Tiered Newari Pagoda Temple (Kathmandu / Patan / Bhaktapur Nyatapola style)
   */
  function createPagodaTemple(tiers = 3, scale = 1, isGoldenRoof = false) {
    const m = getSharedMats();
    const g = new THREE.Group();
    const roofMat = isGoldenRoof ? m.gold : m.tileRoof;

    // Stepped brick plinth
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.0, 8.6), m.terracotta);
    p1.position.y = 0.5;
    g.add(p1);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.9, 6.8), m.terracotta);
    p2.position.y = 1.45;
    g.add(p2);

    let y = 1.9;
    let size = 4.6;
    for (let i = 0; i < tiers; i++) {
      const h = 2.0 - i * 0.14;
      const core = new THREE.Mesh(new THREE.BoxGeometry(size, h, size), m.terracotta);
      core.position.y = y + h / 2;
      core.castShadow = true;
      g.add(core);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(size + 0.25, 0.28, size + 0.25), m.darkWood);
      trim.position.y = y + 0.2;
      g.add(trim);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(size * 1.18, 1.45, 4), roofMat);
      roof.position.y = y + h + 0.45;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      g.add(roof);

      y += h + 0.65;
      size *= 0.78;
    }

    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.4, 8), m.gold);
    finial.position.y = y + 0.9;
    g.add(finial);

    g.scale.setScalar(scale);
    return g;
  }

  /**
   * Carved Stone Shikhara Temple (Krishna Mandir style from Patan Durbar Square)
   */
  function createShikharaTemple(scale = 1) {
    const m = getSharedMats();
    const g = new THREE.Group();

    const base = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.4, 7.2), m.sandstone);
    base.position.y = 0.7;
    g.add(base);

    const gallery = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.0, 5.8), m.sandstone);
    gallery.position.y = 2.9;
    gallery.castShadow = true;
    g.add(gallery);

    // Central tall carved shikhara spire
    const mainSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 2.55, 6.2, 8), m.sandstone);
    mainSpire.position.y = 7.4;
    g.add(mainSpire);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), m.gold);
    finial.position.y = 10.6;
    g.add(finial);

    // Corner miniature spires
    [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]].forEach(([cx, cz]) => {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.2, 6), m.sandstone);
      sp.position.set(cx, 5.8, cz);
      g.add(sp);
    });

    g.scale.setScalar(scale);
    return g;
  }

  /**
   * Swayambhunath "Monkey Temple" perched atop a green forested hill mound.
   */
  function createSwayambhunathHillStupa(scale = 1) {
    const g = new THREE.Group();
    const m = getSharedMats();
    const mound = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 16, 6.5, 14), m.greenHill);
    mound.position.y = 3.25;
    g.add(mound);
    const stupa = createBoudhanathStupa(0.58);
    stupa.position.y = 6.2;
    g.add(stupa);
    g.userData.prayerFlags = stupa.userData.prayerFlags;
    g.scale.setScalar(scale);
    return g;
  }

  function createNewariHouse(w = 6.2, h = 9.5, d = 6.0) {
    const m = getSharedMats();
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m.newariBrick);
    body.position.y = h / 2;
    body.castShadow = true;
    g.add(body);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 2.0, 4), m.tileRoof);
    roof.position.y = h + 1.0;
    roof.rotation.y = Math.PI / 4;
    g.add(roof);
    return g;
  }

  /**
   * 360° Seamless Panoramic Himalayan Horizon Ring (attached to Sky Dome — NEVER crosses the road!).
   * Eliminates flat cutout walls and floating snow triangles at all distances & curves.
   */
  function createHimalayanPanoramaRing(snowTint = '#f1f5f9', hillColor = '#2d5e35', ridgeColor = '#566f8f') {
    const w = 1024;
    const h = 256;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    const drawLayer = (baseY, amp, freq, phase, color, snowLine = null) => {
      const pts = [];
      for (let x = 0; x <= w; x += 8) {
        const t = (x / w) * Math.PI * 2;
        const n =
          Math.abs(Math.sin(t * freq + phase)) * amp * 0.55 +
          Math.abs(Math.sin(t * (freq * 2 + 1) + phase * 1.9)) * amp * 0.28 +
          Math.sin(t * (freq - 2) + phase * 0.7) * amp * 0.17;
        pts.push([x, baseY - Math.max(4, n)]);
      }
      ctx.beginPath();
      ctx.moveTo(0, h);
      pts.forEach(([px, py]) => ctx.lineTo(px, py));
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      if (snowLine !== null) {
        ctx.save();
        ctx.clip(); // Clips snow strictly inside the mountain silhouette (zero floating triangles!)
        ctx.fillStyle = snowTint;
        ctx.beginPath();
        ctx.moveTo(0, snowLine);
        for (let x = 0; x <= w; x += 16) {
          const t = (x / w) * Math.PI * 2;
          ctx.lineTo(x, snowLine + Math.sin(t * 9 + phase) * 8);
        }
        ctx.lineTo(w, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    };

    // Far towering Langtang / Annapurna snow-capped range
    drawLayer(196, 118, 5, 0.8, ridgeColor, 134);
    // Mid-distance hazy Mahabharat blue hills
    drawLayer(210, 68, 7, 2.3, '#4c6c70', null);
    // Lush green rolling valley foothills
    drawLayer(224, 38, 6, 4.1, hillColor, null);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if (typeof THREE.sRGBEncoding !== 'undefined') tex.encoding = THREE.sRGBEncoding;

    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(355, 355, 138, 48, 1, true),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    ring.position.y = 32;
    ring.renderOrder = -1;
    return ring;
  }

  function createHimalayanRange(snowTint = 0xf8fafc, hillColor = 0x2d6a38) {
    return createHimalayanPanoramaRing(
      `#${new THREE.Color(snowTint).getHexString()}`,
      `#${new THREE.Color(hillColor).getHexString()}`
    );
  }

  function createOverheadSignal(roadWidth, accentColor = 0xff9900) {
    const g = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 });
    [-roadWidth / 2 - 0.6, roadWidth / 2 + 0.6].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 6.2, 8), poleMat);
      p.position.set(px, 3.1, 0);
      g.add(p);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 1.5, 0.35, 0.35), poleMat);
    beam.position.set(0, 6.0, 0);
    g.add(beam);

    // Green Nepali highway signboard
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 1.05, 0.18),
      new THREE.MeshBasicMaterial({ color: 0x065f46 })
    );
    board.position.set(0, 6.0, 0.22);
    g.add(board);
    const border = new THREE.Mesh(
      new THREE.BoxGeometry(4.52, 0.12, 0.2),
      new THREE.MeshBasicMaterial({ color: accentColor })
    );
    border.position.set(0, 5.45, 0.22);
    g.add(border);

    // Glowing animated traffic lights
    const signalMats = [];
    [-2.8, 2.8].forEach((lx) => {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 0.35), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      housing.position.set(lx, 5.65, 0.28);
      g.add(housing);
      const greenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      const green = new THREE.Mesh(new THREE.CircleGeometry(0.13, 10), greenMat);
      green.position.set(lx, 5.36, 0.47);
      g.add(green);
      const redMat = new THREE.MeshBasicMaterial({ color: 0x450a0a });
      const red = new THREE.Mesh(new THREE.CircleGeometry(0.13, 10), redMat);
      red.position.set(lx, 5.92, 0.47);
      g.add(red);
      signalMats.push({ greenMat, redMat });
    });
    g.userData.signalMats = signalMats;
    return g;
  }

  global.KathmanduWorld = {
    createBoudhanathStupa,
    createPashupatinathTemple,
    createPagodaTemple,
    createShikharaTemple,
    createSwayambhunathHillStupa,
    createNewariHouse,
    createHimalayanRange,
    createHimalayanPanoramaRing,
    createOverheadSignal
  };
})(window);
