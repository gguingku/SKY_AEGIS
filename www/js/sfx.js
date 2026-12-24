// ============================================================================
// SKY AEGIS v0.5.0 — 시네마틱 3단 레이어 실사 사운드 엔진 (전자음 제거 · 묵직한 타격/폭발)
// Layer 1: 서브베이스 펀치 (38~95Hz 저음 충격파)
// Layer 2: 다층 필터 화약/폭풍 노이즈 (브라운/화이트 노이즈 로우패스·밴드패스 스윕)
// Layer 3: 금속 파열·방어막 튕김(clang)·정화 화음(purify) 리버브 공명
// ============================================================================

class SfxEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.noiseBuf = null;
    this.brownBuf = null;
    this.lastShot = 0;
    this.lastHit = 0;
    this.lastChain = 0;
    this.lastClang = 0;
  }

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (!this.ctx) return null;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});

    // 사전 생성 화이트/브라운 노이즈 버퍼 (실제 화약·폭발 질감)
    if (!this.noiseBuf) {
      const sr = this.ctx.sampleRate;
      const len = sr * 1.4;
      this.noiseBuf = this.ctx.createBuffer(1, len, sr);
      this.brownBuf = this.ctx.createBuffer(1, len, sr);
      const wn = this.noiseBuf.getChannelData(0);
      const bn = this.brownBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const r = Math.random() * 2 - 1;
        wn[i] = r;
        last = (last + 0.04 * r) / 1.04;
        bn[i] = Math.max(-1, Math.min(1, last * 3.8));
      }
    }
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = !!on;
  }

  // 저음 서브베이스 펀치 (실제 포격·폭발의 묵직한 가슴 울림)
  subPunch(startHz, endHz, dur, vol = 0.28, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(Math.max(24, startHz), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(22, endHz), now + dur);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  // 필터링된 화약·충격파·금속 파편 노이즈 버스트
  blastNoise(dur, vol = 0.24, filterType = 'lowpass', startFreq = 1200, endFreq = 180, brown = true, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = brown ? this.brownBuf : this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    filter.Q.value = filterType === 'bandpass' ? 2.4 : 0.9;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.25, dur + 0.05);
  }

  // 금속성 배음 공명 (방어막 튕김·부위 파열·정화 종소리)
  metalTone(freqs, dur, vol = 0.12, type = 'triangle', delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, f * 0.88), now + dur);
      const v = vol / (idx + 1);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(v, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    });
  }

  // 1) 묵직한 기관포/발칸 사격음 (기계음 제거 -> 저음 쿵 + 짧은 화약 탄성)
  shot(element = 'water') {
    const now = performance.now();
    if (now - this.lastShot < 72) return;
    this.lastShot = now;
    // 묵직한 20mm 발칸 저음 킥 + 짧은 화약 파열
    this.subPunch(135, 48, 0.055, 0.12);
    this.blastNoise(0.048, 0.075, 'bandpass', 1450, 420, false);

    if (element === 'water') {
      // 빙결 헬릭스: 차갑고 묵직한 저온 압력 분사
      this.blastNoise(0.07, 0.05, 'bandpass', 2400, 900, false);
    } else if (element === 'electric') {
      // 프랙탈 전기: 고압 방전 지직거림
      this.blastNoise(0.055, 0.065, 'highpass', 2200, 1100, false);
    } else {
      // 생체 드론: 부드러운 공압 사출음
      this.subPunch(190, 92, 0.065, 0.08);
    }
  }

  // 2) 고압 연쇄 번개 크랙클 (천둥 + 스파크)
  chainLightning() {
    const now = performance.now();
    if (now - this.lastChain < 110) return;
    this.lastChain = now;
    this.blastNoise(0.11, 0.12, 'highpass', 2800, 750, false);
    this.subPunch(110, 38, 0.12, 0.14);
  }

  // 3) 적 장갑 피격음 (묵직한 철판 타격)
  hit(crit = false) {
    const now = performance.now();
    if (now - this.lastHit < 48) return;
    this.lastHit = now;
    if (crit) {
      this.subPunch(160, 52, 0.085, 0.18);
      this.blastNoise(0.075, 0.12, 'bandpass', 1900, 500, false);
    } else {
      this.subPunch(115, 58, 0.04, 0.08);
    }
  }

  // 4) 방어막/장갑 튕김음 (부위가 살아있을 때 본체를 치면 나는 금속 팅! 소리)
  deflect() {
    const now = performance.now();
    if (now - this.lastClang < 120) return;
    this.lastClang = now;
    this.metalTone([820, 1340, 2110], 0.11, 0.075, 'triangle');
  }

  // 5) 3단 레이어 실사 폭발음 (임팩트 저음 쾅 -> 0.08초 굉음 -> 파편 잔향)
  explode(big = false) {
    if (big) {
      // Layer 1: 가슴을 때리는 초저음 펀치
      this.subPunch(98, 24, 0.58, 0.36);
      // Layer 2: 두터운 화약 폭풍 굉음
      this.blastNoise(0.68, 0.30, 'lowpass', 950, 95, true);
      // Layer 3: 0.09초 뒤 2차 폭발 + 금속 파편 튀는 소리
      this.subPunch(74, 22, 0.52, 0.28, 0.09);
      this.blastNoise(0.45, 0.18, 'bandpass', 1800, 260, false, 0.06);
    } else {
      this.subPunch(115, 34, 0.22, 0.22);
      this.blastNoise(0.24, 0.18, 'lowpass', 1100, 160, true);
    }
  }

  // 6) 거대 모함 부위 파괴 전용 철판 찢어짐 + 연쇄 대폭발
  partBreak() {
    this.subPunch(110, 26, 0.45, 0.34);
    this.blastNoise(0.48, 0.28, 'lowpass', 1400, 140, true);
    this.metalTone([420, 690, 1180], 0.30, 0.14, 'sawtooth', 0.02);
    this.blastNoise(0.32, 0.20, 'bandpass', 2400, 420, false, 0.08);
  }

  // 7) 원소 교차 대폭발 (저음 충격파 + 공명 파동)
  reaction() {
    this.subPunch(120, 28, 0.42, 0.30);
    this.blastNoise(0.36, 0.22, 'bandpass', 1600, 240, true);
    this.metalTone([330, 495, 660], 0.35, 0.11, 'sine', 0.04);
  }

  // 8) 화염 태양광 오버드라이브 (초대형 빔 점화 굉음)
  solarOverdrive() {
    this.subPunch(82, 26, 0.72, 0.36);
    this.blastNoise(0.80, 0.26, 'lowpass', 1400, 220, true);
    this.metalTone([220, 330, 440, 660], 0.65, 0.12, 'triangle', 0.08);
  }

  // 9) 보스 궤도 레이저 발사음 (무거운 에너지 포격)
  bossLaser() {
    this.subPunch(95, 32, 0.48, 0.30);
    this.blastNoise(0.46, 0.22, 'bandpass', 1250, 260, false);
  }

  // 10) 애프터버너 워프 제트 추력음
  warp() {
    this.subPunch(68, 165, 0.55, 0.24);
    this.blastNoise(0.65, 0.22, 'bandpass', 420, 2200, true);
  }

  // 11) 독립기념관 기념탑 원복(정화) 시네마틱 화음
  purify() {
    this.subPunch(85, 35, 0.55, 0.24);
    this.metalTone([261.6, 329.6, 392.0, 523.2], 1.15, 0.14, 'sine', 0.05);
    this.metalTone([523.2, 659.2, 784.0, 1046.5], 1.35, 0.12, 'triangle', 0.32);
  }

  warning() {
    this.subPunch(140, 90, 0.24, 0.20);
    this.metalTone([320, 480], 0.24, 0.10, 'sawtooth');
    this.subPunch(140, 90, 0.24, 0.20, 0.30);
    this.metalTone([320, 480], 0.24, 0.10, 'sawtooth', 0.30);
  }

  pickup() {
    this.metalTone([523.2, 784.0], 0.16, 0.09, 'sine');
    this.metalTone([784.0, 1046.5], 0.18, 0.08, 'triangle', 0.07);
  }

  damage() {
    this.subPunch(130, 34, 0.28, 0.30);
    this.blastNoise(0.24, 0.24, 'lowpass', 900, 140, true);
  }
}

export const sfx = new SfxEngine();
