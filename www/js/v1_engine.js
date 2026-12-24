// ============================================================================
// SKY AEGIS v1.0 — 3-Version AAA Overhaul Engine
//  - Mode A ('military'):   Cinematic Military-SF (30mm Gatling, Smoke Missiles, 3 Active Skills: Nuke/EMP/Barrage, 4-Hardpoint Dreadnought)
//  - Mode B ('cyberpunk'):  Dark Cyberpunk Tactical (Twin Railgun, Rolling Thunder Lightning, Roguelite 3-Card Tactical Drafts, Orbital Spire Boss)
//  - Mode C ('bullethell'): Hyper Bullet-Hell (Graze Combo x16, Bullet-Time Slowmo, Hyper Overdrive Bullet-Cancel, Crimson Seraphim Sovereign)
//  - Shared AAA Core: 8-frame volumetric fireball VFX, real studio-mastered MP3 SFX/BGM, massive boss ground shadows, muzzle flashes, flash exposure
// ============================================================================

import { audio } from './v1_audio.js';

const EXP_FRAMES = Array.from({ length: 8 }, (_, i) => `assets/vfx/fx_exp_${i}.png`);

export const MODE_CONFIGS = {
  military: {
    id: 'military',
    accent: '#ff9b38',
    mapUrl: 'assets/maps/map_cheonan_yauri.jpg',
    playerSprites: {
      center: 'assets/sprites/player_fighter_02_center.png',
      left:   'assets/sprites/player_fighter_02_left.png',
      right:  'assets/sprites/player_fighter_02_right.png'
    },
    bossSprite: 'assets/sprites/boss_v1_military.png',
    bossName: '철갑 공중 전함 · 타이탄 드레드노트',
    title: '버전 A · 시네마틱 밀리터리 SF',
    subtitle: '30mm 개틀링 · 유도 미사일 · 액티브 필살기 3종(핵폭격/EMP/궤도포격)'
  },
  cyberpunk: {
    id: 'cyberpunk',
    accent: '#28e8ff',
    mapUrl: 'assets/maps/map_cheonan_cheonhoji.jpg',
    playerSprites: {
      center: 'assets/sprites/player_fighter_04_center.png',
      left:   'assets/sprites/player_fighter_04_left.png',
      right:  'assets/sprites/player_fighter_04_right.png'
    },
    bossSprite: 'assets/sprites/boss_v1_cyberpunk.png',
    bossName: '궤도 레일건 요새 · 네온 스파이어',
    title: '버전 B · 다크 사이버펑크 전술전',
    subtitle: '트윈 레일건 · 테슬라 낙뢰 · 실시간 로그라이트 전술 카드 3택1'
  },
  bullethell: {
    id: 'bullethell',
    accent: '#ff3b6b',
    mapUrl: 'assets/maps/map_cheonan_independence.jpg',
    playerSprites: {
      center: 'assets/sprites/player_fighter_05_center.png',
      left:   'assets/sprites/player_fighter_05_left.png',
      right:  'assets/sprites/player_fighter_05_right.png'
    },
    bossSprite: 'assets/sprites/boss_v1_bullethell.png',
    bossName: '크림슨 세라핌 소버린',
    title: '버전 C · 초고속 탄막 슈팅',
    subtitle: '그레이즈(스치기) x16 콤보 · 불릿 타임 슬로우모션 · 하이퍼 오버드라이브'
  }
};

export const CYBER_CARDS = [
  { id: 'chain',    icon: '⚡', title: '테슬라 연쇄 낙뢰 +2', desc: '레일건 적중 시 주변 적 2기에게 추가 고압 낙뢰 방전' },
  { id: 'rail',     icon: '🔫', title: '레일건 3열 관통 확장', desc: '주포 관통 레일건 탄수 +1 및 관통 위력 +30%' },
  { id: 'drones',   icon: '🛸', title: '사이버 공격 드론 +2', desc: '기체 양옆에서 자동 조준 사격하는 전술 드론 배치' },
  { id: 'overclk',  icon: '🔋', title: '무기 오버클럭 +28%', desc: '모든 무기 연사 속도 28% 가속 및 크리티컬 확률 상승' },
  { id: 'cryo',     icon: '❄️', title: '크라이오 빙결 펄스', desc: '적 이동·탄속 35% 영구 둔화 + 실드 즉시 40 회복' },
  { id: 'orbital',  icon: '☄️', title: '플라즈마 과충전 코어', desc: '적 격추 시 주변 120px 연쇄 플라즈마 폭발 발생' }
];

const ENEMY_POOL = [
  { sprite: 'assets/sprites/enemy_01.png', hp: 38,  spd: 145, sz: 50, score: 150, fire: 1.65, role: 'dart' },
  { sprite: 'assets/sprites/enemy_03.png', hp: 92,  spd: 86,  sz: 68, score: 260, fire: 1.45, role: 'bomber' },
  { sprite: 'assets/sprites/enemy_04.png', hp: 145, spd: 68,  sz: 78, score: 380, fire: 1.25, role: 'gunship' },
  { sprite: 'assets/sprites/enemy_06.png', hp: 115, spd: 78,  sz: 72, score: 320, fire: 1.50, role: 'missile' },
  { sprite: 'assets/sprites/enemy_07.png', hp: 78,  spd: 105, sz: 64, score: 300, fire: 1.85, role: 'sniper' },
  { sprite: 'assets/sprites/enemy_10.png', hp: 220, spd: 75,  sz: 86, score: 650, fire: 1.05, role: 'commander' }
];

export class V1ShowcaseEngine {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = callbacks || {};
    this.images = new Map();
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
      ...Object.values(MODE_CONFIGS).flatMap(m => [
        m.mapUrl, m.bossSprite, m.playerSprites.center, m.playerSprites.left, m.playerSprites.right
      ]),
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

  start(modeId = 'military') {
    this.resize();
    const cfg = MODE_CONFIGS[modeId] || MODE_CONFIGS.military;
    this.paused = false;
    this.dragging = false;

    this.state = {
      mode: modeId,
      cfg,
      time: 0,
      lastTs: performance.now(),
      mapY: 0,
      score: 0,
      kills: 0,
      bossThreshold: modeId === 'bullethell' ? 42 : 48,
      bossSpawned: false,
      bossWarning: 0,
      trauma: 0,
      hitstop: 0,
      hitstopCd: 0,
      flashAlpha: 0,
      flashColor: '#ffffff',
      spawnCd: 0.4,
      // Version A: 3 Active Tactical Skills (0~100% charge)
      skills: { nuke: 100, emp: 100, barrage: 100 },
      empShieldTimer: 0,
      // Version B: Roguelite Cyber Upgrades
      cyberDraftNext: 16,
      cyberMods: { chain: 2, railLanes: 2, drones: 0, fireMult: 1.0, cryoSlow: 1.0, chainBoom: false },
      // Version C: Graze Combo & Bullet-Time Slowmo & Hyper Overdrive
      grazeCount: 0,
      combo: 1,
      comboTimer: 0,
      slowmoTimer: 0,
      slowmoEnergy: 100,
      hyperGauge: 0,
      hyperTimer: 0,
      player: {
        x: this.W * 0.5, y: this.H * 0.78,
        tx: this.W * 0.5, ty: this.H * 0.78,
        dx: 0, hp: 150, maxHp: 150, invuln: 0,
        fireCd: 0, missileCd: 1.1, muzzleFlash: 0
      },
      bullets: [],
      missiles: [],
      eBullets: [],
      beams: [],
      arcs: [],
      enemies: [],
      explosions: [],   // 8-frame volumetric fireball instances
      smoke: [],
      sparks: [],
      dmgTexts: [],
      pickups: [],      // 전략 폭격기 격파 시 드롭되는 화력/실드 보급품
      waveCounter: 0,   // 편대 전술 순환 카운터
      bossDying: null,  // ★ 2.6초 초거대 공중요새 연쇄 대폭발 시네마틱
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

  // ---- VERSION A ACTIVE SKILLS ----
  useSkill(skillId) {
    const s = this.state;
    if (!this.running || this.paused || !s || s.mode !== 'military') return;
    if (s.skills[skillId] < 100) return;
    s.skills[skillId] = 0;

    if (skillId === 'nuke') {
      // ☢️ 전술 핵폭격: 역광 섬광 -> 26Hz 대폭발 -> 7연쇄 화염구
      audio.play('nuke', { vol: 0.95, pitchMin: 0.96, pitchMax: 1.02, minGapMs: 100 });
      s.flashAlpha = 0.95; s.flashColor = '#fff4d6';
      s.trauma = 1.0;
      this.triggerHitstop(0.08);
      s.eBullets = [];
      for (let i = 0; i < 7; i++) {
        setTimeout(() => {
          if (!this.state) return;
          this.spawnExplosion(
            60 + Math.random() * (this.W - 120),
            90 + Math.random() * (this.H * 0.55),
            135 + Math.random() * 55, true
          );
        }, i * 95);
      }
      for (const e of s.enemies) e.hp -= 450;
      if (s.boss) this.hitBoss(780, true);
      this.cb.onAlert && this.cb.onAlert('☢️ 전술 핵폭격 투하! 전방 적 탄막 완전 소멸!', true);
    } else if (skillId === 'emp') {
      // 🛡️ EMP 충격 방어막: 4초 무적 + 접촉 탄막 소거
      audio.play('thunder', { vol: 0.85, minGapMs: 100 });
      s.empShieldTimer = 4.2;
      s.eBullets = [];
      s.flashAlpha = 0.45; s.flashColor = '#38e8ff';
      s.trauma = 0.55;
      this.cb.onAlert && this.cb.onAlert('🛡️ EMP 충격 방어막 전개! (4초 무적 · 탄막 무효화)', false);
    } else if (skillId === 'barrage') {
      // 🎯 집중 궤도 포격: 최강 적/보스에 6연속 정밀 화염 포격
      audio.play('exp_big', { vol: 0.85, minGapMs: 80 });
      s.trauma = 0.7;
      for (let k = 0; k < 6; k++) {
        setTimeout(() => {
          if (!this.state || !this.running) return;
          const tgt = this.state.boss || this.state.enemies[k % Math.max(1, this.state.enemies.length)];
          const tx = tgt ? tgt.x + (Math.random() - 0.5) * 40 : this.W * 0.5;
          const ty = tgt ? tgt.y + (Math.random() - 0.5) * 40 : this.H * 0.3;
          audio.play('exp_sm', { vol: 0.72, minGapMs: 40 });
          this.spawnExplosion(tx, ty, 115, true);
          this.state.trauma = Math.min(1, this.state.trauma + 0.25);
          if (tgt === this.state.boss) this.hitBoss(165, true);
          else if (tgt) tgt.hp -= 240;
        }, k * 140);
      }
      this.cb.onAlert && this.cb.onAlert('🎯 고고도 집중 궤도 포격 개시!', false);
    }
  }

  // ---- VERSION B ROGUELITE CARD APPLY ----
  applyCyberCard(cardId) {
    const s = this.state;
    if (!s) return;
    const m = s.cyberMods;
    if (cardId === 'chain') m.chain += 2;
    else if (cardId === 'rail') m.railLanes = Math.min(5, m.railLanes + 1);
    else if (cardId === 'drones') m.drones = Math.min(4, m.drones + 2);
    else if (cardId === 'overclk') m.fireMult *= 1.28;
    else if (cardId === 'cryo') { m.cryoSlow = 0.65; s.player.hp = Math.min(s.player.maxHp, s.player.hp + 40); }
    else if (cardId === 'orbital') m.chainBoom = true;
    audio.play('railgun', { vol: 0.75 });
    this.setPaused(false);
  }

  // ---- VERSION C BULLET-TIME SLOWMO & HYPER OVERDRIVE ----
  triggerSlowmo() {
    const s = this.state;
    if (!this.running || this.paused || !s || s.mode !== 'bullethell') return;
    if (s.slowmoTimer > 0) {
      s.slowmoTimer = 0;
      audio.setBgmRate(1.0);
      return;
    }
    if (s.slowmoEnergy < 30) return;
    s.slowmoTimer = 3.6;
    audio.play('slowmo', { vol: 0.9, minGapMs: 120 });
    audio.setBgmRate(0.68);
    this.cb.onAlert && this.cb.onAlert('⏱️ 불릿 타임 가동! 탄막 속도 28% 감속!', false);
  }

  triggerHyper() {
    const s = this.state;
    if (!this.running || this.paused || !s || s.mode !== 'bullethell') return;
    if (s.hyperGauge < 100) return;
    s.hyperGauge = 0;
    s.hyperTimer = 5.5;
    s.flashAlpha = 0.85; s.flashColor = '#ff5278';
    s.trauma = 0.85;
    this.triggerHitstop(0.07);
    audio.play('nuke', { vol: 0.85, minGapMs: 120 });
    // Convert EVERY enemy bullet on screen into golden score explosions!
    const count = s.eBullets.length;
    for (const eb of s.eBullets) {
      if (Math.random() < 0.35) this.spawnExplosion(eb.x, eb.y, 44, false);
    }
    s.score += count * 120 * s.combo;
    s.eBullets = [];
    this.cb.onAlert && this.cb.onAlert(`🔥 하이퍼 오버드라이브! 탄막 ${count}발 점수 변환!`, true);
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
      combo: s.combo,
      graze: s.grazeCount,
      slowmoPct: Math.round(s.slowmoEnergy),
      slowmoActive: s.slowmoTimer > 0,
      hyperPct: Math.round(s.hyperGauge),
      boss: s.boss ? {
        name: s.boss.name,
        hpPct: Math.max(0, s.boss.hp / s.boss.maxHp),
        partsLeft: s.boss.parts ? s.boss.parts.filter(pt => pt.hp > 0).length : 0
      } : null
    };
  }

  spawnBoss() {
    const s = this.state;
    s.bossSpawned = true;
    s.bossWarning = 2.4;
    s.trauma = 0.72;
    audio.play('exp_big', { vol: 0.9, pitchMin: 0.75, pitchMax: 0.82, minGapMs: 100 });
    this.cb.onAlert && this.cb.onAlert(`⚠️ WARNING — ${s.cfg.bossName} 상공 진입!`, true);

    const hp = s.mode === 'military' ? 7800 : (s.mode === 'cyberpunk' ? 7000 : 7600);
    const isMil = s.mode === 'military';
    const bW = isMil ? Math.min(this.W * 0.96, 412) : Math.min(this.W * 0.58, 232);
    const bH = isMil ? bW * 0.667 : bW;
    s.boss = {
      name: s.cfg.bossName,
      sprite: s.cfg.bossSprite,
      x: this.W * 0.5, y: -bH * 0.85, targetY: isMil ? 148 : 162,
      size: bW, w: bW, h: bH,
      hp, maxHp: hp, age: 0, fireCd: 1.0, laserCd: 3.4, hitFlash: 0, recoilY: 0,
      // Version A: 6 Colossal Hardpoints (4 rotating naval turrets + 2 VLS missile silo bays!)
      parts: isMil ? [
        { kind: 'turret', ox: -bW * 0.34, oy:  bH * 0.08, r: 22, hp: 540, maxHp: 540, col: '#ff9b38', recoil: 0 },
        { kind: 'turret', ox:  bW * 0.34, oy:  bH * 0.08, r: 22, hp: 540, maxHp: 540, col: '#ff9b38', recoil: 0 },
        { kind: 'turret', ox: -bW * 0.16, oy:  bH * 0.22, r: 21, hp: 580, maxHp: 580, col: '#ff7038', recoil: 0 },
        { kind: 'turret', ox:  bW * 0.16, oy:  bH * 0.22, r: 21, hp: 580, maxHp: 580, col: '#ff7038', recoil: 0 },
        { kind: 'vls',    ox: -bW * 0.27, oy: -bH * 0.14, r: 20, hp: 620, maxHp: 620, col: '#ff3848', recoil: 0 },
        { kind: 'vls',    ox:  bW * 0.27, oy: -bH * 0.14, r: 20, hp: 620, maxHp: 620, col: '#ff3848', recoil: 0 }
      ] : null
    };
  }

  hitBoss(dmg, crit = false) {
    const b = this.state.boss;
    if (!b) return;
    const armorMult = (b.parts && b.parts.some(pt => pt.hp > 0)) ? 0.32 : 1.0;
    const finalDmg = dmg * armorMult;
    b.hp -= finalDmg;
    b.hitFlash = 0.06;
    if (crit || Math.random() < 0.16) this.spawnDmgText(b.x + (Math.random() - 0.5) * 54, b.y, finalDmg, crit);
  }

  fireWeapons() {
    const s = this.state;
    const p = s.player;
    p.muzzleFlash = 0.06;

    if (s.mode === 'military') {
      // Heavy 30mm Dual Rotary Gatling
      audio.play('gatling', { vol: 0.42, pitchMin: 0.92, pitchMax: 1.08, minGapMs: 75 });
      [-15, -5, 5, 15].forEach(ox => {
        s.bullets.push({ x: p.x + ox, y: p.y - 26, vx: ox * 1.6, vy: -860, dmg: 14, col: '#ffcf66', w: 3.6, h: 20, pierce: 0 });
      });
    } else if (s.mode === 'cyberpunk') {
      // Twin/Multi High-Voltage Railgun
      audio.play('railgun', { vol: 0.45, pitchMin: 0.94, pitchMax: 1.06, minGapMs: 110 });
      const lanes = s.cyberMods.railLanes;
      for (let i = 0; i < lanes; i++) {
        const ox = (i - (lanes - 1) / 2) * 16;
        s.bullets.push({ x: p.x + ox, y: p.y - 30, vx: 0, vy: -960, dmg: 22, col: '#38f0ff', w: 5.5, h: 30, pierce: 2, chain: s.cyberMods.chain });
      }
      // Cyber attack drones
      for (let d = 0; d < s.cyberMods.drones; d++) {
        const side = d % 2 === 0 ? -1 : 1;
        const dist = 34 + Math.floor(d / 2) * 18;
        s.bullets.push({ x: p.x + side * dist, y: p.y - 10, vx: side * 20, vy: -820, dmg: 13, col: '#ff52d8', w: 4, h: 18, pierce: 0 });
      }
    } else {
      // Hyper-Spread Crimson/Gold Plasma Vulcan (Version C)
      audio.play('gatling', { vol: 0.34, pitchMin: 1.08, pitchMax: 1.24, minGapMs: 65 });
      const fan = s.hyperTimer > 0 ? 7 : 5;
      for (let i = 0; i < fan; i++) {
        const a = -Math.PI / 2 + (i - (fan - 1) / 2) * 0.10;
        s.bullets.push({
          x: p.x, y: p.y - 26, vx: Math.cos(a) * 860, vy: Math.sin(a) * 860,
          dmg: s.hyperTimer > 0 ? 22 : 13, col: s.hyperTimer > 0 ? '#ffe45e' : '#ff5280', w: 4.5, h: 18, pierce: s.hyperTimer > 0 ? 1 : 0
        });
      }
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

    // Version C Bullet-Time time scale for enemies & enemy bullets!
    let eDt = dt;
    if (s.mode === 'bullethell') {
      if (s.slowmoTimer > 0) {
        s.slowmoTimer -= dt;
        s.slowmoEnergy = Math.max(0, s.slowmoEnergy - dt * 26);
        eDt = dt * 0.28;
        if (s.slowmoTimer <= 0 || s.slowmoEnergy <= 0) { s.slowmoTimer = 0; audio.setBgmRate(1.0); }
      } else {
        s.slowmoEnergy = Math.min(100, s.slowmoEnergy + dt * 11);
      }
      if (s.hyperTimer > 0) s.hyperTimer = Math.max(0, s.hyperTimer - dt);
      if (s.comboTimer > 0) { s.comboTimer -= dt; if (s.comboTimer <= 0) s.combo = 1; }
    }

    // ★ 초거대 보스 2.6초 연쇄 대폭발 시네마틱 시퀀스!
    if (s.bossDying) {
      const bd = s.bossDying;
      bd.timer -= dt;
      bd.boomCd -= dt;
      bd.y += 14 * dt;
      bd.tilt += 0.08 * dt;
      s.trauma = Math.max(s.trauma, 0.45);
      if (bd.boomCd <= 0) {
        bd.boomCd = 0.18;
        const rx = bd.x + (Math.random() - 0.5) * bd.w * 0.82;
        const ry = bd.y + (Math.random() - 0.5) * bd.h * 0.72;
        this.spawnExplosion(rx, ry, 105 + Math.random() * 65, true);
        audio.play('exp_big', { vol: 0.78, pitchMin: 0.78, pitchMax: 1.05, minGapMs: 110 });
      }
      for (let i = s.explosions.length - 1; i >= 0; i--) {
        s.explosions[i].age += dt;
        if (s.explosions[i].age >= s.explosions[i].dur) s.explosions.splice(i, 1);
      }
      for (let i = s.smoke.length - 1; i >= 0; i--) {
        const sm = s.smoke[i]; sm.x += sm.vx * dt; sm.y += sm.vy * dt; sm.r += dt * 20; sm.life -= dt * 0.9;
        if (sm.life <= 0) s.smoke.splice(i, 1);
      }
      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i]; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt;
        if (sp.life <= 0) s.sparks.splice(i, 1);
      }
      if (bd.timer <= 0) {
        audio.play('nuke', { vol: 0.95, minGapMs: 80 });
        s.flashAlpha = 0.95; s.flashColor = '#fff5d8';
        s.bossDying = null;
        this.running = false;
        audio.stopBgm();
        this.cb.onFinish && this.cb.onFinish({ victory: true, mode: s.mode, score: Math.round(s.score) });
      }
      return;
    }

    // Slow, weighty low-altitude map scrolling
    const mapSpeed = s.mode === 'bullethell' ? 38 : (s.mode === 'cyberpunk' ? 14 : 9);
    s.mapY += mapSpeed * eDt;
    if (s.trauma > 0) s.trauma = Math.max(0, s.trauma - dt * 1.5);
    if (s.flashAlpha > 0) s.flashAlpha = Math.max(0, s.flashAlpha - dt * 2.4);
    if (s.bossWarning > 0) s.bossWarning = Math.max(0, s.bossWarning - dt);
    if (s.empShieldTimer > 0) s.empShieldTimer = Math.max(0, s.empShieldTimer - dt);
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.muzzleFlash > 0) p.muzzleFlash = Math.max(0, p.muzzleFlash - dt);

    // Responsive player movement
    const dx = p.tx - p.x;
    p.dx = dx;
    p.x += dx * Math.min(1, dt * 17);
    p.y += (p.ty - p.y) * Math.min(1, dt * 17);

    // Passive skill recharge for Version A
    if (s.mode === 'military') {
      s.skills.nuke    = Math.min(100, s.skills.nuke + dt * 3.8);
      s.skills.emp     = Math.min(100, s.skills.emp + dt * 6.5);
      s.skills.barrage = Math.min(100, s.skills.barrage + dt * 5.8);
    }

    // Primary weapon firing
    p.fireCd -= dt;
    const fireInterval = s.mode === 'cyberpunk' ? (0.175 / s.cyberMods.fireMult) : (s.mode === 'bullethell' ? 0.105 : 0.115);
    if (p.fireCd <= 0) {
      p.fireCd = fireInterval;
      this.fireWeapons();
    }

    // Version A Auto Sidewinder Missiles (curved white smoke trails!)
    if (s.mode === 'military') {
      p.missileCd -= dt;
      if (p.missileCd <= 0 && (s.enemies.length > 0 || s.boss)) {
        p.missileCd = 1.35;
        audio.play('missile', { vol: 0.50, minGapMs: 120 });
        [-22, 22].forEach(ox => {
          s.missiles.push({ x: p.x + ox, y: p.y - 8, vx: ox * 7, vy: -180, life: 2.8, trail: [] });
        });
      }
    }

    // ★ 군사 편대 전술 스폰 (V-자 고속 편대 / 측면 포위 건십 / 전략 폭격기 호위 편대 / 저격 요격기)
    if (!s.bossSpawned && s.kills >= s.bossThreshold) {
      this.spawnBoss();
    } else if (!s.bossSpawned) {
      s.spawnCd -= eDt;
      if (s.spawnCd <= 0 && s.enemies.length < 13) {
        s.waveCounter++;
        const pat = s.waveCounter % 4;
        if (s.mode === 'military' && pat === 1) {
          // 1) V-자 고속 요격 편대 5기 동시 출격!
          s.spawnCd = 2.1;
          const cx = 85 + Math.random() * (this.W - 170);
          const spec = ENEMY_POOL[0];
          [-2, -1, 0, 1, 2].forEach(k => {
            s.enemies.push({
              spec, x: Math.max(28, Math.min(this.W - 28, cx + k * 34)), y: -45 - Math.abs(k) * 32,
              hp: spec.hp, maxHp: spec.hp, age: 0, fireCd: 0.75 + Math.abs(k) * 0.12,
              hitFlash: 0, recoilY: 0, tactic: 'vform', vx: k * 14
            });
          });
        } else if (s.mode === 'military' && pat === 2) {
          // 2) 좌·우 측면 기습 포위 건십 2기 (측면에서 진입해 정지 사격!)
          s.spawnCd = 2.4;
          const spec = ENEMY_POOL[2];
          [-1, 1].forEach(side => {
            s.enemies.push({
              spec, x: side < 0 ? -36 : this.W + 36, y: 110 + Math.random() * 90,
              tx: side < 0 ? 64 : this.W - 64, ty: 145 + Math.random() * 60,
              hp: spec.hp * 1.15, maxHp: spec.hp * 1.15, age: 0, fireCd: 0.9,
              hitFlash: 0, recoilY: 0, tactic: 'flank', hoverTime: 4.5
            });
          });
        } else if (s.mode === 'military' && pat === 3) {
          // 3) 고고도 중장갑 전략 폭격기 + 좌우 호위기 (격파 시 보급 상자 드롭!)
          s.spawnCd = 2.6;
          const bx = 95 + Math.random() * (this.W - 190);
          const bomber = ENEMY_POOL[5];
          s.enemies.push({
            spec: bomber, x: bx, y: -70, hp: bomber.hp * 1.25, maxHp: bomber.hp * 1.25,
            age: 0, fireCd: 0.85, hitFlash: 0, recoilY: 0, tactic: 'bomber', dropCrate: true
          });
          [-54, 54].forEach(ox => {
            s.enemies.push({
              spec: ENEMY_POOL[1], x: Math.max(32, Math.min(this.W - 32, bx + ox)), y: -35,
              hp: ENEMY_POOL[1].hp, maxHp: ENEMY_POOL[1].hp, age: 0, fireCd: 1.0,
              hitFlash: 0, recoilY: 0, tactic: 'escort'
            });
          });
        } else {
          // 4) 정찰·미사일·저격 혼합 편대
          s.spawnCd = s.mode === 'bullethell' ? 0.55 : 0.92;
          const cnt = s.mode === 'bullethell' ? 3 : 2;
          for (let k = 0; k < cnt; k++) {
            const spec = ENEMY_POOL[Math.floor(Math.random() * ENEMY_POOL.length)];
            s.enemies.push({
              spec, x: 44 + Math.random() * (this.W - 88), y: -60 - k * 42,
              hp: spec.hp, maxHp: spec.hp, age: Math.random() * 5,
              fireCd: 0.5 + Math.random() * spec.fire, hitFlash: 0, recoilY: 0, tactic: 'standard'
            });
          }
        }
      }
    }

    // Player Bullets
    for (let i = s.bullets.length - 1; i >= 0; i--) {
      const b = s.bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < -40 || b.x < -30 || b.x > this.W + 30) s.bullets.splice(i, 1);
    }

    // Version A Homing Smoke Missiles
    for (let i = s.missiles.length - 1; i >= 0; i--) {
      const m = s.missiles[i];
      m.life -= dt;
      m.trail.push({ x: m.x, y: m.y });
      if (m.trail.length > 14) m.trail.shift();
      let tgt = s.boss || s.enemies[0] || null;
      if (tgt) {
        const a = Math.atan2(tgt.y - m.y, tgt.x - m.x);
        m.vx += (Math.cos(a) * 520 - m.vx) * Math.min(1, dt * 6.5);
        m.vy += (Math.sin(a) * 520 - m.vy) * Math.min(1, dt * 6.5);
      }
      m.x += m.vx * dt; m.y += m.vy * dt;
      let hit = false;
      for (const e of s.enemies) {
        if (Math.hypot(e.x - m.x, e.y - m.y) < e.spec.sz * 0.48) {
          e.hp -= 68; e.hitFlash = 0.08;
          audio.play('exp_sm', { vol: 0.55, minGapMs: 55 });
          this.spawnExplosion(m.x, m.y, 76, false);
          this.spawnDmgText(e.x, e.y, 68, true);
          s.trauma = Math.min(1, s.trauma + 0.18);
          hit = true; break;
        }
      }
      if (!hit && s.boss && Math.hypot(s.boss.x - m.x, s.boss.y - m.y) < s.boss.size * 0.46) {
        this.hitBoss(75, true);
        audio.play('exp_sm', { vol: 0.55, minGapMs: 55 });
        this.spawnExplosion(m.x, m.y, 82, false);
        hit = true;
      }
      if (hit || m.life <= 0) s.missiles.splice(i, 1);
    }

    // Enemies update
    const slowFac = s.mode === 'cyberpunk' ? s.cyberMods.cryoSlow : 1.0;
    for (let i = s.enemies.length - 1; i >= 0; i--) {
      const e = s.enemies[i];
      e.age += eDt;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.recoilY > 0) e.recoilY = Math.max(0, e.recoilY - dt * 28);

      // 전술별 기동 패턴 (측면 포위 정지 / V-자 편대 / 일반 기동)
      if (e.tactic === 'flank') {
        if (e.hoverTime > 0) {
          e.x += (e.tx - e.x) * Math.min(1, eDt * 3.8);
          e.y += (e.ty - e.y) * Math.min(1, eDt * 3.8);
          e.hoverTime -= eDt;
        } else {
          e.y += 160 * eDt;
        }
      } else if (e.tactic === 'vform') {
        e.y += e.spec.spd * 1.18 * slowFac * eDt;
        e.x += (e.vx || 0) * eDt;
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

      // Bullet hits on enemy + 방향성 금속 파편 스파크 + 피격 반동!
      for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
        const b = s.bullets[bi];
        if (Math.hypot(b.x - e.x, b.y - e.y) < e.spec.sz * 0.45) {
          e.hp -= b.dmg; e.hitFlash = 0.06; e.recoilY = Math.min(5, (e.recoilY || 0) + 2.5);
          // 강철 장갑에 탄환이 튀는 방향성 백열 스파크!
          for (let sk = 0; sk < 3; sk++) {
            const sa = Math.PI * 0.5 + (Math.random() - 0.5) * 1.6;
            s.sparks.push({ x: b.x, y: b.y, vx: Math.cos(sa) * (90 + Math.random() * 110), vy: Math.sin(sa) * (70 + Math.random() * 90), col: sk === 0 ? '#ffffff' : '#ffcf56', life: 0.18 + Math.random() * 0.1 });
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
        } else if (s.mode === 'cyberpunk' && s.cyberMods.chainBoom) {
          for (const oe of s.enemies) if (oe !== e && Math.hypot(oe.x - e.x, oe.y - e.y) < 130) oe.hp -= 55;
        } else if (s.mode === 'bullethell') {
          s.hyperGauge = Math.min(100, s.hyperGauge + 2.5);
        }
        if (e.dropCrate) {
          s.pickups.push({ x: e.x, y: e.y, type: 'supply' });
        }
        s.enemies.splice(i, 1);

        // Version B Roguelite Tactical Draft trigger!
        if (s.mode === 'cyberpunk' && !s.bossSpawned && s.kills >= s.cyberDraftNext) {
          s.cyberDraftNext += 18;
          this.setPaused(true);
          const picks = [...CYBER_CARDS].sort(() => Math.random() - 0.5).slice(0, 3);
          this.cb.onCyberDraft && this.cb.onCyberDraft(picks);
        }
      } else if (e.y > this.H + 60) s.enemies.splice(i, 1);
    }

    // 보급 상자 수령 (전략 폭격기 격파 보상 -> 실드 회복 + 필살기 게이지 대폭 충전!)
    for (let i = s.pickups.length - 1; i >= 0; i--) {
      const pk = s.pickups[i];
      pk.y += 90 * dt;
      if (Math.hypot(pk.x - p.x, pk.y - p.y) < 38) {
        p.hp = Math.min(p.maxHp, p.hp + 45);
        s.skills.nuke = Math.min(100, s.skills.nuke + 35);
        s.skills.barrage = Math.min(100, s.skills.barrage + 45);
        audio.play('graze', { vol: 0.85, pitchMin: 0.85, pitchMax: 0.95 });
        this.cb.onAlert && this.cb.onAlert('📦 전술 보급 확보! 실드 +45 · 필살기 급속 충전!', false);
        s.pickups.splice(i, 1);
      } else if (pk.y > this.H + 30) s.pickups.splice(i, 1);
    }

    // Boss update
    if (s.boss) {
      const b = s.boss;
      b.age += eDt;
      if (b.hitFlash > 0) b.hitFlash -= dt;
      if (b.recoilY > 0) b.recoilY = Math.max(0, b.recoilY - dt * 24);
      if (b.y < b.targetY) b.y += 58 * eDt;
      else b.x = this.W * 0.5 + Math.sin(b.age * 0.65) * (this.W * (s.mode === 'military' ? 0.08 : 0.22));

      // Version A Destructible Hardpoints
      if (b.parts) {
        for (const pt of b.parts) {
          if (pt.hp <= 0) {
            if (Math.random() < 0.25) s.smoke.push({ x: b.x + pt.ox, y: b.y + pt.oy, vx: (Math.random() - 0.5) * 16, vy: -26, r: 9, life: 0.9 });
            continue;
          }
          const px = b.x + pt.ox, py = b.y + pt.oy;
          for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
            const bl = s.bullets[bi];
            if (Math.hypot(bl.x - px, bl.y - py) < pt.r + 10) {
              pt.hp -= bl.dmg;
              s.bullets.splice(bi, 1);
              if (pt.hp <= 0) {
                audio.play('exp_big', { vol: 0.9, minGapMs: 60 });
                this.spawnExplosion(px, py, 128, true);
                s.trauma = 0.72; this.triggerHitstop(0.065);
                this.spawnDmgText(px, py, 500, true, 'HARDPOINT DESTROYED!');
              }
            }
          }
        }
      }

      // Boss firing patterns per version
      b.fireCd -= eDt;
      if (b.fireCd <= 0 && b.y >= b.targetY - 15) {
        const angP = Math.atan2(p.y - b.y, p.x - b.x);
        if (s.mode === 'military') {
          b.fireCd = 0.85;
          for (let k = -3; k <= 3; k++) {
            const a = angP + k * 0.14;
            s.eBullets.push({ x: b.x, y: b.y + 30, vx: Math.cos(a) * 215, vy: Math.sin(a) * 215, r: 5.5, col: '#ff8e30', grazed: false });
          }
        } else if (s.mode === 'cyberpunk') {
          b.fireCd = 0.75;
          const cnt = 12;
          for (let k = 0; k < cnt; k++) {
            const a = b.age * 1.4 + (Math.PI * 2 * k) / cnt;
            s.eBullets.push({ x: b.x, y: b.y + 10, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, r: 5.5, col: '#38f0ff', grazed: false });
          }
        } else {
          // Version C Bullet-Hell Hypnotic Spiral Curtains!
          b.fireCd = 0.34;
          const arms = 9;
          for (let k = 0; k < arms; k++) {
            const a = b.age * 2.4 + (Math.PI * 2 * k) / arms;
            s.eBullets.push({ x: b.x, y: b.y + 12, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, r: 5.5, col: k % 2 ? '#ff3b6b' : '#ffe066', grazed: false });
          }
        }
      }

      // Cyberpunk Boss Orbital Magenta Laser
      if (s.mode === 'cyberpunk' && b.y >= b.targetY - 15) {
        b.laserCd -= eDt;
        if (b.laserCd <= 0) {
          b.laserCd = 3.2;
          s.beams.push({ x: b.x, y: b.y + 32, tx: p.x, ty: this.H, warn: 1.0, active: 0.45, col: '#ff28c8', played: false });
        }
      }

      // Player bullet hits on boss hull + 금속 스파크 + 반동
      for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
        const bl = s.bullets[bi];
        if (Math.hypot(bl.x - b.x, bl.y - b.y) < (b.h || b.size) * 0.44) {
          this.hitBoss(bl.dmg, false);
          b.recoilY = Math.min(4, (b.recoilY || 0) + 1.4);
          for (let sk = 0; sk < 2; sk++) {
            s.sparks.push({ x: bl.x, y: bl.y, vx: (Math.random() - 0.5) * 160, vy: 60 + Math.random() * 110, col: '#ffe078', life: 0.16 });
          }
          s.bullets.splice(bi, 1);
        }
      }

      if (b.hp <= 0) {
        audio.play('exp_big', { vol: 0.95, minGapMs: 60 });
        s.trauma = 1.0; this.triggerHitstop(0.08);
        this.spawnExplosion(b.x, b.y, 190, true);
        s.score += 18000 * s.combo;
        s.eBullets = []; s.beams = [];
        // ★ 2.6초 초거대 공중요새 연쇄 대폭발 시네마틱 진입!
        s.bossDying = {
          sprite: b.sprite, x: b.x, y: b.y, w: b.w || b.size, h: b.h || b.size,
          timer: 2.6, boomCd: 0.12, tilt: 0
        };
        s.boss = null;
        this.cb.onAlert && this.cb.onAlert('💥 초거대 공중 요새 격침! 연쇄 대폭발 발생!', true);
        return;
      }
    }

    // Beams
    for (let i = s.beams.length - 1; i >= 0; i--) {
      const bm = s.beams[i];
      if (bm.warn > 0) bm.warn -= eDt;
      else {
        if (!bm.played) { bm.played = true; audio.play('railgun', { vol: 0.85, pitchMin: 0.7, pitchMax: 0.78 }); s.trauma = 0.4; }
        bm.active -= eDt;
        if (p.invuln <= 0 && s.empShieldTimer <= 0 && Math.abs(p.x - bm.tx) < 22) this.damagePlayer(20);
        if (bm.active <= 0) s.beams.splice(i, 1);
      }
    }

    // Enemy Bullets + Version C GRAZE Detection!
    const hitR = s.mode === 'bullethell' ? 7 : 14;
    for (let i = s.eBullets.length - 1; i >= 0; i--) {
      const eb = s.eBullets[i];
      eb.x += eb.vx * eDt; eb.y += eb.vy * eDt;
      if (eb.y > this.H + 30 || eb.y < -30 || eb.x < -30 || eb.x > this.W + 30) { s.eBullets.splice(i, 1); continue; }
      const dist = Math.hypot(eb.x - p.x, eb.y - p.y);
      if (s.empShieldTimer > 0 && dist < 56) {
        this.spawnExplosion(eb.x, eb.y, 32, false);
        s.eBullets.splice(i, 1);
        continue;
      }
      if (s.mode === 'bullethell' && !eb.grazed && dist < 34 && dist >= hitR) {
        eb.grazed = true;
        s.grazeCount++;
        s.combo = Math.min(16, s.combo + 1);
        s.comboTimer = 3.2;
        s.hyperGauge = Math.min(100, s.hyperGauge + 4.5);
        s.score += 80 * s.combo;
        audio.play('graze', { vol: 0.55, pitchMin: 0.95, pitchMax: 1.25, minGapMs: 55 });
        this.spawnDmgText(p.x, p.y - 24, 1, true, `GRAZE x${s.combo}!`);
      }
      if (p.invuln <= 0 && dist < hitR) {
        this.damagePlayer(18);
        s.eBullets.splice(i, 1);
      }
    }

    // VFX decay
    for (let i = s.explosions.length - 1; i >= 0; i--) {
      s.explosions[i].age += dt;
      if (s.explosions[i].age >= s.explosions[i].dur) s.explosions.splice(i, 1);
    }
    for (let i = s.smoke.length - 1; i >= 0; i--) {
      const sm = s.smoke[i]; sm.x += sm.vx * dt; sm.y += sm.vy * dt; sm.r += dt * 18; sm.life -= dt * 1.1;
      if (sm.life <= 0) s.smoke.splice(i, 1);
    }
    for (let i = s.sparks.length - 1; i >= 0; i--) {
      const sp = s.sparks[i]; sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt;
      if (sp.life <= 0) s.sparks.splice(i, 1);
    }
    for (let i = s.arcs.length - 1; i >= 0; i--) {
      s.arcs[i].life -= dt;
      if (s.arcs[i].life <= 0) s.arcs.splice(i, 1);
    }
    for (let i = s.dmgTexts.length - 1; i >= 0; i--) {
      const t = s.dmgTexts[i]; t.age += dt; t.y += t.vy * dt; t.vy *= 0.92; t.life -= dt * 1.4;
      if (t.life <= 0) s.dmgTexts.splice(i, 1);
    }

    this.cb.onHud && this.cb.onHud(this.hudSnapshot());
  }

  damagePlayer(dmg) {
    const s = this.state;
    const p = s.player;
    p.hp -= dmg;
    p.invuln = 0.95;
    s.trauma = 0.55;
    s.flashAlpha = 0.38; s.flashColor = '#ff2838';
    audio.play('exp_sm', { vol: 0.72, pitchMin: 0.72, pitchMax: 0.85, minGapMs: 80 });
    this.spawnExplosion(p.x, p.y, 70, false);
    if (s.mode === 'bullethell') s.combo = 1;
    if (p.hp <= 0) {
      p.hp = 0;
      this.running = false;
      audio.stopBgm();
      audio.play('exp_big', { vol: 0.9 });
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

    // 1) Low-altitude map background tailored per mode
    ctx.fillStyle = '#04080f';
    ctx.fillRect(0, 0, W, H);
    const mapImg = this.img(s.cfg.mapUrl);
    if (mapImg && mapImg.naturalWidth > 0) {
      const zoom = 1.24;
      const dw = W * zoom, ox = -(dw - W) * 0.5;
      const dh = Math.max(H * zoom, mapImg.naturalHeight * (dw / mapImg.naturalWidth));
      const yLoop = s.mapY % dh;
      ctx.drawImage(mapImg, ox, yLoop - dh, dw, dh);
      ctx.drawImage(mapImg, ox, yLoop, dw, dh);

      // Mode-specific cinematic color grading
      if (s.mode === 'military') ctx.fillStyle = 'rgba(10, 14, 18, 0.34)';
      else if (s.mode === 'cyberpunk') ctx.fillStyle = 'rgba(5, 10, 26, 0.68)';
      else ctx.fillStyle = 'rgba(18, 4, 14, 0.62)';
      ctx.fillRect(0, 0, W, H);
    }

    // Cyberpunk neon grid / Bullet-Time blue tint
    if (s.mode === 'cyberpunk') {
      ctx.strokeStyle = 'rgba(40, 232, 255, 0.09)';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = s.mapY % 48; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    }
    if (s.slowmoTimer > 0) {
      ctx.fillStyle = 'rgba(20, 90, 180, 0.24)';
      ctx.fillRect(0, 0, W, H);
    }

    // 2) Dark billowing smoke clouds under entities
    for (const sm of s.smoke) {
      ctx.fillStyle = `rgba(18, 18, 22, ${Math.max(0, sm.life * 0.55)})`;
      ctx.beginPath(); ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2); ctx.fill();
    }

    // 3) Enemies with heavy altitude drop shadows
    for (const e of s.enemies) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath(); ctx.ellipse(e.x + 14, e.y + 18, e.spec.sz * 0.35, e.spec.sz * 0.25, 0, 0, Math.PI * 2); ctx.fill();
      const im = this.img(e.spec.sprite);
      ctx.save();
      if (e.hitFlash > 0) ctx.filter = 'brightness(2.8)';
      if (im) ctx.drawImage(im, e.x - e.spec.sz / 2, e.y - e.spec.sz / 2 - (e.recoilY || 0), e.spec.sz, e.spec.sz);
      ctx.restore();
    }

    // 보급 상자 렌더링
    for (const pk of s.pickups) {
      ctx.save();
      ctx.fillStyle = '#28e88a'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      ctx.fillRect(pk.x - 13, pk.y - 13, 26, 26); ctx.strokeRect(pk.x - 13, pk.y - 13, 26, 26);
      ctx.fillStyle = '#04120a'; ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('+', pk.x, pk.y + 5);
      ctx.restore();
    }

    // 4) ★ 100배 웅장한 초거대 공중 요새 보스 (화면 가득 1536x1024 + 거대 지상 그림자 + 8발 후방 제트 화염 + 회전 중포탑 4기!)
    const drawFortress = (obj, tilt = 0) => {
      const bw = obj.w || obj.size, bh = obj.h || obj.size;
      const ry = obj.recoilY || 0;
      ctx.save();
      ctx.translate(obj.x, obj.y - ry);
      if (tilt) ctx.rotate(tilt);

      // Colossal ground shadow cast hundreds of meters below!
      ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
      ctx.beginPath();
      ctx.ellipse(26, 44, bw * 0.46, bh * 0.40, 0, 0, Math.PI * 2);
      ctx.fill();

      // 8 Blazing Rear Turbofan Afterburner Flames (Version A)
      if (s.mode === 'military') {
        [-0.29, -0.20, -0.13, -0.06, 0.06, 0.13, 0.20, 0.29].forEach(rx => {
          const fl = 20 + Math.random() * 18;
          const fx = rx * bw, fy = -bh * 0.42;
          const fg = ctx.createLinearGradient(fx, fy, fx, fy - fl);
          fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.35, '#ff8818'); fg.addColorStop(1, 'rgba(255,40,0,0)');
          ctx.fillStyle = fg;
          ctx.beginPath(); ctx.moveTo(fx - 5, fy); ctx.lineTo(fx + 5, fy); ctx.lineTo(fx, fy - fl); ctx.closePath(); ctx.fill();
        });
      }

      const bim = this.img(obj.sprite);
      if (obj.hitFlash > 0) ctx.filter = 'brightness(2.0)';
      if (bim) ctx.drawImage(bim, -bw / 2, -bh / 2, bw, bh);
      ctx.filter = 'none';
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
            // 파괴된 부위: 검게 탄 크레이터 + 일렁이는 주황 화염!
            ctx.fillStyle = 'rgba(10, 6, 4, 0.9)';
            ctx.beginPath(); ctx.arc(px, py, pt.r * 0.58, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = Math.random() < 0.5 ? 'rgba(255, 110, 20, 0.85)' : 'rgba(255, 210, 70, 0.8)';
            ctx.beginPath(); ctx.arc(px + (Math.random() - 0.5) * 4, py + (Math.random() - 0.5) * 4, pt.r * 0.34, 0, Math.PI * 2); ctx.fill();
          } else {
            if (pt.kind === 'turret' && tImg) {
              ctx.save();
              ctx.translate(px, py);
              ctx.rotate(Math.atan2(p.y - py, p.x - px) - Math.PI / 2);
              ctx.drawImage(tImg, -pt.r * 1.15, -pt.r * 1.15, pt.r * 2.3, pt.r * 2.3);
              ctx.restore();
            } else {
              ctx.strokeStyle = pt.col; ctx.lineWidth = 2.2;
              ctx.beginPath(); ctx.arc(px, py, pt.r * 0.72, 0, Math.PI * 2); ctx.stroke();
            }
            ctx.fillStyle = 'rgba(0,0,0,0.78)'; ctx.fillRect(px - 17, py - pt.r - 7, 34, 4.5);
            ctx.fillStyle = pt.col; ctx.fillRect(px - 17, py - pt.r - 7, 34 * (pt.hp / pt.maxHp), 4.5);
          }
        }
      }
    }

    // 5) Beams & Tesla Lightning Arcs
    for (const bm of s.beams) {
      ctx.save();
      if (bm.warn > 0) {
        ctx.strokeStyle = bm.col; ctx.globalAlpha = 0.65; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(bm.tx, bm.ty); ctx.stroke();
      } else {
        ctx.strokeStyle = bm.col; ctx.shadowColor = bm.col; ctx.shadowBlur = 22; ctx.lineWidth = 22;
        ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(bm.tx, bm.ty); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(bm.tx, bm.ty); ctx.stroke();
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

    // 6) Missiles with curved white smoke trails
    for (const m of s.missiles) {
      if (m.trail.length > 1) {
        ctx.strokeStyle = 'rgba(230, 238, 245, 0.55)'; ctx.lineWidth = 4;
        ctx.beginPath(); m.trail.forEach((tp, idx) => idx === 0 ? ctx.moveTo(tp.x, tp.y) : ctx.lineTo(tp.x, tp.y)); ctx.stroke();
      }
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.arc(m.x, m.y, 4.5, 0, Math.PI * 2); ctx.fill();
    }

    // 7) Glowing tapered player bullets & enemy bullets
    for (const b of s.bullets) {
      ctx.save();
      ctx.fillStyle = b.col; ctx.shadowColor = b.col; ctx.shadowBlur = 10;
      ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(b.x - b.w * 0.25, b.y - b.h * 0.4, b.w * 0.5, b.h * 0.7);
      ctx.restore();
    }
    for (const eb of s.eBullets) {
      ctx.save();
      ctx.fillStyle = eb.col; ctx.shadowColor = eb.col; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r * 0.48, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 8) Player Fighter + Muzzle Flash + EMP Dome + Bullet-Hell Core Dot
    const bank = p.dx < -3 ? 'left' : (p.dx > 3 ? 'right' : 'center');
    const pim = this.img(s.cfg.playerSprites[bank]);
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath(); ctx.ellipse(p.x + 14, p.y + 18, 24, 18, 0, 0, Math.PI * 2); ctx.fill();
    if (p.muzzleFlash > 0) {
      const mg = ctx.createRadialGradient(p.x, p.y - 30, 2, p.x, p.y - 30, 22);
      mg.addColorStop(0, '#ffffff'); mg.addColorStop(0.5, s.cfg.accent); mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(p.x, p.y - 30, 22, 0, Math.PI * 2); ctx.fill();
    }
    ctx.save();
    if (p.invuln > 0 && Math.floor(s.time * 16) % 2 === 0) ctx.globalAlpha = 0.45;
    if (pim) ctx.drawImage(pim, p.x - 36, p.y - 36, 72, 72);
    ctx.restore();

    if (s.empShieldTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#56f0ff'; ctx.lineWidth = 3.5; ctx.shadowColor = '#56f0ff'; ctx.shadowBlur = 18;
      ctx.fillStyle = 'rgba(56, 240, 255, 0.14)';
      ctx.beginPath(); ctx.arc(p.x, p.y, 52, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    if (s.mode === 'bullethell') {
      // Crisp glowing core hitbox indicator
      ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#ff3b6b'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }

    // 9) ★ 8-Frame Volumetric Fireball Explosions (Additive Blending!)
    for (const ex of s.explosions) {
      const fIdx = Math.min(7, Math.floor((ex.age / ex.dur) * 8));
      const eim = this.img(EXP_FRAMES[fIdx]);
      if (!eim) continue;
      ctx.save();
      ctx.translate(ex.x, ex.y);
      ctx.rotate(ex.rot);
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(eim, -ex.size / 2, -ex.size / 2, ex.size, ex.size);
      ctx.restore();
    }

    // Sparks & Damage Popups
    for (const sp of s.sparks) {
      ctx.fillStyle = sp.col; ctx.globalAlpha = Math.max(0, sp.life * 2);
      ctx.fillRect(sp.x - 1.5, sp.y - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1;
    for (const t of s.dmgTexts) {
      ctx.save();
      const pop = t.age < 0.1 ? (0.75 + (t.age / 0.1) * 0.65) : 1.0;
      ctx.translate(t.x, t.y); ctx.scale(pop, pop);
      ctx.globalAlpha = Math.max(0, t.life);
      ctx.font = t.crit ? '900 16px "Malgun Gothic", sans-serif' : '700 12px "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#12080a';
      ctx.strokeText(t.txt, 0, 0);
      ctx.fillStyle = t.crit ? '#ffe45e' : '#ffffff';
      ctx.fillText(t.txt, 0, 0);
      ctx.restore();
    }

    // Boss Arrival Crimson Danger Vignette & Exposure Flash
    if (s.bossWarning > 0) {
      const a = 0.25 + Math.abs(Math.sin(s.time * 9)) * 0.28;
      ctx.strokeStyle = `rgba(255, 32, 48, ${a})`;
      ctx.lineWidth = 18;
      ctx.strokeRect(0, 0, W, H);
    }
    if (s.flashAlpha > 0) {
      ctx.fillStyle = s.flashColor;
      ctx.globalAlpha = s.flashAlpha;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }
}
