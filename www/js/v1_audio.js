// ============================================================================
// SKY AEGIS v1.0 — Studio-Mastered MP3 Audio Engine (전자음 100% 폐기!)
// - 44.1kHz FFmpeg 마스터링 MP3 샘플 재생 (기관포·레일건·천둥낙뢰·미사일·대폭발·핵폭격·슬로우모션)
// - 버전별 전용 시네마틱 BGM 루프 (밀리터리 / 사이버펑크 / 초고속 탄막)
// ============================================================================

const SFX_FILES = {
  gatling:  'assets/audio/sfx_gatling.mp3',
  railgun:  'assets/audio/sfx_railgun.mp3',
  thunder:  'assets/audio/sfx_thunder.mp3',
  missile:  'assets/audio/sfx_missile.mp3',
  exp_sm:   'assets/audio/sfx_explosion_sm.mp3',
  exp_big:  'assets/audio/sfx_explosion_big.mp3',
  nuke:     'assets/audio/sfx_nuke.mp3',
  slowmo:   'assets/audio/sfx_slowmo.mp3',
  graze:    'assets/audio/sfx_graze.mp3'
};

const BGM_FILES = {
  military:   'assets/audio/bgm_military.mp3',
  cyberpunk:  'assets/audio/bgm_cyberpunk.mp3',
  bullethell: 'assets/audio/bgm_bullethell.mp3'
};

class StudioAudioEngine {
  constructor() {
    this.ctx = null;
    this.buffers = new Map();
    this.enabled = true;
    this.bgmNode = null;
    this.bgmGain = null;
    this.lastPlayed = new Map();
    this.loadingPromise = null;
  }

  ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  async preloadAll() {
    if (this.loadingPromise) return this.loadingPromise;
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const all = { ...SFX_FILES, ...BGM_FILES };
    this.loadingPromise = Promise.all(
      Object.entries(all).map(async ([key, url]) => {
        try {
          const resp = await fetch(url);
          if (!resp.ok) return;
          const arr = await resp.arrayBuffer();
          const buf = await ctx.decodeAudioData(arr);
          this.buffers.set(key, buf);
        } catch {}
      })
    );
    return this.loadingPromise;
  }

  setEnabled(on) {
    this.enabled = !!on;
    if (!this.enabled) this.stopBgm();
  }

  play(key, { vol = 0.7, pitchMin = 0.94, pitchMax = 1.06, minGapMs = 45 } = {}) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    const prev = this.lastPlayed.get(key) || 0;
    if (nowMs - prev < minGapMs) return;
    this.lastPlayed.set(key, nowMs);

    const ctx = this.ensureCtx();
    const buf = this.buffers.get(key);
    if (!ctx || !buf) return;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = pitchMin + Math.random() * (pitchMax - pitchMin);
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(0);
  }

  startBgm(mode) {
    this.stopBgm();
    if (!this.enabled) return;
    const ctx = this.ensureCtx();
    const buf = this.buffers.get(mode);
    if (!ctx || !buf) return;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = 0.34;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(0);
    this.bgmNode = src;
    this.bgmGain = gain;
  }

  setBgmRate(rate = 1.0) {
    if (this.bgmNode && this.ctx) {
      this.bgmNode.playbackRate.setTargetAtTime(rate, this.ctx.currentTime, 0.08);
    }
  }

  stopBgm() {
    if (this.bgmNode) {
      try { this.bgmNode.stop(); } catch {}
      this.bgmNode = null;
    }
  }
}

export const audio = new StudioAudioEngine();
