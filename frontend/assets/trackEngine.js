/**
 * SPEED RUSH 3D — Continuous 3D Spline Winding Track, Slopes, Bridges,
 * Rock/Concrete/Dark Tunnels, Caves, Waterfalls, Mountains & Kathmandu Scenery Engine
 */
(function (global) {
  'use strict';

  const SAMPLE_STEP = 4; // meters between spline geometry stations

  /**
   * Deterministic curvature & elevation profile per track so every Kathmandu map
   * has sweeping S-curves, sharp left/right turns, hairpins, climbs, descents,
   * elevated valley bridges, and dramatic tunnels/caves!
   */
  function createTrackProfile(mapId) {
    const isMountain = mapId === 'nagarkot' || mapId === 'swayambhunath';
    const isCircuit = mapId === 'bhaktapur';
    const trackLen = isMountain ? 2400 : 2200;

    let segments = [];
    if (mapId === 'nagarkot') {
      // Hairpin switchbacks, steep climbs/descents, elevated valley bridge, ALL tunnel types!
      segments = [
        { s0: 0,    s1: 220,  curve: 0.0,    slope: 0.06 },   // uphill village launch
        { s0: 220,  s1: 480,  curve: 0.0085, slope: 0.08,  label: 'RIGHT HAIRPIN' },
        { s0: 480,  s1: 680,  curve: -0.003, slope: 0.02,  tunnel: 'rock', tunnelLabel: 'ROCK TUNNEL' },
        { s0: 680,  s1: 960,  curve: -0.009, slope: 0.07,  label: 'SHARP LEFT' },
        { s0: 960,  s1: 1180, curve: 0.0025, slope: 0.0,   bridge: true, label: 'VALLEY BRIDGE' },
        { s0: 1180, s1: 1460, curve: 0.0075, slope: -0.07, label: 'SWEEPING RIGHT' },
        { s0: 1460, s1: 1740, curve: -0.002, slope: -0.03, tunnel: 'dark', tunnelLabel: 'LONG HIMALAYAN TUNNEL' },
        { s0: 1740, s1: 2020, curve: -0.0085,slope: -0.06, label: 'S-CURVE LEFT' },
        { s0: 2020, s1: 2140, curve: 0.0035, slope: -0.04, tunnel: 'cave', tunnelLabel: 'CLIFF CAVE' },
        { s0: 2140, s1: 2400, curve: 0.004,  slope: -0.02 }
      ];
    } else if (mapId === 'swayambhunath') {
      segments = [
        { s0: 0,    s1: 200,  curve: 0.0,    slope: 0.05 },
        { s0: 200,  s1: 460,  curve: -0.0075,slope: 0.065, label: 'SHARP LEFT' },
        { s0: 460,  s1: 650,  curve: 0.003,  slope: 0.01,  tunnel: 'cave', tunnelLabel: 'HILL CAVE' },
        { s0: 650,  s1: 950,  curve: 0.008,  slope: 0.05,  label: 'RIGHT SWITCHBACK' },
        { s0: 950,  s1: 1200, curve: -0.004, slope: -0.03, bridge: true, label: 'MONKEY RIDGE BRIDGE' },
        { s0: 1200, s1: 1440, curve: 0.001,  slope: -0.02, tunnel: 'rock', tunnelLabel: 'ROCK TUNNEL' },
        { s0: 1440, s1: 1780, curve: -0.0075,slope: -0.05, label: 'S-TURN' },
        { s0: 1780, s1: 2040, curve: 0.006,  slope: -0.03, tunnel: 'concrete', tunnelLabel: 'HIGHWAY TUNNEL' },
        { s0: 2040, s1: 2400, curve: 0.0,    slope: 0.0 }
      ];
    } else if (mapId === 'pashupatinath') {
      segments = [
        { s0: 0,    s1: 260,  curve: 0.0,    slope: 0.0 },
        { s0: 260,  s1: 540,  curve: 0.005,  slope: 0.025, label: 'SWEEPING RIGHT' },
        { s0: 540,  s1: 790,  curve: 0.0,    slope: 0.0,   bridge: true, label: 'BAGMATI BRIDGE' },
        { s0: 790,  s1: 1050, curve: -0.0065,slope: 0.035, label: 'SHARP LEFT' },
        { s0: 1050, s1: 1320, curve: 0.0015, slope: 0.01,  tunnel: 'concrete', tunnelLabel: 'RIVER TUNNEL' },
        { s0: 1320, s1: 1640, curve: 0.0065, slope: -0.03, label: 'S-CURVE RIGHT' },
        { s0: 1640, s1: 1860, curve: -0.002, slope: -0.01, tunnel: 'rock', tunnelLabel: 'GHAT ROCK CAVE' },
        { s0: 1860, s1: 2200, curve: -0.004, slope: -0.01 }
      ];
    } else if (mapId === 'boudhanath') {
      segments = [
        { s0: 0,    s1: 240,  curve: 0.0,    slope: 0.0 },
        { s0: 240,  s1: 540,  curve: -0.0055,slope: 0.02,  label: 'STUPA BEND LEFT' },
        { s0: 540,  s1: 820,  curve: 0.0065, slope: 0.035, label: 'SHARP RIGHT' },
        { s0: 820,  s1: 1060, curve: 0.0,    slope: 0.0,   tunnel: 'concrete', tunnelLabel: 'BOUDHA UNDERPASS' },
        { s0: 1060, s1: 1380, curve: -0.006, slope: -0.02, label: 'S-CURVE LEFT' },
        { s0: 1380, s1: 1620, curve: 0.002,  slope: 0.0,   bridge: true, label: 'SKY BRIDGE' },
        { s0: 1620, s1: 1900, curve: 0.0055, slope: -0.025, tunnel: 'dark', tunnelLabel: 'RING ROAD TUNNEL' },
        { s0: 1900, s1: 2200, curve: -0.003, slope: 0.0 }
      ];
    } else if (isCircuit) {
      // Bhaktapur Heritage Circuit — fast technical S-curves + heritage underpass!
      segments = [
        { s0: 0,    s1: 220,  curve: 0.0,    slope: 0.0 },
        { s0: 220,  s1: 500,  curve: 0.007,  slope: 0.03,  label: 'SHARP RIGHT' },
        { s0: 500,  s1: 780,  curve: -0.0075,slope: 0.02,  label: 'CHICANE LEFT' },
        { s0: 780,  s1: 1000, curve: 0.002,  slope: -0.02, tunnel: 'rock', tunnelLabel: 'HERITAGE ROCK TUNNEL' },
        { s0: 1000, s1: 1300, curve: 0.006,  slope: -0.025, bridge: true, label: 'HANUMANTE BRIDGE' },
        { s0: 1300, s1: 1600, curve: -0.0065,slope: 0.03,  label: 'SWEEPING LEFT' },
        { s0: 1600, s1: 1840, curve: 0.001,  slope: 0.0,   tunnel: 'concrete', tunnelLabel: 'DARBAR TUNNEL' },
        { s0: 1840, s1: 2200, curve: 0.004,  slope: -0.01 }
      ];
    } else {
      // Kathmandu City Circuit — flowing urban S-curves, flyover bridge, concrete underpass & rock cave!
      segments = [
        { s0: 0,    s1: 240,  curve: 0.0,    slope: 0.0 },
        { s0: 240,  s1: 520,  curve: 0.005,  slope: 0.02,  label: 'CITY BEND RIGHT' },
        { s0: 520,  s1: 780,  curve: -0.006, slope: 0.03,  label: 'S-CURVE LEFT' },
        { s0: 780,  s1: 1040, curve: 0.0015, slope: 0.0,   bridge: true, label: 'RING ROAD FLYOVER' },
        { s0: 1040, s1: 1280, curve: 0.0,    slope: -0.02, tunnel: 'concrete', tunnelLabel: 'METRO TUNNEL' },
        { s0: 1280, s1: 1580, curve: 0.007,  slope: 0.035, label: 'SHARP RIGHT' },
        { s0: 1580, s1: 1820, curve: -0.002, slope: -0.015,tunnel: 'dark', tunnelLabel: 'CITY LONG TUNNEL' },
        { s0: 1820, s1: 2040, curve: -0.0055,slope: -0.02, tunnel: 'cave', tunnelLabel: 'CANYON CAVE' },
        { s0: 2040, s1: 2200, curve: 0.0,    slope: 0.0 }
      ];
    }

    // Integrate smooth centerline frames along S (C1 continuous yaw & elevation!)
    const totalSamples = Math.ceil(trackLen / SAMPLE_STEP) + 1;
    const frames = [];
    let x = 0;
    let y = 0;
    let z = 0;
    let heading = 0; // radians, 0 = straight along -Z, + = turn left, - = turn right

    for (let i = 0; i < totalSamples; i++) {
      const s = i * SAMPLE_STEP;
      const seg = segments.find((sg) => s >= sg.s0 && s <= sg.s1) || segments[segments.length - 1];

      // Smooth cosine blend inside each segment so curves enter/exit organically
      const segT = Math.max(0, Math.min(1, (s - seg.s0) / Math.max(1, seg.s1 - seg.s0)));
      const blend = Math.sin(segT * Math.PI);
      const curvature = (seg.curve || 0) * (0.35 + 0.65 * blend);
      const slope = (seg.slope || 0) * (0.3 + 0.7 * blend);

      // Build orthonormal tangent frame
      const fwd = new THREE.Vector3(-Math.sin(heading), Math.sin(Math.atan(slope)), -Math.cos(heading)).normalize();
      const right = new THREE.Vector3(Math.cos(heading), 0, -Math.sin(heading)).normalize();
      const up = new THREE.Vector3().crossVectors(right, fwd).normalize();

      frames.push({
        s,
        pos: new THREE.Vector3(x, y, z),
        fwd,
        right,
        up,
        heading,
        pitch: Math.atan(slope),
        curvature,
        tunnel: seg.tunnel || null,
        tunnelLabel: seg.tunnelLabel || null,
        bridge: Boolean(seg.bridge),
        warning: Math.abs(seg.curve || 0) >= 0.006 && segT < 0.25 ? (seg.curve > 0 ? 'right' : 'left') : null,
        label: seg.label || null
      });

      heading += -curvature * SAMPLE_STEP;
      x += -Math.sin(heading) * SAMPLE_STEP;
      z += -Math.cos(heading) * SAMPLE_STEP;
      y += slope * SAMPLE_STEP;
    }

    // Clamp max track height drift cleanly
    return { mapId, trackLen, segments, frames };
  }

  /**
   * Smoothly interpolates exact 3D road frame at any distance s (wraps smoothly for Endless/multi-lap).
   */
  function sampleFrame(profile, s) {
    const { frames, trackLen } = profile;
    const wrappedS = ((s % trackLen) + trackLen) % trackLen;
    const fIdx = wrappedS / SAMPLE_STEP;
    const i0 = Math.min(frames.length - 2, Math.floor(fIdx));
    const i1 = i0 + 1;
    const t = fIdx - i0;
    const a = frames[i0];
    const b = frames[i1];

    const pos = new THREE.Vector3().lerpVectors(a.pos, b.pos, t);
    const fwd = new THREE.Vector3().lerpVectors(a.fwd, b.fwd, t).normalize();
    const right = new THREE.Vector3().lerpVectors(a.right, b.right, t).normalize();
    const up = new THREE.Vector3().lerpVectors(a.up, b.up, t).normalize();
    return {
      s: wrappedS,
      pos,
      fwd,
      right,
      up,
      heading: a.heading + (b.heading - a.heading) * t,
      pitch: a.pitch + (b.pitch - a.pitch) * t,
      curvature: a.curvature + (b.curvature - a.curvature) * t,
      tunnel: a.tunnel,
      tunnelLabel: a.tunnelLabel,
      bridge: a.bridge,
      warning: a.warning
    };
  }

  /**
   * Utility: builds a continuous UV-mapped quad ribbon geometry along the 3D frames.
   */
  function buildRibbon(frames, startOffset, endOffset, yStart, yEnd, uvScaleV = 0.08, doubleSided = false) {
    const positions = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      const pL = new THREE.Vector3().copy(f.pos).addScaledVector(f.right, startOffset).add(new THREE.Vector3(0, yStart, 0));
      const pR = new THREE.Vector3().copy(f.pos).addScaledVector(f.right, endOffset).add(new THREE.Vector3(0, yEnd, 0));
      positions.push(pL.x, pL.y, pL.z, pR.x, pR.y, pR.z);
      const v = f.s * uvScaleV;
      uvs.push(0, v, 1, v);

      if (i < frames.length - 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, d, a, d, c);
        if (doubleSided) indices.push(a, d, b, a, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Builds a solid 3D extruded curb/guardrail/wall box ribbon with clean outward normals!
   * Prevents the pitch-black normal inversion caused by zero-thickness doubleSided ribbons.
   */
  function buildSolidBarRibbon(frames, xInner, xOuter, yBot, yTop, uvScaleV = 0.14) {
    const positions = [];
    const uvs = [];
    const indices = [];
    const faces = [
      // [x0,y0, x1,y1] ordered CCW when viewed from outside (+Y top, -X left, +X right)
      [xInner, yTop, xOuter, yTop], // top face
      [xInner, yBot, xInner, yTop], // left (-X) face
      [xOuter, yTop, xOuter, yBot]  // right (+X) face
    ];

    let vOffset = 0;
    for (const [xa, ya, xb, yb] of faces) {
      for (let i = 0; i < frames.length; i++) {
        const f = frames[i];
        const pA = new THREE.Vector3().copy(f.pos).addScaledVector(f.right, xa).add(new THREE.Vector3(0, ya, 0));
        const pB = new THREE.Vector3().copy(f.pos).addScaledVector(f.right, xb).add(new THREE.Vector3(0, yb, 0));
        positions.push(pA.x, pA.y, pA.z, pB.x, pB.y, pB.z);
        const v = f.s * uvScaleV;
        uvs.push(0, v, 1, v);
        if (i < frames.length - 1) {
          const a = vOffset + i * 2;
          const b = a + 1;
          const c = a + 2;
          const d = a + 3;
          indices.push(a, b, d, a, d, c);
        }
      }
      vOffset += frames.length * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Builds a continuous curved 3D Tunnel / Cave arch vault with SEPARATE inner/outer
   * meshes (clean lighting normals!) plus a real carved cliff portal with arch cutout!
   */
  function buildTunnelSegment(framesSub, halfW, height, type = 'concrete') {
    const g = new THREE.Group();
    const segs = 14;
    const innerPos = [], innerUv = [], innerIdx = [];
    const outerPos = [], outerUv = [], outerIdx = [];

    const isRock = type === 'rock' || type === 'cave';
    const rockSeed = type === 'cave' ? 1.5 : 0.9;

    for (let i = 0; i < framesSub.length; i++) {
      const f = framesSub[i];
      const isEdge = i === 0 || i === framesSub.length - 1;
      for (let a = 0; a <= segs; a++) {
        const ang = (a / segs) * Math.PI; // 0 (right) -> PI (left)
        const jag = isRock && !isEdge ? (Math.sin(i * 2.1 + a * 2.5) * 0.38 + Math.cos(i * 0.8 - a * 1.7) * 0.28) * rockSeed : 0;
        const rXi = halfW + 0.6 + Math.max(-0.2, jag * 0.4);
        const rYi = height + Math.max(-0.25, jag * 0.45);
        const pIn = new THREE.Vector3().copy(f.pos).addScaledVector(f.right, Math.cos(ang) * rXi).add(new THREE.Vector3(0, Math.sin(ang) * rYi - 0.1, 0));
        const pOut = new THREE.Vector3().copy(f.pos).addScaledVector(f.right, Math.cos(ang) * (rXi + 1.2)).add(new THREE.Vector3(0, Math.sin(ang) * (rYi + 1.2) - 0.1, 0));
        innerPos.push(pIn.x, pIn.y, pIn.z);
        outerPos.push(pOut.x, pOut.y, pOut.z);
        innerUv.push((a / segs) * 2.5, i * 0.22);
        outerUv.push((a / segs) * 2.5, i * 0.22);
      }

      if (i < framesSub.length - 1) {
        const rowA = i * (segs + 1);
        const rowB = (i + 1) * (segs + 1);
        for (let a = 0; a < segs; a++) {
          const p0 = rowA + a, p1 = p0 + 1, p2 = rowB + a + 1, p3 = rowB + a;
          innerIdx.push(p0, p2, p1, p0, p3, p2); // strictly inward normals
          outerIdx.push(p0, p1, p2, p0, p2, p3); // strictly outward normals
        }
      }
    }

    const inGeo = new THREE.BufferGeometry();
    inGeo.setAttribute('position', new THREE.Float32BufferAttribute(innerPos, 3));
    inGeo.setAttribute('uv', new THREE.Float32BufferAttribute(innerUv, 2));
    inGeo.setIndex(innerIdx);
    inGeo.computeVertexNormals();

    const outGeo = new THREE.BufferGeometry();
    outGeo.setAttribute('position', new THREE.Float32BufferAttribute(outerPos, 3));
    outGeo.setAttribute('uv', new THREE.Float32BufferAttribute(outerUv, 2));
    outGeo.setIndex(outerIdx);
    outGeo.computeVertexNormals();

    const vaultTex = isRock
      ? global.GameTextures.createRockTexture(type === 'cave')
      : global.GameTextures.createTunnelConcreteTexture(type === 'dark');
    const vaultNorm = isRock
      ? global.GameTextures.getRockNormalMap()
      : global.GameTextures.getConcreteNormalMap();
    const vaultMat = new THREE.MeshStandardMaterial({
      map: vaultTex,
      normalMap: vaultNorm,
      normalScale: new THREE.Vector2(isRock ? 0.52 : 0.35, isRock ? 0.52 : 0.35),
      color: type === 'dark' ? 0x6b7280 : isRock ? 0xb8aea0 : 0x94a3b8,
      roughness: isRock ? 0.96 : 0.78,
      metalness: 0.05,
      flatShading: isRock
    });
    g.add(new THREE.Mesh(inGeo, vaultMat));
    g.add(new THREE.Mesh(outGeo, vaultMat));

    // Real Carved Cliff / Concrete Portal Headwall with an Arched Cutout (NO floating boulders!)
    const makePortalWall = (pf) => {
      const pw = halfW * 2 + (isRock ? 26 : 10);
      const ph = height + (isRock ? 14 : 4.5);
      const shape = new THREE.Shape();
      shape.moveTo(-pw / 2, -2);
      shape.lineTo(pw / 2, -2);
      if (isRock) {
        // Jagged natural cliff crest
        shape.lineTo(pw * 0.48, ph * 0.68);
        shape.lineTo(pw * 0.3, ph * 0.96);
        shape.lineTo(pw * 0.08, ph * 1.04);
        shape.lineTo(-pw * 0.14, ph * 0.92);
        shape.lineTo(-pw * 0.34, ph * 0.98);
        shape.lineTo(-pw * 0.48, ph * 0.65);
      } else {
        shape.lineTo(pw / 2, ph);
        shape.lineTo(-pw / 2, ph);
      }
      shape.closePath();

      // Exact matching arch hole carved cleanly through the rock face!
      const hole = new THREE.Path();
      const hwHole = halfW + 0.45;
      hole.moveTo(-hwHole, -0.5);
      hole.lineTo(-hwHole, 0.2);
      for (let a = 16; a >= 0; a--) {
        const ang = (a / 16) * Math.PI;
        hole.lineTo(Math.cos(ang) * hwHole, Math.sin(ang) * (height + 0.05));
      }
      hole.lineTo(hwHole, -0.5);
      hole.closePath();
      shape.holes.push(hole);

      const extGeo = new THREE.ExtrudeGeometry(shape, { depth: isRock ? 4.8 : 2.2, bevelEnabled: false });
      extGeo.translate(0, 0, -(isRock ? 2.4 : 1.1));
      // Scale portal UVs directly so it reuses the EXACT same cached WebGL texture without mutating repeat!
      const uvAttr = extGeo.attributes.uv;
      for (let u = 0; u < uvAttr.count; u++) {
        uvAttr.setXY(u, uvAttr.getX(u) * 0.06, uvAttr.getY(u) * 0.06);
      }
      uvAttr.needsUpdate = true;
      const pMesh = new THREE.Mesh(extGeo, vaultMat);
      pMesh.position.copy(pf.pos);
      pMesh.rotation.y = pf.heading;
      g.add(pMesh);

      if (!isRock) {
        const strip = new THREE.Mesh(
          new THREE.TorusGeometry(hwHole, 0.14, 6, 22, Math.PI),
          new THREE.MeshBasicMaterial({ color: type === 'dark' ? 0xff7b00 : 0x00f0ff })
        );
        strip.position.copy(pf.pos).addScaledVector(pf.fwd, -1.15);
        strip.rotation.y = pf.heading;
        g.add(strip);
      } else {
        // Crown pine trees perched naturally atop the rocky tunnel ridge!
        const pConeMat = new THREE.MeshStandardMaterial({ color: 0x164a24, roughness: 0.9 });
        [-hwHole - 2.5, -hwHole * 0.4, hwHole * 0.55, hwHole + 3].forEach((tx, idx) => {
          const tree = new THREE.Mesh(new THREE.ConeGeometry(1.8 + (idx % 2) * 0.6, 5.2 + idx * 0.4, 7), pConeMat);
          tree.position.copy(pf.pos).addScaledVector(pf.right, tx).add(new THREE.Vector3(0, ph * 0.95, 0));
          g.add(tree);
        });
      }
    };
    makePortalWall(framesSub[0]);
    makePortalWall(framesSub[framesSub.length - 1]);

    // Crown pines collected into returned array so track world merges ALL pines into instanced draws!
    // Recessed overhead ceiling lamps + side amber safety reflectors (2 InstancedMesh draws per tunnel!)
    const lampCount = Math.max(1, Math.floor((framesSub.length - 3) / 6) + 1);
    const lampMat = new THREE.MeshBasicMaterial({ color: type === 'dark' ? 0xffdca8 : 0xe0f7ff });
    const safetyMat = new THREE.MeshBasicMaterial({ color: 0xff7b00 });
    const lampInst = new THREE.InstancedMesh(new THREE.BoxGeometry(2.8, 0.16, 0.9), lampMat, lampCount);
    const safetyInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.24, 0.5), safetyMat, lampCount * 2);
    const tDummy = new THREE.Object3D();
    let lIdx = 0;
    let sIdx = 0;
    for (let i = 2; i < framesSub.length - 1; i += 6) {
      const f = framesSub[i];
      if (lIdx < lampCount) {
        tDummy.position.copy(f.pos).add(new THREE.Vector3(0, height - 0.18, 0));
        tDummy.rotation.set(0, f.heading, 0);
        tDummy.scale.setScalar(1);
        tDummy.updateMatrix();
        lampInst.setMatrixAt(lIdx++, tDummy.matrix);
      }
      [-halfW - 0.25, halfW + 0.25].forEach((sx) => {
        if (sIdx < lampCount * 2) {
          tDummy.position.copy(f.pos).addScaledVector(f.right, sx).add(new THREE.Vector3(0, 1.35, 0));
          tDummy.rotation.set(0, f.heading, 0);
          tDummy.scale.setScalar(1);
          tDummy.updateMatrix();
          safetyInst.setMatrixAt(sIdx++, tDummy.matrix);
        }
      });
    }
    lampInst.count = lIdx;
    safetyInst.count = sIdx;
    lampInst.instanceMatrix.needsUpdate = true;
    safetyInst.instanceMatrix.needsUpdate = true;
    g.add(lampInst, safetyInst);

    return g;
  }

  /**
   * Dramatic roadside waterfall cascading down a cliff face with scrolling foaming water texture!
   */
  function getWaterfallTexture() {
    if (global.TrackEngine._wfTex) return global.TrackEngine._wfTex;
    const c = document.createElement('canvas');
    c.width = 64; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.75)' : 'rgba(186,230,253,0.45)';
      ctx.fillRect(Math.random() * 60, Math.random() * 128, 2 + Math.random() * 4, 10 + Math.random() * 20);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 2);
    if (typeof THREE.sRGBEncoding !== 'undefined') tex.encoding = THREE.sRGBEncoding;
    global.TrackEngine._wfTex = tex;
    return tex;
  }

  function createWaterfall() {
    const g = new THREE.Group();
    const cliff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(9, 1),
      new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.95, flatShading: true })
    );
    cliff.scale.set(1.1, 2.2, 0.9);
    cliff.position.y = 14;
    g.add(cliff);

    const streamMat = new THREE.MeshBasicMaterial({ map: getWaterfallTexture(), transparent: true, opacity: 0.88, side: THREE.DoubleSide });
    const stream = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 26), streamMat);
    stream.position.set(0, 12.5, 4.8);
    g.add(stream);

    const mist = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0xf0f9ff, transparent: true, opacity: 0.48 })
    );
    mist.scale.set(1.8, 0.55, 1.2);
    mist.position.set(0, 0.8, 5.2);
    g.add(mist);
    return { group: g, stream, mist };
  }

  /**
   * Builds the complete seamless 3D curved track world!
   */
  function buildTrackWorld(mapCfg) {
    const profile = createTrackProfile(mapCfg.id);
    const { frames } = profile;
    const hw = mapCfg.roadWidth / 2;
    const swW = 3.8;

    const world = new THREE.Group();
    const livingEntities = [];
    const waterfalls = [];
    const culledGroups = [];
    const animatedLandmarks = [];

    const isMountainTrack = mapCfg.scenery === 'nagarkot' || mapCfg.scenery === 'swayambhunath';
    const isHeritageTrack = mapCfg.scenery === 'pashupatinath' || mapCfg.scenery === 'boudhanath' || mapCfg.scenery === 'bhaktapur';
    const isUrbanTrack = mapCfg.scenery === 'ktm-city';

    // Extend a s = -24..0 start apron behind the starting grid so no valley floor peeks under the rear bumper!
    const apronFrames = [];
    const fStart = frames[0];
    for (let a = 6; a >= 1; a--) {
      const ds = -a * SAMPLE_STEP;
      apronFrames.push({
        s: ds,
        pos: new THREE.Vector3().copy(fStart.pos).addScaledVector(fStart.fwd, ds),
        fwd: fStart.fwd,
        right: fStart.right,
        up: fStart.up,
        heading: fStart.heading,
        pitch: fStart.pitch,
        curvature: 0
      });
    }
    const roadFrames = apronFrames.concat(frames);

    // Shared static materials (cached across map switches so WebGL shader programs don't multiply!)
    const tagS = (m) => { m.userData.shared = true; return m; };
    if (!global.TrackEngine._sharedMats) {
      const brickN = global.GameTextures.getBrickNormalMap(1, 1);
      const stoneN = global.GameTextures.getTempleStoneNormalMap();
      const rockN = global.GameTextures.getRockNormalMap();
      global.TrackEngine._sharedMats = {
        curbLight: tagS(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, normalMap: stoneN, normalScale: new THREE.Vector2(0.32, 0.32), roughness: 0.78 })),
        curbBrick: tagS(new THREE.MeshStandardMaterial({ color: 0x9a3b26, normalMap: brickN, normalScale: new THREE.Vector2(0.38, 0.38), roughness: 0.78 })),
        retain: tagS(new THREE.MeshStandardMaterial({ color: 0x5c5750, normalMap: rockN, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.94 })),
        railLight: tagS(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.48, metalness: 0.35 })),
        railBrick: tagS(new THREE.MeshStandardMaterial({ color: 0x8b3a24, roughness: 0.56, metalness: 0.18 })),
        pier: tagS(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 })),
        pole: tagS(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.4 })),
        lampBulb: tagS(new THREE.MeshBasicMaterial({ color: 0xffe49e })),
        marker: tagS(new THREE.MeshBasicMaterial({ color: 0xfacc15 })),
        chevR: tagS(new THREE.MeshBasicMaterial({ map: global.GameTextures.createChevronTexture('right') })),
        chevL: tagS(new THREE.MeshBasicMaterial({ map: global.GameTextures.createChevronTexture('left') })),
        pineLow: tagS(new THREE.MeshStandardMaterial({ color: 0x164a24, roughness: 0.9 })),
        pineTop: tagS(new THREE.MeshStandardMaterial({ color: 0x1e6130, roughness: 0.88 })),
        trunk: tagS(new THREE.MeshStandardMaterial({ color: 0x4b3222, roughness: 0.9 })),
        snow: tagS(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85, flatShading: true })),
        hutWall: tagS(new THREE.MeshStandardMaterial({ color: 0xd6c3a5, roughness: 0.9 })),
        hutRoof: tagS(new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.86 })),
        buildings: [0, 1, 2, 3].map((v) => tagS(new THREE.MeshStandardMaterial({
          map: global.GameTextures.createBuildingFacadeTexture(v),
          normalMap: v === 0 ? brickN : stoneN,
          normalScale: new THREE.Vector2(v === 0 ? 0.42 : 0.10, v === 0 ? 0.42 : 0.10),
          roughness: 0.82
        })))
      };
    }
    const SM = global.TrackEngine._sharedMats;

    // 1. Road Surface Ribbon (fine tarmac normal grain + wet-road roughness hook for High!)
    const roadTex = global.GameTextures.createRoadTexture({ ...mapCfg.roadTheme, zebra: false });
    const roadNorm = global.GameTextures.getRoadNormalMap();
    const roadGeo = buildRibbon(roadFrames, -hw, hw, 0, 0, 0.085, false);
    const roadMat = new THREE.MeshStandardMaterial({
      map: roadTex,
      normalMap: roadNorm,
      normalScale: new THREE.Vector2(0.07, 0.07),
      roughness: 0.78,
      metalness: 0.06,
      envMapIntensity: 0.55
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    world.add(roadMesh);

    // Discrete crisp pedestrian zebra crossings ONLY on urban/heritage intersections
    if (!isMountainTrack) {
      const zebraTex = global.GameTextures.createZebraDecalTexture();
      const zebraMat = tagS(new THREE.MeshBasicMaterial({ map: zebraTex, transparent: true, depthWrite: false }));
      const zebraGeo = new THREE.PlaneGeometry(mapCfg.roadWidth - 0.8, 3.6).rotateX(-Math.PI / 2);
      const zMatrices = [];
      const zDummy = new THREE.Object3D();
      for (let i = 18; i < frames.length - 10; i += 46) {
        const fz = frames[i];
        if (fz.tunnel || fz.bridge) continue;
        zDummy.position.copy(fz.pos).add(new THREE.Vector3(0, 0.03, 0));
        zDummy.rotation.set(fz.pitch, fz.heading, 0);
        zDummy.scale.setScalar(1);
        zDummy.updateMatrix();
        zMatrices.push(zDummy.matrix.clone());
      }
      if (zMatrices.length) {
        const zInst = new THREE.InstancedMesh(zebraGeo, zebraMat, zMatrices.length);
        zMatrices.forEach((m, idx) => zInst.setMatrixAt(idx, m));
        zInst.instanceMatrix.needsUpdate = true;
        world.add(zInst);
      }
    }

    // 2. Solid 3D Raised Stone/Herringbone Footpaths, Curbs & Clean Guardrails (including start apron!)
    const swVariant = mapCfg.roadTheme.brickBorder || mapCfg.scenery === 'boudhanath' ? 'herringbone' : 'stone';
    const swTex = global.GameTextures.createSidewalkTexture(swVariant);
    const swNorm = global.GameTextures.getSidewalkNormalMap(swVariant);
    const swMat = new THREE.MeshStandardMaterial({
      map: swTex,
      normalMap: swNorm,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.86
    });
    const curbMat = mapCfg.roadTheme.brickBorder ? SM.curbBrick : SM.curbLight;
    const railMat = mapCfg.roadTheme.brickBorder ? SM.railBrick : SM.railLight;

    [-1, 1].forEach((side) => {
      const iOff = side === -1 ? -(hw + swW) : hw;
      const oOff = side === -1 ? -hw : hw + swW;
      const swMesh = new THREE.Mesh(buildRibbon(roadFrames, iOff, oOff, 0.22, 0.22, 0.16, false), swMat);
      swMesh.receiveShadow = true;
      world.add(swMesh);

      const cx0 = side === -1 ? -(hw + 0.24) : hw;
      const cx1 = side === -1 ? -hw : hw + 0.24;
      world.add(new THREE.Mesh(buildSolidBarRibbon(roadFrames, cx0, cx1, 0, 0.24, 0.12), curbMat));

      const wx0 = side === -1 ? -(hw + swW + 0.3) : hw + swW;
      const wx1 = side === -1 ? -(hw + swW) : hw + swW + 0.3;
      world.add(new THREE.Mesh(buildSolidBarRibbon(roadFrames, wx0, wx1, isMountainTrack ? -18 : -1.2, 0.22, 0.08), SM.retain));

      const rx0 = side === -1 ? -(hw + 0.34) : hw + 0.08;
      const rx1 = side === -1 ? -(hw + 0.08) : hw + 0.34;
      const railH = isMountainTrack ? 0.78 : 0.48;
      world.add(new THREE.Mesh(buildSolidBarRibbon(roadFrames, rx0, rx1, 0.24, railH, 0.2), railMat));
    });

    // 3. Build Seamless 3D Tunnel & Cave Vaults along marked spans
    let tStart = -1;
    let tType = null;
    for (let i = 0; i < frames.length; i++) {
      const f = frames[i];
      if (f.tunnel && !tType) {
        tStart = Math.max(0, i - 1);
        tType = f.tunnel;
      } else if ((!f.tunnel || f.tunnel !== tType) && tType) {
        const sub = frames.slice(tStart, Math.min(frames.length, i + 1));
        if (sub.length > 3) world.add(buildTunnelSegment(sub, hw + 0.35, tType === 'cave' ? 5.6 : 6.4, tType));
        tStart = -1;
        tType = null;
        if (f.tunnel) { tStart = i; tType = f.tunnel; }
      }
    }
    if (tType && tStart >= 0) {
      world.add(buildTunnelSegment(frames.slice(tStart), hw + 0.35, tType === 'cave' ? 5.6 : 6.4, tType));
    }

    // 4. Instanced Elevated Bridge Piers descending into Valley River below!
    const pierMatrices = [];
    const pierDummy = new THREE.Object3D();
    for (let i = 0; i < frames.length; i += 10) {
      const f = frames[i];
      if (!f.bridge) continue;
      [-hw * 0.72, hw * 0.72].forEach((px) => {
        pierDummy.position.copy(f.pos).addScaledVector(f.right, px).add(new THREE.Vector3(0, -14, 0));
        pierDummy.rotation.set(0, f.heading, 0);
        pierDummy.scale.setScalar(1);
        pierDummy.updateMatrix();
        pierMatrices.push(pierDummy.matrix.clone());
      });
    }
    if (pierMatrices.length) {
      const pierInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 28, 1.5), SM.pier, pierMatrices.length);
      pierMatrices.forEach((m, idx) => pierInst.setMatrixAt(idx, m));
      pierInst.instanceMatrix.needsUpdate = true;
      world.add(pierInst);
    }

    // 5. Vast Valley Floor (Mountain tracks) or Rich Tiled Courtyard Plaza (Urban/Heritage tracks)
    if (isMountainTrack) {
      const valleyTex = global.GameTextures.createTerrainTexture(mapCfg.terrainColor, 'terrace');
      const valleyGeo = new THREE.PlaneGeometry(1800, profile.trackLen + 1400).rotateX(-Math.PI / 2);
      const vUv = valleyGeo.attributes.uv;
      for (let k = 0; k < vUv.count; k++) vUv.setXY(k, vUv.getX(k) * 32, vUv.getY(k) * 44);
      const valleyFloor = new THREE.Mesh(
        valleyGeo,
        new THREE.MeshStandardMaterial({
          map: valleyTex,
          color: 0x3b6e3c,
          normalMap: global.GameTextures.getRockNormalMap(),
          normalScale: new THREE.Vector2(0.28, 0.28),
          roughness: 0.96
        })
      );
      valleyFloor.position.set(0, -24, -profile.trackLen / 2);
      world.add(valleyFloor);
    } else {
      const plazaTex = global.GameTextures.createTerrainTexture(mapCfg.terrainColor, mapCfg.terrainType);
      const isBrickPlaza = mapCfg.terrainType === 'brick-plaza';
      const plazaMat = new THREE.MeshStandardMaterial({
        map: plazaTex,
        normalMap: isBrickPlaza ? global.GameTextures.getBrickNormalMap(1, 1) : global.GameTextures.getTempleStoneNormalMap(),
        normalScale: new THREE.Vector2(isBrickPlaza ? 0.3 : 0.22, isBrickPlaza ? 0.3 : 0.22),
        roughness: 0.92
      });
      [-1, 1].forEach((side) => {
        const pIn = side === -1 ? -(hw + swW + 160) : hw + swW;
        const pOut = side === -1 ? -(hw + swW) : hw + swW + 160;
        const pGeo = buildRibbon(roadFrames, pIn, pOut, -0.04, -0.04, 0.22, false);
        const pUv = pGeo.attributes.uv;
        for (let k = 0; k < pUv.count; k++) pUv.setXY(k, pUv.getX(k) * 28, pUv.getY(k));
        world.add(new THREE.Mesh(pGeo, plazaMat));
      });
    }

    // 6. Instanced Markers, Streetlights, Chevrons, Buildings, Mountains, Pines + Iconic Kathmandu Landmarks!
    const markerGeo = new THREE.BoxGeometry(0.14, 0.72, 0.08);
    const poleGeo = new THREE.CylinderGeometry(0.1, 0.12, 5.4, 7);
    const armGeo = new THREE.BoxGeometry(1.5, 0.12, 0.12);
    const bulbGeo = new THREE.BoxGeometry(0.5, 0.14, 0.24);
    const chevPostGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.4, 6);
    const chevBoardGeo = new THREE.BoxGeometry(1.4, 1.05, 0.08);
    const pineLowGeo = new THREE.ConeGeometry(2.6, 4.2, 8);
    const pineTopGeo = new THREE.ConeGeometry(1.7, 3.8, 8);
    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.34, 2.2, 6);
    const houseUnitGeo = new THREE.BoxGeometry(6.2, 1.0, 5.8);
    const hutBodyGeo = new THREE.BoxGeometry(4.2, 2.8, 3.8);
    const hutRoofGeo = new THREE.ConeGeometry(3.4, 1.9, 4);

    const markerMatrices = [];
    const poleMatrices = [];
    const armMatrices = [];
    const bulbMatrices = [];
    const chevPostMatrices = [];
    const chevRMatrices = [];
    const chevLMatrices = [];
    const bldMatrices = [[], [], [], []];
    const newariKit = global.NewariHouse?.getArchitectureKit ? global.NewariHouse.getArchitectureKit() : null;
    const newariHousePlacements = newariKit ? newariKit.houses.map(() => []) : [];
    const newariPagodaPlacements = [];
    const newariPatiPlacements = [];
    const newariTints = [0xffffff, 0xf3dfd0, 0xebd4c5, 0xf9e7d6, 0xe8d5c7].map((h) => new THREE.Color(h));
    const houseOccupied = new Set(); // key `${side}:${station}` to keep zero overlaps with landmarks!
    const markOccupied = (side, idx, span = 3) => {
      for (let k = idx - span; k <= idx + span; k++) houseOccupied.add(`${side}:${k}`);
    };
    const hutBodyMatrices = [];
    const hutRoofMatrices = [];
    const mtnMatrices = [];
    const snowMatrices = [];
    const pineLowMatrices = [];
    const pineTopMatrices = [];
    const trunkMatrices = [];
    const dummy = new THREE.Object3D();

    const kw = global.KathmanduWorld;
    const kl = global.KathmanduLife;
    const aoMatrices = [];
    const aoGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const aoMat = tagS(new THREE.MeshBasicMaterial({
      map: global.GameTextures.getContactAOTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.62
    }));

    // Note: Himalayan panoramic horizon ring is attached directly to skyGroup in game.js so it NEVER blocks the road!

    // Place signature iconic Kathmandu Valley monument right in view near the starting line on EACH map!
    const placeLandmark = (node, sIdx, side, extraDist = 12.5) => {
      if (!node || sIdx >= frames.length) return;
      const lf = frames[sIdx];
      node.position.copy(lf.pos).addScaledVector(lf.right, side * (hw + swW + extraDist));
      node.rotation.y = lf.heading + (side === -1 ? Math.PI / 2 : -Math.PI / 2);
      world.add(node);
      culledGroups.push(node);
      if (node.userData?.prayerFlags || node.userData?.signalMats) animatedLandmarks.push(node);
      // Baked-style Contact AO shadow skirt grounding each static temple/stupa!
      dummy.position.set(node.position.x, lf.pos.y + 0.04, node.position.z);
      dummy.rotation.set(0, node.rotation.y, 0);
      dummy.scale.set(22, 1, 22);
      dummy.updateMatrix();
      aoMatrices.push(dummy.matrix.clone());
    };

    if (kw) {
      if (mapCfg.scenery === 'boudhanath') {
        placeLandmark(kw.createBoudhanathStupa(1.18), 8, -1, 13.5);
        placeLandmark(kw.createPagodaTemple(3, 0.9, true), 12, 1, 11.5);
        markOccupied(-1, 8, 4);
        markOccupied(1, 12, 3);
      } else if (mapCfg.scenery === 'pashupatinath') {
        placeLandmark(kw.createPashupatinathTemple(1.15), 8, -1, 12.5);
        placeLandmark(kw.createShikharaTemple(1.05), 11, 1, 11.5);
        markOccupied(-1, 8, 4);
        markOccupied(1, 11, 3);
      } else if (mapCfg.scenery === 'swayambhunath') {
        placeLandmark(kw.createSwayambhunathHillStupa(1.12), 10, -1, 14.0);
        placeLandmark(kw.createPagodaTemple(3, 0.92, true), 15, 1, 11.5);
      } else if (mapCfg.scenery === 'bhaktapur') {
        placeLandmark(kw.createPagodaTemple(5, 1.15), 7, -1, 12.0);
        placeLandmark(kw.createShikharaTemple(1.12), 9, 1, 11.5);
        markOccupied(-1, 7, 3);
        markOccupied(1, 9, 3);
      } else if (mapCfg.scenery === 'ktm-city') {
        placeLandmark(kw.createPagodaTemple(3, 1.05, true), 9, -1, 11.5);
        placeLandmark(kw.createShikharaTemple(0.95), 13, 1, 11.0);
        markOccupied(-1, 9, 3);
        markOccupied(1, 13, 3);
        if (kw.createOverheadSignal) {
          const sig = kw.createOverheadSignal(mapCfg.roadWidth, 0xf59e0b);
          sig.position.copy(frames[18].pos);
          sig.rotation.y = frames[18].heading;
          world.add(sig);
          culledGroups.push(sig);
          animatedLandmarks.push(sig);
        }
      }
    }

    const isFarFromRoad = (pt, minClear) => {
      for (let k = 0; k < frames.length; k += 5) {
        const dx = pt.x - frames[k].pos.x;
        const dz = pt.z - frames[k].pos.z;
        if (dx * dx + dz * dz < minClear * minClear) return false;
      }
      return true;
    };
    const nearPortalOrTunnel = (idx, pad = 6) => {
      for (let k = Math.max(0, idx - pad); k <= Math.min(frames.length - 1, idx + pad); k++) {
        if (frames[k].tunnel) return true;
      }
      return false;
    };

    for (let i = 0; i < frames.length; i += 4) {
      const f = frames[i];
      if (!f.tunnel && !f.bridge) {
        [-hw - 0.18, hw + 0.18].forEach((mx) => {
          dummy.position.copy(f.pos).addScaledVector(f.right, mx).add(new THREE.Vector3(0, 0.68, 0));
          dummy.rotation.set(0, f.heading, 0);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          markerMatrices.push(dummy.matrix.clone());
        });
      }

      // Instanced Chevron Warning Signs before sharp turns!
      if (f.warning && i % 8 === 0 && !f.tunnel) {
        const signSide = f.warning === 'right' ? -1 : 1;
        const basePos = new THREE.Vector3().copy(f.pos).addScaledVector(f.right, signSide * (hw + 1.0));
        dummy.position.set(basePos.x, basePos.y + 1.2, basePos.z);
        dummy.rotation.set(0, f.heading, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        chevPostMatrices.push(dummy.matrix.clone());

        dummy.position.set(basePos.x, basePos.y + 2.45, basePos.z);
        dummy.updateMatrix();
        if (f.warning === 'right') chevRMatrices.push(dummy.matrix.clone());
        else chevLMatrices.push(dummy.matrix.clone());
      }

      // Instanced Streetlights outside tunnels
      if (i % 12 === 0 && !f.tunnel) {
        [-1, 1].forEach((side) => {
          const base = new THREE.Vector3().copy(f.pos).addScaledVector(f.right, side * (hw + 1.1)).add(new THREE.Vector3(0, 0.22, 0));
          dummy.rotation.set(0, f.heading, 0);
          dummy.scale.setScalar(1);

          dummy.position.set(base.x, base.y + 2.7, base.z);
          dummy.updateMatrix();
          poleMatrices.push(dummy.matrix.clone());

          dummy.position.copy(base).addScaledVector(f.right, -side * 0.7).add(new THREE.Vector3(0, 5.3, 0));
          dummy.updateMatrix();
          armMatrices.push(dummy.matrix.clone());

          dummy.position.copy(base).addScaledVector(f.right, -side * 1.3).add(new THREE.Vector3(0, 5.2, 0));
          dummy.updateMatrix();
          bulbMatrices.push(dummy.matrix.clone());
        });
      }

      [-1, 1].forEach((side) => {
        // Broad sculpted Himalayan Mountain Ridges
        if (i % 10 === 0 && !f.bridge) {
          const mw = isMountainTrack ? (64 + ((i * 13) % 44)) : (82 + ((i * 17) % 48));
          const mh = isMountainTrack ? (62 + ((i * 29) % 54)) : (76 + ((i * 31) % 56));
          const dist = isMountainTrack
            ? (hw + swW + 34 + mw * 1.05 + ((i * 17) % 36))
            : (hw + swW + 96 + mw * 0.95 + ((i * 23) % 44));
          const cand = new THREE.Vector3().copy(f.pos).addScaledVector(f.right, side * dist);
          if (isFarFromRoad(cand, isMountainTrack ? mw * 0.92 + 20 : mw * 0.9 + 46)) {
            const centerY = f.pos.y + mh * 0.24 - 28;
            dummy.position.set(cand.x, centerY, cand.z);
            dummy.rotation.set(0, (i * 1.3) % 6.28, 0);
            dummy.scale.set(mw, mh, mw * 0.92);
            dummy.updateMatrix();
            mtnMatrices.push(dummy.matrix.clone());

            if (mh > 78) {
              const frac = 0.26;
              dummy.position.set(cand.x, centerY + mh * (0.5 - frac * 0.5) + 0.15, cand.z);
              dummy.scale.set(mw * (frac + 0.008), mh * frac, mw * 0.92 * (frac + 0.008));
              dummy.updateMatrix();
              snowMatrices.push(dummy.matrix.clone());
            }
          }
        }

        // Lush 2-tier Pine Trees strictly outside footpath & clear of dense Newari shopfronts!
        const blocksHeroTemple = !isMountainTrack && i <= 14;
        const denseNewariSide = (isUrbanTrack || mapCfg.scenery === 'bhaktapur' || mapCfg.scenery === 'boudhanath') && i >= 8;
        if (!blocksHeroTemple && !denseNewariSide && !nearPortalOrTunnel(i, 4) && !f.bridge && i % 4 === 0 && (isMountainTrack || mapCfg.scenery === 'pashupatinath' || i % 12 === 0)) {
          const count = isMountainTrack ? 2 : 1;
          for (let t = 0; t < count; t++) {
            const pDist = hw + swW + (isMountainTrack ? 4.5 + t * 8 + ((i * 7) % 5) : 3.6);
            const pPos = new THREE.Vector3().copy(f.pos).addScaledVector(f.right, side * pDist);
            const scale = 0.85 + ((i + t) % 5) * 0.16;
            dummy.position.set(pPos.x, pPos.y + 1.1 * scale, pPos.z);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.setScalar(scale);
            dummy.updateMatrix();
            trunkMatrices.push(dummy.matrix.clone());

            dummy.position.set(pPos.x, pPos.y + 3.6 * scale, pPos.z);
            dummy.scale.setScalar(scale);
            dummy.updateMatrix();
            pineLowMatrices.push(dummy.matrix.clone());

            dummy.position.set(pPos.x, pPos.y + 5.7 * scale, pPos.z);
            dummy.scale.setScalar(scale);
            dummy.updateMatrix();
            pineTopMatrices.push(dummy.matrix.clone());
          }
        }

        // Waterfalls on rocky mountain tracks
        if (isMountainTrack && (i === 190 || i === 320 || i === 440) && side === -1 && !nearPortalOrTunnel(i, 6)) {
          const wf = createWaterfall();
          wf.group.position.copy(f.pos).addScaledVector(f.right, -(hw + 24)).add(new THREE.Vector3(0, -2, 0));
          wf.group.rotation.y = f.heading + Math.PI / 2;
          world.add(wf.group);
          waterfalls.push(wf);
          culledGroups.push(wf.group);
        }

        // Distinctive Architecture per Kathmandu Valley Track!
        if (!nearPortalOrTunnel(i, 6) && !f.bridge) {
          if (i >= 24 && i % 24 === 8 && (!isMountainTrack || i % 48 === 8)) {
            let landmark = null;
            if (mapCfg.scenery === 'boudhanath' && side === -1) landmark = kw.createBoudhanathStupa(1.1);
            else if (mapCfg.scenery === 'pashupatinath' && side === -1) landmark = kw.createPashupatinathTemple(1.0);
            else if (mapCfg.scenery === 'swayambhunath' && side === -1) landmark = kw.createSwayambhunathHillStupa(0.95);
            else if ((mapCfg.scenery === 'bhaktapur' || mapCfg.scenery === 'ktm-city') && newariKit && side === -1) {
              // Upgraded atlas-backed Tiered Newari Pagoda Temple landmark!
              const lPos = new THREE.Vector3().copy(f.pos).addScaledVector(f.right, side * (hw + swW + 6.2));
              if (isFarFromRoad(lPos, 7.5)) {
                dummy.position.copy(lPos);
                dummy.rotation.set(0, f.heading + Math.PI / 2, 0);
                dummy.scale.setScalar(1.08);
                dummy.updateMatrix();
                newariPagodaPlacements.push({ matrix: dummy.matrix.clone(), color: newariTints[0], pos: lPos });
                dummy.position.set(lPos.x, lPos.y + 0.04, lPos.z);
                dummy.scale.set(12, 1, 12);
                dummy.updateMatrix();
                aoMatrices.push(dummy.matrix.clone());
                markOccupied(side, i, 3);
              }
            } else if (mapCfg.scenery === 'bhaktapur' && side === 1) landmark = kw.createShikharaTemple(1.05);
            if (landmark) {
              placeLandmark(landmark, i, side, 12.5);
              markOccupied(side, i, 3);
            }
          } else if (isMountainTrack && i % 44 === 16) {
            // Mountain tracks get rustic timber Himalayan village huts — NOT 3-story city shop blocks!
            const hp = new THREE.Vector3().copy(f.pos).addScaledVector(f.right, side * (hw + swW + 6.5));
            dummy.position.set(hp.x, hp.y + 1.4, hp.z);
            dummy.rotation.set(0, f.heading, 0);
            dummy.scale.setScalar(1);
            dummy.updateMatrix();
            hutBodyMatrices.push(dummy.matrix.clone());

            dummy.position.set(hp.x, hp.y + 3.75, hp.z);
            dummy.rotation.set(0, f.heading + Math.PI / 4, 0);
            dummy.updateMatrix();
            hutRoofMatrices.push(dummy.matrix.clone());
          }
        }

        // Animated Nepali Pedestrians, Domestic Animals & Birds along raised footpaths
        if (!nearPortalOrTunnel(i, 3) && !f.bridge && kl) {
          if (i % (isMountainTrack ? 32 : 16) === 0) {
            const roles = ['man-daura', 'woman-gunyu', 'woman-saree', 'child', 'elder', 'modern'];
            const person = kl.createNepaliPerson(roles[(i + (side > 0 ? 1 : 0)) % roles.length]);
            person.position.copy(f.pos).addScaledVector(f.right, side * (hw + 1.85)).add(new THREE.Vector3(0, 0.22, 0));
            person.rotation.y = f.heading;
            world.add(person);
            livingEntities.push(person);
          }
          if (i % 36 === 12) {
            const animals = ['goat', 'dog', 'cow', 'buffalo', 'cat', 'chicken'];
            const aType = animals[(i + (side > 0 ? 2 : 0)) % animals.length];
            const animal = kl.createAnimal(aType);
            animal.position.copy(f.pos).addScaledVector(f.right, side * (hw + 2.45)).add(new THREE.Vector3(0, 0.22, 0));
            // Align parallel to sidewalk tangent so walking animals patrol strictly along the footpath!
            animal.rotation.y = f.heading + (side > 0 ? Math.PI : 0);
            world.add(animal);
            livingEntities.push(animal);
          }
          if (i % 40 === 0) {
            const species = ['pigeon', 'crow', 'sparrow', 'parrot', 'eagle'];
            const bird = kl.createBird(species[i % species.length]);
            bird.position.copy(f.pos).addScaledVector(f.right, side * 9).add(new THREE.Vector3(0, 12 + (i % 6), 0));
            world.add(bird);
            livingEntities.push(bird);
          }
        }
      });
    }

    const addInst = (geo, mat, matrices) => {
      if (!matrices.length) return;
      const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
      matrices.forEach((m, idx) => inst.setMatrixAt(idx, m));
      inst.instanceMatrix.needsUpdate = true;
      world.add(inst);
    };

    addInst(markerGeo, SM.marker, markerMatrices);
    addInst(poleGeo, SM.pole, poleMatrices);
    addInst(armGeo, SM.pole, armMatrices);
    addInst(bulbGeo, SM.lampBulb, bulbMatrices);
    addInst(chevPostGeo, SM.pole, chevPostMatrices);
    addInst(chevBoardGeo, SM.chevR, chevRMatrices);
    addInst(chevBoardGeo, SM.chevL, chevLMatrices);
    bldMatrices.forEach((arr, v) => addInst(houseUnitGeo, SM.buildings[v], arr));
    addInst(hutBodyGeo, SM.hutWall, hutBodyMatrices);
    addInst(hutRoofGeo, SM.hutRoof, hutRoofMatrices);

    const mtnMat = tagS(new THREE.MeshStandardMaterial({
      color: isMountainTrack ? 0x3b6344 : 0x52657c,
      roughness: 0.94,
      flatShading: true
    }));
    addInst(new THREE.ConeGeometry(1, 1, 7), mtnMat, mtnMatrices);
    addInst(new THREE.ConeGeometry(1, 1, 7), SM.snow, snowMatrices);
    addInst(pineLowGeo, SM.pineLow, pineLowMatrices);
    addInst(pineTopGeo, SM.pineTop, pineTopMatrices);
    addInst(trunkGeo, SM.trunk, trunkMatrices);
    // Close-together traditional Newari street corridor pass (i += 2 -> 8m center spacing, tight 1-1.6m Bhaktapur alleys!)
    if ((isUrbanTrack || isHeritageTrack) && newariKit) {
      // Showcase open Pati rest house near the start avenue on Bhaktapur & Kathmandu City!
      if ((mapCfg.scenery === 'bhaktapur' || mapCfg.scenery === 'ktm-city') && frames[14]) {
        const pf = frames[14];
        const pPos = new THREE.Vector3().copy(pf.pos).addScaledVector(pf.right, hw + swW + 2.35);
        if (!houseOccupied.has(`1:14`) && isFarFromRoad(pPos, 5.4)) {
          dummy.position.copy(pPos);
          dummy.rotation.set(0, pf.heading - Math.PI / 2, 0);
          dummy.scale.setScalar(1.0);
          dummy.updateMatrix();
          newariPatiPlacements.push({ matrix: dummy.matrix.clone(), pos: pPos });
          dummy.position.set(pPos.x, pPos.y + 0.04, pPos.z);
          dummy.scale.set(5.2, 1, 8.8);
          dummy.updateMatrix();
          aoMatrices.push(dummy.matrix.clone());
          markOccupied(1, 14, 1);
        }
      }

      for (let i = 14; i < frames.length; i += 2) {
        if (nearPortalOrTunnel(i, 6) || frames[i].bridge) continue;
        const f = frames[i];
        [-1, 1].forEach((side) => {
          if (houseOccupied.has(`${side}:${i}`)) return;
          const wantPati = (i % 34 === (side > 0 ? 18 : 26));
          const offset = hw + swW + (wantPati ? 2.35 : 3.25);
          const bPos = new THREE.Vector3().copy(f.pos).addScaledVector(f.right, side * offset);
          if (!isFarFromRoad(bPos, 5.8)) return;
          const yaw = f.heading + (side > 0 ? -Math.PI / 2 : Math.PI / 2);
          if (wantPati) {
            dummy.position.copy(bPos);
            dummy.rotation.set(0, yaw, 0);
            dummy.scale.setScalar(1.0);
            dummy.updateMatrix();
            newariPatiPlacements.push({ matrix: dummy.matrix.clone(), pos: bPos });
            dummy.position.set(bPos.x, bPos.y + 0.04, bPos.z);
            dummy.scale.set(5.2, 1, 8.8);
            dummy.updateMatrix();
            aoMatrices.push(dummy.matrix.clone());
            markOccupied(side, i, 1);
          } else {
            const vIdx = (i / 2 + (side > 0 ? 3 : 0) + (mapCfg.scenery === 'bhaktapur' ? 0 : 1)) % newariKit.houses.length;
            const sY = 0.94 + ((i + (side > 0 ? 1 : 0)) % 3) * 0.06;
            dummy.position.copy(bPos);
            dummy.rotation.set(0, yaw, 0);
            dummy.scale.set(1.0, sY, 1.0);
            dummy.updateMatrix();
            newariHousePlacements[vIdx].push({ matrix: dummy.matrix.clone(), pos: bPos });
            dummy.position.set(bPos.x, bPos.y + 0.04, bPos.z);
            dummy.scale.set(7.6, 1, 8.4);
            dummy.updateMatrix();
            aoMatrices.push(dummy.matrix.clone());
          }
        });
      }
    }

    // InstancedMesh 3-LOD Newari Architecture batches (5 tinted house variants + Pagoda + Pati!)
    const newariLODGroups = [];
    if (newariKit) {
      newariHousePlacements.forEach((list, idx) => {
        const hDef = newariKit.houses[idx];
        const batch = global.NewariHouse.createInstancedLODBatch(hDef, list, hDef.material || newariKit.atlas.material, { d0: 64, d1: 145, d2: 280 });
        if (batch) { batch.update(frames[0].pos); world.add(batch.group); newariLODGroups.push(batch); }
      });
      const pagBatch = global.NewariHouse.createInstancedLODBatch(newariKit.pagoda, newariPagodaPlacements, newariKit.pagoda.material || newariKit.atlas.material, { d0: 85, d1: 175, d2: 320 });
      if (pagBatch) { pagBatch.update(frames[0].pos); world.add(pagBatch.group); newariLODGroups.push(pagBatch); }
      const patiBatch = global.NewariHouse.createInstancedLODBatch(newariKit.pati, newariPatiPlacements, newariKit.pati.material || newariKit.atlas.material, { d0: 68, d1: 145, d2: 260 });
      if (patiBatch) { patiBatch.update(frames[0].pos); world.add(patiBatch.group); newariLODGroups.push(patiBatch); }
    }

    addInst(aoGeo, aoMat, aoMatrices);

    // Start / Finish Gantry Arch at s = 20m with checkered SPEED RUSH 3D banner!
    const f0 = frames[5];
    const gantry = new THREE.Group();
    const bannerMat = new THREE.MeshBasicMaterial({ map: global.GameTextures.createGantryBannerTexture() });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.45 });
    const gBeam = new THREE.Mesh(
      new THREE.BoxGeometry(mapCfg.roadWidth + 2, 1.55, 0.9),
      [frameMat, frameMat, frameMat, frameMat, bannerMat, bannerMat]
    );
    gBeam.position.y = 7.5;
    gantry.add(gBeam);
    const gGlow = new THREE.Mesh(new THREE.BoxGeometry(mapCfg.roadWidth + 1.8, 0.18, 0.98), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
    gGlow.position.y = 6.68;
    gantry.add(gGlow);
    [-hw - 0.7, hw + 0.7].forEach((px) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.65, 7.9, 0.65), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.5 }));
      p.position.set(px, 3.95, 0);
      gantry.add(p);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.25, 0.7), new THREE.MeshBasicMaterial({ color: 0xff7b00 }));
      stripe.position.set(px, 2.2, 0);
      gantry.add(stripe);
    });
    gantry.position.copy(f0.pos);
    gantry.rotation.y = f0.heading;
    world.add(gantry);

    return { profile, world, livingEntities, waterfalls, culledGroups, animatedLandmarks, newariLODGroups, roadMat };
  }

  global.TrackEngine = {
    SAMPLE_STEP,
    createTrackProfile,
    sampleFrame,
    buildTrackWorld
  };
})(window);
