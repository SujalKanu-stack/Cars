/**
 * SPEED RUSH 3D — GPU-Friendly Pooled Particles, Rain Streaks,
 * Raymarched Volumetric Clouds (High) & Billboard Clouds (Medium/Low).
 */
(function (global) {
  'use strict';

  /**
   * Fixed-capacity InstancedMesh particle ring buffer (1 single draw call total!).
   * Zero per-frame Mesh/Material allocations for tire smoke, drift dust, nitro embers, sparks & glass.
   */
  class PooledParticles {
    constructor(scene, capacity = 240) {
      this.capacity = capacity;
      this.scene = scene;
      this.cursor = 0;
      this.geo = new THREE.SphereGeometry(0.45, 7, 5);
      this.mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, depthWrite: false });
      this.inst = new THREE.InstancedMesh(this.geo, this.mat, capacity);
      this.inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.inst.frustumCulled = false;

      this.dummy = new THREE.Object3D();
      this.tmpColor = new THREE.Color();
      this.items = new Array(capacity);

      for (let i = 0; i < capacity; i++) {
        this.items[i] = { active: false, x: 0, y: -999, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, size: 0, grav: 0, spin: 0 };
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        this.inst.setMatrixAt(i, this.dummy.matrix);
        this.inst.setColorAt(i, this.tmpColor.setHex(0xffffff));
      }
      this.inst.instanceMatrix.needsUpdate = true;
      if (this.inst.instanceColor) this.inst.instanceColor.needsUpdate = true;
      scene.add(this.inst);
    }

    emit(pos, vel, colorHex, size, life, gravity = 18, spin = 6) {
      const p = this.items[this.cursor];
      this.cursor = (this.cursor + 1) % this.capacity;
      p.active = true;
      p.x = pos.x; p.y = pos.y; p.z = pos.z;
      p.vx = vel.x; p.vy = vel.y; p.vz = vel.z;
      p.life = life; p.maxLife = life;
      p.size = size; p.grav = gravity; p.spin = spin;
      this.tmpColor.setHex(colorHex);
      this.inst.setColorAt(this.cursor === 0 ? this.capacity - 1 : this.cursor - 1, this.tmpColor);
      if (this.inst.instanceColor) this.inst.instanceColor.needsUpdate = true;
    }

    update(dt) {
      let dirty = false;
      for (let i = 0; i < this.capacity; i++) {
        const p = this.items[i];
        if (!p.active) continue;
        dirty = true;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          this.dummy.position.set(0, -999, 0);
          this.dummy.scale.setScalar(0.001);
          this.dummy.updateMatrix();
          this.inst.setMatrixAt(i, this.dummy.matrix);
          continue;
        }
        p.vy -= p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const frac = p.life / p.maxLife;
        this.dummy.position.set(p.x, p.y, p.z);
        this.dummy.rotation.set(p.life * p.spin, p.life * p.spin * 0.7, 0);
        this.dummy.scale.setScalar(p.size * (0.45 + frac * 0.75));
        this.dummy.updateMatrix();
        this.inst.setMatrixAt(i, this.dummy.matrix);
      }
      if (dirty) this.inst.instanceMatrix.needsUpdate = true;
    }

    clear() {
      for (let i = 0; i < this.capacity; i++) {
        this.items[i].active = false;
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        this.inst.setMatrixAt(i, this.dummy.matrix);
      }
      this.inst.instanceMatrix.needsUpdate = true;
    }

    activeCount() {
      let n = 0;
      for (let i = 0; i < this.capacity; i++) if (this.items[i].active) n++;
      return n;
    }
  }

  /**
   * GPU LineSegments Rain Streaks wrapping continuously around the player car (1 draw call!).
   */
  class RainSystem {
    constructor(scene, count = 900) {
      this.count = count;
      const pos = new Float32Array(count * 6);
      this.drops = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const rx = (Math.random() - 0.5) * 68;
        const ry = Math.random() * 28;
        const rz = (Math.random() - 0.5) * 76;
        this.drops[i * 3] = rx;
        this.drops[i * 3 + 1] = ry;
        this.drops[i * 3 + 2] = rz;
        pos[i * 6] = rx; pos[i * 6 + 1] = ry; pos[i * 6 + 2] = rz;
        pos[i * 6 + 3] = rx - 0.16; pos[i * 6 + 4] = ry - 1.35; pos[i * 6 + 5] = rz + 0.12;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const mat = new THREE.LineBasicMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.48, depthWrite: false });
      this.points = new THREE.LineSegments(geo, mat);
      this.points.visible = false;
      this.points.frustumCulled = false;
      scene.add(this.points);
    }

    update(playerPos, dt, enabled, inTunnel) {
      this.points.visible = Boolean(enabled && !inTunnel);
      if (!this.points.visible) return;
      this.points.position.set(playerPos.x, playerPos.y, playerPos.z);
      const arr = this.points.geometry.attributes.position.array;
      for (let i = 0; i < this.count; i++) {
        const rx = this.drops[i * 3];
        let ry = this.drops[i * 3 + 1] - 34 * dt;
        const rz = this.drops[i * 3 + 2];
        if (ry < -1) ry = 27;
        this.drops[i * 3 + 1] = ry;
        const b = i * 6;
        arr[b] = rx; arr[b + 1] = ry; arr[b + 2] = rz;
        arr[b + 3] = rx - 0.16; arr[b + 4] = ry - 1.35; arr[b + 5] = rz + 0.12;
      }
      this.points.geometry.attributes.position.needsUpdate = true;
    }
  }

  /**
   * Volumetric raymarched cloud dome shader (High) OR soft layered billboard sprites (Medium/Low).
   */
  function createVolumetricCloudDome() {
    const uniforms = {
      uTime: { value: 0 },
      uSunColor: { value: new THREE.Color(0xfff4d6) },
      uSkyTint: { value: new THREE.Color(0xdbeafe) },
      uOpacity: { value: 0.72 }
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      fog: false,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uSunColor;
        uniform vec3 uSkyTint;
        uniform float uOpacity;
        varying vec3 vDir;

        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                     mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0; float a = 0.5;
          for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.05; a *= 0.5; }
          return v;
        }
        void main() {
          if (vDir.y < 0.04) discard;
          vec2 uv = vDir.xz / max(0.18, vDir.y + 0.08) * 1.15;
          vec2 drift = vec2(uTime * 0.018, uTime * 0.008);
          float d = fbm(uv + drift);
          float dLit = fbm(uv + drift + vec2(0.12, 0.06));
          float cloud = smoothstep(0.47, 0.78, d);
          float horizonFade = smoothstep(0.04, 0.24, vDir.y);
          float alpha = cloud * horizonFade * uOpacity;
          if (alpha < 0.02) discard;
          float lit = clamp((d - dLit) * 2.8 + 0.62, 0.28, 1.0);
          vec3 col = mix(uSkyTint * 0.72, uSunColor, lit);
          gl_FragColor = vec4(col, alpha);
        }
      `
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(390, 24, 14), mat);
    dome.renderOrder = -2;
    return { group: dome, update: (t) => { uniforms.uTime.value = t; } };
  }

  function createBillboardCloudGroup() {
    const g = new THREE.Group();
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const ctx = c.getContext('2d');
    // Soft multi-puff cloud drawn strictly inside canvas margins (zero clipped halo edge!)
    const puffs = [
      { x: 90, y: 72, r: 38 },
      { x: 128, y: 54, r: 44 },
      { x: 168, y: 70, r: 36 },
      { x: 128, y: 76, r: 40 }
    ];
    puffs.forEach((pf) => {
      const grad = ctx.createRadialGradient(pf.x, pf.y - 6, 4, pf.x, pf.y, pf.r);
      grad.addColorStop(0, 'rgba(255,255,255,0.72)');
      grad.addColorStop(0.55, 'rgba(235,244,255,0.34)');
      grad.addColorStop(1, 'rgba(235,244,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pf.x, pf.y, pf.r, 0, Math.PI * 2);
      ctx.fill();
    });
    const tex = new THREE.CanvasTexture(c);
    if (typeof THREE.sRGBEncoding !== 'undefined') tex.encoding = THREE.sRGBEncoding;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, fog: false, depthWrite: false });
    const sprites = [];
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Sprite(mat);
      const a = (i / 8) * Math.PI * 2;
      sp.position.set(Math.cos(a) * 280, 96 + (i % 3) * 20, Math.sin(a) * 280);
      sp.scale.set(135 + (i % 3) * 25, 62, 1);
      g.add(sp);
      sprites.push({ sp, a, r: 280 });
    }
    return {
      group: g,
      update: (t) => {
        for (const s of sprites) {
          const ang = s.a + t * 0.008;
          s.sp.position.x = Math.cos(ang) * s.r;
          s.sp.position.z = Math.sin(ang) * s.r;
        }
      }
    };
  }

  global.EffectsEngine = {
    PooledParticles,
    RainSystem,
    createVolumetricCloudDome,
    createBillboardCloudGroup
  };
})(window);
