// ============================================================================
// SKY AEGIS v1.2.0 — 버전 A 메인 진화 (A+B 무기/카드 융합 · 실루엣 동일 그림자 · 정밀 직격 판정)
// - 형체와 100% 동일한 알파 마스크 실루엣 그림자 (아군 5종 틸트 포함 · 적기 · 1536px 초거대 공중요새)
// - 5종 기체별 완전히 색다른 발사체:
//   1호기: 고압 시안 레일건 + 테슬라 낙뢰 / 2호기: 30mm 소이 개틀링 + 화염 로켓
//   3호기: 빙결 이중 나선 헬릭스 빔 + 크라이오 확산 / 4호기: 보라 유도 플라즈마 창
//   5호기: 황금 궤도 직격 레이저 + 측면 추적 미사일
// - 정밀 직격 판정: 폭탄/미사일/레이저가 허공이 아닌 실제 기체 장갑 표면에 정확히 꽂혀 폭발!
// - 초거대 보스 5종 복합 패턴: 포탑 4기 개별 사격 · VLS 연기 미사일 · 중앙 코어 열선 레이저 · 교차 탄막 · 2페이즈 폭주
// ============================================================================

import { audio } from './v1_audio.js';
import { LuxuryElementalSystem, ELEMENTS } from './v1_elemental.js';

const EXP_FRAMES = Array.from({ length: 8 }, (_, i) => `assets/vfx/fx_exp_${i}.png`);

export const V1_FIGHTERS = [
  {
    id: 1, name: '1호기 에테르 뱅가드', weaponName: '시안 레일건 + 테슬라 낙뢰',
    style: 'rail_lightning', accent: '#38f0ff',
    sprites: { center: 'assets/sprites/player_fighter_01_center.png', left: 'assets/sprites/player_fighter_01_left.png', right: 'assets/sprites/player_fighter_01_right.png' }
  },
  {
    id: 2, name: '2호기 크림슨 발키리', weaponName: '30mm 소이 발칸 + 화염 로켓',
    style: 'gatling_rocket', accent: '#ff7a38',
    sprites: { center: 'assets/sprites/player_fighter_02_center.png', left: 'assets/sprites/player_fighter_02_left.png', right: 'assets/sprites/player_fighter_02_right.png' }
  },
  {
    id: 3, name: '3호기 글래시어 세라핌', weaponName: '빙결 헬릭스 빔 + 크라이오 확산',
    style: 'cryo_helix', accent: '#7ce8ff',
    sprites: { center: 'assets/sprites/player_fighter_03_center.png', left: 'assets/sprites/player_fighter_03_left.png', right: 'assets/sprites/player_fighter_03_right.png' }
  },
  {
    id: 4, name: '4호기 옵시디언 팬텀', weaponName: '보라 유도 플라즈마 창',
    style: 'stealth_lance', accent: '#c86cff',
    sprites: { center: 'assets/sprites/player_fighter_04_center.png', left: 'assets/sprites/player_fighter_04_left.png', right: 'assets/sprites/player_fighter_04_right.png' }
  },
  {
    id: 5, name: '5호기 솔라 아이기스', weaponName: '황금 궤도 직격 레이저 + 미사일',
    style: 'solar_beam', accent: '#ffe066',
    sprites: { center: 'assets/sprites/player_fighter_05_center.png', left: 'assets/sprites/player_fighter_05_left.png', right: 'assets/sprites/player_fighter_05_right.png' }
  }
];

export const MODE_CONFIGS = {
  military: {
    id: 'military',
    accent: '#ff9b38',
    mapUrl: 'assets/maps/map_cheonan_yauri.jpg',
    bossSprite: 'assets/sprites/boss_v1_military.png',
    bossName: '철갑 공중 전함 · 타이탄 드레드노트',
    title: '버전 A · 시네마틱 밀리터리 SF (v1.2)'
  },
  cyberpunk: {
    id: 'cyberpunk',
    accent: '#28e8ff',
    mapUrl: 'assets/maps/map_cheonan_cheonhoji.jpg',
    bossSprite: 'assets/sprites/boss_v1_cyberpunk.png',
    bossName: '궤도 레일건 요새 · 네온 스파이어',
    title: '버전 B · 다크 사이버펑크 전술전'
  },
  bullethell: {
    id: 'bullethell',
    accent: '#ff3b6b',
    mapUrl: 'assets/maps/map_cheonan_independence.jpg',
    bossSprite: 'assets/sprites/boss_v1_bullethell.png',
    bossName: '크림슨 세라핌 소버린',
    title: '버전 C · 초고속 탄막 슈팅'
  }
};

// (전술카드 시스템 삭제 — 전투 흐름 끊김 없는 지형 원소 공명 + 3D 코어 캡슐 자동 성장!)

const ENEMY_POOL = [
  { sprite: 'assets/sprites/enemy_01.png', hp: 40,  spd: 145, sz: 50, score: 150, fire: 1.65, role: 'dart' },
  { sprite: 'assets/sprites/enemy_03.png', hp: 96,  spd: 86,  sz: 68, score: 260, fire: 1.45, role: 'bomber' },
  { sprite: 'assets/sprites/enemy_04.png', hp: 150, spd: 68,  sz: 78, score: 380, fire: 1.25, role: 'gunship' },
  { sprite: 'assets/sprites/enemy_06.png', hp: 118, spd: 78,  sz: 72, score: 320, fire: 1.50, role: 'missile' },
  { sprite: 'assets/sprites/enemy_07.png', hp: 82,  spd: 105, sz: 64, score: 300, fire: 1.85, role: 'sniper' },
  { sprite: 'assets/sprites/enemy_10.png', hp: 230, spd: 75,  sz: 86, score: 650, fire: 1.05, role: 'commander' }
];

export class V1ShowcaseEngine {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = callbacks || {};
    this.images = new Map();
    this.shadows = new Map(); // ★ 형체와 100% 동일한 알파 실루엣 그림자 캐시!
    this.elem = new LuxuryElementalSystem(); // ★ 100배 고급 지형 원소 공명 시스템 (물·불·번개)
    this.running = false;
    this.paused = false;
    this.rafId = null;
    this.dpr = 1;
    this.W = 420;
    this.H = 840;
    this.state = null;

    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.bindInput();
  }

  preload() {
    const urls = [
      ...EXP_FRAMES,
      'assets/sprites/v11_turret_heavy.png',
      'assets/sprites/v14_laser_cannon.png',
      'assets/sprites/pickup_shield_core.png',
      'assets/sprites/pickup_weapon_core.png',
      'assets/sprites/pickup_tactical_core.png',
      'assets/vfx/field_water.png',
      'assets/vfx/field_fire.png',
      'assets/vfx/field_lightning.png',
      ...V1_FIGHTERS.flatMap(f => [f.sprites.center, f.sprites.left, f.sprites.right]),
      ...Object.values(MODE_CONFIGS).flatMap(m => [m.mapUrl, m.bossSprite]),
      ...ENEMY_POOL.map(e => e.sprite)
    ];
    const uniq = [...new Set(urls)];
    return Promise.all(uniq.map(url => new Promise(res => {
      if (this.images.has(url)) return res({ url, ok: true });
      const img = new Image();
      img.onload = () => { this.images.set(url, img); res({ url, ok: true }); };
      img.onerror = () => res({ url, ok: false });
      img.src = url;
    })));
  }

  img(url) { return this.images.get(url) || null; }

  // ★ 원본 이미지의 정확한 외형(알파 채널)으로 순수 검정 실루엣 그림자 생성!
  getShadow(url) {
    if (this.shadows.has(url)) return this.shadows.get(url);
    const im = this.images.get(url);
    if (!im || !im.naturalWidth) return null;
    const c = document.createElement('canvas');
    const maxDim = 256;
    const scale = Math.min(1, maxDim / Math.max(im.naturalWidth, im.naturalHeight));
    c.width = Math.max(1, Math.round(im.naturalWidth * scale));
    c.height = Math.max(1, Math.round(im.naturalHeight * scale));
    const sctx = c.getContext('2d');
    sctx.drawImage(im, 0, 0, c.width, c.height);
    sctx.globalCompositeOperation = 'source-in';
    sctx.fillStyle = '#000000';
    sctx.fillRect(0, 0, c.width, c.height);
    this.shadows.set(url, c);
    return c;
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.W = this.canvas.parentElement.clientWidth || 420;
    this.H = this.canvas.parentElement.clientHeight || 840;
    this.canvas.width = Math.floor(this.W * this.dpr);
    this.canvas.height = Math.floor(this.H * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  bindInput() {
    const down = (x, y) => {
      if (!this.running || this.paused) return;
      this.dragging = true; this.lastX = x; this.lastY = y;
    };
    const move = (x, y) => {
      if (!this.running || this.paused || !this.dragging || !this.state) return;
      const dx = x - this.lastX, dy = y - this.lastY;
      this.lastX = x; this.lastY = y;
      const p = this.state.player;
      p.tx = Math.max(24, Math.min(this.W - 24, p.tx + dx * 1.18));
      p.ty = Math.max(84, Math.min(this.H - 72, p.ty + dy * 1.18));
    };
    const up = () => { this.dragging = false; };
    this.canvas.addEventListener('mousedown', e => down(e.clientX, e.clientY));
    window.addEventListener('mousemove', e => move(e.clientX, e.clientY));
    window.addEventListener('mouseup', up);
    this.canvas.addEventListener('touchstart', e => { if (e.touches[0]) down(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    this.canvas.addEventListener('touchmove', e => { if (e.touches[0]) move(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    this.canvas.addEventListener('touchend', up, { passive: true });
  }

  setPaused(flag) {
    this.paused = !!flag;
    if (!this.paused && this.state) this.state.lastTs = performance.now();
  }

  start(modeId = 'military', fighterId = 1) {
    this.resize();
    const cfg = MODE_CONFIGS[modeId] || MODE_CONFIGS.military;
    const fighter = V1_FIGHTERS.find(f => f.id === fighterId) || V1_FIGHTERS[0];
    this.paused = false;
    this.dragging = false;

    this.elem.reset();
    this.elem.spawnField(this.W, this.H * 0.28);
    this.elem.spawnField(this.W, this.H * 0.66);

    this.state = {
      mode: modeId,
      cfg,
      fighter,
      time: 0,
      lastTs: performance.now(),
      mapY: 0,
      score: 0,
      kills: 0,
      bossThreshold: modeId === 'bullethell' ? 40 : 44,
      bossSpawned: false,
      bossWarning: 0,
      trauma: 0,
      hitstop: 0,
      hitstopCd: 0,
      flashAlpha: 0,
      flashColor: '#ffffff',
      spawnCd: 0.4,
      skills: { nuke: 100, emp: 100, barrage: 100 },
      empShieldTimer: 0,
      weaponLv: 1, // 화기 과충전 3D 캡슐 획득 시 1 -> 4단계 실시간 강화!
      grazeCount: 0, combo: 1, comboTimer: 0,
      slowmoTimer: 0, slowmoEnergy: 100, hyperGauge: 0, hyperTimer: 0,
      player: {
        x: this.W * 0.5, y: this.H * 0.78,
        tx: this.W * 0.5, ty: this.H * 0.78,
        dx: 0, hp: 160, maxHp: 160, invuln: 0,
        fireCd: 0, missileCd: 1.2, muzzleFlash: 0
      },
      bullets: [],
      missiles: [],
      eMissiles: [],     // 보스 VLS 연기 유도 미사일
      orbitalDrops: [],  // ★ 궤도 포격: 실제 목표 조준점 위로 떨어져 직격 폭발하는 텅스텐 탄두!
      playerBeams: [],   // ★ 기체 직격 레이저/헬릭스 빔 (기수 끝 -> 적/보스 장갑 표면 정확히 정지!)
      eBullets: [],
      beams: [],
      arcs: [],
      enemies: [],
      explosions: [],
      smoke: [],
      sparks: [],
      dmgTexts: [],
      pickups: [],
      waveCounter: 0,
      bossDying: null,
      boss: null
    };

    audio.preloadAll().then(() => audio.startBgm(modeId));
    this.running = true;
    this.cb.onHud && this.cb.onHud(this.hudSnapshot());
    this.rafId = requestAnimationFrame(ts => this.loop(ts));
  }

  stop() {
    this.running = false;
    this.paused = false;
    audio.stopBgm();
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }

  // ★ 보스 실제 장갑 표면 정밀 판정 (허공 폭발 완전 제거!)
  hitsBossHull(x, y, pad = 6) {
    const b = this.state && this.state.boss;
    if (!b) return false;
    const hw = (b.w || b.size) * 0.42 + pad;
    const hh = (b.h || b.size) * 0.31 + pad;
    const dx = (x - b.x) / hw;
    const dy = (y - b.y) / hh;
    return (dx * dx + dy * dy) <= 1.0;
  }

  // ---- VERSION A ACTIVE SKILLS ----
  useSkill(skillId) {
    const s = this.state;
    if (!this.running || this.paused || !s || s.mode !== 'military') return;
    if (s.skills[skillId] < 100) return;
    s.skills[skillId] = 0;

    if (skillId === 'nuke') {
      audio.play('nuke', { vol: 0.95, pitchMin: 0.96, pitchMax: 1.02, minGapMs: 100 });
      s.flashAlpha = 0.95; s.flashColor = '#fff4d6';
      s.trauma = 1.0; this.triggerHitstop(0.08);
      s.eBullets = []; s.eMissiles = [];
      for (let i = 0; i < 7; i++) {
        setTimeout(() => {
          if (!this.state) return;
          const b = this.state.boss;
          const tx = b ? b.x + (Math.random() - 0.5) * b.w * 0.65 : (60 + Math.random() * (this.W - 120));
          const ty = b ? b.y + (Math.random() - 0.5) * b.h * 0.45 : (90 + Math.random() * (this.H * 0.55));
          this.spawnExplosion(tx, ty, 135 + Math.random() * 55, true);
        }, i * 95);
      }
      for (const e of s.enemies) e.hp -= 480;
      if (s.boss) this.hitBoss(820, true, s.boss.x, s.boss.y);
      this.cb.onAlert && this.cb.onAlert('☢️ 전술 핵폭격 투하! 전방 적 탄막 완전 소멸!', true);
    } else if (skillId === 'emp') {
      audio.play('thunder', { vol: 0.85, minGapMs: 100 });
      s.empShieldTimer = 4.2;
      s.eBullets = []; s.eMissiles = [];
      s.flashAlpha = 0.45; s.flashColor = '#38e8ff';
      s.trauma = 0.55;
      this.cb.onAlert && this.cb.onAlert('🛡️ EMP 충격 방어막 전개! (4초 무적 · 탄막 무효화)', false);
    } else if (skillId === 'barrage') {
      // ★ 정밀 직격 궤도 포격: 실제 적/보스 위치에 조준점을 찍고 텅스텐 탄두가 정확히 꽂혀 폭발!
      for (let k = 0; k < 6; k++) {
        const tgt = s.boss || s.enemies[k % Math.max(1, s.enemies.length)] || null;
        const tx = tgt ? tgt.x + (tgt === s.boss ? (Math.random() - 0.5) * tgt.w * 0.5 : 0) : (70 + Math.random() * (this.W - 140));
        const ty = tgt ? tgt.y + (tgt === s.boss ? (Math.random() - 0.5) * tgt.h * 0.35 : 0) : (140 + Math.random() * 240);
        s.orbitalDrops.push({ target: tgt, tx, ty, y: -80 - k * 110, speed: 1250, delay: k * 0.11 });
      }
      this.cb.onAlert && this.cb.onAlert('🎯 정밀 유도 궤도 포격 낙하 개시!', false);
    }
  }

  // (전술카드 삭제 완료 — 3D 캡슐과 지형 공명으로 끊김 없이 성장)

  triggerSlowmo() {
    const s = this.state;
    if (!this.running || this.paused || !s || s.mode !== 'bullethell') return;
    if (s.slowmoTimer > 0) { s.slowmoTimer = 0; audio.setBgmRate(1.0); return; }
    if (s.slowmoEnergy < 30) return;
    s.slowmoTimer = 3.6;
    audio.play('slowmo', { vol: 0.9, minGapMs: 120 });
    audio.setBgmRate(0.68);
  }

  triggerHyper() {
    const s = this.state;
    if (!this.running || this.paused || !s || s.mode !== 'bullethell') return;
    if (s.hyperGauge < 100) return;
    s.hyperGauge = 0; s.hyperTimer = 5.5;
    s.flashAlpha = 0.85; s.flashColor = '#ff5278';
    s.trauma = 0.85; this.triggerHitstop(0.07);
    audio.play('nuke', { vol: 0.85, minGapMs: 120 });
    const count = s.eBullets.length;
    for (const eb of s.eBullets) if (Math.random() < 0.35) this.spawnExplosion(eb.x, eb.y, 44, false);
    s.score += count * 120 * s.combo;
    s.eBullets = [];
  }

  triggerHitstop(dur) {
    if (!this.state || this.state.hitstopCd > 0) return;
    this.state.hitstop = dur;
    this.state.hitstopCd = 0.45;
  }

  spawnExplosion(x, y, size = 78, big = false) {
    const s = this.state;
    s.explosions.push({ x, y, size, age: 0, dur: big ? 0.56 : 0.40, rot: Math.random() * Math.PI * 2 });
    const smokeCnt = big ? 7 : 3;
    for (let i = 0; i < smokeCnt; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 25 + Math.random() * (big ? 75 : 40);
      s.smoke.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 15, r: 10 + Math.random() * 14, life: 1.0 });
    }
    const sparkCnt = big ? 18 : 8;
    for (let i = 0; i < sparkCnt; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 80 + Math.random() * (big ? 240 : 140);
      s.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, col: Math.random() < 0.5 ? '#ffe078' : '#ff6820', life: 0.45 + Math.random() * 0.25 });
    }
  }

  spawnArc(x1, y1, x2, y2, col = '#56f0ff', w = 2.6, depth = 1) {
    const pts = [{ x: x1, y: y1 }];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      const jit = (Math.random() - 0.5) * Math.min(34, len * 0.22);
      const px = x1 + dx * t + nx * jit, py = y1 + dy * t + ny * jit;
      pts.push({ x: px, y: py });
      if (depth > 0 && Math.random() < 0.55) {
        const ba = Math.atan2(dy, dx) + (Math.random() < 0.5 ? 0.55 : -0.55);
        this.spawnArc(px, py, px + Math.cos(ba) * len * 0.34, py + Math.sin(ba) * len * 0.34, '#c060ff', w * 0.55, 0);
      }
    }
    pts.push({ x: x2, y: y2 });
    this.state.arcs.push({ pts, col, w, life: 0.24 });
  }

  spawnDmgText(x, y, val, crit = false, label = null) {
    const s = this.state;
    if (s.dmgTexts.length > 28) s.dmgTexts.shift();
    const disp = Math.round(val * (crit ? 110 : 20));
    const txt = label || (disp >= 1000 ? `${(disp / 1000).toFixed(1)}K!` : `${disp}`);
    s.dmgTexts.push({ x, y, vy: crit ? -68 : -44, txt, crit, life: 1.0, age: 0 });
  }

  hudSnapshot() {
    const s = this.state;
    return {
      mode: s.mode,
      hp: Math.max(0, Math.round(s.player.hp)),
      maxHp: s.player.maxHp,
      score: Math.round(s.score),
      kills: s.kills,
      bossThreshold: s.bossThreshold,
      skills: { ...s.skills },
      combo: s.combo, graze: s.grazeCount,
      slowmoPct: Math.round(s.slowmoEnergy), slowmoActive: s.slowmoTimer > 0,
      hyperPct: Math.round(s.hyperGauge),
      boss: s.boss ? {
        name: s.boss.name,
        hpPct: Math.max(0, s.boss.hp / s.boss.maxHp),
        partsLeft: s.boss.parts ? s.boss.parts.filter(pt => pt.hp > 0).length : 0
      } : null,
      elem: {
        active: this.elem.getActiveZoneElement(),
        overdrive: this.elem.overdriveTimer > 0,
        water:     { pct: Math.round(this.elem.mastery.water),     mk: this.elem.getMk('water') },
        fire:      { pct: Math.round(this.elem.mastery.fire),      mk: this.elem.getMk('fire') },
        lightning: { pct: Math.round(this.elem.mastery.lightning), mk: this.elem.getMk('lightning') }
      }
    };
  }

  spawnBoss() {
    const s = this.state;
    s.bossSpawned = true;
    s.bossWarning = 2.4;
    s.trauma = 0.72;
    audio.play('exp_big', { vol: 0.9, pitchMin: 0.75, pitchMax: 0.82, minGapMs: 100 });
    this.cb.onAlert && this.cb.onAlert(`⚠️ WARNING — ${s.cfg.bossName} 상공 진입!`, true);

    const hp = s.mode === 'military' ? 8400 : (s.mode === 'cyberpunk' ? 7200 : 7600);
    const isMil = s.mode === 'military';
    const bW = isMil ? Math.min(this.W * 0.96, 412) : Math.min(this.W * 0.58, 232);
    const bH = isMil ? bW * 0.667 : bW;
    s.boss = {
      name: s.cfg.bossName,
      sprite: s.cfg.bossSprite,
      x: this.W * 0.5, y: -bH * 0.85, targetY: isMil ? 148 : 162,
      size: bW, w: bW, h: bH,
      hp, maxHp: hp, age: 0, fireCd: 0.9, laserCd: 3.6, missileCd: 3.0, patternIdx: 0, patternTimer: 4.5,
      hitFlash: 0, recoilY: 0, phase: 1,
      parts: isMil ? [
        { kind: 'turret', ox: -bW * 0.34, oy:  bH * 0.08, r: 22, hp: 540, maxHp: 540, col: '#ff9b38', fireCd: 1.0 },
        { kind: 'turret', ox:  bW * 0.34, oy:  bH * 0.08, r: 22, hp: 540, maxHp: 540, col: '#ff9b38', fireCd: 1.4 },
        { kind: 'turret', ox: -bW * 0.16, oy:  bH * 0.22, r: 21, hp: 580, maxHp: 580, col: '#ff7038', fireCd: 1.2 },
        { kind: 'turret', ox:  bW * 0.16, oy:  bH * 0.22, r: 21, hp: 580, maxHp: 580, col: '#ff7038', fireCd: 1.6 },
        { kind: 'vls',    ox: -bW * 0.27, oy: -bH * 0.14, r: 20, hp: 620, maxHp: 620, col: '#ff3848', fireCd: 2.6 },
        { kind: 'vls',    ox:  bW * 0.27, oy: -bH * 0.14, r: 20, hp: 620, maxHp: 620, col: '#ff3848', fireCd: 3.2 }
      ] : null
    };
  }

  hitBoss(dmg, crit = false, hitX = null, hitY = null) {
    const b = this.state.boss;
    if (!b) return;
    const armorMult = (b.parts && b.parts.some(pt => pt.hp > 0)) ? 0.35 : 1.0;
    const finalDmg = dmg * armorMult;
    b.hp -= finalDmg;
    b.hitFlash = 0.06;
    if (crit || Math.random() < 0.16) {
      this.spawnDmgText(hitX !== null ? hitX : b.x + (Math.random() - 0.5) * 44, hitY !== null ? hitY : b.y, finalDmg, crit);
    }
  }

  // ★ 지형 내부에 있을 때만 해당 속성탄 발동 -> 벗어나면 즉시 각 기체의 원래 고유 발사체로 원복!
  fireWeapons() {
    const s = this.state;
    const p = s.player;
    const style = s.fighter.style;
    const zoneEl = this.elem.getActiveZoneElement(); // null이면 지형 밖(기체 원래 총알!)
    const over = this.elem.overdriveTimer > 0;
    const mk = zoneEl ? this.elem.getMk(zoneEl) : 1;
    const lanes = Math.min(5, 1 + s.weaponLv + (over ? 1 : 0));
    const dmgMult = (1 + (s.weaponLv - 1) * 0.16) * (1 + (mk - 1) * 0.18) * (over ? 1.35 : 1.0);
    const chain = (zoneEl === 'lightning' || over) ? (1 + mk) : (style === 'rail_lightning' ? 1 : 0);
    const cryo = (zoneEl === 'water' || over);
    const burn = (zoneEl === 'fire' || over);
    // 지형 안에 있으면 속성색, 벗어나면 기체 본래 고유색!
    const col = over ? '#ffe878' : (zoneEl ? ELEMENTS[zoneEl].primary : s.fighter.accent);
    p.muzzleFlash = 0.06;

    if (style === 'rail_lightning') {
      audio.play('railgun', { vol: 0.44, pitchMin: 0.94, pitchMax: 1.06, minGapMs: 110 });
      for (let i = 0; i < lanes; i++) {
        const ox = (i - (lanes - 1) / 2) * 15;
        s.bullets.push({ x: p.x + ox, y: p.y - 30, vx: 0, vy: -980, dmg: 21 * dmgMult, col, w: 5.5, h: 32, pierce: 2, chain, cryo, burn, shape: zoneEl === 'water' ? 'crystal' : 'rail' });
      }
    } else if (style === 'gatling_rocket') {
      audio.play('gatling', { vol: 0.44, pitchMin: 0.90, pitchMax: 1.06, minGapMs: 75 });
      const count = lanes + 1;
      for (let i = 0; i < count; i++) {
        const ox = (i - (count - 1) / 2) * 9;
        s.bullets.push({ x: p.x + ox, y: p.y - 26, vx: ox * 1.4, vy: -880, dmg: 14 * dmgMult, col, w: 4.2, h: 22, pierce: 0, chain, cryo, burn, shape: zoneEl === 'water' ? 'crystal' : 'shell' });
      }
    } else if (style === 'cryo_helix') {
      audio.play('railgun', { vol: 0.38, pitchMin: 1.12, pitchMax: 1.24, minGapMs: 115 });
      const fan = lanes + 2;
      for (let i = 0; i < fan; i++) {
        const a = -Math.PI / 2 + (i - (fan - 1) / 2) * 0.12;
        s.bullets.push({ x: p.x, y: p.y - 26, vx: Math.cos(a) * 820, vy: Math.sin(a) * 820, dmg: 12 * dmgMult, col, w: 5, h: 16, pierce: 1, chain, cryo: true, burn, shape: 'crystal' });
      }
      const hitPt = this.findForwardBeamImpact(p.x, p.y - 32);
      s.playerBeams.push({ x1: p.x, y1: p.y - 32, x2: hitPt.x, y2: hitPt.y, col, kind: 'helix', life: 0.14 });
      this.applyBeamHit(hitPt, 24 * dmgMult, col);
    } else if (style === 'stealth_lance') {
      audio.play('railgun', { vol: 0.40, pitchMin: 1.04, pitchMax: 1.18, minGapMs: 100 });
      for (let i = 0; i < lanes + 1; i++) {
        const ox = (i - lanes / 2) * 18;
        s.bullets.push({ x: p.x + ox, y: p.y - 24, vx: ox * 7, vy: -650, dmg: 19 * dmgMult, col, w: 5.5, h: 24, pierce: 0, chain, cryo, burn, homing: true, shape: 'lance' });
      }
    } else {
      audio.play('railgun', { vol: 0.46, pitchMin: 0.82, pitchMax: 0.92, minGapMs: 100 });
      const hitPt = this.findForwardBeamImpact(p.x, p.y - 34);
      s.playerBeams.push({ x1: p.x, y1: p.y - 34, x2: hitPt.x, y2: hitPt.y, col, kind: 'solar', life: 0.16 });
      this.applyBeamHit(hitPt, 38 * dmgMult, col);
      [-20, 20].forEach(ox => {
        s.bullets.push({ x: p.x + ox, y: p.y - 22, vx: 0, vy: -900, dmg: 13 * dmgMult, col, w: 4, h: 22, pierce: 1, chain, cryo, burn, shape: 'bolt' });
      });
    }
  }

  // ★ 레이저 정밀 직격점 계산: 기수 정면 X축과 겹치는 가장 가까운 적/보스 장갑 표면에서 정확히 멈춤!
  findForwardBeamImpact(x, startY) {
    const s = this.state;
    let bestY = 0;
    let target = null;
    let targetPart = null;

    // 1) 일반 적기 중 정면 선상에 있는 가장 가까운 적
    for (const e of s.enemies) {
      if (e.y < startY && Math.abs(e.x - x) < e.spec.sz * 0.42 && e.y > bestY) {
        bestY = e.y + e.spec.sz * 0.18;
        target = e;
      }
    }
    // 2) 보스 파츠 및 본체 장갑 표면
    if (s.boss) {
      const b = s.boss;
      if (b.parts) {
        for (const pt of b.parts) {
          if (pt.hp <= 0) continue;
          const px = b.x + pt.ox, py = b.y + pt.oy;
          if (py < startY && Math.abs(px - x) < pt.r + 8 && py > bestY) {
            bestY = py + pt.r * 0.4;
            target = b; targetPart = pt;
          }
        }
      }
      if (!targetPart && Math.abs(x - b.x) < (b.w || b.size) * 0.42) {
        const hullY = b.y + (b.h || b.size) * 0.24;
        if (hullY < startY && hullY > bestY) {
          bestY = hullY;
          target = b;
        }
      }
    }
    return { x, y: bestY, target, targetPart };
  }

  applyBeamHit(hitPt, dmg, col) {
    if (!hitPt.target) return;
    const s = this.state;
    // 레이저가 장갑에 닿은 정확한 지점에 백열 스파크 분출!
    for (let k = 0; k < 4; k++) {
      s.sparks.push({ x: hitPt.x, y: hitPt.y, vx: (Math.random() - 0.5) * 180, vy: 50 + Math.random() * 110, col: k === 0 ? '#ffffff' : col, life: 0.18 });
    }
    if (hitPt.target === s.boss) {
      if (hitPt.targetPart) {
        hitPt.targetPart.hp -= dmg;
        if (hitPt.targetPart.hp <= 0) {
          audio.play('exp_big', { vol: 0.9, minGapMs: 60 });
          this.spawnExplosion(hitPt.x, hitPt.y, 128, true);
          s.trauma = 0.72; this.triggerHitstop(0.065);
          this.spawnDmgText(hitPt.x, hitPt.y, 500, true, 'PART DESTROYED!');
        }
      } else {
        this.hitBoss(dmg, false, hitPt.x, hitPt.y);
      }
    } else {
      hitPt.target.hp -= dmg;
      hitPt.target.hitFlash = 0.06;
      hitPt.target.recoilY = Math.min(5, (hitPt.target.recoilY || 0) + 2.2);
    }
  }

  loop(ts) {
    if (!this.running || !this.state) return;
    if (!this.paused) {
      const rawDt = Math.min(0.05, (ts - this.state.lastTs) / 1000);
      this.state.lastTs = ts;
      if (this.state.hitstopCd > 0) this.state.hitstopCd = Math.max(0, this.state.hitstopCd - rawDt);
      if (this.state.hitstop > 0) this.state.hitstop = Math.max(0, this.state.hitstop - rawDt);
      else this.update(rawDt);
    }
    this.draw();
    this.rafId = requestAnimationFrame(t => this.loop(t));
  }

  update(dt) {
    const s = this.state;
    const p = s.player;
    s.time += dt;

    let eDt = dt;
    if (s.mode === 'bullethell') {
      if (s.slowmoTimer > 0) {
        s.slowmoTimer -= dt; s.slowmoEnergy = Math.max(0, s.slowmoEnergy - dt * 26); eDt = dt * 0.28;
        if (s.slowmoTimer <= 0 || s.slowmoEnergy <= 0) { s.slowmoTimer = 0; audio.setBgmRate(1.0); }
      } else s.slowmoEnergy = Math.min(100, s.slowmoEnergy + dt * 11);
      if (s.hyperTimer > 0) s.hyperTimer = Math.max(0, s.hyperTimer - dt);
      if (s.comboTimer > 0) { s.comboTimer -= dt; if (s.comboTimer <= 0) s.combo = 1; }
    }

    if (s.bossDying) {
      const bd = s.bossDying;
      bd.timer -= dt; bd.boomCd -= dt; bd.y += 14 * dt; bd.tilt += 0.08 * dt;
      s.trauma = Math.max(s.trauma, 0.45);
      if (bd.boomCd <= 0) {
        bd.boomCd = 0.18;
        this.spawnExplosion(bd.x + (Math.random() - 0.5) * bd.w * 0.82, bd.y + (Math.random() - 0.5) * bd.h * 0.72, 105 + Math.random() * 65, true);
        audio.play('exp_big', { vol: 0.78, pitchMin: 0.78, pitchMax: 1.05, minGapMs: 110 });
      }
      for (let i = s.explosions.length - 1; i >= 0; i--) { s.explosions[i].age += dt; if (s.explosions[i].age >= s.explosions[i].dur) s.explosions.splice(i, 1); }
      for (let i = s.smoke.length - 1; i >= 0; i--) { const sm = s.smoke[i]; sm.x += sm.vx * dt; sm.y += sm.vy * dt; sm.r += dt * 20; sm.life -= dt * 0.9; if (sm.life <= 0) s.smoke.splice(i, 1); }
      for (let i = s.sparks.length - 1; i >= 0; i--) { const sp = s.sparks[i]; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt; if (sp.life <= 0) s.sparks.splice(i, 1); }
      if (bd.timer <= 0) {
        audio.play('nuke', { vol: 0.95, minGapMs: 80 });
        s.flashAlpha = 0.95; s.flashColor = '#fff5d8';
        s.bossDying = null; this.running = false; audio.stopBgm();
        this.cb.onFinish && this.cb.onFinish({ victory: true, mode: s.mode, score: Math.round(s.score) });
      }
      return;
    }

    const mapSpeed = s.mode === 'bullethell' ? 38 : (s.mode === 'cyberpunk' ? 14 : 9);
    s.mapY += mapSpeed * eDt;
    if (s.trauma > 0) s.trauma = Math.max(0, s.trauma - dt * 1.5);
    if (s.flashAlpha > 0) s.flashAlpha = Math.max(0, s.flashAlpha - dt * 2.4);
    if (s.bossWarning > 0) s.bossWarning = Math.max(0, s.bossWarning - dt);
    if (s.empShieldTimer > 0) s.empShieldTimer = Math.max(0, s.empShieldTimer - dt);
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.muzzleFlash > 0) p.muzzleFlash = Math.max(0, p.muzzleFlash - dt);

    const dx = p.tx - p.x; p.dx = dx;
    p.x += dx * Math.min(1, dt * 17); p.y += (p.ty - p.y) * Math.min(1, dt * 17);

    // ★ 100배 고급 지형 원소 공명 업데이트 (물·불·번개 흡수 · 원소 교차 폭발 3종 · 솔라 오버드라이브)
    this.elem.update(
      dt, this.W, this.H, p,
      rx => {
        audio.play(rx.id === 'superconduct' ? 'thunder' : 'exp_big', { vol: 0.85, minGapMs: 80 });
        s.trauma = Math.min(1, s.trauma + 0.52);
        this.triggerHitstop(0.055);
        s.flashAlpha = 0.35; s.flashColor = rx.col;
        this.cb.onAlert && this.cb.onAlert(rx.label, true);
        if (rx.id === 'superconduct') {
          for (const e of s.enemies) {
            e.hp -= 140; e.slowTimer = 3.0;
            this.spawnArc(p.x, p.y - 16, e.x, e.y, '#6cf4ff', 2.8, 1);
          }
          if (s.boss) { this.spawnArc(p.x, p.y - 16, s.boss.x, s.boss.y, '#6cf4ff', 3.4, 1); this.hitBoss(240, true, s.boss.x, s.boss.y); }
        } else if (rx.id === 'overload') {
          audio.play('missile', { vol: 0.72, minGapMs: 80 });
          for (let k = 0; k < 8; k++) {
            const a = -Math.PI / 2 + (k - 3.5) * 0.25;
            s.missiles.push({ x: p.x, y: p.y - 12, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, life: 3.2, trail: [] });
          }
        } else {
          s.eBullets = s.eBullets.filter(eb => Math.hypot(eb.x - p.x, eb.y - p.y) > 250);
          for (const e of s.enemies) { e.hp -= 120; this.spawnExplosion(e.x, e.y, 70, false); }
          if (s.boss) { this.spawnExplosion(s.boss.x, s.boss.y, 120, true); this.hitBoss(210, true, s.boss.x, s.boss.y); }
        }
      },
      () => {
        audio.play('nuke', { vol: 0.88, minGapMs: 100 });
        s.flashAlpha = 0.65; s.flashColor = '#ffe878';
        s.trauma = 0.78; this.triggerHitstop(0.065);
        s.eBullets = [];
        this.cb.onAlert && this.cb.onAlert('☀️ 3-원소 공명 완충! 솔라 이지스 오버드라이브 각성!', true);
      }
    );

    if (s.mode === 'military') {
      const chg = 1 + (s.weaponLv - 1) * 0.12;
      s.skills.nuke    = Math.min(100, s.skills.nuke + dt * 3.8 * chg);
      s.skills.emp     = Math.min(100, s.skills.emp + dt * 6.5 * chg);
      s.skills.barrage = Math.min(100, s.skills.barrage + dt * 5.8 * chg);
    }

    p.fireCd -= dt;
    const baseCd = s.fighter.style === 'solar_beam' ? 0.14 : (s.fighter.style === 'rail_lightning' ? 0.165 : 0.115);
    if (p.fireCd <= 0) {
      p.fireCd = baseCd / (this.elem.overdriveTimer > 0 ? 1.32 : 1.0);
      this.fireWeapons();
    }

    // 유도 미사일 발사 (2호기·5호기 및 버전 A 자동 지원)
    if (s.mode === 'military' || s.fighter.style === 'gatling_rocket' || s.fighter.style === 'solar_beam') {
      p.missileCd -= dt;
      if (p.missileCd <= 0 && (s.enemies.length > 0 || s.boss)) {
        p.missileCd = s.fighter.style === 'gatling_rocket' ? 1.05 : 1.55;
        audio.play('missile', { vol: 0.48, minGapMs: 120 });
        [-22, 22].forEach(ox => {
          s.missiles.push({ x: p.x + ox, y: p.y - 8, vx: ox * 7, vy: -180, life: 3.0, trail: [] });
        });
      }
    }

    // ★ 정밀 궤도 포격 탄두 낙하 -> 목표 조준점에 정확히 직격 폭발!
    for (let i = s.orbitalDrops.length - 1; i >= 0; i--) {
      const od = s.orbitalDrops[i];
      if (od.delay > 0) { od.delay -= dt; continue; }
      if (od.target && od.target.hp > 0) { od.tx = od.target.x; od.ty = od.target.y; }
      od.y += od.speed * dt;
      if (od.y >= od.ty) {
        audio.play('exp_big', { vol: 0.78, minGapMs: 45 });
        this.spawnExplosion(od.tx, od.ty, 122, true);
        s.trauma = Math.min(1, s.trauma + 0.32);
        if (od.target === s.boss && s.boss) this.hitBoss(190, true, od.tx, od.ty);
        else if (od.target && od.target.hp > 0) od.target.hp -= 280;
        s.orbitalDrops.splice(i, 1);
      }
    }

    // 군사 편대 전술 스폰
    if (!s.bossSpawned && s.kills >= s.bossThreshold) this.spawnBoss();
    else if (!s.bossSpawned) {
      s.spawnCd -= eDt;
      if (s.spawnCd <= 0 && s.enemies.length < 13) {
        s.waveCounter++;
        const pat = s.waveCounter % 4;
        if (s.mode === 'military' && pat === 1) {
          s.spawnCd = 2.0;
          const cx = 85 + Math.random() * (this.W - 170), spec = ENEMY_POOL[0];
          [-2, -1, 0, 1, 2].forEach(k => {
            s.enemies.push({ spec, x: Math.max(28, Math.min(this.W - 28, cx + k * 34)), y: -45 - Math.abs(k) * 32, hp: spec.hp, maxHp: spec.hp, age: 0, fireCd: 0.75 + Math.abs(k) * 0.12, hitFlash: 0, recoilY: 0, tactic: 'vform', vx: k * 14 });
          });
        } else if (s.mode === 'military' && pat === 2) {
          s.spawnCd = 2.3;
          const spec = ENEMY_POOL[2];
          [-1, 1].forEach(side => {
            s.enemies.push({ spec, x: side < 0 ? -36 : this.W + 36, y: 110 + Math.random() * 90, tx: side < 0 ? 64 : this.W - 64, ty: 145 + Math.random() * 60, hp: spec.hp * 1.15, maxHp: spec.hp * 1.15, age: 0, fireCd: 0.9, hitFlash: 0, recoilY: 0, tactic: 'flank', hoverTime: 4.5 });
          });
        } else if (s.mode === 'military' && pat === 3) {
          s.spawnCd = 2.5;
          const bx = 95 + Math.random() * (this.W - 190), bomber = ENEMY_POOL[5];
          s.enemies.push({ spec: bomber, x: bx, y: -70, hp: bomber.hp * 1.25, maxHp: bomber.hp * 1.25, age: 0, fireCd: 0.85, hitFlash: 0, recoilY: 0, tactic: 'bomber', dropCrate: true });
          [-54, 54].forEach(ox => {
            s.enemies.push({ spec: ENEMY_POOL[1], x: Math.max(32, Math.min(this.W - 32, bx + ox)), y: -35, hp: ENEMY_POOL[1].hp, maxHp: ENEMY_POOL[1].hp, age: 0, fireCd: 1.0, hitFlash: 0, recoilY: 0, tactic: 'escort' });
          });
        } else {
          s.spawnCd = s.mode === 'bullethell' ? 0.55 : 0.90;
          const cnt = s.mode === 'bullethell' ? 3 : 2;
          for (let k = 0; k < cnt; k++) {
            const spec = ENEMY_POOL[Math.floor(Math.random() * ENEMY_POOL.length)];
            s.enemies.push({ spec, x: 44 + Math.random() * (this.W - 88), y: -60 - k * 42, hp: spec.hp, maxHp: spec.hp, age: Math.random() * 5, fireCd: 0.5 + Math.random() * spec.fire, hitFlash: 0, recoilY: 0, tactic: 'standard' });
          }
        }
      }
    }

    // Player Bullets (4호기 유도 플라즈마 창 추적 포함)
    for (let i = s.bullets.length - 1; i >= 0; i--) {
      const b = s.bullets[i];
      if (b.homing) {
        let tgt = s.boss || s.enemies[0] || null;
        if (tgt) {
          const a = Math.atan2(tgt.y - b.y, tgt.x - b.x);
          b.vx += (Math.cos(a) * 640 - b.vx) * Math.min(1, dt * 8.5);
          b.vy += (Math.sin(a) * 640 - b.vy) * Math.min(1, dt * 8.5);
        }
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < -40 || b.x < -30 || b.x > this.W + 30) s.bullets.splice(i, 1);
    }

    // ★ 아군 유도 미사일 — 정밀 직격 판정 (실제 적/보스 장갑에 닿아야 폭발! 허공 폭발 제거!)
    for (let i = s.missiles.length - 1; i >= 0; i--) {
      const m = s.missiles[i];
      m.life -= dt;
      m.trail.push({ x: m.x, y: m.y });
      if (m.trail.length > 14) m.trail.shift();
      let tgt = null;
      if (s.boss && s.boss.parts) tgt = s.boss.parts.find(pt => pt.hp > 0) ? { x: s.boss.x + s.boss.parts.find(pt => pt.hp > 0).ox, y: s.boss.y + s.boss.parts.find(pt => pt.hp > 0).oy } : s.boss;
      else tgt = s.boss || s.enemies[0] || null;
      if (tgt) {
        const a = Math.atan2(tgt.y - m.y, tgt.x - m.x);
        m.vx += (Math.cos(a) * 560 - m.vx) * Math.min(1, dt * 7.5);
        m.vy += (Math.sin(a) * 560 - m.vy) * Math.min(1, dt * 7.5);
      }
      m.x += m.vx * dt; m.y += m.vy * dt;

      let hit = false;
      for (const e of s.enemies) {
        // 정밀 반경 (실제 동체 크기의 36% 이내 직격!)
        if (Math.hypot(e.x - m.x, e.y - m.y) < e.spec.sz * 0.36) {
          e.hp -= 74; e.hitFlash = 0.08; e.recoilY = 4;
          audio.play('exp_sm', { vol: 0.55, minGapMs: 55 });
          this.spawnExplosion(m.x, m.y, 76, false);
          this.spawnDmgText(m.x, m.y, 74, true);
          s.trauma = Math.min(1, s.trauma + 0.18);
          hit = true; break;
        }
      }
      if (!hit && s.boss) {
        // 보스 파츠 직격 우선 체크 -> 본체 정밀 타원 장갑 직격 체크
        if (s.boss.parts) {
          for (const pt of s.boss.parts) {
            if (pt.hp <= 0) continue;
            const px = s.boss.x + pt.ox, py = s.boss.y + pt.oy;
            if (Math.hypot(px - m.x, py - m.y) < pt.r + 4) {
              pt.hp -= 85;
              audio.play('exp_sm', { vol: 0.60, minGapMs: 50 });
              this.spawnExplosion(m.x, m.y, 82, false);
              if (pt.hp <= 0) {
                audio.play('exp_big', { vol: 0.9, minGapMs: 60 });
                this.spawnExplosion(px, py, 130, true);
                s.trauma = 0.72; this.triggerHitstop(0.065);
                this.spawnDmgText(px, py, 520, true, 'HARDPOINT DESTROYED!');
              }
              hit = true; break;
            }
          }
        }
        if (!hit && this.hitsBossHull(m.x, m.y, 4)) {
          this.hitBoss(78, true, m.x, m.y);
          audio.play('exp_sm', { vol: 0.55, minGapMs: 55 });
          this.spawnExplosion(m.x, m.y, 82, false);
          hit = true;
        }
      }
      if (hit || m.life <= 0) s.missiles.splice(i, 1);
    }

    // Enemies update (빙결 속성 둔화 반영!)
    for (let i = s.enemies.length - 1; i >= 0; i--) {
      const e = s.enemies[i];
      e.age += eDt;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
      const slowFac = e.slowTimer > 0 ? 0.48 : 1.0;
      if (e.recoilY > 0) e.recoilY = Math.max(0, e.recoilY - dt * 28);

      if (e.tactic === 'flank') {
        if (e.hoverTime > 0) { e.x += (e.tx - e.x) * Math.min(1, eDt * 3.8); e.y += (e.ty - e.y) * Math.min(1, eDt * 3.8); e.hoverTime -= eDt; }
        else e.y += 160 * eDt;
      } else if (e.tactic === 'vform') {
        e.y += e.spec.spd * 1.18 * slowFac * eDt; e.x += (e.vx || 0) * eDt;
        e.x = Math.max(24, Math.min(this.W - 24, e.x));
      } else {
        e.y += e.spec.spd * slowFac * eDt;
        if (e.spec.role === 'dart') e.x += Math.sin(e.age * 3.5) * 95 * eDt;
        e.x = Math.max(28, Math.min(this.W - 28, e.x));
      }

      e.fireCd -= eDt * slowFac;
      if (e.fireCd <= 0 && e.y > 24 && e.y < this.H * 0.68) {
        e.fireCd = s.mode === 'bullethell' ? e.spec.fire * 0.68 : e.spec.fire;
        const ang = Math.atan2(p.y - e.y, p.x - e.x);
        if (s.mode === 'bullethell') {
          for (let k = -2; k <= 2; k++) {
            const a = ang + k * 0.18;
            s.eBullets.push({ x: e.x, y: e.y + 14, vx: Math.cos(a) * 195, vy: Math.sin(a) * 195, r: 5.5, col: '#ff3b6b', grazed: false });
          }
        } else {
          s.eBullets.push({ x: e.x, y: e.y + 14, vx: Math.cos(ang) * 210, vy: Math.sin(ang) * 210, r: 5, col: '#ff6640', grazed: false });
          if (e.spec.role === 'commander' || e.spec.role === 'gunship') {
            s.eBullets.push({ x: e.x, y: e.y + 14, vx: Math.cos(ang - 0.22) * 190, vy: Math.sin(ang - 0.22) * 190, r: 4.5, col: '#ffaa40', grazed: false });
            s.eBullets.push({ x: e.x, y: e.y + 14, vx: Math.cos(ang + 0.22) * 190, vy: Math.sin(ang + 0.22) * 190, r: 4.5, col: '#ffaa40', grazed: false });
          }
        }
      }

      for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
        const b = s.bullets[bi];
        if (Math.hypot(b.x - e.x, b.y - e.y) < e.spec.sz * 0.38) {
          e.hp -= b.dmg; e.hitFlash = 0.06; e.recoilY = Math.min(5, (e.recoilY || 0) + 2.5);
          if (b.cryo) e.slowTimer = 2.6;
          if (b.burn && Math.random() < 0.35) this.spawnExplosion(b.x, b.y, 44, false);
          for (let sk = 0; sk < 3; sk++) {
            const sa = Math.PI * 0.5 + (Math.random() - 0.5) * 1.6;
            s.sparks.push({ x: b.x, y: b.y, vx: Math.cos(sa) * (90 + Math.random() * 110), vy: Math.sin(sa) * (70 + Math.random() * 90), col: sk === 0 ? '#ffffff' : b.col, life: 0.18 });
          }
          if (b.chain && b.chain > 0) {
            audio.play('thunder', { vol: 0.42, pitchMin: 0.9, pitchMax: 1.15, minGapMs: 140 });
            let cx = e.x, cy = e.y;
            const hitSet = new Set([e]);
            for (let j = 0; j < b.chain; j++) {
              const nxt = s.enemies.find(oe => !hitSet.has(oe) && oe.hp > 0 && Math.hypot(oe.x - cx, oe.y - cy) < 190);
              if (!nxt) break;
              hitSet.add(nxt);
              nxt.hp -= b.dmg * 0.72; nxt.hitFlash = 0.08;
              this.spawnArc(cx, cy, nxt.x, nxt.y, '#38f0ff', 2.4, 1);
              cx = nxt.x; cy = nxt.y;
            }
          }
          if (b.pierce > 0) b.pierce--;
          else s.bullets.splice(bi, 1);
          if (e.hp <= 0) break;
        }
      }

      if (e.hp <= 0) {
        s.kills++;
        s.score += e.spec.score * s.combo;
        const isBig = e.spec.role === 'commander' || e.spec.role === 'gunship';
        audio.play(isBig ? 'exp_big' : 'exp_sm', { vol: isBig ? 0.72 : 0.54, minGapMs: 45 });
        this.spawnExplosion(e.x, e.y, isBig ? 115 : 74, isBig);
        s.trauma = Math.min(1, s.trauma + (isBig ? 0.35 : 0.14));
        if (s.mode === 'military') {
          s.skills.nuke = Math.min(100, s.skills.nuke + 3);
          s.skills.barrage = Math.min(100, s.skills.barrage + 4);
        } else if (s.mode === 'bullethell') s.hyperGauge = Math.min(100, s.hyperGauge + 2.5);
        // ★ 100배 고급 블렌더 3D 에너지 코어 캡슐 드롭! (실드/화기/전술 3종)
        if (e.dropCrate || isBig || Math.random() < 0.14) {
          const r = Math.random();
          const kind = r < 0.38 ? 'weapon' : (r < 0.72 ? 'shield' : 'tactical');
          s.pickups.push({ x: e.x, y: e.y, kind, rot: 0 });
        }
        s.enemies.splice(i, 1);
      } else if (e.y > this.H + 60) s.enemies.splice(i, 1);
    }

    // ★ 100배 고급 3D 에너지 코어 캡슐 — 기체 근처 자기장 흡인 + 즉시 강화!
    for (let i = s.pickups.length - 1; i >= 0; i--) {
      const pk = s.pickups[i];
      pk.rot = (pk.rot || 0) + dt * 2.4;
      const dist = Math.hypot(pk.x - p.x, pk.y - p.y);
      if (dist < 145) {
        // 자기장 트랙터 빔 흡인!
        const ang = Math.atan2(p.y - pk.y, p.x - pk.x);
        pk.x += Math.cos(ang) * 380 * dt;
        pk.y += Math.sin(ang) * 380 * dt;
      } else {
        pk.y += 72 * dt;
      }
      if (dist < 38) {
        audio.play('graze', { vol: 0.9, pitchMin: 0.85, pitchMax: 1.05 });
        if (pk.kind === 'weapon') {
          s.weaponLv = Math.min(4, s.weaponLv + 1);
          this.cb.onAlert && this.cb.onAlert(`🔥 화기 과충전 코어 확보! 주포 LV.${s.weaponLv}`, false);
        } else if (pk.kind === 'shield') {
          p.hp = Math.min(p.maxHp, p.hp + 48);
          this.cb.onAlert && this.cb.onAlert('💚 나노 실드 코어 확보! 기체 내구도 +48', false);
        } else {
          s.skills.nuke = Math.min(100, s.skills.nuke + 38);
          s.skills.emp = Math.min(100, s.skills.emp + 45);
          s.skills.barrage = Math.min(100, s.skills.barrage + 48);
          this.cb.onAlert && this.cb.onAlert('⚡ 전술 에너지 코어 확보! 필살기 급속 충전!', false);
        }
        s.pickups.splice(i, 1);
      } else if (pk.y > this.H + 40) s.pickups.splice(i, 1);
    }

    // ★ 초거대 보스 5종 복합 전술 패턴 업데이트!
    if (s.boss) {
      const b = s.boss;
      b.age += eDt;
      if (b.hitFlash > 0) b.hitFlash -= dt;
      if (b.recoilY > 0) b.recoilY = Math.max(0, b.recoilY - dt * 24);
      if (b.y < b.targetY) b.y += 58 * eDt;
      else b.x = this.W * 0.5 + Math.sin(b.age * 0.65) * (this.W * (s.mode === 'military' ? 0.08 : 0.22));

      if (b.phase === 1 && b.hp / b.maxHp <= 0.42) {
        b.phase = 2;
        s.trauma = 0.65;
        audio.play('exp_big', { vol: 0.85 });
        this.cb.onAlert && this.cb.onAlert('🔥 보스 PHASE 2 폭주! 전 포문·열선 레이저 총공세!', true);
      }

      // 1) 개별 중포탑 4기 조준 사격 + VLS 미사일 사일로 2기 연기 유도 미사일 발사!
      if (b.parts) {
        for (const pt of b.parts) {
          const px = b.x + pt.ox, py = b.y + pt.oy;
          if (pt.hp <= 0) {
            if (Math.random() < 0.28) s.smoke.push({ x: px, y: py, vx: (Math.random() - 0.5) * 16, vy: -26, r: 9, life: 0.9 });
            continue;
          }
          if (b.y >= b.targetY - 15) {
            pt.fireCd -= eDt * (b.phase === 2 ? 1.35 : 1.0);
            if (pt.fireCd <= 0) {
              if (pt.kind === 'turret') {
                pt.fireCd = 1.45;
                const a = Math.atan2(p.y - py, p.x - px);
                // 포탑 쌍열 포신에서 직접 발사되는 2연발 철갑탄!
                s.eBullets.push({ x: px - 5, y: py + 10, vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, r: 5.0, col: '#ffb840', grazed: false });
                s.eBullets.push({ x: px + 5, y: py + 10, vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, r: 5.0, col: '#ffb840', grazed: false });
              } else {
                // VLS 수직 미사일 포드: 검은 연기 꼬리를 남기는 곡선 유도 미사일!
                pt.fireCd = 3.2;
                audio.play('missile', { vol: 0.42, pitchMin: 0.78, pitchMax: 0.88, minGapMs: 180 });
                s.eMissiles.push({ x: px, y: py, vx: (pt.ox < 0 ? -90 : 90), vy: 95, hp: 35, life: 4.5, trail: [] });
              }
            }
          }
          for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
            const bl = s.bullets[bi];
            if (Math.hypot(bl.x - px, bl.y - py) < pt.r + 6) {
              pt.hp -= bl.dmg;
              s.bullets.splice(bi, 1);
              if (pt.hp <= 0) {
                audio.play('exp_big', { vol: 0.9, minGapMs: 60 });
                this.spawnExplosion(px, py, 130, true);
                s.trauma = 0.72; this.triggerHitstop(0.065);
                this.spawnDmgText(px, py, 520, true, 'HARDPOINT DESTROYED!');
              }
            }
          }
        }
      }

      // 2) 보스 본체 복합 패턴 (교차 링 탄막 · 고속 관통 3연사 · 중앙 코어 열선 레이저!)
      b.patternTimer -= eDt;
      if (b.patternTimer <= 0) { b.patternTimer = 4.2; b.patternIdx = (b.patternIdx + 1) % 3; }

      b.fireCd -= eDt;
      if (b.fireCd <= 0 && b.y >= b.targetY - 15) {
        const angP = Math.atan2(p.y - b.y, p.x - b.x);
        const p2 = b.phase === 2;
        if (s.mode === 'military') {
          if (b.patternIdx === 0) {
            // 교차 회전 대공포 탄막 링
            b.fireCd = p2 ? 0.65 : 0.88;
            const cnt = p2 ? 12 : 9;
            for (let k = 0; k < cnt; k++) {
              const a = b.age * 1.5 + (Math.PI * 2 * k) / cnt;
              s.eBullets.push({ x: b.x, y: b.y + 18, vx: Math.cos(a) * 195, vy: Math.sin(a) * 195, r: 5.4, col: k % 2 ? '#ff6a30' : '#ffd24c', grazed: false });
            }
          } else if (b.patternIdx === 1) {
            // 엇갈린 부채꼴 쌍파동 탄막
            b.fireCd = p2 ? 0.55 : 0.75;
            for (let k = -3; k <= 3; k++) {
              const a = angP + k * 0.14 + Math.sin(b.age * 3) * 0.08;
              s.eBullets.push({ x: b.x, y: b.y + 28, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 5.5, col: '#ff4838', grazed: false });
            }
          } else {
            // 초고속 조준 철갑 3연발
            b.fireCd = p2 ? 0.42 : 0.58;
            for (let k = -1; k <= 1; k++) {
              const a = angP + k * 0.07;
              s.eBullets.push({ x: b.x, y: b.y + 34, vx: Math.cos(a) * 320, vy: Math.sin(a) * 320, r: 6.0, col: '#ff2a38', grazed: false });
            }
          }
        } else if (s.mode === 'cyberpunk') {
          b.fireCd = 0.72;
          for (let k = 0; k < 12; k++) {
            const a = b.age * 1.4 + (Math.PI * 2 * k) / 12;
            s.eBullets.push({ x: b.x, y: b.y + 10, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, r: 5.5, col: '#38f0ff', grazed: false });
          }
        } else {
          b.fireCd = 0.34;
          for (let k = 0; k < 9; k++) {
            const a = b.age * 2.4 + (Math.PI * 2 * k) / 9;
            s.eBullets.push({ x: b.x, y: b.y + 12, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, r: 5.5, col: k % 2 ? '#ff3b6b' : '#ffe066', grazed: false });
          }
        }
      }

      // 3) 보스 전용 레이저 건(v14_laser_cannon)에서 발사되는 보스 연동 열선 시즈 레이저!
      if ((s.mode === 'military' || s.mode === 'cyberpunk') && b.y >= b.targetY - 15) {
        b.laserCd -= eDt;
        if (b.laserCd <= 0) {
          b.laserCd = b.phase === 2 ? 2.8 : 3.8;
          const col = s.mode === 'military' ? '#ff5518' : '#ff28c8';
          const gx = b.x;
          const gy = b.y + (b.h || b.size) * 0.25 + 16;
          // 보스가 이동해도 레이저 건 총구에서 계속 붙어서 발사되도록 attachBoss: true + dxOff 저장!
          s.beams.push({ x: gx, y: gy, tx: p.x, ty: this.H, dxOff: p.x - gx, warn: 1.05, active: 0.55, col, played: false, attachBoss: true });
        }
      }

      // 아군 총알 -> 보스 본체 정밀 장갑 충돌!
      for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
        const bl = s.bullets[bi];
        if (this.hitsBossHull(bl.x, bl.y, 4)) {
          this.hitBoss(bl.dmg, false, bl.x, bl.y);
          b.recoilY = Math.min(4, (b.recoilY || 0) + 1.4);
          for (let sk = 0; sk < 2; sk++) s.sparks.push({ x: bl.x, y: bl.y, vx: (Math.random() - 0.5) * 160, vy: 60 + Math.random() * 110, col: '#ffe078', life: 0.16 });
          s.bullets.splice(bi, 1);
        }
      }

      if (b.hp <= 0) {
        audio.play('exp_big', { vol: 0.95, minGapMs: 60 });
        s.trauma = 1.0; this.triggerHitstop(0.08);
        this.spawnExplosion(b.x, b.y, 190, true);
        s.score += 18000 * s.combo;
        s.eBullets = []; s.eMissiles = []; s.beams = [];
        s.bossDying = { sprite: b.sprite, x: b.x, y: b.y, w: b.w || b.size, h: b.h || b.size, timer: 2.6, boomCd: 0.12, tilt: 0 };
        s.boss = null;
        this.cb.onAlert && this.cb.onAlert('💥 초거대 공중 요새 격침! 연쇄 대폭발 발생!', true);
        return;
      }
    }

    // 보스 VLS 유도 미사일 업데이트 (아군 탄환으로 요격 가능!)
    for (let i = s.eMissiles.length - 1; i >= 0; i--) {
      const em = s.eMissiles[i];
      em.life -= eDt;
      em.trail.push({ x: em.x, y: em.y });
      if (em.trail.length > 10) em.trail.shift();
      const ang = Math.atan2(p.y - em.y, p.x - em.x);
      em.vx += (Math.cos(ang) * 210 - em.vx) * Math.min(1, eDt * 2.2);
      em.vy += (Math.sin(ang) * 210 - em.vy) * Math.min(1, eDt * 2.2);
      em.x += em.vx * eDt; em.y += em.vy * eDt;
      if (s.empShieldTimer > 0 && Math.hypot(em.x - p.x, em.y - p.y) < 56) {
        this.spawnExplosion(em.x, em.y, 44, false); s.eMissiles.splice(i, 1); continue;
      }
      if (p.invuln <= 0 && Math.hypot(em.x - p.x, em.y - p.y) < 16) {
        this.damagePlayer(20); s.eMissiles.splice(i, 1); continue;
      }
      if (em.life <= 0 || em.y > this.H + 30) s.eMissiles.splice(i, 1);
    }

    // ★ 보스 전용 레이저 건 실시간 연동 업데이트 (보스가 이동해도 레이저 건 끝에서 절대 떨어지지 않음!)
    for (let i = s.beams.length - 1; i >= 0; i--) {
      const bm = s.beams[i];
      if (bm.attachBoss) {
        if (!s.boss) { s.beams.splice(i, 1); continue; }
        const b = s.boss;
        bm.x = b.x;
        bm.y = b.y + (b.h || b.size) * 0.25 + 16 - (b.recoilY || 0);
        // 보스가 좌우 이동할 때 레이저도 레이저 건과 함께 자연스럽게 이동!
        bm.tx = bm.x + (bm.dxOff || 0);
      }
      if (bm.warn > 0) bm.warn -= eDt;
      else {
        if (!bm.played) { bm.played = true; audio.play('railgun', { vol: 0.85, pitchMin: 0.65, pitchMax: 0.74 }); s.trauma = 0.42; }
        bm.active -= eDt;
        // 선분 거리 정밀 피격 판정
        const ldx = bm.tx - bm.x, ldy = bm.ty - bm.y, len2 = ldx * ldx + ldy * ldy || 1;
        const proj = Math.max(0, Math.min(1, ((p.x - bm.x) * ldx + (p.y - bm.y) * ldy) / len2));
        const distToBeam = Math.hypot(p.x - (bm.x + ldx * proj), p.y - (bm.y + ldy * proj));
        if (p.invuln <= 0 && s.empShieldTimer <= 0 && distToBeam < 20) this.damagePlayer(20);
        if (bm.active <= 0) s.beams.splice(i, 1);
      }
    }

    // Enemy Bullets + Graze
    const hitR = s.mode === 'bullethell' ? 7 : 14;
    for (let i = s.eBullets.length - 1; i >= 0; i--) {
      const eb = s.eBullets[i];
      eb.x += eb.vx * eDt; eb.y += eb.vy * eDt;
      if (eb.y > this.H + 30 || eb.y < -30 || eb.x < -30 || eb.x > this.W + 30) { s.eBullets.splice(i, 1); continue; }
      const dist = Math.hypot(eb.x - p.x, eb.y - p.y);
      if (s.empShieldTimer > 0 && dist < 56) { this.spawnExplosion(eb.x, eb.y, 32, false); s.eBullets.splice(i, 1); continue; }
      if (s.mode === 'bullethell' && !eb.grazed && dist < 34 && dist >= hitR) {
        eb.grazed = true; s.grazeCount++; s.combo = Math.min(16, s.combo + 1); s.comboTimer = 3.2;
        s.hyperGauge = Math.min(100, s.hyperGauge + 4.5); s.score += 80 * s.combo;
        audio.play('graze', { vol: 0.55, pitchMin: 0.95, pitchMax: 1.25, minGapMs: 55 });
        this.spawnDmgText(p.x, p.y - 24, 1, true, `GRAZE x${s.combo}!`);
      }
      if (p.invuln <= 0 && dist < hitR) { this.damagePlayer(18); s.eBullets.splice(i, 1); }
    }

    // VFX decay
    for (let i = s.playerBeams.length - 1; i >= 0; i--) { s.playerBeams[i].life -= dt; if (s.playerBeams[i].life <= 0) s.playerBeams.splice(i, 1); }
    for (let i = s.explosions.length - 1; i >= 0; i--) { s.explosions[i].age += dt; if (s.explosions[i].age >= s.explosions[i].dur) s.explosions.splice(i, 1); }
    for (let i = s.smoke.length - 1; i >= 0; i--) { const sm = s.smoke[i]; sm.x += sm.vx * dt; sm.y += sm.vy * dt; sm.r += dt * 18; sm.life -= dt * 1.1; if (sm.life <= 0) s.smoke.splice(i, 1); }
    for (let i = s.sparks.length - 1; i >= 0; i--) { const sp = s.sparks[i]; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt; if (sp.life <= 0) s.sparks.splice(i, 1); }
    for (let i = s.arcs.length - 1; i >= 0; i--) { s.arcs[i].life -= dt; if (s.arcs[i].life <= 0) s.arcs.splice(i, 1); }
    for (let i = s.dmgTexts.length - 1; i >= 0; i--) { const t = s.dmgTexts[i]; t.age += dt; t.y += t.vy * dt; t.vy *= 0.92; t.life -= dt * 1.4; if (t.life <= 0) s.dmgTexts.splice(i, 1); }

    this.cb.onHud && this.cb.onHud(this.hudSnapshot());
  }

  damagePlayer(dmg) {
    const s = this.state, p = s.player;
    p.hp -= dmg; p.invuln = 0.95; s.trauma = 0.55; s.flashAlpha = 0.38; s.flashColor = '#ff2838';
    audio.play('exp_sm', { vol: 0.72, pitchMin: 0.72, pitchMax: 0.85, minGapMs: 80 });
    this.spawnExplosion(p.x, p.y, 70, false);
    if (s.mode === 'bullethell') s.combo = 1;
    if (p.hp <= 0) {
      p.hp = 0; this.running = false; audio.stopBgm(); audio.play('exp_big', { vol: 0.9 });
      this.cb.onHud && this.cb.onHud(this.hudSnapshot());
      this.cb.onFinish && this.cb.onFinish({ victory: false, mode: s.mode, score: Math.round(s.score) });
    }
  }

  draw() {
    const s = this.state;
    if (!s) return;
    const ctx = this.ctx, W = this.W, H = this.H, p = s.player;

    ctx.save();
    if (s.trauma > 0.005) {
      const m = s.trauma * s.trauma * 18;
      ctx.translate((Math.random() * 2 - 1) * m, (Math.random() * 2 - 1) * m);
    }

    // 1) Map
    ctx.fillStyle = '#04080f'; ctx.fillRect(0, 0, W, H);
    const mapImg = this.img(s.cfg.mapUrl);
    if (mapImg && mapImg.naturalWidth > 0) {
      const zoom = 1.24, dw = W * zoom, ox = -(dw - W) * 0.5;
      const dh = Math.max(H * zoom, mapImg.naturalHeight * (dw / mapImg.naturalWidth));
      const yLoop = s.mapY % dh;
      ctx.drawImage(mapImg, ox, yLoop - dh, dw, dh);
      ctx.drawImage(mapImg, ox, yLoop, dw, dh);
      ctx.fillStyle = s.mode === 'military' ? 'rgba(10, 14, 18, 0.34)' : (s.mode === 'cyberpunk' ? 'rgba(5, 10, 26, 0.68)' : 'rgba(18, 4, 14, 0.62)');
      ctx.fillRect(0, 0, W, H);
    }
    if (s.slowmoTimer > 0) { ctx.fillStyle = 'rgba(20, 90, 180, 0.24)'; ctx.fillRect(0, 0, W, H); }

    // 1-B) ★ 100배 근사한 블렌더 512px 실사 바닥 원소 지형 (물·불·번개)
    this.elem.drawGroundFields(ctx, url => this.img(url));

    // 2) Smoke
    for (const sm of s.smoke) {
      ctx.fillStyle = `rgba(18, 18, 22, ${Math.max(0, sm.life * 0.55)})`;
      ctx.beginPath(); ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2); ctx.fill();
    }

    // 3) Enemies with TRUE EXACT SILHOUETTE SHADOWS!
    for (const e of s.enemies) {
      const sh = this.getShadow(e.spec.sprite);
      if (sh) {
        ctx.save(); ctx.globalAlpha = 0.44;
        ctx.drawImage(sh, e.x - e.spec.sz * 0.46 + 16, e.y - e.spec.sz * 0.46 + 22, e.spec.sz * 0.92, e.spec.sz * 0.92);
        ctx.restore();
      }
      const im = this.img(e.spec.sprite);
      ctx.save();
      if (e.hitFlash > 0) ctx.filter = 'brightness(2.8)';
      if (im) ctx.drawImage(im, e.x - e.spec.sz / 2, e.y - e.spec.sz / 2 - (e.recoilY || 0), e.spec.sz, e.spec.sz);
      ctx.restore();
    }

    // ★ 100배 고급 블렌더 3D 에너지 코어 캡슐 + 회전 홀로그램 외곽 링 + 자기장 광선!
    for (const pk of s.pickups) {
      const spUrl = pk.kind === 'weapon' ? 'assets/sprites/pickup_weapon_core.png'
        : (pk.kind === 'shield' ? 'assets/sprites/pickup_shield_core.png' : 'assets/sprites/pickup_tactical_core.png');
      const col = pk.kind === 'weapon' ? '#ff8e28' : (pk.kind === 'shield' ? '#30f598' : '#38e8ff');
      const im = this.img(spUrl);

      ctx.save();
      // 기체 근처 진입 시 자기장 트랙터 빔 연결선
      const d = Math.hypot(pk.x - p.x, pk.y - p.y);
      if (d < 145) {
        ctx.strokeStyle = col; ctx.globalAlpha = 0.55; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(pk.x, pk.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // 은은한 방사형 후광
      const hg = ctx.createRadialGradient(pk.x, pk.y, 4, pk.x, pk.y, 26);
      hg.addColorStop(0, col); hg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.42; ctx.fillStyle = hg;
      ctx.beginPath(); ctx.arc(pk.x, pk.y, 26, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;

      // 회전 홀로그램 외곽 아크
      ctx.translate(pk.x, pk.y);
      ctx.strokeStyle = col; ctx.lineWidth = 1.6;
      for (let k = 0; k < 2; k++) {
        const a = pk.rot + k * Math.PI;
        ctx.beginPath(); ctx.arc(0, 0, 21, a, a + 1.2); ctx.stroke();
      }
      // 블렌더 3D PBR 에너지 캡슐 본체
      if (im) ctx.drawImage(im, -18, -18, 36, 36);
      ctx.restore();
    }

    // 4) Colossal Boss with TRUE EXACT SILHOUETTE SHADOW!
    const drawFortress = (obj, tilt = 0) => {
      const bw = obj.w || obj.size, bh = obj.h || obj.size, ry = obj.recoilY || 0;
      ctx.save();
      ctx.translate(obj.x, obj.y - ry);
      if (tilt) ctx.rotate(tilt);

      // ★ 형체와 100% 동일한 초거대 공중요새 실루엣 그림자!
      const bSh = this.getShadow(obj.sprite);
      if (bSh) {
        ctx.save(); ctx.globalAlpha = 0.54;
        ctx.drawImage(bSh, -bw * 0.48 + 26, -bh * 0.48 + 42, bw * 0.96, bh * 0.96);
        ctx.restore();
      }
      if (s.mode === 'military') {
        [-0.29, -0.20, -0.13, -0.06, 0.06, 0.13, 0.20, 0.29].forEach(rx => {
          const fl = 20 + Math.random() * 18, fx = rx * bw, fy = -bh * 0.42;
          const fg = ctx.createLinearGradient(fx, fy, fx, fy - fl);
          fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.35, '#ff8818'); fg.addColorStop(1, 'rgba(255,40,0,0)');
          ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(fx - 5, fy); ctx.lineTo(fx + 5, fy); ctx.lineTo(fx, fy - fl); ctx.closePath(); ctx.fill();
        });
      }
      const bim = this.img(obj.sprite);
      if (obj.hitFlash > 0) ctx.filter = 'brightness(2.0)';
      if (bim) ctx.drawImage(bim, -bw / 2, -bh / 2, bw, bh);
      ctx.filter = 'none';

      // ★ 보스 전방 중앙 전용 블렌더 3D 레이저 발사 건(v14_laser_cannon.png) 장착!
      const lgImg = this.img('assets/sprites/v14_laser_cannon.png');
      if (lgImg && (s.mode === 'military' || s.mode === 'cyberpunk')) {
        ctx.save();
        ctx.translate(0, bh * 0.25);
        const aimBeam = s.beams.find(bm => bm.attachBoss);
        if (aimBeam) {
          const ang = Math.atan2(aimBeam.ty - aimBeam.y, aimBeam.tx - aimBeam.x) - Math.PI / 2;
          ctx.rotate(Math.max(-0.55, Math.min(0.55, ang)));
        }
        ctx.drawImage(lgImg, -22, -16, 44, 44);
        ctx.restore();
      }
      ctx.restore();
    };

    if (s.bossDying) drawFortress(s.bossDying, s.bossDying.tilt);
    if (s.boss) {
      const b = s.boss;
      drawFortress(b, 0);
      if (b.parts) {
        const tImg = this.img('assets/sprites/v11_turret_heavy.png');
        for (const pt of b.parts) {
          const px = b.x + pt.ox, py = b.y + pt.oy - (b.recoilY || 0);
          if (pt.hp <= 0) {
            ctx.fillStyle = 'rgba(10, 6, 4, 0.9)'; ctx.beginPath(); ctx.arc(px, py, pt.r * 0.58, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255, 110, 20, 0.85)' : 'rgba(255, 210, 70, 0.8)';
            ctx.beginPath(); ctx.arc(px + (Math.random() - 0.5) * 4, py + (Math.random() - 0.5) * 4, pt.r * 0.34, 0, Math.PI * 2); ctx.fill();
          } else {
            if (pt.kind === 'turret' && tImg) {
              ctx.save(); ctx.translate(px, py); ctx.rotate(Math.atan2(p.y - py, p.x - px) - Math.PI / 2);
              ctx.drawImage(tImg, -pt.r * 1.15, -pt.r * 1.15, pt.r * 2.3, pt.r * 2.3); ctx.restore();
            } else {
              ctx.strokeStyle = pt.col; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(px, py, pt.r * 0.72, 0, Math.PI * 2); ctx.stroke();
            }
            ctx.fillStyle = 'rgba(0,0,0,0.78)'; ctx.fillRect(px - 17, py - pt.r - 7, 34, 4.5);
            ctx.fillStyle = pt.col; ctx.fillRect(px - 17, py - pt.r - 7, 34 * (pt.hp / pt.maxHp), 4.5);
          }
        }
      }
    }

    // ★ 정밀 궤도 포격 조준점 & 낙하 텅스텐 탄두
    for (const od of s.orbitalDrops) {
      if (od.delay > 0) continue;
      ctx.save();
      ctx.strokeStyle = '#ff4248'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(od.tx, od.ty, 18, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(od.tx - 24, od.ty); ctx.lineTo(od.tx + 24, od.ty); ctx.moveTo(od.tx, od.ty - 24); ctx.lineTo(od.tx, od.ty + 24); ctx.stroke();
      ctx.fillStyle = '#fff5cc'; ctx.shadowColor = '#ff8818'; ctx.shadowBlur = 16;
      ctx.fillRect(od.tx - 4, od.y - 36, 8, 36);
      ctx.restore();
    }

    // ★ 기체 정밀 직격 레이저 / 빙결 헬릭스 빔 (기수 -> 적/보스 장갑 표면 정확히 정지!)
    for (const pb of s.playerBeams) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, pb.life * 7);
      if (pb.kind === 'helix') {
        const dx = pb.x2 - pb.x1, dy = pb.y2 - pb.y1;
        ctx.strokeStyle = '#e0fbff'; ctx.shadowColor = '#38e8ff'; ctx.shadowBlur = 14; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(pb.x1, pb.y1); ctx.lineTo(pb.x2, pb.y2); ctx.stroke();
        ctx.strokeStyle = '#38e8ff'; ctx.lineWidth = 2;
        for (const sign of [-1, 1]) {
          ctx.beginPath();
          for (let i = 0; i <= 18; i++) {
            const t = i / 18;
            const px = pb.x1 + dx * t + Math.sin(t * Math.PI * 6 + s.time * 28) * 10 * sign;
            const py = pb.y1 + dy * t;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      } else {
        // ★ 5호기 황금 궤도 레이저도 기수 총구에서 얇게 시작 -> 점차 두꺼워지는 콘 빔 연출!
        this.drawTaperedBeam(ctx, pb.x1, pb.y1, pb.x2, pb.y2, pb.col, 3.0, 15.0);
      }
      // 정확한 직격 지점 백열 광점!
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(pb.x2, pb.y2, 9, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 5) ★ 보스 전용 레이저 건 점진 확장 콘 빔 (시작은 총구 크기에 맞게 얇고 -> 점차 두꺼워지는 실제 레이저!)
    for (const bm of s.beams) {
      ctx.save();
      if (bm.warn > 0) {
        // 총구 에너지 집속 차지 플레어 + 정밀 예고선
        const chargeR = 6 + (1.05 - bm.warn) * 18;
        const cg = ctx.createRadialGradient(bm.x, bm.y, 1, bm.x, bm.y, chargeR);
        cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.45, bm.col); cg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(bm.x, bm.y, chargeR, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = bm.col; ctx.globalAlpha = 0.7; ctx.lineWidth = 1.8; ctx.setLineDash([7, 6]);
        ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(bm.tx, bm.ty); ctx.stroke();
      } else {
        this.drawTaperedBeam(ctx, bm.x, bm.y, bm.tx, bm.ty, bm.col, 4.0, 26.0);
      }
      ctx.restore();
    }
    for (const a of s.arcs) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, a.life * 4.5);
      ctx.strokeStyle = a.col; ctx.shadowColor = a.col; ctx.shadowBlur = 14; ctx.lineWidth = a.w;
      ctx.beginPath(); a.pts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = a.w * 0.4; ctx.stroke();
      ctx.restore();
    }

    // 6) Player & Boss Smoke-Trailing Missiles
    for (const m of s.missiles) {
      if (m.trail.length > 1) {
        ctx.strokeStyle = 'rgba(230, 238, 245, 0.55)'; ctx.lineWidth = 4;
        ctx.beginPath(); m.trail.forEach((tp, idx) => idx === 0 ? ctx.moveTo(tp.x, tp.y) : ctx.lineTo(tp.x, tp.y)); ctx.stroke();
      }
      ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(m.x, m.y, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    for (const em of s.eMissiles) {
      if (em.trail.length > 1) {
        ctx.strokeStyle = 'rgba(255, 110, 60, 0.48)'; ctx.lineWidth = 3.5;
        ctx.beginPath(); em.trail.forEach((tp, idx) => idx === 0 ? ctx.moveTo(tp.x, tp.y) : ctx.lineTo(tp.x, tp.y)); ctx.stroke();
      }
      ctx.fillStyle = '#ff3848'; ctx.beginPath(); ctx.arc(em.x, em.y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(em.x, em.y, 2.2, 0, Math.PI * 2); ctx.fill();
    }

    // 7) 기체별 색다른 발사체 모양 렌더링 (레일건/소이탄/크리스탈/플라즈마 창)
    for (const b of s.bullets) {
      ctx.save();
      ctx.fillStyle = b.col; ctx.shadowColor = b.col; ctx.shadowBlur = 11;
      if (b.shape === 'crystal') {
        ctx.translate(b.x, b.y);
        ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(5, 0); ctx.lineTo(0, 10); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
      } else if (b.shape === 'lance') {
        const ang = Math.atan2(b.vy, b.vx) + Math.PI / 2;
        ctx.translate(b.x, b.y); ctx.rotate(ang);
        ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(4, 10); ctx.lineTo(0, 6); ctx.lineTo(-4, 10); ctx.closePath(); ctx.fill();
      } else {
        ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(b.x - b.w * 0.25, b.y - b.h * 0.4, b.w * 0.5, b.h * 0.7);
      }
      ctx.restore();
    }
    for (const eb of s.eBullets) {
      ctx.save();
      ctx.fillStyle = eb.col; ctx.shadowColor = eb.col; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r * 0.48, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 8) Player Fighter with TRUE EXACT SILHOUETTE SHADOW (matching left/right bank tilt!)
    const bank = p.dx < -3 ? 'left' : (p.dx > 3 ? 'right' : 'center');
    const pUrl = s.fighter.sprites[bank];
    const pSh = this.getShadow(pUrl);
    if (pSh) {
      ctx.save(); ctx.globalAlpha = 0.46;
      ctx.drawImage(pSh, p.x - 33 + 16, p.y - 33 + 22, 66, 66);
      ctx.restore();
    }
    if (p.muzzleFlash > 0) {
      const mg = ctx.createRadialGradient(p.x, p.y - 32, 2, p.x, p.y - 32, 22);
      mg.addColorStop(0, '#ffffff'); mg.addColorStop(0.5, s.fighter.accent); mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(p.x, p.y - 32, 22, 0, Math.PI * 2); ctx.fill();
    }
    const pim = this.img(pUrl);
    ctx.save();
    if (p.invuln > 0 && Math.floor(s.time * 16) % 2 === 0) ctx.globalAlpha = 0.45;
    if (pim) ctx.drawImage(pim, p.x - 36, p.y - 36, 72, 72);
    ctx.restore();

    // ★ 100배 고급 지상 원소 흡수 플라즈마 스트림 + 기체 하단 회전 홀로그램 HUD 링 + 교차 충격파
    this.elem.drawPlayerAuraAndStreams(ctx, p, W, H);

    if (s.empShieldTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#56f0ff'; ctx.lineWidth = 3.5; ctx.shadowColor = '#56f0ff'; ctx.shadowBlur = 18;
      ctx.fillStyle = 'rgba(56, 240, 255, 0.14)';
      ctx.beginPath(); ctx.arc(p.x, p.y, 52, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    if (s.mode === 'bullethell') {
      ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#ff3b6b'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    }

    // 9) Volumetric Fireball Explosions, Sparks, Damage Popups
    for (const ex of s.explosions) {
      const fIdx = Math.min(7, Math.floor((ex.age / ex.dur) * 8));
      const eim = this.img(EXP_FRAMES[fIdx]);
      if (!eim) continue;
      ctx.save(); ctx.translate(ex.x, ex.y); ctx.rotate(ex.rot);
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(eim, -ex.size / 2, -ex.size / 2, ex.size, ex.size);
      ctx.restore();
    }
    for (const sp of s.sparks) {
      ctx.fillStyle = sp.col; ctx.globalAlpha = Math.max(0, sp.life * 2);
      ctx.fillRect(sp.x - 1.5, sp.y - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1;
    for (const t of s.dmgTexts) {
      ctx.save();
      const pop = t.age < 0.1 ? (0.75 + (t.age / 0.1) * 0.65) : 1.0;
      ctx.translate(t.x, t.y); ctx.scale(pop, pop); ctx.globalAlpha = Math.max(0, t.life);
      ctx.font = t.crit ? '900 16px "Malgun Gothic", sans-serif' : '700 12px "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#12080a';
      ctx.strokeText(t.txt, 0, 0); ctx.fillStyle = t.crit ? '#ffe45e' : '#ffffff'; ctx.fillText(t.txt, 0, 0);
      ctx.restore();
    }

    if (s.bossWarning > 0) {
      const a = 0.25 + Math.abs(Math.sin(s.time * 9)) * 0.28;
      ctx.strokeStyle = `rgba(255, 32, 48, ${a})`; ctx.lineWidth = 18; ctx.strokeRect(0, 0, W, H);
    }
    if (s.flashAlpha > 0) {
      ctx.fillStyle = s.flashColor; ctx.globalAlpha = s.flashAlpha; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // ★ 레이저 건에서 얇게 시작해 점차 두꺼워지는 실제 광학 콘 빔 렌더링!
  drawTaperedBeam(ctx, x1, y1, x2, y2, col, startW = 4, endW = 24) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    // 시작점(총구)에서 165px 구간에 걸쳐 얇은 빔이 점차 최대 두께로 확장!
    const tExpand = Math.min(1, 165 / len);
    const mx = x1 + dx * tExpand, my = y1 + dy * tExpand;

    const poly = (w0, w1, fill, blur) => {
      ctx.save();
      ctx.fillStyle = fill;
      if (blur) { ctx.shadowColor = col; ctx.shadowBlur = blur; }
      ctx.beginPath();
      ctx.moveTo(x1 + nx * w0 * 0.5, y1 + ny * w0 * 0.5);
      ctx.lineTo(mx + nx * w1 * 0.5, my + ny * w1 * 0.5);
      ctx.lineTo(x2 + nx * w1 * 0.5, y2 + ny * w1 * 0.5);
      ctx.lineTo(x2 - nx * w1 * 0.5, y2 - ny * w1 * 0.5);
      ctx.lineTo(mx - nx * w1 * 0.5, my - ny * w1 * 0.5);
      ctx.lineTo(x1 - nx * w0 * 0.5, y1 - ny * w0 * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    poly(startW * 1.4, endW, col, 22);
    poly(startW * 0.6, endW * 0.38, '#ffffff', 8);
    // 레이저 건 총구 광학 렌즈 플레어
    const mg = ctx.createRadialGradient(x1, y1, 1, x1, y1, startW * 3.8);
    mg.addColorStop(0, '#ffffff'); mg.addColorStop(0.45, col); mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(x1, y1, startW * 3.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
