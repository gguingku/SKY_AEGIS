// ============================================================================
// SKY AEGIS — Web Audio API 프로시저럴 효과음 엔진 (용량 0KB · 고타격감)
// ============================================================================

class SfxEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastShot = 0;
  }

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = !!on;
  }

  tone(freq, endFreq, dur, type = 'triangle', vol = 0.12) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  shot(element = 'water') {
    const now = performance.now();
    if (now - this.lastShot < 70) return;
    this.lastShot = now;
    if (element === 'water') this.tone(920, 380, 0.06, 'sine', 0.06);
    else if (element === 'electric') this.tone(1280, 520, 0.055, 'sawtooth', 0.045);
    else this.tone(660, 440, 0.065, 'triangle', 0.055);
  }

  hit() { this.tone(240, 110, 0.04, 'square', 0.04); }
  explode(big = false) {
    this.tone(big ? 140 : 210, 34, big ? 0.42 : 0.18, 'sawtooth', big ? 0.18 : 0.10);
    if (big) setTimeout(() => this.tone(95, 28, 0.35, 'triangle', 0.14), 80);
  }
  reaction() {
    this.tone(520, 1240, 0.18, 'sine', 0.12);
    setTimeout(() => this.tone(880, 220, 0.25, 'sawtooth', 0.11), 60);
  }
  solarOverdrive() {
    this.tone(330, 990, 0.35, 'sawtooth', 0.14);
    setTimeout(() => this.tone(660, 1320, 0.45, 'sine', 0.14), 120);
  }
  warning() {
    this.tone(720, 480, 0.22, 'sawtooth', 0.12);
    setTimeout(() => this.tone(720, 480, 0.22, 'sawtooth', 0.12), 280);
  }
  pickup() {
    this.tone(620, 1180, 0.12, 'sine', 0.09);
  }
  damage() {
    this.tone(180, 60, 0.22, 'sawtooth', 0.16);
  }
}

export const sfx = new SfxEngine();
