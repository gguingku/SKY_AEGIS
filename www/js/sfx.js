// ============================================================================
// SKY AEGIS v0.4.0 — Web Audio 합성 타격음 엔진 (7종 전투음 완전 구분 · 용량 0KB)
// 발칸 · 빙결 빔 · 연쇄 번개 · 생체 드론 · 원소 폭발 · 태양광 각성 · 보스 레이저 · 대폭발
// ============================================================================

class SfxEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastShot = 0;
    this.lastHit = 0;
    this.lastChain = 0;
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

  tone(freq, endFreq, dur, type = 'triangle', vol = 0.12, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, freq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + dur);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  noise(dur, vol = 0.14, hpFreq = 400, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const sr = ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * dur));
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = hpFreq;
    const gain = ctx.createGain();
    const now = ctx.currentTime + delay;
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  // 1) 상시 발칸 + 지형별 무기 발사음 구분
  shot(element = 'water') {
    const now = performance.now();
    if (now - this.lastShot < 68) return;
    this.lastShot = now;
    // 경쾌한 플라즈마 발칸 타격음
    this.tone(760, 290, 0.045, 'square', 0.032);
    if (element === 'water') {
      // 빙결 헬릭스 빔: 맑은 고음 결정 공명
      this.tone(1180, 620, 0.075, 'sine', 0.052);
    } else if (element === 'electric') {
      // 프랙탈 연쇄 번개: 날카로운 고압 스파크
      this.tone(1480, 420, 0.055, 'sawtooth', 0.045);
    } else {
      // 에메랄드 유도 드론: 부드러운 펄스 사출음
      this.tone(540, 880, 0.07, 'triangle', 0.05);
    }
  }

  // 2) 연쇄 번개 아크 크랙클
  chainLightning() {
    const now = performance.now();
    if (now - this.lastChain < 95) return;
    this.lastChain = now;
    this.noise(0.06, 0.08, 1800);
    this.tone(1750, 520, 0.07, 'sawtooth', 0.05);
  }

  // 3) 피격 타격음
  hit(crit = false) {
    const now = performance.now();
    if (now - this.lastHit < 40) return;
    this.lastHit = now;
    if (crit) {
      this.tone(420, 140, 0.065, 'sawtooth', 0.07);
      this.tone(980, 1420, 0.05, 'triangle', 0.05);
    } else {
      this.tone(240, 110, 0.038, 'square', 0.036);
    }
  }

  // 4) 일반 폭발 & 대폭발 (모함 부위 파괴 / 보스 격파)
  explode(big = false) {
    if (big) {
      this.noise(0.45, 0.22, 140);
      this.tone(135, 28, 0.48, 'sawtooth', 0.20);
      this.tone(85, 24, 0.42, 'triangle', 0.16, 0.07);
    } else {
      this.noise(0.16, 0.11, 320);
      this.tone(210, 42, 0.17, 'sawtooth', 0.10);
    }
  }

  // 5) 부위 파괴 전용 금속 파열음
  partBreak() {
    this.noise(0.32, 0.20, 500);
    this.tone(520, 68, 0.34, 'sawtooth', 0.17);
    this.tone(1120, 320, 0.22, 'square', 0.09, 0.04);
  }

  // 6) 원소 교차 폭발
  reaction() {
    this.noise(0.26, 0.16, 700);
    this.tone(480, 1380, 0.20, 'sine', 0.13);
    this.tone(920, 180, 0.28, 'sawtooth', 0.12, 0.06);
  }

  // 7) 3-노드 화염 태양광 기둥 오버드라이브 각성
  solarOverdrive() {
    this.noise(0.55, 0.18, 220);
    this.tone(240, 960, 0.38, 'sawtooth', 0.15);
    this.tone(520, 1560, 0.50, 'sine', 0.14, 0.10);
    this.tone(160, 48, 0.52, 'triangle', 0.16, 0.05);
  }

  // 8) 보스 궤도 레이저 발사음
  bossLaser() {
    this.noise(0.35, 0.14, 900);
    this.tone(880, 190, 0.38, 'sawtooth', 0.14);
    this.tone(1320, 420, 0.32, 'sine', 0.09, 0.03);
  }

  // 9) 애프터버너 워프 가속음
  warp() {
    this.noise(0.60, 0.15, 600);
    this.tone(180, 1120, 0.55, 'sawtooth', 0.12);
    this.tone(360, 1480, 0.55, 'sine', 0.09, 0.06);
  }

  warning() {
    this.tone(760, 460, 0.22, 'sawtooth', 0.12);
    this.tone(760, 460, 0.22, 'sawtooth', 0.12, 0.26);
  }

  pickup() {
    this.tone(640, 1260, 0.13, 'sine', 0.095);
    this.tone(960, 1540, 0.10, 'triangle', 0.07, 0.06);
  }

  damage() {
    this.noise(0.18, 0.16, 260);
    this.tone(185, 52, 0.24, 'sawtooth', 0.17);
  }
}

export const sfx = new SfxEngine();
