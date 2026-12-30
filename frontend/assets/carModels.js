/**
 * SPEED RUSH 3D — AAA-Style Smooth Lofted 3D Car Models
 * Uses multi-station parametric 3D cross-section lofting (BufferGeometry)
 * for organic curved fenders, scalloped hoods, tapered cabins, flared haunches,
 * recessed headlights/DRLs, detailed interiors, custom radial wheels & calipers,
 * plus optional GLB/GLTF model loading hook.
 */
(function (global) {
  'use strict';

  /**
   * Zero-dependency static BufferGeometry merger (normalizes to non-indexed pos/norm/uv).
   * Collapses dozens of wheel spokes/lips/hub/carbon sub-meshes into 1 draw call per material!
   */
  function mergeStaticGeometries(geometries) {
    let totalVerts = 0;
    const normGeos = geometries.map((raw) => {
      const g = raw.index ? raw.toNonIndexed() : raw.clone();
      if (!g.attributes.normal) g.computeVertexNormals();
      totalVerts += g.attributes.position.count;
      return g;
    });
    const pos = new Float32Array(totalVerts * 3);
    const norm = new Float32Array(totalVerts * 3);
    let offset = 0;
    normGeos.forEach((g, idx) => {
      const pArr = g.attributes.position.array;
      const nArr = g.attributes.normal.array;
      pos.set(pArr, offset * 3);
      norm.set(nArr, offset * 3);
      offset += g.attributes.position.count;
      g.dispose();
      if (geometries[idx] && geometries[idx] !== g) geometries[idx].dispose();
    });
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    return merged;
  }

  let sharedCarMats = null;
  function getSharedCarMats() {
    if (sharedCarMats) return sharedCarMats;
    const tag = (m) => { m.userData.shared = true; return m; };
    sharedCarMats = {
      tire: tag(new THREE.MeshStandardMaterial({ color: 0x101318, roughness: 0.84, metalness: 0.08 })),
      rimAlloy: tag(new THREE.MeshStandardMaterial({ color: 0xdde5f0, metalness: 0.94, roughness: 0.14 })),
      rimCarbon: tag(new THREE.MeshStandardMaterial({ color: 0x1f2735, metalness: 0.9, roughness: 0.25 })),
      rotor: tag(new THREE.MeshStandardMaterial({ color: 0x8892a0, metalness: 0.88, roughness: 0.3 })),
      carbon: tag(new THREE.MeshPhysicalMaterial({ color: 0x10141e, metalness: 0.5, roughness: 0.3, clearcoat: 0.55 })),
      glass: tag(new THREE.MeshPhysicalMaterial({ color: 0x091322, metalness: 0.15, roughness: 0.04, transparent: true, opacity: 0.48, clearcoat: 1.0, side: THREE.DoubleSide })),
      chrome: tag(new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.92, roughness: 0.18 })),
      plate: tag(new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })),
      drl: tag(new THREE.MeshBasicMaterial({ color: 0xe0faff })),
      flame: tag(new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.9 })),
      dash: tag(new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.6 })),
      screen: tag(new THREE.MeshBasicMaterial({ color: 0x00d8ff }))
    };
    return sharedCarMats;
  }

  function createReflectionEnvMap(renderer, mode = 'showroom') {
    if (!renderer || typeof THREE.PMREMGenerator !== 'function') return null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();

      const envScene = new THREE.Scene();
      envScene.background = new THREE.Color(mode === 'showroom' ? 0x0b1020 : 0x5c8ab8);

      const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const soft = new THREE.MeshBasicMaterial({ color: 0xdbeafe });
      const cyan = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const warm = new THREE.MeshBasicMaterial({ color: mode === 'showroom' ? 0xff944d : 0xffe4b5 });

      // Broad overhead automotive studio light banks (creates sweeping Ferrari-style reflections!)
      const roofLight = new THREE.Mesh(new THREE.PlaneGeometry(22, 4.5), white);
      roofLight.position.set(0, 9.5, 0);
      roofLight.rotation.x = Math.PI / 2;
      envScene.add(roofLight);

      const frontBank = new THREE.Mesh(new THREE.PlaneGeometry(20, 3.8), soft);
      frontBank.position.set(0, 4.2, -12);
      envScene.add(frontBank);

      const leftBank = new THREE.Mesh(new THREE.PlaneGeometry(26, 3.4), cyan);
      leftBank.position.set(-11, 3.4, 0);
      leftBank.rotation.y = Math.PI / 2;
      envScene.add(leftBank);

      const rightBank = new THREE.Mesh(new THREE.PlaneGeometry(26, 3.4), warm);
      rightBank.position.set(11, 3.4, 0);
      rightBank.rotation.y = -Math.PI / 2;
      envScene.add(rightBank);

      const horizon = new THREE.Mesh(
        new THREE.CylinderGeometry(20, 20, 2.2, 32, 1, true),
        new THREE.MeshBasicMaterial({ color: mode === 'showroom' ? 0x253559 : 0xe9cfa8, side: THREE.BackSide })
      );
      horizon.position.y = 0.8;
      envScene.add(horizon);

      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x0a0f1c })
      );
      floor.position.y = -2.5;
      envScene.add(floor);

      const rt = pmrem.fromScene(envScene, 0.015);
      pmrem.dispose();
      return rt.texture;
    } catch (_) {
      return null;
    }
  }

  /**
   * Parametric 3D cross-section lofter.
   * Each station: { z, wBot, yBot, wMid, yMid, wFend, yFend, yHood, yRoof?, wRoof? }
   * Generates a silky-smooth sculpted watertight shell wrapping left-side -> hood/fender -> center -> right-side -> floor.
   */
  function createLoftedBody(stations) {
    const ringPoints = 18; // symmetric around X=0
    const positions = [];
    const uvs = [];
    const indices = [];

    const sampleCrossSection = (st) => {
      const wb = st.wBot;
      const yb = st.yBot;
      const wm = st.wMid;
      const ym = st.yMid;
      const wf = st.wFend;
      const yf = st.yFend;
      const yh = st.yHood;
      const dipX = wf * 0.52;
      const dipY = yf - (yf - yh) * 0.45;
      const pts = [
        [0, yb],
        [wb * 0.55, yb],
        [wb, yb + 0.04],
        [wm, ym * 0.65 + yb * 0.35],
        [wm * 1.03, ym],
        [wf * 1.01, (ym + yf) * 0.52],
        [wf * 0.88, yf],
        [dipX, dipY],
        [wf * 0.24, yh],
        [0, yh]
      ];
      // Mirror to negative X (reverse skipping 0 and last)
      const full = [...pts];
      for (let i = pts.length - 2; i >= 1; i--) {
        full.push([-pts[i][0], pts[i][1]]);
      }
      return full;
    };

    const crossCount = sampleCrossSection(stations[0]).length;
    stations.forEach((st, sIdx) => {
      const ring = sampleCrossSection(st);
      const v = sIdx / (stations.length - 1);
      ring.forEach(([x, y], rIdx) => {
        positions.push(x, y, st.z);
        uvs.push(rIdx / crossCount, v);
      });
    });

    for (let s = 0; s < stations.length - 1; s++) {
      const rowA = s * crossCount;
      const rowB = (s + 1) * crossCount;
      for (let r = 0; r < crossCount; r++) {
        const rn = (r + 1) % crossCount;
        const a = rowA + r;
        const b = rowA + rn;
        const c = rowB + rn;
        const d = rowB + r;
        // Outward CCW winding order so normals & clearcoat reflections point OUTSIDE!
        indices.push(a, b, c);
        indices.push(a, c, d);
      }
    }

    // Cap front & rear ends cleanly (outward CCW)
    const capEnd = (stationIdx, flip) => {
      const ringOffset = stationIdx * crossCount;
      const st = stations[stationIdx];
      const centerIdx = positions.length / 3;
      positions.push(0, (st.yBot + st.yHood) * 0.5, st.z);
      uvs.push(0.5, 0.5);
      for (let r = 0; r < crossCount; r++) {
        const rn = (r + 1) % crossCount;
        if (flip) indices.push(centerIdx, ringOffset + r, ringOffset + rn);
        else indices.push(centerIdx, ringOffset + rn, ringOffset + r);
      }
    };
    capEnd(0, false);
    capEnd(stations.length - 1, true);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    void ringPoints;
    return geo;
  }

  /**
   * Builds a smooth rounded automotive cabin glass canopy with tumblehome taper!
   */
  function createLoftedCanopy(stations) {
    const sample = (st) => [
      [0, st.yBase],
      [st.wBase * 0.96, st.yBase],
      [st.wTop * 1.06, (st.yBase + st.yTop) * 0.55],
      [st.wTop * 0.85, st.yTop],
      [0, st.yTop + 0.03],
      [-st.wTop * 0.85, st.yTop],
      [-st.wTop * 1.06, (st.yBase + st.yTop) * 0.55],
      [-st.wBase * 0.96, st.yBase]
    ];
    const positions = [];
    const indices = [];
    const ringLen = 8;
    stations.forEach((st) => {
      sample(st).forEach(([x, y]) => positions.push(x, y, st.z));
    });
    for (let s = 0; s < stations.length - 1; s++) {
      const a0 = s * ringLen;
      const b0 = (s + 1) * ringLen;
      for (let r = 0; r < ringLen; r++) {
        const rn = (r + 1) % ringLen;
        indices.push(a0 + r, a0 + rn, b0 + rn);
        indices.push(a0 + r, b0 + rn, b0 + r);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Pivot-based detailed radial alloy wheel + contoured rubber tire + drilled rotor + stationary caliper.
   */
  function buildDetailedWheel(radius = 0.37, width = 0.28, wheelStyle = 'multi-spoke', caliperColor = '#ff2244', options = {}) {
    const assembly = new THREE.Group();
    const spinner = new THREE.Group();
    assembly.add(spinner);

    const halfW = width / 2;
    const innerR = radius * 0.7;
    const shoulderR = radius * 0.95;
    const tirePts = [
      new THREE.Vector2(innerR, -halfW * 0.92),
      new THREE.Vector2(shoulderR, -halfW),
      new THREE.Vector2(radius, -halfW * 0.68),
      new THREE.Vector2(radius, halfW * 0.68),
      new THREE.Vector2(shoulderR, halfW),
      new THREE.Vector2(innerR, halfW * 0.92),
      new THREE.Vector2(innerR, -halfW * 0.92)
    ];
    const sharedMats = getSharedCarMats();
    const tireGeo = new THREE.LatheGeometry(tirePts, 24).rotateZ(Math.PI / 2);
    const tire = new THREE.Mesh(tireGeo, sharedMats.tire);
    tire.castShadow = true;
    spinner.add(tire);

    if (options.tireStripe) {
      const stripeGeos = [];
      [-halfW * 0.97, halfW * 0.97].forEach((sx) => {
        const sg = new THREE.TorusGeometry(radius * 0.83, 0.014, 6, 24).rotateY(Math.PI / 2);
        sg.translate(sx, 0, 0);
        stripeGeos.push(sg);
      });
      spinner.add(new THREE.Mesh(mergeStaticGeometries(stripeGeos), new THREE.MeshBasicMaterial({ color: options.tireStripe })));
    }

    const rimMat = wheelStyle === 'aero-carbon' ? sharedMats.rimCarbon : sharedMats.rimAlloy;
    const rimParts = [];
    rimParts.push(new THREE.CylinderGeometry(innerR * 1.01, innerR * 1.01, width * 0.88, 22, 1, true).rotateZ(Math.PI / 2));
    [-halfW * 0.85, halfW * 0.85].forEach((lx) => {
      const lip = new THREE.TorusGeometry(innerR, 0.019, 6, 24).rotateY(Math.PI / 2);
      lip.translate(lx, 0, 0);
      rimParts.push(lip);
    });

    const spokeLen = innerR * 0.94;
    const faceX = options.side === 'left' ? -halfW * 0.72 : halfW * 0.72;
    const mat4 = new THREE.Matrix4();
    const euler = new THREE.Euler();
    const quat = new THREE.Quaternion();
    const addSpoke = (angleRad, wZ, thickX = 0.032, tiltRad = 0) => {
      const sg = new THREE.BoxGeometry(thickX, spokeLen, wZ);
      sg.rotateX(tiltRad);
      sg.translate(faceX, spokeLen * 0.5, 0);
      euler.set(angleRad, 0, 0);
      quat.setFromEuler(euler);
      mat4.makeRotationFromQuaternion(quat);
      sg.applyMatrix4(mat4);
      rimParts.push(sg);
    };

    if (wheelStyle === 'star-forged') {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        addSpoke(a - 0.11, 0.038, 0.036, 0.08);
        addSpoke(a + 0.11, 0.038, 0.036, -0.08);
      }
    } else if (wheelStyle === 'mesh-y' || wheelStyle === 'centerlock') {
      const pairs = wheelStyle === 'centerlock' ? 8 : 6;
      for (let i = 0; i < pairs; i++) {
        const a = (i / pairs) * Math.PI * 2;
        addSpoke(a, 0.022, 0.026, 0.25);
        addSpoke(a, 0.022, 0.026, -0.25);
      }
    } else if (wheelStyle === 'aero-carbon') {
      const disc = new THREE.CylinderGeometry(innerR * 0.92, innerR * 0.92, 0.035, 20).rotateZ(Math.PI / 2);
      disc.translate(faceX * 0.9, 0, 0);
      rimParts.push(disc);
      for (let i = 0; i < 6; i++) addSpoke((i / 6) * Math.PI * 2, 0.052, 0.042, 0.22);
    } else {
      for (let i = 0; i < 10; i++) addSpoke((i / 10) * Math.PI * 2, 0.028, 0.032, 0);
    }

    const hub = new THREE.CylinderGeometry(innerR * 0.22, innerR * 0.26, 0.075, 14).rotateZ(Math.PI / 2);
    hub.translate(faceX, 0, 0);
    rimParts.push(hub);

    // 1 single draw call for the ENTIRE rim + barrel + lips + all spokes + hub!
    spinner.add(new THREE.Mesh(mergeStaticGeometries(rimParts), rimMat));

    // Drilled brake rotor + stationary painted caliper
    const rotor = new THREE.Mesh(
      new THREE.CylinderGeometry(innerR * 0.74, innerR * 0.74, 0.04, 18).rotateZ(Math.PI / 2),
      sharedMats.rotor
    );
    rotor.position.x = options.side === 'left' ? -halfW * 0.22 : halfW * 0.22;
    spinner.add(rotor);

    const caliper = new THREE.Mesh(
      new THREE.BoxGeometry(0.095, innerR * 0.56, innerR * 0.34),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(caliperColor || '#ff2244'), metalness: 0.6, roughness: 0.24 })
    );
    caliper.position.set(options.side === 'left' ? -halfW * 0.26 : halfW * 0.26, innerR * 0.14, innerR * 0.42);
    assembly.add(caliper);

    assembly.userData.spinner = spinner;
    return assembly;
  }

  function buildInterior({ seatColor = 0x1c212b, accentColor = 0xff2244, zOffset = 0.05, openTop = false, isFormula = false }) {
    const g = new THREE.Group();
    const sharedInterior = getSharedCarMats();
    const seatMat = new THREE.MeshStandardMaterial({ color: seatColor, roughness: 0.65 });
    const dashMat = sharedInterior.dash;
    const screenMat = sharedInterior.screen;
    const accMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.4 });

    if (isFormula) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.8), seatMat);
      seat.position.set(0, 0.36, 0.35);
      g.add(seat);
      const helmet = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 20, 16),
        new THREE.MeshPhysicalMaterial({ color: 0xffffff, clearcoat: 1.0, roughness: 0.08 })
      );
      helmet.position.set(0, 0.72, 0.12);
      g.add(helmet);
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.09, 0.14),
        new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, metalness: 0.95, roughness: 0.04 })
      );
      visor.position.set(0, 0.74, -0.01);
      g.add(visor);
      const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.13, 0.04), dashMat);
      yoke.position.set(0, 0.56, -0.34);
      g.add(yoke);
      return g;
    }

    const seatGeos = [];
    const accGeos = [];
    [-0.36, 0.36].forEach((sx) => {
      const base = new THREE.BoxGeometry(0.42, 0.12, 0.48);
      base.translate(sx, 0.46, zOffset + 0.16);
      seatGeos.push(base);
      const back = new THREE.BoxGeometry(0.4, 0.52, 0.12);
      back.rotateX(-0.24);
      back.translate(sx, 0.72, zOffset + 0.34);
      seatGeos.push(back);
      const bolster = new THREE.BoxGeometry(0.06, 0.38, 0.14);
      bolster.rotateX(-0.24);
      bolster.translate(sx + (sx < 0 ? -0.18 : 0.18), 0.7, zOffset + 0.3);
      accGeos.push(bolster);
      const head = new THREE.BoxGeometry(0.24, 0.17, 0.09);
      head.translate(sx, 1.0, zOffset + 0.4);
      seatGeos.push(head);
    });
    g.add(new THREE.Mesh(mergeStaticGeometries(seatGeos), seatMat));
    g.add(new THREE.Mesh(mergeStaticGeometries(accGeos), accMat));

    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.22, 0.45), dashMat);
    dash.position.set(0, 0.7, zOffset - 0.46);
    g.add(dash);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.025), screenMat);
    screen.position.set(0, 0.78, zOffset - 0.24);
    g.add(screen);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 10, 20), dashMat);
    wheel.position.set(-0.36, 0.78, zOffset - 0.24);
    wheel.rotation.x = -0.35;
    g.add(wheel);

    if (openTop) {
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), new THREE.MeshPhysicalMaterial({ color: 0x1e293b, clearcoat: 0.9 }));
      helmet.position.set(-0.36, 0.99, zOffset + 0.2);
      g.add(helmet);
    }
    return g;
  }

  function buildFormulaCar(carId, bodyMat, carbonMat, wheelStyle, caliperColor, options) {
    const isF1 = carId === 'formula-1';
    const group = new THREE.Group();
    const wheels = [];
    const taillights = [];
    const nitroFlames = [];

    // Smooth lofted Formula 1 monocoque + nosecone + airbox
    const monoStations = [
      { z: -2.52, wBot: 0.14, yBot: 0.18, wMid: 0.18, yMid: 0.22, wFend: 0.18, yFend: 0.25, yHood: 0.26 },
      { z: -1.7,  wBot: 0.22, yBot: 0.18, wMid: 0.28, yMid: 0.34, wFend: 0.26, yFend: 0.42, yHood: 0.43 },
      { z: -0.65, wBot: 0.32, yBot: 0.16, wMid: 0.38, yMid: 0.44, wFend: 0.36, yFend: 0.56, yHood: 0.56 },
      { z: 0.38,  wBot: 0.34, yBot: 0.16, wMid: 0.4,  yMid: 0.46, wFend: 0.36, yFend: 0.62, yHood: 0.66 },
      { z: 0.72,  wBot: 0.36, yBot: 0.16, wMid: 0.42, yMid: 0.5,  wFend: 0.28, yFend: 0.94, yHood: 0.98 },
      { z: 1.55,  wBot: 0.28, yBot: 0.16, wMid: 0.34, yMid: 0.44, wFend: 0.14, yFend: 0.86, yHood: 0.88 },
      { z: 2.18,  wBot: 0.18, yBot: 0.2,  wMid: 0.22, yMid: 0.36, wFend: 0.16, yFend: 0.52, yHood: 0.54 }
    ];
    const mono = new THREE.Mesh(createLoftedBody(monoStations), bodyMat);
    mono.castShadow = true;
    group.add(mono);

    // Wide sculpted venturi floor & sidepods
    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.055, 2.95), carbonMat);
    floor.position.set(0, 0.14, 0.32);
    group.add(floor);

    const podStations = [
      { z: -0.7, wBot: 0.22, yBot: 0.18, wMid: 0.32, yMid: 0.38, wFend: 0.3, yFend: 0.52, yHood: 0.54 },
      { z: -0.1, wBot: 0.28, yBot: 0.18, wMid: 0.36, yMid: 0.42, wFend: 0.32, yFend: 0.56, yHood: 0.58 },
      { z: 0.85, wBot: 0.24, yBot: 0.18, wMid: 0.32, yMid: 0.38, wFend: 0.26, yFend: 0.48, yHood: 0.5 },
      { z: 1.55, wBot: 0.14, yBot: 0.18, wMid: 0.18, yMid: 0.3,  wFend: 0.14, yFend: 0.34, yHood: 0.36 }
    ];
    const podGeo = createLoftedBody(podStations);
    [-0.58, 0.58].forEach((sx) => {
      const pod = new THREE.Mesh(podGeo, bodyMat);
      pod.position.set(sx, 0, 0.2);
      pod.castShadow = true;
      group.add(pod);
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), carbonMat);
      intake.position.set(sx, 0.39, -0.5);
      group.add(intake);
    });

    // Multi-element sweeping front wing
    const fwW = isF1 ? 2.1 : 1.96;
    [0, 1, 2].forEach((el) => {
      const flap = new THREE.Mesh(new THREE.BoxGeometry(fwW - el * 0.06, 0.03, 0.2), el === 0 ? carbonMat : bodyMat);
      flap.position.set(0, 0.14 + el * 0.065, -2.38 + el * 0.14);
      flap.rotation.x = -0.14 - el * 0.08;
      group.add(flap);
    });
    [-fwW / 2, fwW / 2].forEach((ex) => {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.32, 0.56), bodyMat);
      ep.position.set(ex, 0.26, -2.22);
      group.add(ep);
    });

    // Titanium Halo + Driver + Yoke Steering Wheel
    const haloCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, 0.62, 0.4),
      new THREE.Vector3(-0.36, 0.8, -0.12),
      new THREE.Vector3(0, 0.82, -0.36),
      new THREE.Vector3(0.36, 0.8, -0.12),
      new THREE.Vector3(0.34, 0.62, 0.4)
    ]);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(haloCurve, 24, 0.034, 10, false), carbonMat));
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.28, 8), carbonMat);
    pillar.position.set(0, 0.68, -0.38);
    pillar.rotation.x = 0.26;
    group.add(pillar);
    group.add(buildInterior({ isFormula: true }));

    // DRS Rear Wing & Rain Light
    const rwW = isF1 ? 1.2 : 1.1;
    const rwMain = new THREE.Mesh(new THREE.BoxGeometry(rwW, 0.045, 0.3), carbonMat);
    rwMain.position.set(0, 0.96, 2.02);
    group.add(rwMain);
    const drs = new THREE.Mesh(new THREE.BoxGeometry(rwW - 0.04, 0.04, 0.2), bodyMat);
    drs.position.set(0, 1.1, 2.12);
    drs.rotation.x = -0.22;
    group.add(drs);
    [-rwW / 2, rwW / 2].forEach((ex) => {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.56), bodyMat);
      ep.position.set(ex, 0.88, 2.04);
      group.add(ep);
    });
    const rwPylon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.24), carbonMat);
    rwPylon.position.set(0, 0.72, 1.98);
    group.add(rwPylon);

    const rainMat = new THREE.MeshBasicMaterial({ color: 0xff1133 });
    const rl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.06), rainMat);
    rl.position.set(0, 0.34, 2.2);
    group.add(rl);
    taillights.push(rainMat);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 1.15, 10).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.9 })
    );
    flame.position.set(0, 0.38, 2.75);
    flame.visible = false;
    group.add(flame);
    nitroFlames.push(flame);

    [
      { z: -1.55, x: -0.94, r: 0.38, tw: 0.36, side: 'left' },
      { z: -1.55, x: 0.94, r: 0.38, tw: 0.36, side: 'right' },
      { z: 1.48, x: -0.97, r: 0.41, tw: 0.44, side: 'left' },
      { z: 1.48, x: 0.97, r: 0.41, tw: 0.44, side: 'right' }
    ].forEach((c) => {
      const sign = c.side === 'left' ? -1 : 1;
      const arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.032, 0.065), carbonMat);
      arm1.position.set(sign * 0.56, c.r + 0.06, c.z);
      group.add(arm1);
      const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.032, 0.065), carbonMat);
      arm2.position.set(sign * 0.56, c.r - 0.09, c.z + 0.08);
      group.add(arm2);

      const w = buildDetailedWheel(c.r, c.tw, wheelStyle === 'multi-spoke' ? 'aero-carbon' : wheelStyle, caliperColor, {
        side: c.side,
        tireStripe: isF1 ? 0xff2244 : 0xffd000
      });
      w.position.set(c.x, c.r, c.z);
      group.add(w);
      wheels.push(w);
    });

    const underglow = !options.noLight ? new THREE.PointLight(bodyMat.color.getHex(), 0.7, 5) : null;
    if (underglow) { underglow.position.set(0, 0.2, 0); group.add(underglow); }

    return {
      group, wheels, taillights, bodyMat, nitroFlames, underglow,
      setColor(hex) { bodyMat.color.set(hex); if (underglow) underglow.color.set(hex); },
      setDamage() {}
    };
  }

  function buildCarMesh(carId = 'apex-gtr', paintColor = '#00c8ff', options = {}) {
    const wheelStyle = options.wheelStyle || 'multi-spoke';
    const caliperColor = options.caliperColor || '#ff2244';

    const colorObj = new THREE.Color(paintColor || '#00c8ff');
    const sharedMats = getSharedCarMats();
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: colorObj,
      metalness: 0.76,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 1.0
    });
    const carbonMat = sharedMats.carbon;
    const glassMat = sharedMats.glass;

    if (carId === 'formula-1' || carId === 'formula-open') {
      return buildFormulaCar(carId, bodyMat, carbonMat, wheelStyle, caliperColor, options);
    }

    const group = new THREE.Group();
    const wheels = [];
    const taillights = [];
    const nitroFlames = [];

    const isRoadster = carId === 'mg-cyberster';
    const isLambo = carId === 'lamborghini-temerario' || carId === 'lamborghini-revuelto';
    const isFerrari = carId === 'ferrari-296' || carId === 'ferrari-sf90';
    const isDenza = carId === 'denza-z9gt';
    const isBMW = carId === 'bmw-m4' || carId === 'bmw-m5' || carId === 'bmw-m8';
    const isAudiR8 = carId === 'audi-r8';
    const isRS7 = carId === 'audi-rs7';
    const isSuper = isLambo || isFerrari || isAudiR8;

    const hw = isLambo || isFerrari ? 1.05 : isDenza || isRS7 || carId === 'bmw-m8' ? 1.01 : 0.98;
    const len = isDenza || carId === 'bmw-m8' || isRS7 ? 4.7 : isSuper ? 4.55 : 4.46;
    const hl = len / 2;

    // 1. TRUE 3D SMOOTH LOFTED SCULPTED BODY SHELL (curved fenders, dipped center hood, coke-bottle waist, muscular rear haunches!)
    const fH = isSuper ? 0.69 : 0.78;
    const rH = isSuper ? 0.8 : 0.84;
    const stations = [
      { z: -hl,        wBot: hw * 0.76, yBot: 0.16, wMid: hw * 0.86, yMid: 0.36, wFend: hw * 0.82, yFend: 0.44, yHood: 0.42 },
      { z: -hl + 0.38, wBot: hw * 0.88, yBot: 0.16, wMid: hw * 0.96, yMid: 0.44, wFend: hw * 0.92, yFend: fH - 0.1, yHood: fH - 0.16 },
      { z: -hl * 0.62, wBot: hw * 0.92, yBot: 0.18, wMid: hw * 1.02, yMid: 0.5,  wFend: hw * 0.98, yFend: fH + 0.04, yHood: fH - 0.08 }, // Front fender arch peak!
      { z: -0.68,      wBot: hw * 0.88, yBot: 0.18, wMid: hw * 0.94, yMid: 0.48, wFend: hw * 0.92, yFend: fH + 0.02, yHood: fH - 0.02 }, // Scalloped door waist
      { z: 0.25,       wBot: hw * 0.86, yBot: 0.18, wMid: hw * 0.93, yMid: 0.49, wFend: hw * 0.92, yFend: fH + 0.05, yHood: fH + 0.01 },
      { z: hl * 0.58,  wBot: hw * 0.94, yBot: 0.18, wMid: hw * 1.04, yMid: 0.54, wFend: hw * 1.02, yFend: rH + 0.04, yHood: rH - 0.03 }, // Muscular rear haunch bulge!
      { z: hl - 0.35,  wBot: hw * 0.9,  yBot: 0.2,  wMid: hw * 0.96, yMid: 0.54, wFend: hw * 0.94, yFend: rH - 0.04, yHood: rH - 0.08 },
      { z: hl,         wBot: hw * 0.8,  yBot: 0.22, wMid: hw * 0.88, yMid: 0.48, wFend: hw * 0.84, yFend: rH - 0.12, yHood: rH - 0.14 }
    ];
    const bodyMesh = new THREE.Mesh(createLoftedBody(stations), bodyMat);
    bodyMesh.castShadow = true;
    group.add(bodyMesh);

    // 2. Sculpted Cabin Canopy & Visible Interior
    if (isRoadster) {
      const windshield = new THREE.Mesh(
        new THREE.BoxGeometry(hw * 1.54, 0.42, 0.055),
        glassMat
      );
      windshield.position.set(0, 0.92, -0.45);
      windshield.rotation.x = -0.85;
      group.add(windshield);
      const header = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.56, 0.05, 0.07), carbonMat);
      header.position.set(0, 1.06, -0.28);
      group.add(header);
      [-0.4, 0.4].forEach((hx) => {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.034, 10, 18, Math.PI), carbonMat);
        hoop.position.set(hx, 0.86, 0.6);
        group.add(hoop);
      });
      group.add(buildInterior({ seatColor: 0x8b1e1e, accentColor: 0xef4444, zOffset: 0.08, openTop: true }));
    } else {
      const topH = isSuper ? 1.13 : isDenza ? 1.32 : 1.25;
      const canopyStations = isSuper
        ? [
            { z: -1.05, wBase: hw * 0.72, yBase: fH - 0.05, wTop: hw * 0.56, yTop: fH + 0.05 },
            { z: -0.28, wBase: hw * 0.8,  yBase: fH,        wTop: hw * 0.6,  yTop: topH },
            { z: 0.48,  wBase: hw * 0.78, yBase: fH + 0.04, wTop: hw * 0.56, yTop: topH - 0.03 },
            { z: 1.48,  wBase: hw * 0.7,  yBase: rH - 0.04, wTop: hw * 0.42, yTop: rH + 0.04 }
          ]
        : isDenza
        ? [
            { z: -1.02, wBase: hw * 0.76, yBase: fH - 0.04, wTop: hw * 0.62, yTop: fH + 0.08 },
            { z: -0.24, wBase: hw * 0.82, yBase: fH + 0.02, wTop: hw * 0.64, yTop: topH },
            { z: 1.05,  wBase: hw * 0.8,  yBase: fH + 0.06, wTop: hw * 0.62, yTop: topH - 0.02 },
            { z: 1.88,  wBase: hw * 0.72, yBase: rH - 0.02, wTop: hw * 0.5,  yTop: rH + 0.08 }
          ]
        : [
            { z: -0.96, wBase: hw * 0.76, yBase: fH - 0.04, wTop: hw * 0.62, yTop: fH + 0.08 },
            { z: -0.2,  wBase: hw * 0.82, yBase: fH + 0.02, wTop: hw * 0.64, yTop: topH },
            { z: 0.65,  wBase: hw * 0.8,  yBase: fH + 0.04, wTop: hw * 0.6,  yTop: topH - 0.02 },
            { z: 1.46,  wBase: hw * 0.72, yBase: rH - 0.02, wTop: hw * 0.48, yTop: rH + 0.04 }
          ];
      group.add(new THREE.Mesh(createLoftedCanopy(canopyStations), glassMat));

      // Flush sculpted roof cap matching canopy top contour (no flat slab!)
      const roofLen = isDenza ? 1.24 : isSuper ? 0.78 : 0.9;
      const roofZ = isDenza ? 0.42 : isSuper ? 0.1 : 0.22;
      const roofShape = new THREE.Shape();
      const rw = hw * 0.56;
      roofShape.moveTo(-rw, 0);
      roofShape.quadraticCurveTo(0, 0.085, rw, 0);
      roofShape.lineTo(rw, -0.025);
      roofShape.quadraticCurveTo(0, 0.04, -rw, -0.025);
      roofShape.closePath();
      const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: roofLen, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 2 });
      roofGeo.translate(0, 0, -roofLen / 2);
      const roofCap = new THREE.Mesh(roofGeo, isBMW || isSuper ? carbonMat : bodyMat);
      roofCap.position.set(0, topH - 0.015, roofZ);
      group.add(roofCap);

      [-hw * 0.6, hw * 0.6].forEach((px) => {
        const aCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(px * 1.15, fH, -0.98),
          new THREE.Vector3(px * 0.96, topH - 0.01, roofZ - roofLen / 2 + 0.06)
        ]);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(aCurve, 6, 0.036, 8, false), isBMW || isSuper ? carbonMat : bodyMat));

        const cCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(px * 0.96, topH - 0.01, roofZ + roofLen / 2 - 0.06),
          new THREE.Vector3(px * 1.16, rH, isDenza ? 1.82 : 1.42)
        ]);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(cCurve, 6, 0.046, 8, false), bodyMat));
      });

      group.add(
        buildInterior({
          seatColor: isDenza ? 0xebeef2 : isFerrari ? 0x8b1e1e : 0x1e2430,
          accentColor: isLambo ? 0x00d8ff : isFerrari ? 0xd91424 : 0xff7b00,
          zOffset: isSuper ? -0.05 : 0.04
        })
      );

      if (isDenza) {
        const lidar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.24), carbonMat);
        lidar.position.set(0, topH + 0.06, -0.34);
        group.add(lidar);
      }
      if (isAudiR8) {
        [-hw * 0.95, hw * 0.95].forEach((sx) => {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.7), carbonMat);
          blade.position.set(sx, 0.7, 0.58);
          group.add(blade);
        });
      }
    }

    // 3. Merged Static Carbon Aero Trim (splitter tucked flush, intake, skirts, diffuser, fins, plate bezel!)
    const carbonGeos = [];
    const pushCarbon = (geo, x, y, z, rx = 0) => {
      if (rx) geo.rotateX(rx);
      geo.translate(x, y, z);
      carbonGeos.push(geo);
    };
    pushCarbon(new THREE.BoxGeometry(hw * 1.82, 0.055, 0.38), 0, 0.16, -hl + 0.09); // tucked flush front splitter
    pushCarbon(new THREE.BoxGeometry(hw * 1.38, 0.2, 0.12), 0, 0.29, -hl + 0.02);

    if (isBMW) {
      [-0.22, 0.22].forEach((gx) => pushCarbon(new THREE.BoxGeometry(0.32, 0.26, 0.14), gx, 0.42, -hl + 0.02));
    }

    [-hw * 1.0, hw * 1.0].forEach((sx) => {
      pushCarbon(new THREE.BoxGeometry(0.065, 0.1, len * 0.54), sx, 0.19, 0);
      if (isLambo) pushCarbon(new THREE.BoxGeometry(0.22, 0.08, 0.15), sx * 1.02, fH + 0.08, -0.58);
      else {
        const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.15), bodyMat);
        mirror.position.set(sx * 1.02, fH + 0.08, -0.58);
        group.add(mirror);
      }
    });

    pushCarbon(new THREE.BoxGeometry(hw * 1.62, 0.18, 0.18), 0, 0.26, hl - 0.02);
    [-0.48, -0.16, 0.16, 0.48].forEach((fx) => pushCarbon(new THREE.BoxGeometry(0.028, 0.16, 0.24), fx, 0.23, hl + 0.02));
    pushCarbon(new THREE.BoxGeometry(0.52, 0.15, 0.04), 0, 0.48, hl - 0.005);

    group.add(new THREE.Mesh(mergeStaticGeometries(carbonGeos), carbonMat));
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.05), sharedMats.plate);
    plate.position.set(0, 0.48, hl);
    group.add(plate);

    // 4. Recessed Headlamp Housings + Crisp Signature DRLs (no floating white blocks!)
    [-hw * 0.64, hw * 0.64].forEach((hx) => {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.18), carbonMat);
      housing.position.set(hx, isSuper ? 0.44 : 0.49, -hl + 0.12);
      housing.rotation.x = 0.38;
      group.add(housing);

      const drl = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.045, 0.06),
        new THREE.MeshBasicMaterial({ color: 0xe0faff })
      );
      drl.position.set(hx, isSuper ? 0.46 : 0.51, -hl + 0.04);
      drl.rotation.z = hx < 0 ? 0.14 : -0.14;
      group.add(drl);

      if (carId === 'lamborghini-temerario') {
        const hex = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 6, 6), new THREE.MeshBasicMaterial({ color: 0xbae6fd }));
        hex.position.set(hx * 1.04, 0.29, -hl - 0.01);
        group.add(hex);
      }
      if (carId === 'lamborghini-revuelto') {
        const yBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.19, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        yBar.position.set(hx * 1.06, 0.38, -hl + 0.01);
        yBar.rotation.z = hx < 0 ? -0.48 : 0.48;
        group.add(yBar);
      }
    });

    // 5. Recessed Dark Taillight Bezels + Crisp Glowing Signature LED Blades
    if (isDenza || isRS7 || isRoadster) {
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.72, 0.13, 0.07), carbonMat);
      bezel.position.set(0, rH - 0.2, hl - 0.01);
      group.add(bezel);
      const barMat = new THREE.MeshBasicMaterial({ color: 0xff1e42 });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.62, 0.042, 0.08), barMat);
      bar.position.set(0, rH - 0.2, hl + 0.005);
      group.add(bar);
      taillights.push(barMat);
    } else {
      [-hw * 0.62, hw * 0.62].forEach((tx) => {
        const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.13, 0.07), carbonMat);
        bezel.position.set(tx, rH - 0.2, hl - 0.01);
        group.add(bezel);
        const tlMat = new THREE.MeshBasicMaterial({ color: 0xff1e42 });
        const bladeTop = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.032, 0.08), tlMat);
        bladeTop.position.set(tx, rH - 0.175, hl + 0.005);
        group.add(bladeTop);
        const bladeBot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.022, 0.08), tlMat);
        bladeBot.position.set(tx, rH - 0.228, hl + 0.005);
        group.add(bladeBot);
        taillights.push(tlMat);
      });
    }

    // 6. Active Swan-Neck Rear Spoiler Wing on Performance Models
    if (carId === 'lamborghini-revuelto' || carId === 'ferrari-sf90' || carId === 'audi-r8' || carId === 'bmw-m4' || carId === 'apex-gtr') {
      const wH = isSuper ? 1.04 : 1.0;
      const wing = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.88, 0.055, 0.32), carbonMat);
      wing.position.set(0, wH, hl - 0.16);
      group.add(wing);
      [-0.56, 0.56].forEach((px) => {
        const py = new THREE.Mesh(new THREE.BoxGeometry(0.05, wH - rH + 0.12, 0.16), carbonMat);
        py.position.set(px, (wH + rH - 0.12) / 2, hl - 0.18);
        group.add(py);
      });
    }

    // 7. Exhaust Tips + Nitro Flames
    const exOff = isBMW ? [-0.62, -0.44, 0.44, 0.62] : carId === 'lamborghini-revuelto' ? [-0.24, 0.24] : [-0.46, 0.46];
    const exY = carId === 'lamborghini-revuelto' ? 0.62 : 0.27;
    exOff.forEach((ex, i) => {
      const tip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.065, 0.18, 12).rotateX(Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.92, roughness: 0.18 })
      );
      tip.position.set(ex, exY, hl + 0.06);
      group.add(tip);
      if (i === 0 || i === exOff.length - 1) {
        const flame = new THREE.Mesh(
          new THREE.ConeGeometry(0.14, 0.95, 10).rotateX(Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.9 })
        );
        flame.position.set(ex, exY, hl + 0.56);
        flame.visible = false;
        group.add(flame);
        nitroFlames.push(flame);
      }
    });

    // 8. Detailed Wheels & Brake Discs
    const wR = isSuper ? 0.37 : 0.38;
    const wW = isSuper ? 0.31 : 0.28;
    [
      [-hw + 0.05, wR, -hl * 0.61, 'left'],
      [hw - 0.05, wR, -hl * 0.61, 'right'],
      [-hw + 0.05, wR, hl * 0.6, 'left'],
      [hw - 0.05, wR, hl * 0.6, 'right']
    ].forEach(([wx, wy, wz, side]) => {
      const w = buildDetailedWheel(wR, wW, wheelStyle, caliperColor, { side });
      w.position.set(wx, wy, wz);
      group.add(w);
      wheels.push(w);
    });

    const underglow = !options.noLight ? new THREE.PointLight(colorObj.getHex(), 0.72, 6) : null;
    if (underglow) { underglow.position.set(0, 0.24, 0); group.add(underglow); }

    // Visual Damage Scratches & Cracked Bumper Patches (revealed on crashes!)
    const dmgMat = new THREE.MeshBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.75 });
    const frontDmg = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.12), dmgMat);
    frontDmg.position.set(0, 0.36, -hl - 0.04);
    frontDmg.visible = false;
    group.add(frontDmg);
    const rearDmg = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.12), dmgMat);
    rearDmg.position.set(0, 0.42, hl + 0.04);
    rearDmg.visible = false;
    group.add(rearDmg);
    const sideDmgL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 1.3), dmgMat);
    sideDmgL.position.set(-hw - 0.01, 0.48, 0);
    sideDmgL.visible = false;
    group.add(sideDmgL);
    const sideDmgR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 1.3), dmgMat);
    sideDmgR.position.set(hw + 0.01, 0.48, 0);
    sideDmgR.visible = false;
    group.add(sideDmgR);

    return {
      group, wheels, taillights, bodyMat, nitroFlames, underglow,
      setColor(newHex) { bodyMat.color.set(newHex); if (underglow) underglow.color.set(newHex); },
      setDamage(healthPct, side = 'front') {
        if (healthPct < 80) {
          if (side === 'rear') rearDmg.visible = true;
          else if (side === 'left') sideDmgL.visible = true;
          else if (side === 'right') sideDmgR.visible = true;
          else frontDmg.visible = true;
        }
        if (healthPct < 45) {
          frontDmg.visible = true;
          bodyMat.roughness = 0.38; // scuffed paint!
          if (taillights[0]) taillights[0].color.setHex(0x440000); // broken taillight
        } else if (healthPct >= 95) {
          frontDmg.visible = rearDmg.visible = sideDmgL.visible = sideDmgR.visible = false;
          bodyMat.roughness = 0.14;
        }
      }
    };
  }

  function createKathmanduTraffic() {
    const roll = Math.random();
    const group = new THREE.Group();

    if (roll < 0.22) {
      const isSajha = Math.random() < 0.55;
      const bodyMat = new THREE.MeshPhysicalMaterial({ color: isSajha ? 0x15803d : 0xdc2626, metalness: 0.3, roughness: 0.42 });
      const winMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.14 });
      const bus = new THREE.Mesh(new THREE.BoxGeometry(2.25, 2.35, 6.8), bodyMat);
      bus.position.y = 1.5;
      bus.castShadow = true;
      group.add(bus);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.26, 6.82), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      stripe.position.y = 1.2;
      group.add(stripe);
      const sideWin = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.72, 5.4), winMat);
      sideWin.position.set(0, 1.95, -0.1);
      group.add(sideWin);
      const frontWin = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.82, 0.08), winMat);
      frontWin.position.set(0, 1.92, 3.41);
      group.add(frontWin);
      [[-1.08, 0.44, -2.1], [1.08, 0.44, -2.1], [-1.08, 0.44, 2.1], [1.08, 0.44, 2.1]].forEach(([x, y, z]) => {
        const w = buildDetailedWheel(0.44, 0.28, 'multi-spoke', '#f59e0b', { side: x < 0 ? 'left' : 'right' });
        w.position.set(x, y, z);
        group.add(w);
      });
      return { mesh: group, width: 2.25, length: 6.8, ownSpeed: 10 + Math.random() * 5 };
    }

    if (roll < 0.44) {
      const bikeColors = [0xef4444, 0x0ea5e9, 0xf97316, 0x111827, 0x22c55e];
      const bikeMat = new THREE.MeshPhysicalMaterial({ color: bikeColors[Math.floor(Math.random() * bikeColors.length)], metalness: 0.65, roughness: 0.22 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 1.55), bikeMat);
      body.position.y = 0.66;
      group.add(body);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.07, 0.07), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
      bar.position.set(0, 1.05, 0.52);
      group.add(bar);
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.62, 0.32), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      torso.position.set(0, 1.26, -0.05);
      torso.rotation.x = 0.2;
      group.add(torso);
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, clearcoat: 1.0 }));
      helmet.position.set(0, 1.66, 0.02);
      group.add(helmet);
      [0.7, -0.68].forEach((wz) => {
        const w = buildDetailedWheel(0.32, 0.14, 'multi-spoke', '#ef4444', { side: 'left' });
        w.position.set(0, 0.32, wz);
        group.add(w);
      });
      return { mesh: group, width: 0.95, length: 2.0, ownSpeed: 18 + Math.random() * 8 };
    }

    const colors = [0xf8fafc, 0x3b82f6, 0xf59e0b, 0xef4444, 0x475569, 0x10b981];
    const car = buildCarMesh('apex-gtr', colors[Math.floor(Math.random() * colors.length)], { noLight: true });
    return { mesh: car.group, width: 1.9, length: 4.35, ownSpeed: 14 + Math.random() * 8, yawOffset: Math.PI };
  }

  function createNameTagSprite(text, accent = '#00f0ff') {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(7, 10, 22, 0.85)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(8, 10, 240, 44, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(text || 'Driver').slice(0, 14), 128, 33);
    const tex = new THREE.CanvasTexture(canvas);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    sprite.scale.set(3.4, 0.85, 1);
    sprite.position.set(0, 2.35, 0);
    return sprite;
  }

  // GLB/GLTF + Draco + KTX2 + Meshopt + THREE.LOD loader pipeline for Blender/Tripo models under frontend/assets/cars/
  const GLB_FILE_MAP = {
    'bmw-m4': 'bmw_m4.glb',
    'lamborghini-temerario': 'lamborghini_style.glb',
    'lamborghini-revuelto': 'lamborghini_style.glb',
    'ferrari-296': 'ferrari_style.glb',
    'ferrari-sf90': 'ferrari_style.glb',
    'mg-cyberster': 'mg_cyberster.glb',
    'audi-r8': 'audi_r8.glb',
    'denza-z9gt': 'denza_z9_gt.glb',
    'formula-1': 'formula_racing.glb',
    'formula-open': 'formula_racing.glb'
  };
  const glbCache = new Map();
  let sharedGltfLoader = null;

  function getConfiguredGLTFLoader(renderer = null) {
    if (typeof THREE.GLTFLoader !== 'function') return null;
    if (!sharedGltfLoader) {
      sharedGltfLoader = new THREE.GLTFLoader();
      if (typeof THREE.DRACOLoader === 'function') {
        const draco = new THREE.DRACOLoader();
        draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.4.3/');
        sharedGltfLoader.setDRACOLoader(draco);
      }
      if (typeof THREE.KTX2Loader === 'function' && renderer) {
        try {
          const ktx2 = new THREE.KTX2Loader();
          ktx2.setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/basis/');
          ktx2.detectSupport(renderer);
          sharedGltfLoader.setKTX2Loader(ktx2);
        } catch (err) {
          console.warn('[KTX2Loader Warning] BasisU setup skipped:', err.message);
        }
      } else if (typeof THREE.BasisTextureLoader === 'function' && renderer && typeof sharedGltfLoader.setKTX2Loader === 'function') {
        try {
          const basis = new THREE.BasisTextureLoader();
          basis.setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/basis/');
          basis.detectSupport(renderer);
          sharedGltfLoader.setKTX2Loader(basis);
        } catch (err) {
          console.warn('[BasisTextureLoader Warning]', err.message);
        }
      }
      if (typeof global.MeshoptDecoder !== 'undefined' && typeof sharedGltfLoader.setMeshoptDecoder === 'function') {
        sharedGltfLoader.setMeshoptDecoder(global.MeshoptDecoder);
      }
    }
    return sharedGltfLoader;
  }

  function applyCarGLBMaterials(sceneRoot) {
    const wheels = [];
    const taillights = [];
    let steeringWheel = null;
    sceneRoot.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
        if (child.material?.map && typeof THREE.sRGBEncoding !== 'undefined') {
          child.material.map.encoding = THREE.sRGBEncoding;
        }
      }
      if (/^Wheel_(FL|FR|RL|RR)$/i.test(child.name)) wheels.push(child);
      if (/^SteeringWheel$/i.test(child.name)) steeringWheel = child;
      if (/BrakeLight|TailLight/i.test(child.name) && child.material?.color) taillights.push(child.material);
    });
    return { wheels, taillights, steeringWheel };
  }

  function loadOptionalGLB(carId, onLoaded, onProgress, onError, renderer = null) {
    const loader = getConfiguredGLTFLoader(renderer);
    if (!loader) {
      if (typeof onError === 'function') onError(new Error('GLTFLoader is unavailable'));
      return;
    }
    const filename = GLB_FILE_MAP[carId] || `${carId}.glb`;
    const url = `assets/cars/${filename}`;
    if (glbCache.has(url)) {
      onLoaded(glbCache.get(url).clone(true));
      return;
    }
    loader.load(
      url,
      (gltf) => {
        applyCarGLBMaterials(gltf.scene);
        glbCache.set(url, gltf.scene);
        onLoaded(gltf.scene.clone(true));
      },
      onProgress,
      (err) => {
        const msg = `Failed to load GLB model ${url}: ${err?.message || err}`;
        console.warn('[CarModels]', msg);
        if (typeof onError === 'function') onError(new Error(msg));
      }
    );
  }

  /**
   * Builds a THREE.LOD vehicle group (LOD0 full detail 0–42m, LOD1 mid 42–95m, LOD2 silhouette >95m).
   * Works immediately with current sculpted procedural vehicles AND upgrades cleanly to *_lod0/1/2.glb files!
   */
  function buildCarLOD(carId = 'apex-gtr', paintColor = '#00c8ff', options = {}) {
    const lod = new THREE.LOD();
    const full = buildCarMesh(carId, paintColor, options);
    lod.addLevel(full.group, 0);

    // Lightweight LOD1 mid-distance clone (hides fine interior details, keeps wheels/clearcoat body)
    const lod1Group = full.group.clone(true);
    lod1Group.traverse((c) => {
      if (c.isMesh && c.geometry?.attributes?.position?.count < 36) c.castShadow = false;
    });
    lod.addLevel(lod1Group, 42);

    // Ultra-cheap LOD2 distant silhouette box (strictly >95m away, never used as failed-load fallback!)
    const lod2Mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(paintColor || '#00c8ff'), roughness: 0.4, metalness: 0.5 });
    const lod2 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.05, 4.4), lod2Mat);
    lod2.position.y = 0.62;
    lod.addLevel(lod2, 95);

    return {
      ...full,
      group: lod,
      isLOD: true
    };
  }

  function loadCarGLBWithLOD(carId, renderer, onLoaded, onProgress, onError) {
    const loader = getConfiguredGLTFLoader(renderer);
    if (!loader) return onError?.(new Error('GLTFLoader is unavailable'));
    const base = (GLB_FILE_MAP[carId] || `${carId}.glb`).replace(/\.glb$/i, '');
    const urls = [
      { url: `assets/cars/${base}_lod0.glb`, dist: 0 },
      { url: `assets/cars/${base}_lod1.glb`, dist: 42 },
      { url: `assets/cars/${base}_lod2.glb`, dist: 95 }
    ];
    const lod = new THREE.LOD();
    let loaded = 0;
    let firstMeta = null;

    loader.load(
      urls[0].url,
      (gltf0) => {
        firstMeta = applyCarGLBMaterials(gltf0.scene);
        lod.addLevel(gltf0.scene, urls[0].dist);
        loaded++;
        // Optional LOD1 / LOD2 levels loaded asynchronously
        urls.slice(1).forEach(({ url, dist }) => {
          loader.load(
            url,
            (gltf) => {
              applyCarGLBMaterials(gltf.scene);
              lod.addLevel(gltf.scene, dist);
            },
            undefined,
            () => {}
          );
        });
        onLoaded({ group: lod, ...firstMeta, isLOD: true, loadedLevels: loaded });
      },
      onProgress,
      (err) => {
        // Explicit error report (do NOT silently substitute a box!)
        const msg = `GLB LOD0 not found or failed (${urls[0].url}): ${err?.message || err}`;
        onError?.(new Error(msg));
      }
    );
  }

  global.CarModels = {
    GLB_FILE_MAP,
    createReflectionEnvMap,
    buildDetailedWheel,
    buildCarMesh,
    buildCarLOD,
    createWheelMesh: (r, w) => buildDetailedWheel(r || 0.36, w || 0.25),
    createKathmanduTraffic,
    createNameTagSprite,
    getConfiguredGLTFLoader,
    loadOptionalGLB,
    loadCarGLBWithLOD
  };
})(window);
