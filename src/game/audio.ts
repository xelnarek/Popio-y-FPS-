export class EldritchAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private droneOsc3: OscillatorNode | null = null;
  private muted = false;
  private volume = 0.44;
  private started = false;

  public unlock() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      // Cathedral abyssal drone with subtle choir fifth overtone
      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = 0.08;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 220;

      this.droneOsc1 = this.ctx.createOscillator();
      this.droneOsc1.type = 'sawtooth';
      this.droneOsc1.frequency.value = 46; // low F#

      this.droneOsc2 = this.ctx.createOscillator();
      this.droneOsc2.type = 'triangle';
      this.droneOsc2.frequency.value = 69.2; // fifth

      this.droneOsc3 = this.ctx.createOscillator();
      this.droneOsc3.type = 'sine';
      this.droneOsc3.frequency.value = 138.6; // eerie choir octave-fifth

      const choirGain = this.ctx.createGain();
      choirGain.gain.value = 0.22;

      this.droneOsc1.connect(filter);
      this.droneOsc2.connect(filter);
      this.droneOsc3.connect(choirGain);
      choirGain.connect(filter);
      filter.connect(this.droneGain);
      this.droneGain.connect(this.masterGain);

      this.droneOsc1.start();
      this.droneOsc2.start();
      this.droneOsc3.start();
      this.started = true;
    } catch {
      // Audio unavailable in restricted sandbox
    }
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(mute ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setVolume(vol01: number) {
    const clamped = Math.max(0, Math.min(1, vol01));
    this.volume = clamped * 0.65;
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public getVolume(): number {
    return this.volume / 0.65;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public updateAmbience(madness: number, combatIntensity: number) {
    if (!this.ctx || !this.droneGain || !this.droneOsc2) return;
    const t = this.ctx.currentTime;
    const vol = 0.055 + madness * 0.075 + combatIntensity * 0.045;
    this.droneGain.gain.setTargetAtTime(vol, t, 0.25);
    // Slightly detune fifth toward tritone as madness rises
    const targetFreq = 69.2 - madness * 4.2;
    this.droneOsc2.frequency.setTargetAtTime(targetFreq, t, 0.35);
  }

  public playShoot(
    weapon: 'lanca' | 'garlacz' | 'gwiazda' | 'kadzielnica' | 'grimoire' | 'kusza' | 'berlo',
    isAlt = false,
  ) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;

    if (weapon === 'lanca') {
      this.playNoiseBurst(0.11, 2400 * jitter, isAlt ? 0.28 : 0.2);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime((isAlt ? 1120 : 940) * jitter, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + (isAlt ? 0.28 : 0.19));
      gain.gain.setValueAtTime(isAlt ? 0.26 : 0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (isAlt ? 0.3 : 0.21));
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.32);
    } else if (weapon === 'kusza') {
      // Crisp bone-bowstring snap + barbed twang
      this.playNoiseBurst(0.07, 2900 * jitter, 0.24);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime((isAlt ? 540 : 410) * jitter, t);
      osc.frequency.exponentialRampToValueAtTime(115, t + 0.12);
      g.gain.setValueAtTime(isAlt ? 0.24 : 0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.15);
    } else if (weapon === 'berlo') {
      // Crackling chain-arc discharge
      this.playNoiseBurst(0.14, 3400 * jitter, isAlt ? 0.3 : 0.22);
      [780, 1180].forEach((f, idx) => {
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(f * jitter, t);
        osc.frequency.exponentialRampToValueAtTime(220, t + (isAlt ? 0.26 : 0.16));
        g.gain.setValueAtTime(0.09 - idx * 0.02, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + (isAlt ? 0.28 : 0.17));
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(t);
        osc.stop(t + 0.29);
      });
    } else if (weapon === 'grimoire') {
      [440, 660].forEach((f, idx) => {
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f * jitter * (isAlt ? 1.25 : 1), t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.45, t + (isAlt ? 0.32 : 0.18));
        g.gain.setValueAtTime(0.11 - idx * 0.025, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + (isAlt ? 0.34 : 0.2));
        osc.connect(g);
        g.connect(this.masterGain!);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    } else if (weapon === 'gwiazda') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isAlt ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime((isAlt ? 620 : 520) * jitter, t);
      osc.frequency.exponentialRampToValueAtTime(isAlt ? 70 : 120, t + (isAlt ? 0.28 : 0.14));
      gain.gain.setValueAtTime(isAlt ? 0.28 : 0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (isAlt ? 0.32 : 0.15));
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + (isAlt ? 0.34 : 0.17));
    } else if (weapon === 'garlacz') {
      this.playNoiseBurst(0.18, 820 * jitter, 0.34);
      const sub = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(140 * jitter, t);
      sub.frequency.exponentialRampToValueAtTime(38, t + 0.18);
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      sub.connect(g);
      g.connect(this.masterGain);
      sub.start(t);
      sub.stop(t + 0.22);
    } else {
      this.playNoiseBurst(0.24, 1400 * jitter, 0.22);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220 * jitter, t);
      osc.frequency.exponentialRampToValueAtTime(90, t + 0.22);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.25);
    }
  }

  public playHit(crit: boolean, kill: boolean) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = crit ? 'square' : 'triangle';
    const base = crit ? 680 : kill ? 260 : 380;
    osc.frequency.setValueAtTime(base * (0.94 + Math.random() * 0.12), t);
    osc.frequency.exponentialRampToValueAtTime(kill ? 75 : base * 0.55, t + (kill ? 0.18 : 0.08));
    g.gain.setValueAtTime(crit ? 0.18 : 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (kill ? 0.2 : 0.09));
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + (kill ? 0.21 : 0.1));
  }

  public playBellToll() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    // Deep gothic bronze bell with inharmonic partials
    const freqs = [110, 220, 261.6, 331, 466, 612];
    const amps = [0.35, 0.22, 0.18, 0.12, 0.09, 0.06];
    const decays = [2.6, 2.1, 1.8, 1.4, 1.0, 0.7];

    for (let i = 0; i < freqs.length; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freqs[i], t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(amps[i], t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + decays[i]);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + decays[i] + 0.05);
    }
  }

  public playUlt() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    this.playNoiseBurst(0.55, 640, 0.36);
    this.playBellToll();
  }

  public playSealBreak() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    [330, 440, 587].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(f * 1.35, t + 0.45);
      g.gain.setValueAtTime(0.14, t + idx * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t + idx * 0.04);
      osc.stop(t + 0.6);
    });
  }

  public playDodge() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    this.playNoiseBurst(0.14, 980, 0.16);
  }

  public playPlayerHurt() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.22);
    g.gain.setValueAtTime(0.26, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  public playTelegraph(kind: 'charge' | 'chant' | 'boss') {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = kind === 'chant' ? 'sine' : 'sawtooth';
    if (kind === 'chant') {
      osc.frequency.setValueAtTime(290, t);
      osc.frequency.linearRampToValueAtTime(415, t + 0.35);
    } else if (kind === 'charge') {
      osc.frequency.setValueAtTime(95, t);
      osc.frequency.linearRampToValueAtTime(145, t + 0.28);
    } else {
      osc.frequency.setValueAtTime(68, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.5);
    }
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (kind === 'boss' ? 0.55 : 0.35));
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.58);
  }

  public playResolveTest(virtue: boolean) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const notes = virtue ? [220, 277.2, 330, 440] : [185, 196, 261.6];
    notes.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = virtue ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(f, t + idx * 0.06);
      g.gain.setValueAtTime(0.001, t + idx * 0.06);
      g.gain.linearRampToValueAtTime(0.14, t + idx * 0.06 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t + idx * 0.06);
      osc.stop(t + 1.25);
    });
  }

  public playPickup() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(840, t + 0.14);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  public playShieldBlock(shatter = false) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(shatter ? 920 : 620, t);
    osc.frequency.exponentialRampToValueAtTime(shatter ? 140 : 280, t + (shatter ? 0.24 : 0.1));
    g.gain.setValueAtTime(shatter ? 0.24 : 0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (shatter ? 0.28 : 0.12));
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + (shatter ? 0.3 : 0.14));
    if (shatter) this.playNoiseBurst(0.22, 1650, 0.28);
  }

  public playVortex() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(88, t);
    osc.frequency.exponentialRampToValueAtTime(195, t + 0.45);
    osc.frequency.exponentialRampToValueAtTime(52, t + 1.1);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.15);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 1.2);
  }

  public playCenserShatter() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    this.playNoiseBurst(0.19, 2100, 0.22);
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.18);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  public playJump() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    this.playNoiseBurst(0.09, 520, 0.08);
  }

  public playBossHorn() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    [55, 82.4, 110].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const filter = this.ctx!.createBiquadFilter();
      const g = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.linearRampToValueAtTime(freq * 0.94, t + 1.8);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(180, t);
      filter.frequency.exponentialRampToValueAtTime(420, t + 0.65);
      filter.frequency.exponentialRampToValueAtTime(140, t + 1.8);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.13 - i * 0.025, t + 0.28);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.9);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 2.0);
    });
  }

  public playCutsceneSwell() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    this.playBellToll();
    this.playBossHorn();
  }

  public playDzwonnikPulse() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    [293, 415, 622].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.12 - idx * 0.02, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.76);
    });
  }

  public playRiposte() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    [880, 1320].forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(f * 1.12, t + 0.22);
      g.gain.setValueAtTime(0.22 - idx * 0.06, t + idx * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t + idx * 0.04);
      osc.stop(t + 0.38);
    });
  }

  public playSpecial() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    this.playNoiseBurst(0.22, 1100, 0.26);
    const sub = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(290, t);
    sub.frequency.exponentialRampToValueAtTime(62, t + 0.36);
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    sub.connect(g);
    g.connect(this.masterGain);
    sub.start(t);
    sub.stop(t + 0.42);
  }

  private playNoiseBurst(duration: number, filterFreq: number, volume: number) {
    if (!this.ctx || !this.masterGain) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.value = volume;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start();
  }

  public dispose() {
    try {
      this.droneOsc1?.stop();
      this.droneOsc2?.stop();
      this.droneOsc3?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.started = false;
  }
}
