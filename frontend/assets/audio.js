/**
 * SPEED RUSH 3D — Dynamic Studio Web Audio Engine
 * Features: 5 independent mixer buses (Master, Engine, Music, Environment, SFX),
 * real ConvolverNode Tunnel Reverb Echo, gear-shift pops, wind rush, Doppler pass-by,
 * light/heavy/metal/glass/barrier crashes, birds, temple bells, waterfall & wind ambience,
 * and guaranteed instant hard Mute!
 */
(function (global) {
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.sfxEnabled = true;
      this.musicEnabled = true;
      this.volumes = { master: 0.78, engine: 0.85, music: 0.55, env: 0.65, sfx: 0.9 };
      this.initialized = false;
      this.engineProfile = 'supercar';
      this.inTunnel = false;
      this.lastGear = 0;

      this.masterGain = null;
      this.engineBus = null;
      this.musicBus = null;
      this.envBus = null;
      this.sfxBus = null;

      this.reverbDry = null;
      this.reverbWet = null;
      this.engineOsc1 = null;
      this.engineOsc2 = null;
      this.engineOsc3 = null;
      this.engineFilter = null;
      this.engineGain = null;

      this.brakeGain = null;
      this.windGain = null;
      this.envWindGain = null;

      this.musicTimer = null;
      this.bellTimer = null;
      this.birdTimer = null;
      this.musicStep = 0;
      this.isRacing = false;
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended' && !this.isAllMuted()) {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.engineBus = this.ctx.createGain();
      this.musicBus = this.ctx.createGain();
      this.envBus = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();

      // Real Tunnel Reverb ConvolverNode (procedural rock/concrete impulse response!)
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this._createTunnelImpulse(1.85, 2.4);
      this.reverbDry = this.ctx.createGain();
      this.reverbWet = this.ctx.createGain();
      this.reverbDry.gain.value = 1.0;
      this.reverbWet.gain.value = 0.0;

      this.engineBus.connect(this.reverbDry);
      this.engineBus.connect(this.reverbNode);
      this.reverbNode.connect(this.reverbWet);
      this.reverbDry.connect(this.masterGain);
      this.reverbWet.connect(this.masterGain);

      this.musicBus.connect(this.masterGain);
      this.envBus.connect(this.masterGain);
      this.sfxBus.connect(this.masterGain);
      this.masterGain.connect(this.compressor = this.ctx.createDynamicsCompressor());
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 24;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.008;
      this.compressor.release.value = 0.18;
      this.compressor.connect(this.ctx.destination);

      this._setupEngine();
      this._setupNoiseLayers();
      this.initialized = true;
      this.syncBusGains();
    }

    _createTunnelImpulse(seconds, decay) {
      const len = Math.floor(this.ctx.sampleRate * seconds);
      const buf = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const ch = buf.getChannelData(c);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const white = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
          lp += (white - lp) * 0.18; // warm lowpass cavern tail (no metallic fizz!)
          ch[i] = lp * 1.65;
        }
      }
      return buf;
    }

    _setupEngine() {
      const ctx = this.ctx;
      this.engineOsc1 = ctx.createOscillator();
      this.engineOsc2 = ctx.createOscillator();
      this.engineOsc3 = ctx.createOscillator();
      this.engineFilter = ctx.createBiquadFilter();
      this.engineFilter2 = ctx.createBiquadFilter();
      this.engineGain = ctx.createGain();

      this.engineOsc1.type = 'sawtooth';
      this.engineOsc2.type = 'triangle';
      this.engineOsc3.type = 'sine';
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 280;
      this.engineFilter.Q.value = 1.6;
      this.engineFilter2.type = 'lowpass';
      this.engineFilter2.frequency.value = 980;
      this.engineFilter2.Q.value = 0.8;
      this.engineGain.gain.value = 0;

      this.engineOsc1.connect(this.engineFilter);
      this.engineOsc2.connect(this.engineFilter);
      this.engineOsc3.connect(this.engineFilter);
      this.engineFilter.connect(this.engineFilter2);
      this.engineFilter2.connect(this.engineGain);
      this.engineGain.connect(this.engineBus);

      this.engineOsc1.start();
      this.engineOsc2.start();
      this.engineOsc3.start();
    }

    _setupNoiseLayers() {
      const ctx = this.ctx;
      const bufLen = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      // Warm pink-filtered noise (-3dB/oct) for natural wind & smooth air rush!
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.08) * 1.4));
      }

      // Brake & drift tire screech
      const tireSrc = ctx.createBufferSource();
      tireSrc.buffer = noiseBuf;
      tireSrc.loop = true;
      const tireFilter = ctx.createBiquadFilter();
      tireFilter.type = 'bandpass';
      tireFilter.frequency.value = 1520;
      tireFilter.Q.value = 7.5;
      this.brakeGain = ctx.createGain();
      this.brakeGain.gain.value = 0;
      tireSrc.connect(tireFilter);
      tireFilter.connect(this.brakeGain);
      this.brakeGain.connect(this.sfxBus);
      tireSrc.start();

      // Speed-based road & wind rush noise
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 520;
      this.windGain = ctx.createGain();
      this.windGain.gain.value = 0;
      windSrc.connect(windFilter);
      windFilter.connect(this.windGain);
      this.windGain.connect(this.envBus);
      windSrc.start();

      // Soft mountain breeze / distant waterfall ambience
      const envSrc = ctx.createBufferSource();
      envSrc.buffer = noiseBuf;
      envSrc.loop = true;
      const envFilter = ctx.createBiquadFilter();
      envFilter.type = 'bandpass';
      envFilter.frequency.value = 340;
      envFilter.Q.value = 0.8;
      this.envWindGain = ctx.createGain();
      this.envWindGain.gain.value = 0;
      envSrc.connect(envFilter);
      envFilter.connect(this.envWindGain);
      this.envWindGain.connect(this.envBus);
      envSrc.start();
    }

    isAllMuted() {
      return this.muted || (!this.sfxEnabled && !this.musicEnabled);
    }

    syncBusGains() {
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const active = !this.muted;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(active ? this.volumes.master : 0, now);
      this.engineBus.gain.setValueAtTime(this.sfxEnabled && active ? this.volumes.engine : 0, now);
      this.sfxBus.gain.setValueAtTime(this.sfxEnabled && active ? this.volumes.sfx : 0, now);
      this.envBus.gain.setValueAtTime(this.sfxEnabled && active ? this.volumes.env : 0, now);
      this.musicBus.gain.setValueAtTime(this.musicEnabled && active ? this.volumes.music : 0, now);
    }

    setVolume(channel, val) {
      if (!(channel in this.volumes)) return;
      this.volumes[channel] = Math.max(0, Math.min(1, Number(val)));
      this.syncBusGains();
    }

    setTunnelMode(active) {
      if (this.inTunnel === Boolean(active)) return;
      this.inTunnel = Boolean(active);
      if (!this.ctx || !this.reverbWet) return;
      const now = this.ctx.currentTime;
      this.reverbWet.gain.setTargetAtTime(this.inTunnel ? 0.65 : 0.0, now, 0.25);
      this.reverbDry.gain.setTargetAtTime(this.inTunnel ? 0.72 : 1.0, now, 0.25);
    }

    setEngineProfile(profile = 'supercar') {
      this.engineProfile = profile;
      if (!this.initialized || !this.engineOsc1) return;
      if (profile === 'formula') {
        this.engineOsc1.type = 'sawtooth';
        this.engineOsc2.type = 'triangle';
        this.engineOsc3.type = 'sine';
        this.engineFilter.Q.value = 2.4;
      } else if (profile === 'electric') {
        this.engineOsc1.type = 'sine';
        this.engineOsc2.type = 'triangle';
        this.engineOsc3.type = 'sine';
        this.engineFilter.Q.value = 1.2;
      } else if (profile === 'muscle') {
        this.engineOsc1.type = 'sawtooth';
        this.engineOsc2.type = 'triangle';
        this.engineOsc3.type = 'sine';
        this.engineFilter.Q.value = 1.6;
      } else {
        this.engineOsc1.type = 'sawtooth';
        this.engineOsc2.type = 'triangle';
        this.engineOsc3.type = 'sine';
        this.engineFilter.Q.value = 1.8;
      }
    }

    setSfxEnabled(enabled) {
      this.sfxEnabled = Boolean(enabled);
      this.muted = !this.sfxEnabled && !this.musicEnabled;
      if (this.initialized) {
        this.syncBusGains();
        if (!this.sfxEnabled) {
          this.stopEngine(true);
          this.setBraking(false, 0, true);
          this._stopAmbience();
        } else if (this.isRacing) this._startAmbience();
        this._checkSuspend();
      }
    }

    setMusicEnabled(enabled) {
      this.musicEnabled = Boolean(enabled);
      this.muted = !this.sfxEnabled && !this.musicEnabled;
      if (this.initialized) {
        this.syncBusGains();
        if (this.musicEnabled && this.isRacing) this.startMusic();
        else this.stopMusic();
        this._checkSuspend();
      }
    }

    setAllMuted(muted) {
      this.muted = Boolean(muted);
      this.sfxEnabled = !this.muted;
      this.musicEnabled = !this.muted;
      if (this.initialized) {
        this.syncBusGains();
        if (this.muted) {
          this.stopEngine(true);
          this.setBraking(false, 0, true);
          this.stopMusic();
          this._stopAmbience();
        } else if (this.isRacing) {
          this.startMusic();
          this._startAmbience();
        }
        this._checkSuspend();
      }
    }

    _checkSuspend() {
      if (!this.ctx) return;
      if (this.isAllMuted() && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      } else if (!this.isAllMuted() && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    updateEngine(speedRatio, isAccelerating, isNitro = false, gearNum = 1) {
      if (!this.initialized || !this.engineGain) return;
      if (!this.sfxEnabled || this.muted || !this.isRacing || speedRatio <= 0.01) {
        this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
        this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
        this.envWindGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
        return;
      }

      if (gearNum > this.lastGear && this.lastGear > 0 && speedRatio > 0.18) {
        this.playGearShift();
      }
      this.lastGear = gearNum;

      const now = this.ctx.currentTime;
      const p = this.engineProfile;
      let f1 = 56 + speedRatio * 170;
      let f2 = f1 * 2.0;
      let f3 = f1 * 0.5;
      let cutoff = 280 + speedRatio * 1050;
      let vol = 0.055 + speedRatio * 0.085;

      if (p === 'formula') {
        f1 = 165 + speedRatio * 440 + (isNitro ? 75 : 0);
        f2 = f1 * 1.5;
        f3 = f1 * 2.98;
        cutoff = 680 + speedRatio * 2400;
      } else if (p === 'electric') {
        f1 = 180 + speedRatio * 560 + (isNitro ? 90 : 0);
        f2 = f1 * 1.25;
        f3 = f1 * 2.0;
      } else if (p === 'muscle') {
        f1 = 38 + speedRatio * 110 + (isNitro ? 26 : 0);
        f2 = f1 * 1.98;
        cutoff = 200 + speedRatio * 720;
      } else {
        f1 = 68 + speedRatio * 225 + (isNitro ? 42 : 0);
        f2 = f1 * 1.5;
        f3 = f1 * 2.5;
      }

      if (isAccelerating) f1 *= 1.05;
      this.engineOsc1.frequency.setTargetAtTime(f1, now, 0.055);
      this.engineOsc2.frequency.setTargetAtTime(f2, now, 0.055);
      this.engineOsc3.frequency.setTargetAtTime(f3, now, 0.055);
      this.engineFilter.frequency.setTargetAtTime(cutoff + (isNitro ? 520 : 0), now, 0.08);
      if (this.engineFilter2) this.engineFilter2.frequency.setTargetAtTime(920 + speedRatio * 1200 + (isNitro ? 450 : 0), now, 0.08);
      this.engineGain.gain.setTargetAtTime(vol * 0.82 + (isNitro ? 0.03 : 0), now, 0.06);
      this.windGain.gain.setTargetAtTime(speedRatio * 0.038, now, 0.08);
      this.envWindGain.gain.setTargetAtTime(this.inTunnel ? 0.008 : 0.02, now, 0.2);
    }

    playGearShift() {
      if (!this.sfxEnabled || this.muted || !this.initialized) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.08);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(g);
      g.connect(this.engineBus);
      osc.start(now);
      osc.stop(now + 0.1);
    }

    playDopplerPass() {
      if (!this.sfxEnabled || this.muted || !this.initialized) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.34);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.06, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.38);
    }

    stopEngine(hard = false) {
      if (!this.initialized || !this.engineGain) return;
      const now = this.ctx.currentTime;
      this.engineGain.gain.cancelScheduledValues(now);
      if (hard) {
        this.engineGain.gain.setValueAtTime(0, now);
        if (this.windGain) this.windGain.gain.setValueAtTime(0, now);
        if (this.envWindGain) this.envWindGain.gain.setValueAtTime(0, now);
      } else {
        this.engineGain.gain.setTargetAtTime(0, now, 0.03);
      }
    }

    setBraking(active, speedRatio = 0.5, hard = false) {
      if (!this.initialized || !this.brakeGain) return;
      const now = this.ctx.currentTime;
      this.brakeGain.gain.cancelScheduledValues(now);
      if (hard || !active || !this.sfxEnabled || this.muted || !this.isRacing || speedRatio <= 0.12) {
        this.brakeGain.gain.setValueAtTime(0, now);
        return;
      }
      this.brakeGain.gain.setTargetAtTime(0.065 * speedRatio, now, 0.04);
    }

    playCrash(type = 'heavy') {
      if (!this.sfxEnabled || this.muted) return;
      this.init();
      if (!this.initialized || !this.sfxEnabled) return;
      const now = this.ctx.currentTime;
      const isHeavy = type === 'heavy' || type === true;
      const isBarrier = type === 'barrier';

      // Metallic thud / body crunch
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = isBarrier ? 'square' : 'sawtooth';
      osc.frequency.setValueAtTime(isHeavy ? 140 : isBarrier ? 190 : 105, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + (isHeavy ? 0.45 : 0.22));
      og.gain.setValueAtTime(isHeavy ? 0.35 : 0.2, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + (isHeavy ? 0.5 : 0.24));
      osc.connect(og);
      og.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.52);

      // Shattering glass high-freq sparkle on heavy/car impact
      if (isHeavy) {
        const gOsc = this.ctx.createOscillator();
        const gg = this.ctx.createGain();
        gOsc.type = 'triangle';
        gOsc.frequency.setValueAtTime(3400, now + 0.04);
        gOsc.frequency.exponentialRampToValueAtTime(1200, now + 0.22);
        gg.gain.setValueAtTime(0.08, now + 0.04);
        gg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        gOsc.connect(gg);
        gg.connect(this.sfxBus);
        gOsc.start(now + 0.04);
        gOsc.stop(now + 0.26);
      }

      // Noise crunch
      const dur = isHeavy ? 0.48 : 0.22;
      const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * (isHeavy ? 0.14 : 0.06)));
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(isHeavy ? 0.35 : 0.18, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(ng);
      ng.connect(this.sfxBus);
      src.start(now);
    }

    playTempleBell() {
      if (!this.sfxEnabled || this.muted || !this.isRacing || !this.initialized) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(528, now);
      g.gain.setValueAtTime(0.025, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 1.4);
      osc.connect(g);
      g.connect(this.envBus);
      osc.start(now);
      osc.stop(now + 1.45);
    }

    playBirdChirp() {
      if (!this.sfxEnabled || this.muted || !this.isRacing || !this.initialized) return;
      const now = this.ctx.currentTime;
      const base = 2200 + Math.random() * 900;
      for (let i = 0; i < 2; i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base, now + i * 0.11);
        osc.frequency.exponentialRampToValueAtTime(base * 1.38, now + i * 0.11 + 0.07);
        g.gain.setValueAtTime(0.02, now + i * 0.11);
        g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.11 + 0.085);
        osc.connect(g);
        g.connect(this.envBus);
        osc.start(now + i * 0.11);
        osc.stop(now + i * 0.11 + 0.09);
      }
    }

    playClick() {
      if (!this.sfxEnabled || this.muted) return;
      this.init();
      if (!this.initialized) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.06);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.08);
    }

    playCoin() {
      if (!this.sfxEnabled || this.muted) return;
      this.init();
      if (!this.initialized) return;
      const now = this.ctx.currentTime;
      [987.77, 1318.51].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.06);
        g.gain.setValueAtTime(0.14, now + i * 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.18);
        osc.connect(g);
        g.connect(this.sfxBus);
        osc.start(now + i * 0.06);
        osc.stop(now + i * 0.06 + 0.19);
      });
    }

    playNitro() {
      if (!this.sfxEnabled || this.muted) return;
      this.init();
      if (!this.initialized) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(580, now + 0.25);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + 0.32);
    }

    playVictory() {
      if (!this.sfxEnabled || this.muted) return;
      this.init();
      if (!this.initialized) return;
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        g.gain.setValueAtTime(0.15, now + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.32);
        osc.connect(g);
        g.connect(this.sfxBus);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.34);
      });
    }

    playCountdown(isGo = false) {
      if (!this.sfxEnabled || this.muted) return;
      this.init();
      if (!this.initialized) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = isGo ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
      if (isGo) osc.frequency.exponentialRampToValueAtTime(1320, now + 0.25);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.35 : 0.18));
      osc.connect(g);
      g.connect(this.sfxBus);
      osc.start(now);
      osc.stop(now + (isGo ? 0.36 : 0.2));
    }

    _startAmbience() {
      if (!this.bellTimer) this.bellTimer = setInterval(() => this.playTempleBell(), 10500);
      if (!this.birdTimer) this.birdTimer = setInterval(() => { if (!this.inTunnel) this.playBirdChirp(); }, 4800);
    }

    _stopAmbience() {
      if (this.bellTimer) { clearInterval(this.bellTimer); this.bellTimer = null; }
      if (this.birdTimer) { clearInterval(this.birdTimer); this.birdTimer = null; }
    }

    startRaceAudio(profile = 'supercar') {
      this.lastGear = 0;
      this.inTunnel = false;
      if (this.isAllMuted()) { this.isRacing = true; return; }
      this.init();
      this.syncBusGains();
      this.setEngineProfile(profile);
      this.isRacing = true;
      if (this.musicEnabled) this.startMusic();
      if (this.sfxEnabled) this._startAmbience();
    }

    stopRaceAudio() {
      this.isRacing = false;
      this.setTunnelMode(false);
      this.stopEngine(true);
      this.setBraking(false, 0, true);
      this.stopMusic();
      this._stopAmbience();
    }

    startMusic() {
      if (!this.initialized || !this.musicEnabled || this.muted || this.musicTimer) return;
      const bassNotes = [55, 55, 65.41, 65.41, 73.42, 73.42, 65.41, 49.0];
      const arpNotes = [220, 261.63, 329.63, 392.0, 293.66, 349.23, 329.63, 261.63];
      this.musicTimer = setInterval(() => {
        if (!this.musicEnabled || this.muted || !this.isRacing || !this.ctx) return;
        const now = this.ctx.currentTime;
        const step = this.musicStep % 8;

        // Clean warm filtered synth bass pulse
        const bassOsc = this.ctx.createOscillator();
        const bassLP = this.ctx.createBiquadFilter();
        const bassGain = this.ctx.createGain();
        bassOsc.type = 'triangle';
        bassOsc.frequency.setValueAtTime(bassNotes[step], now);
        bassLP.type = 'lowpass';
        bassLP.frequency.setValueAtTime(280, now);
        bassGain.gain.setValueAtTime(0.001, now);
        bassGain.gain.linearRampToValueAtTime(0.09, now + 0.015);
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        bassOsc.connect(bassLP); bassLP.connect(bassGain); bassGain.connect(this.musicBus);
        bassOsc.start(now); bassOsc.stop(now + 0.17);

        // Soft punchy four-on-the-floor kick every 2 steps
        if (this.musicStep % 2 === 0) {
          const kick = this.ctx.createOscillator();
          const kGain = this.ctx.createGain();
          kick.type = 'sine';
          kick.frequency.setValueAtTime(118, now);
          kick.frequency.exponentialRampToValueAtTime(42, now + 0.09);
          kGain.gain.setValueAtTime(0.11, now);
          kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
          kick.connect(kGain); kGain.connect(this.musicBus);
          kick.start(now); kick.stop(now + 0.12);
        }

        // Warm mellow arpeggio chord shimmer
        if (this.musicStep % 2 === 0) {
          const leadOsc = this.ctx.createOscillator();
          const leadLP = this.ctx.createBiquadFilter();
          const leadGain = this.ctx.createGain();
          leadOsc.type = 'sine';
          leadOsc.frequency.setValueAtTime(arpNotes[(this.musicStep / 2) % arpNotes.length], now);
          leadLP.type = 'lowpass';
          leadLP.frequency.setValueAtTime(1400, now);
          leadGain.gain.setValueAtTime(0.001, now);
          leadGain.gain.linearRampToValueAtTime(0.032, now + 0.02);
          leadGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          leadOsc.connect(leadLP); leadLP.connect(leadGain); leadGain.connect(this.musicBus);
          leadOsc.start(now); leadOsc.stop(now + 0.3);
        }
        this.musicStep++;
      }, 165);
    }

    stopMusic() {
      if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
    }
  }

  global.SoundEngine = new SoundEngine();
})(window);
