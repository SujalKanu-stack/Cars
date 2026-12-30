/**
 * SPEED RUSH 3D — Living Kathmandu Valley:
 * Animated Nepali People (Daura Suruwal, Dhaka Topi, Gunyu Cholo, Sarees, Kurtas, Children),
 * Domestic Animals (Dogs, Cats, Cows, Buffaloes, Goats, Chickens, Ducks),
 * Birds (Pigeons, Crows, Sparrows, Parrots, Eagles with scatter-on-approach),
 * and Sidewalk Furniture (Benches, Dustbins, Bus Stops, Shop Stalls, Nepali Flags).
 */
(function (global) {
  'use strict';

  let sharedLifeTex = null;
  function getLifeTextures() {
    if (sharedLifeTex) return sharedLifeTex;
    // Patterned Nepali Dhaka Topi fabric texture
    const topiC = document.createElement('canvas');
    topiC.width = 64; topiC.height = 32;
    const tc = topiC.getContext('2d');
    tc.fillStyle = '#9f1239'; tc.fillRect(0, 0, 64, 32);
    const cols = ['#facc15', '#ffffff', '#15803d', '#0ea5e9', '#111827'];
    for (let x = 0; x < 64; x += 8) {
      tc.fillStyle = cols[(x / 8) % cols.length];
      tc.beginPath(); tc.moveTo(x, 16); tc.lineTo(x + 4, 4); tc.lineTo(x + 8, 16); tc.lineTo(x + 4, 28); tc.closePath(); tc.fill();
    }
    const topiTex = new THREE.CanvasTexture(topiC);
    if (typeof THREE.sRGBEncoding !== 'undefined') topiTex.encoding = THREE.sRGBEncoding;

    // Soft radial contact shadow under people & animals
    const aoTex = global.GameTextures?.getContactAOTexture ? global.GameTextures.getContactAOTexture() : null;
    const topiMat = new THREE.MeshStandardMaterial({ map: topiTex, roughness: 0.72 });
    topiMat.userData.shared = true;
    const aoMat = aoTex ? new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, opacity: 0.58 }) : null;
    if (aoMat) aoMat.userData.shared = true;
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    eyeMat.userData.shared = true;
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 });
    shoeMat.userData.shared = true;
    const tikaMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
    tikaMat.userData.shared = true;
    sharedLifeTex = { topiMat, aoMat, eyeMat, shoeMat, tikaMat };
    return sharedLifeTex;
  }

  /**
   * Articulated realistic Nepali pedestrian with bending knees/elbows, expressive face,
   * Dhaka topi / saree drape / child backpack, and grounded contact AO shadow!
   */
  function createNepaliPerson(role = 'man-daura') {
    const g = new THREE.Group();
    const LT = getLifeTextures();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc9936a, roughness: 0.72 });
    const darkHair = new THREE.MeshStandardMaterial({ color: 0x181414, roughness: 0.85 });

    let topColor = 0xf1f5f9;
    let botColor = 0x334155;
    let scale = 1.0;
    let hasTopi = false;
    let isSaree = false;
    let hasWaistcoat = false;
    let hasFlag = false;
    let hasBackpack = false;

    if (role === 'man-daura') {
      topColor = 0xf4f0e8; botColor = 0xe5e0d4; hasTopi = true; hasWaistcoat = true;
    } else if (role === 'woman-gunyu') {
      topColor = 0xb91c1c; botColor = 0x1d4ed8; isSaree = true;
    } else if (role === 'woman-saree') {
      const sareeColors = [0xdc2626, 0xeab308, 0xdb2777, 0x059669];
      topColor = sareeColors[Math.floor(Math.random() * sareeColors.length)];
      botColor = topColor; isSaree = true;
    } else if (role === 'child') {
      topColor = [0x38bdf8, 0xf97316, 0x22c55e, 0xfacc15][Math.floor(Math.random() * 4)];
      botColor = 0x1e293b; scale = 0.68; hasFlag = Math.random() < 0.4; hasTopi = Math.random() < 0.3; hasBackpack = true;
    } else if (role === 'elder') {
      topColor = 0xd6d3d1; botColor = 0x44403c; hasTopi = true;
    } else {
      topColor = [0x0ea5e9, 0x7c3aed, 0xef4444, 0x0d9488][Math.floor(Math.random() * 4)];
      botColor = 0x1f2937; hasBackpack = Math.random() < 0.4;
    }

    const topMat = new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.78 });
    const botMat = new THREE.MeshStandardMaterial({ color: botColor, roughness: 0.82 });

    // Soft ground contact shadow
    if (LT.aoMat) {
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95).rotateX(-Math.PI / 2), LT.aoMat);
      shadow.position.y = 0.025;
      g.add(shadow);
    }

    // Two-segment articulated legs (hip -> thigh -> knee -> shin -> shoe!)
    const makeLeg = (xOff) => {
      const hip = new THREE.Group();
      hip.position.set(xOff, 0.78, 0);
      const knee = new THREE.Group();
      knee.position.set(0, -0.36, 0);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.38, 8), botMat);
      thigh.position.y = -0.18;
      hip.add(thigh);
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.056, 0.36, 8), botMat);
      shin.position.y = -0.18;
      knee.add(shin);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.21), LT.shoeMat);
      shoe.position.set(0, -0.37, 0.045);
      knee.add(shoe);
      hip.add(knee);
      return { hip, knee };
    };

    const leftLegObj = makeLeg(-0.115);
    const rightLegObj = makeLeg(0.115);
    if (isSaree) {
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.29, 0.72, 12), botMat);
      skirt.position.y = 0.44;
      skirt.castShadow = true;
      g.add(skirt);
      // Shoes peeking subtly under saree drape
      [-0.09, 0.09].forEach((sx) => {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.065, 0.18), LT.shoeMat);
        sh.position.set(sx, 0.04, 0.04);
        g.add(sh);
      });
    }
    g.add(leftLegObj.hip, rightLegObj.hip);

    // Rounded Torso & Shoulders
    const torsoGroup = new THREE.Group();
    torsoGroup.position.y = 1.04;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.17, 0.56, 12), topMat);
    torso.castShadow = true;
    torsoGroup.add(torso);
    const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), topMat);
    shoulders.scale.set(1.22, 0.55, 0.78);
    shoulders.position.y = 0.24;
    torsoGroup.add(shoulders);

    if (hasWaistcoat) {
      const vest = new THREE.Mesh(
        new THREE.CylinderGeometry(0.216, 0.184, 0.46, 12),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })
      );
      torsoGroup.add(vest);
    }
    if (hasBackpack) {
      const pack = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.34, 0.16),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.8 })
      );
      pack.position.set(0, 0.04, -0.2);
      torsoGroup.add(pack);
    }
    if (isSaree) {
      const tilhari = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 6, 14), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      tilhari.rotation.x = Math.PI / 2;
      tilhari.position.y = 0.22;
      torsoGroup.add(tilhari);
      // Graceful diagonal shawl drape
      const shawl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.36), botMat);
      shawl.position.set(0.12, 0.04, 0.02);
      shawl.rotation.z = 0.35;
      torsoGroup.add(shawl);
    }
    g.add(torsoGroup);

    // Two-segment articulated arms (shoulder + bent elbow + hand!)
    const makeArm = (xOff) => {
      const sh = new THREE.Group();
      sh.position.set(xOff, 1.25, 0);
      const elbow = new THREE.Group();
      elbow.position.set(0, -0.26, 0);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.26, 7), topMat);
      upper.position.y = -0.13;
      sh.add(upper);
      const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.04, 0.24, 7), skinMat);
      fore.position.y = -0.12;
      elbow.add(fore);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 6, 6), skinMat);
      hand.position.y = -0.25;
      elbow.add(hand);
      sh.add(elbow);
      return { sh, elbow };
    };
    const leftArmObj = makeArm(-0.26);
    const rightArmObj = makeArm(0.26);
    g.add(leftArmObj.sh, rightArmObj.sh);

    if (hasFlag) {
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.72, 5), new THREE.MeshStandardMaterial({ color: 0x78350f }));
      stick.position.set(0, 0.08, 0.09);
      rightArmObj.elbow.add(stick);
      const tri = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 3).rotateZ(-Math.PI / 2), LT.tikaMat);
      tri.position.set(0.14, 0.34, 0.09);
      rightArmObj.elbow.add(tri);
    }

    // Expressive Head with eyes + tika + patterned Dhaka Topi!
    const head = new THREE.Group();
    head.position.y = 1.48;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), skinMat);
    skull.scale.set(0.92, 1.06, 0.96);
    skull.castShadow = true;
    head.add(skull);
    [-0.052, 0.052].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), LT.eyeMat);
      eye.position.set(ex, 0.02, 0.14);
      head.add(eye);
    });
    if (isSaree) {
      const tika = new THREE.Mesh(new THREE.CircleGeometry(0.018, 8), LT.tikaMat);
      tika.position.set(0, 0.068, 0.15);
      head.add(tika);
    }
    if (hasTopi) {
      const topi = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.155, 0.14, 12), LT.topiMat);
      topi.position.set(0, 0.14, 0);
      topi.rotation.z = -0.05;
      head.add(topi);
    } else {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), darkHair);
      hair.position.y = 0.015;
      head.add(hair);
    }
    g.add(head);

    g.scale.setScalar(scale);
    g.userData = {
      kind: 'person',
      role,
      torsoGroup,
      leftLeg: leftLegObj.hip,
      leftKnee: leftLegObj.knee,
      rightLeg: rightLegObj.hip,
      rightKnee: rightLegObj.knee,
      leftArm: leftArmObj.sh,
      leftElbow: leftArmObj.elbow,
      rightArm: rightArmObj.sh,
      rightElbow: rightArmObj.elbow,
      head,
      isSaree,
      phase: Math.random() * Math.PI * 2,
      action: Math.random() < 0.8 ? 'walk' : 'stand',
      walkSpeed: 1.05 + Math.random() * 0.65,
      walkDir: Math.random() < 0.5 ? 1 : -1,
      patrolOffset: 0,
      patrolMax: 4.5 + Math.random() * 3.0,
      baseHeading: null,
      anchorPos: null
    };
    return g;
  }

  /**
   * Realistic rounded Domestic Animals (ellipsoid bodies, necks, snouts, ears, wagging tails, contact AO!).
   */
  function createAnimal(type = 'goat') {
    const g = new THREE.Group();
    const LT = getLifeTextures();
    const bodyColors = {
      dog: 0xb47b44,
      cat: 0xf59e0b,
      cow: 0xf5efe6,
      buffalo: 0x262626,
      goat: Math.random() < 0.5 ? 0xd6c7b2 : 0x5c4033,
      chicken: 0xf8fafc,
      duck: 0xfde047
    };
    const mat = new THREE.MeshStandardMaterial({ color: bodyColors[type] || 0xd6c7b2, roughness: 0.82 });

    if (LT.aoMat) {
      const sSize = type === 'cow' || type === 'buffalo' ? 1.9 : type === 'chicken' || type === 'duck' ? 0.55 : 1.05;
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(sSize * 0.72, sSize).rotateX(-Math.PI / 2), LT.aoMat);
      sh.position.y = 0.025;
      g.add(sh);
    }

    if (type === 'chicken' || type === 'duck') {
      const body = new THREE.Mesh(new THREE.SphereGeometry(type === 'duck' ? 0.2 : 0.16, 12, 10), mat);
      body.scale.set(0.85, 0.85, 1.3);
      body.position.y = type === 'duck' ? 0.18 : 0.27;
      g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), type === 'duck' ? new THREE.MeshStandardMaterial({ color: 0x15803d }) : mat);
      head.position.set(0, body.position.y + 0.18, 0.16);
      g.add(head);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.1, 5).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
      beak.position.set(0, body.position.y + 0.17, 0.26);
      g.add(beak);
      g.userData = { kind: 'animal', type, head, phase: Math.random() * 6.28, action: type === 'duck' ? 'float' : 'peck' };
      return g;
    }

    const isBig = type === 'cow' || type === 'buffalo';
    const isSmall = type === 'cat' || type === 'dog';
    const bLen = isBig ? 1.55 : isSmall ? 0.68 : 0.9;
    const bH = isBig ? 0.66 : isSmall ? 0.28 : 0.38;
    const bW = isBig ? 0.62 : isSmall ? 0.27 : 0.35;
    const legH = isBig ? 0.72 : isSmall ? 0.3 : 0.46;

    // Smooth rounded ellipsoid barrel body (no blocky cubes!)
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), mat);
    body.scale.set(bW * 1.12, bH * 1.08, bLen * 1.08);
    body.position.y = legH + bH * 0.42;
    body.castShadow = true;
    g.add(body);

    // Rich brown/terracotta coat patches on cows so they stand out crisply against concrete footpaths!
    if (type === 'cow') {
      const spotMat = new THREE.MeshStandardMaterial({ color: 0x7c3f1d, roughness: 0.85 });
      const spotA = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), spotMat);
      spotA.scale.set(0.85, 0.72, 1.35);
      spotA.position.set(bW * 0.24, body.position.y + bH * 0.08, bLen * 0.05);
      g.add(spotA);
      const spotB = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), spotMat);
      spotB.scale.set(0.95, 0.65, 1.1);
      spotB.position.set(-bW * 0.2, body.position.y + bH * 0.14, -bLen * 0.18);
      g.add(spotB);
    }

    // Tapered muscular neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(bW * 0.28, bW * 0.38, bH * 0.95, 10), mat);
    neck.position.set(0, body.position.y + bH * 0.26, bLen * 0.38);
    neck.rotation.x = 0.55;
    g.add(neck);

    // Articulated hip-pivoted legs deeply socketed inside the rounded torso for real diagonal trotting!
    const legs = [];
    if (type !== 'cat') {
      const socketLift = bH * 0.28;
      const fullLegH = legH + socketLift;
      const lGeo = new THREE.CylinderGeometry(isBig ? 0.105 : 0.048, isBig ? 0.068 : 0.032, fullLegH, 8);
      [[-bW * 0.3, bLen * 0.28], [bW * 0.3, bLen * 0.28], [-bW * 0.3, -bLen * 0.28], [bW * 0.3, -bLen * 0.28]].forEach(([lx, lz]) => {
        const pivot = new THREE.Group();
        pivot.position.set(lx, fullLegH, lz);
        const leg = new THREE.Mesh(lGeo, mat);
        leg.position.y = -fullLegH / 2;
        pivot.add(leg);
        const hoof = new THREE.Mesh(new THREE.CylinderGeometry(isBig ? 0.072 : 0.034, isBig ? 0.08 : 0.038, 0.08, 7), LT.shoeMat);
        hoof.position.y = -fullLegH + 0.035;
        pivot.add(hoof);
        g.add(pivot);
        legs.push(pivot);
      });
    } else {
      body.position.y = 0.22;
    }

    // Expressive rounded head + snout + eyes + ears/horns
    const head = new THREE.Group();
    head.position.set(0, body.position.y + bH * 0.42, bLen * 0.56);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(bW * 0.36, 12, 10), mat);
    skull.scale.set(0.92, 0.92, 1.25);
    head.add(skull);
    const snout = new THREE.Mesh(new THREE.SphereGeometry(bW * 0.22, 10, 8), new THREE.MeshStandardMaterial({ color: type === 'buffalo' ? 0x171717 : 0xd9a79c, roughness: 0.7 }));
    snout.position.set(0, -bH * 0.06, bW * 0.38);
    head.add(snout);
    [-1, 1].forEach((s) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(isBig ? 0.03 : 0.022, 6, 6), LT.eyeMat);
      eye.position.set(s * bW * 0.22, bH * 0.1, bW * 0.22);
      head.add(eye);
      // Floppy ears
      const ear = new THREE.Mesh(new THREE.SphereGeometry(isBig ? 0.08 : 0.055, 8, 6), mat);
      ear.scale.set(0.45, 1.25, 0.65);
      ear.position.set(s * bW * 0.34, bH * 0.08, -0.02);
      ear.rotation.z = s * 0.55;
      head.add(ear);
      if (type === 'cow' || type === 'buffalo' || type === 'goat') {
        const horn = new THREE.Mesh(
          new THREE.ConeGeometry(isBig ? 0.036 : 0.024, isBig ? 0.3 : 0.18, 7),
          new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.55 })
        );
        horn.position.set(s * bW * 0.22, bH * 0.36, -0.04);
        horn.rotation.z = -s * 0.52;
        head.add(horn);
      }
    });
    g.add(head);

    // Wagging tail!
    const tail = new THREE.Group();
    tail.position.set(0, body.position.y + bH * 0.18, -bLen * 0.5);
    const tailMesh = new THREE.Mesh(new THREE.CylinderGeometry(isBig ? 0.03 : 0.022, isBig ? 0.018 : 0.014, isBig ? 0.52 : 0.3, 6), mat);
    tailMesh.position.y = -0.18;
    tail.rotation.x = type === 'dog' ? -0.8 : 0.35;
    tail.add(tailMesh);
    g.add(tail);

    g.userData = {
      kind: 'animal', type, legs, head, tail,
      phase: Math.random() * Math.PI * 2,
      action: type === 'cat' ? 'sit' : type === 'cow' || type === 'buffalo' ? 'graze' : 'walk',
      walkDir: Math.random() < 0.5 ? 1 : -1,
      walkSpeed: type === 'dog' ? 0.95 : 0.55 + Math.random() * 0.3,
      patrolOffset: 0,
      patrolMax: 2.6 + Math.random() * 1.8,
      baseHeading: null,
      anchorPos: null
    };
    return g;
  }

  /**
   * Animated Birds: pigeon, crow, sparrow, parrot, eagle.
   */
  function createBird(species = 'pigeon') {
    const palette = {
      pigeon: 0x94a3b8,
      crow: 0x111827,
      sparrow: 0x92400e,
      parrot: 0x16a34a,
      eagle: 0x5c3a21
    };
    const scale = species === 'eagle' ? 1.8 : species === 'crow' ? 1.05 : species === 'sparrow' ? 0.68 : 0.92;
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: palette[species] || 0x94a3b8, roughness: 0.7 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mat);
    body.scale.set(0.8, 0.7, 1.5);
    g.add(body);

    const leftWing = new THREE.Group();
    const rightWing = new THREE.Group();
    const wingGeo = new THREE.BoxGeometry(0.38, 0.03, 0.16);
    const lw = new THREE.Mesh(wingGeo, mat); lw.position.x = -0.19; leftWing.add(lw);
    const rw = new THREE.Mesh(wingGeo, mat); rw.position.x = 0.19; rightWing.add(rw);
    g.add(leftWing, rightWing);

    g.scale.setScalar(scale);
    g.userData = {
      kind: 'bird', species, leftWing, rightWing,
      phase: Math.random() * Math.PI * 2,
      speed: species === 'eagle' ? 0.45 : 0.75 + Math.random() * 0.35,
      orbitRadius: 7 + Math.random() * 8,
      baseY: null,
      anchorPos: null,
      perched: Math.random() < 0.2,
      scattered: false
    };
    return g;
  }

  function createBench() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x7c3f18, roughness: 0.85 });
    const iron = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.7 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 1.9), wood);
    seat.position.y = 0.48;
    g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 1.9), wood);
    back.position.set(0.24, 0.74, 0);
    g.add(back);
    [-0.78, 0.78].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, 0.09), iron);
      leg.position.set(0, 0.24, lz);
      g.add(leg);
    });
    return g;
  }

  function createDustbin() {
    const g = new THREE.Group();
    const bin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.2, 0.72, 10),
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.55 })
    );
    bin.position.y = 0.36;
    g.add(bin);
    return g;
  }

  function createBusStop() {
    const g = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.45 });
    [-1.4, 1.4].forEach((pz) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.7, 8), steel);
      p.position.set(0.8, 1.35, pz);
      g.add(p);
    });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 3.6), steel);
    roof.position.set(0.2, 2.72, 0);
    g.add(roof);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 2.8), glass);
    back.position.set(0.8, 1.3, 0);
    g.add(back);
    return g;
  }

  function createNepaliFlagPole() {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 4.4, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8 }));
    pole.position.y = 2.2;
    g.add(pole);
    const flagMat = new THREE.MeshBasicMaterial({ color: 0xdc2626, side: THREE.DoubleSide });
    const t1 = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.85, 3).rotateZ(-Math.PI / 2), flagMat);
    t1.position.set(0.42, 3.9, 0);
    g.add(t1);
    const t2 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.95, 3).rotateZ(-Math.PI / 2), flagMat);
    t2.position.set(0.48, 3.2, 0);
    g.add(t2);
    return g;
  }

  function updateLivingWorld(entities, playerPos, dt) {
    const cullSq = 145 * 145;
    for (const ent of entities) {
      const ud = ent.userData;
      if (!ud) continue;

      // Capture spawn anchor + sidewalk heading on first update so patrols stay strictly on footpaths!
      if (!ud.anchorPos) {
        ud.anchorPos = ent.position.clone();
        ud.baseHeading = ent.rotation.y;
        ud.baseY = ent.position.y;
      }

      const dx = ent.position.x - playerPos.x;
      const dz = ent.position.z - playerPos.z;
      if (dx * dx + dz * dz > cullSq) continue;

      ud.phase += dt * 4.5;

      if (ud.kind === 'person') {
        if (ud.action === 'walk') {
          const swing = Math.sin(ud.phase) * 0.48;
          if (!ud.isSaree) {
            ud.leftLeg.rotation.x = swing;
            ud.rightLeg.rotation.x = -swing;
            if (ud.leftKnee) ud.leftKnee.rotation.x = Math.max(0, -swing) * 0.68;
            if (ud.rightKnee) ud.rightKnee.rotation.x = Math.max(0, swing) * 0.68;
          }
          ud.leftArm.rotation.x = -swing * 0.62;
          ud.rightArm.rotation.x = swing * 0.62;
          if (ud.leftElbow) ud.leftElbow.rotation.x = -0.25 - Math.max(0, swing) * 0.35;
          if (ud.rightElbow) ud.rightElbow.rotation.x = -0.25 - Math.max(0, -swing) * 0.35;
          if (ud.torsoGroup) ud.torsoGroup.rotation.z = Math.sin(ud.phase) * 0.04;

          // Actual forward/back walking strictly along the sidewalk tangent!
          ud.patrolOffset += ud.walkDir * ud.walkSpeed * dt;
          if (Math.abs(ud.patrolOffset) > ud.patrolMax) {
            ud.patrolOffset = Math.sign(ud.patrolOffset) * ud.patrolMax;
            ud.walkDir *= -1;
          }
          const fwdX = -Math.sin(ud.baseHeading);
          const fwdZ = -Math.cos(ud.baseHeading);
          ent.position.x = ud.anchorPos.x + fwdX * ud.patrolOffset;
          ent.position.z = ud.anchorPos.z + fwdZ * ud.patrolOffset;
          ent.position.y = ud.baseY + Math.abs(Math.sin(ud.phase)) * 0.05;
          ent.rotation.y = ud.baseHeading + (ud.walkDir < 0 ? Math.PI : 0);
        } else {
          ud.head.rotation.y = Math.sin(ud.phase * 0.35) * 0.42;
          if (ud.torsoGroup) ud.torsoGroup.position.y = 1.04 + Math.sin(ud.phase * 0.4) * 0.012;
        }
      } else if (ud.kind === 'animal') {
        if (ud.tail) ud.tail.rotation.z = Math.sin(ud.phase * 2.2) * (ud.type === 'dog' ? 0.55 : 0.25);
        if (ud.action === 'walk' && ud.legs?.length === 4) {
          // Real diagonal quadruped trot gait: (FL + RR) opposite (FR + RL)!
          const sw = Math.sin(ud.phase * 1.55) * 0.38;
          ud.legs[0].rotation.x = sw;
          ud.legs[3].rotation.x = sw;
          ud.legs[1].rotation.x = -sw;
          ud.legs[2].rotation.x = -sw;
          ud.patrolOffset += ud.walkDir * (ud.walkSpeed || 0.55) * dt;
          if (Math.abs(ud.patrolOffset) > (ud.patrolMax || 2.8)) {
            ud.patrolOffset = Math.sign(ud.patrolOffset) * (ud.patrolMax || 2.8);
            ud.walkDir *= -1;
          }
          const fwdX = -Math.sin(ud.baseHeading);
          const fwdZ = -Math.cos(ud.baseHeading);
          ent.position.x = ud.anchorPos.x + fwdX * ud.patrolOffset;
          ent.position.z = ud.anchorPos.z + fwdZ * ud.patrolOffset;
          ent.position.y = ud.baseY + Math.abs(Math.sin(ud.phase * 1.55)) * 0.03;
          ent.rotation.y = ud.baseHeading + (ud.walkDir < 0 ? Math.PI : 0);
        } else if (ud.head) {
          ud.head.rotation.x = Math.sin(ud.phase * 0.5) * 0.25 + (ud.action === 'graze' ? 0.35 : 0);
        }
      } else if (ud.kind === 'bird') {
        if (ud.perched && !ud.scattered) {
          if (dx * dx + dz * dz < 22 * 22) {
            ud.scattered = true; // Scatter skyward when car approaches!
          }
        } else {
          const flap = Math.sin(ud.phase * 3.8) * 0.7;
          ud.leftWing.rotation.z = flap;
          ud.rightWing.rotation.z = -flap;
          if (ud.scattered) {
            ent.position.y += 7.5 * dt;
            ent.position.x += (ent.position.x >= ud.anchorPos.x ? 5.5 : -5.5) * dt;
            if (ent.position.y > ud.baseY + 18) { ud.scattered = false; ent.position.y = ud.baseY; }
          } else {
            // Smooth circular gliding arc high over the valley sky!
            const ang = ud.phase * 0.14 * ud.speed;
            const r = ud.orbitRadius || 10;
            const nx = ud.anchorPos.x + Math.cos(ang) * r;
            const nz = ud.anchorPos.z + Math.sin(ang) * r * 0.75;
            ent.rotation.y = Math.atan2(-(nx - ent.position.x), -(nz - ent.position.z));
            ent.position.x = nx;
            ent.position.z = nz;
            ent.position.y = ud.baseY + Math.sin(ang * 2) * 1.1;
          }
        }
      }
    }
  }

  global.KathmanduLife = {
    createNepaliPerson,
    createAnimal,
    createBird,
    createBench,
    createDustbin,
    createBusStop,
    createNepaliFlagPole,
    updateLivingWorld
  };
})(window);
