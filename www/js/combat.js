// ============================================================================
// SKY AEGIS v0.4.0 — 검증된 전투 코어 · 타격감 6종(Juice) · 지형 공명 · 천안 8대 거점 3단계 보스
// - Juice 6종: 트라우마² 화면 흔들림 · 쿨타임 히트스톱 · K 폭주 데미지 텍스트 ·
//   광학 스타버스트 · 육각 충격파 · Web Audio 7종 타격음
// - 지형 공명: 빙결 헬릭스 빔 · 프랙탈 골든 연쇄 번개 · 에메랄드 잔상 유도 드론 ·
//   원소 교차 3종(초전도·과부하 황금드론 12~18기·결정 붕괴 장갑파쇄) · 화염 태양광 기둥
// - 천안 3단계 보스: 작은 보스(어비스 커맨더) -> 중간 보스(부위파괴 거대 모함: 방어막생성기->포탑->원자로코어)
//   -> 애프터버너 워프 -> 최종 랜드마크 보스(고유 3패턴 + 50% 이하 2페이즈 폭주 궤도레이저·재생방어막)
// ============================================================================

import { ENEMIES, MINI_BOSS_SPEC, MID_BOSS_SPEC, COMMON_BOSSES } from './data.js';
import { TacticalMapBackground } from './map_bg.js';
import { TerrainResonanceSystem, TERRAIN_META } from './resonance.js';
import { sfx } from './sfx.js';

export class CombatEngine {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = callbacks || {};
    this.running = false;
    this.paused = false;
    this.rafId = null;
    this.images = new Map();
    this.loadErrors = [];

    this.mapBg = new TacticalMapBackground();
    this.resonance = new TerrainResonanceSystem();
    this.dpr = 1;
    this.viewW = 420;
    this.viewH = 840;
    this.state = null;

    this.dragging = false;
    this.lastPtrX = 0;
    this.lastPtrY = 0;
    this.bindInput();
  }

  preload(urls) {
    const unique = [...new Set(urls)];
    return Promise.all(
      unique.map(
        url =>
          new Promise(resolve => {
            if (this.images.has(url)) return resolve({ url, ok: true });
            const img = new Image();
            img.onload = () => { this.images.set(url, img); resolve({ url, ok: true }); };
            img.onerror = () => { this.loadErrors.push(url); resolve({ url, ok: false }); };
            img.src = url;
          })
      )
    );
  }

  getImg(url) { return this.images.get(url) || null; }

  resizeHiDPI() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.viewW = this.canvas.parentElement.clientWidth || 420;
    this.viewH = this.canvas.parentElement.clientHeight || 840;
    this.canvas.width = Math.floor(this.viewW * this.dpr);
    this.canvas.height = Math.floor(this.viewH * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  bindInput() {
    const onDown = (x, y) => {
      if (!this.running || this.paused) return;
      this.dragging = true;
      this.lastPtrX = x;
      this.lastPtrY = y;
    };
    const onMove = (x, y) => {
      if (!this.running || this.paused || !this.dragging || !this.state) return;
      const dx = x - this.lastPtrX;
      const dy = y - this.lastPtrY;
      this.lastPtrX = x;
      this.lastPtrY = y;
      const p = this.state.player;
      const sens = 1.16 * (this.state.fighter.speedMult || 1.0);
      p.tx = Math.max(26, Math.min(this.viewW - 26, p.tx + dx * sens));
      p.ty = Math.max(88, Math.min(this.viewH - 58, p.ty + dy * sens));
    };
    const onUp = () => { this.dragging = false; };

    this.canvas.addEventListener('mousedown', e => onDown(e.clientX, e.clientY));
    window.addEventListener('mousemove', e => onMove(e.clientX, e.clientY));
    window.addEventListener('mouseup', onUp);

    this.canvas.addEventListener('touchstart', e => {
      if (e.touches[0]) onDown(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    this.canvas.addEventListener('touchmove', e => {
      if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    this.canvas.addEventListener('touchend', onUp, { passive: true });
  }

  setPaused(flag) {
    this.paused = !!flag;
    if (!this.paused && this.state) this.state.lastTs = performance.now();
  }

  revivePlayer() {
    if (!this.state || this.state.revivedThisRun) return false;
    this.state.revivedThisRun = true;
    const p = this.state.player;
    p.hp = p.maxHp;
    p.invuln = 2.6;
    this.state.eBullets = [];
    this.state.beams = [];
    this.state.phase = this.state.boss ? 'boss' : 'sector';
    this.running = true;
    this.paused = false;
    this.state.lastTs = performance.now();
    this.rafId = requestAnimationFrame(ts => this.loop(ts));
    return true;
  }

  start({ fighter, region, upgrades, useSatellite, loopCount = 1, lang = 'ko' }) {
    this.resizeHiDPI();
    this.paused = false;
    this.dragging = false;
    this.mapBg.setSector(region, useSatellite);
    this.resonance.reset(region.terrains || ['electric', 'water', 'forest']);
    this.resonance.spawnZone(this.viewW, this.viewH * 0.30);
    this.resonance.spawnZone(this.viewW, this.viewH * 0.68);

    const maxHp = Math.round(fighter.hp + (upgrades.shield - 1) * 24);
    const loopMult = 1 + (Math.max(1, loopCount) - 1) * 0.45;
    const targetKills = Math.round((region.enemyTarget || 180) * (1 + (Math.max(1, loopCount) - 1) * 0.15));

    this.state = {
      lang,
      fighter,
      region,
      upgrades,
      loopCount: Math.max(1, loopCount),
      loopMult,
      phase: 'sector',
      miniBossDone: false,
      midBossDone: false,
      revivedThisRun: false,
      sector: 1,
      targetKills,
      kills: 0,
      time: 0,
      lastTs: performance.now(),
      score: 0,
      spawnTimer: 0,
      empFlash: 0,
      jamTimer: 0,
      warpTimer: 0,          // ★ 최종 보스 애프터버너 워프 연출
      // ★ Juice 6종 상태
      trauma: 0,             // 트라우마² 화면 흔들림
      hitstop: 0,            // 히트스톱 경직
      hitstopCd: 0,          // 연속 렉 방지 쿨타임
      solarBoltCd: 0,        // 태양광 오버드라이브 골든 연쇄 번개 주기
      player: {
        x: this.viewW * 0.5, y: this.viewH * 0.78,
        tx: this.viewW * 0.5, ty: this.viewH * 0.78,
        dx: 0,
        hp: maxHp, maxHp,
        power: 1,            // [P] 파워업: 1(3발) -> 2(5발) -> 3+(7발)
        fireCd: 0,
        specialCd: 0,
        invuln: 0,
        empCharge: 100,
        hitFlash: 0
      },
      bullets: [],
      drones: [],            // 에메랄드 유도 드론 & 과부하 황금 드론 (잔상 포함)
      helixBeams: [],        // 🌊 수변 빙결 헬릭스 관통 빔
      eBullets: [],
      beams: [],
      arcs: [],              // ⚡ 프랙탈 골든-오렌지 연쇄 번개
      enemies: [],
      pickups: [],
      particles: [],
      starbursts: [],        // ★ 광학 스타버스트
      hexWaves: [],          // ★ 육각 충격파 링
      dmgTexts: [],          // ★ K 단위 팝인 폭주 데미지 텍스트
      debris: [],            // ★ 부위 파괴 시 뜯겨 날아가는 실제 파편
      smoke: [],             // ★ 파괴된 부위에서 계속 피어오르는 검은 연기·스파크
      purifyEvent: null,     // ★ 독립기념관 기념탑 원복(정화) 시네마틱 이벤트
      boss: null
    };

    this.running = true;
    this.cb.onHud && this.cb.onHud(this.getHudSnapshot());
    this.rafId = requestAnimationFrame(ts => this.loop(ts));
  }

  stop() {
    this.running = false;
    this.paused = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }

  notifyTop(text, isAlert = false) {
    this.cb.onAlert && this.cb.onAlert(text, isAlert);
  }

  // ★ Juice 도우미 함수들
  addTrauma(amount) {
    if (!this.state) return;
    this.state.trauma = Math.min(1.0, this.state.trauma + amount);
  }

  triggerHitstop(dur = 0.045) {
    if (!this.state || this.state.hitstopCd > 0) return;
    this.state.hitstop = Math.max(this.state.hitstop, dur);
    this.state.hitstopCd = 0.42; // 쿨타임으로 연속 렉 방지
  }

  spawnStarburst(x, y, color = '#ffe896', size = 28) {
    this.state.starbursts.push({ x, y, color, size, life: 1.0, rot: Math.random() * Math.PI });
  }

  spawnHexWave(x, y, color = '#38e8ff', maxR = 68) {
    this.state.hexWaves.push({ x, y, color, r: 10, maxR, life: 1.0 });
  }

  spawnDamageText(x, y, rawDmg, isCrit = false, customLabel = null) {
    const s = this.state;
    if (s.dmgTexts.length > 36) s.dmgTexts.shift();
    // 타격감 스케일링 (표시용 데미지 K 단위 연출 포함)
    const displayVal = Math.round(rawDmg * (isCrit ? 120 : 18));
    let text = customLabel;
    if (!text) {
      if (displayVal >= 1000) text = `${(displayVal / 1000).toFixed(1)}K${isCrit ? '!' : ''}`;
      else text = `${displayVal}`;
    }
    s.dmgTexts.push({
      x: x + (Math.random() - 0.5) * 20,
      y: y - 8,
      vy: isCrit ? -68 : -44,
      text,
      isCrit,
      col: isCrit ? '#ffe45e' : '#ffffff',
      stroke: isCrit ? '#d91e2a' : '#081320',
      life: 1.0,
      age: 0
    });
  }

  spawnBurst(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = Math.random() * 4.2 + 1.0;
      this.state.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: Math.random() * 2.8 + 1.4, color, life: 1.0
      });
    }
  }

  // ★ 재귀적 가지치기 골든-오렌지 프랙탈 번개 생성
  addFractalArc(x1, y1, x2, y2, col = '#ffbe3b', width = 2.4, depth = 1) {
    const s = this.state;
    const pts = [{ x: x1, y: y1 }];
    const steps = 5;
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;

    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const jitter = (Math.random() - 0.5) * Math.min(34, len * 0.24);
      const px = x1 + dx * t + nx * jitter;
      const py = y1 + dy * t + ny * jitter;
      pts.push({ x: px, y: py });
      // 재귀 가지치기 서브 브랜치
      if (depth > 0 && Math.random() < 0.55) {
        const ba = Math.atan2(dy, dx) + (Math.random() < 0.5 ? 0.55 : -0.55);
        const bl = len * (0.28 + Math.random() * 0.22);
        this.addFractalArc(px, py, px + Math.cos(ba) * bl, py + Math.sin(ba) * bl, '#ff8c24', width * 0.55, depth - 1);
      }
    }
    pts.push({ x: x2, y: y2 });
    s.arcs.push({ pts, col, width, life: 0.22 });
  }

  // ★ 에메랄드 유도 드론 / 과부하 황금 드론 스폰 (꼬리 잔상 포함)
  spawnDrones(x, y, count, dmg, isGolden = false) {
    const s = this.state;
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI / 2 + (i - (count - 1) / 2) * (isGolden ? 0.22 : 0.34);
      const spd = isGolden ? 340 : 280;
      s.drones.push({
        x, y,
        vx: Math.cos(ang) * spd + (Math.random() - 0.5) * 80,
        vy: Math.sin(ang) * spd,
        dmg,
        col: isGolden ? '#ffd84d' : '#45f59b',
        glow: isGolden ? '#ff8e1c' : '#18c978',
        life: 3.2,
        trail: []
      });
    }
  }

  triggerEmp() {
    if (!this.running || this.paused || !this.state) return false;
    const p = this.state.player;
    if (p.empCharge < 100) return false;
    p.empCharge = 0;
    this.state.empFlash = 1.0;
    this.state.eBullets = [];
    this.addTrauma(0.65);
    this.triggerHitstop(0.055);
    this.spawnHexWave(p.x, p.y, '#38e8ff', 220);
    this.spawnStarburst(p.x, p.y, '#78f4ff', 68);
    sfx.reaction();
    for (const e of this.state.enemies) {
      this.hitEnemy(e, 145, true, '#38e8ff');
    }
    if (this.state.boss) this.damageBoss(290, true, true);
    return true;
  }

  getHudSnapshot() {
    const s = this.state;
    const res = this.resonance;
    const b = s.boss;
    let partsAlive = 0;
    if (b && b.parts) partsAlive = b.parts.filter(pt => pt.hp > 0).length;
    else if (b && b.pillars) partsAlive = b.pillars.filter(pl => pl.hp > 0).length;
    return {
      hp: Math.max(0, Math.round(s.player.hp)),
      maxHp: s.player.maxHp,
      power: s.player.power,
      score: s.score,
      emp: Math.floor(s.player.empCharge),
      solarPct: Math.round(res.solarGauge),
      sector: s.sector,
      kills: s.kills,
      targetKills: s.targetKills,
      activeEl: res.activeElement,
      mastery: {
        water:    { pct: Math.round(res.mastery.water),    mk: res.getMkLevel('water') },
        electric: { pct: Math.round(res.mastery.electric), mk: res.getMkLevel('electric') },
        forest:   { pct: Math.round(res.mastery.forest),   mk: res.getMkLevel('forest') }
      },
      boss: b ? {
        name: b.name,
        hpPct: Math.max(0, b.hp / b.maxHp),
        shieldPct: b.maxShield > 0 ? Math.max(0, b.shield / b.maxShield) : 0,
        phase: b.phase,
        pillarsAlive: partsAlive
      } : null
    };
  }

  hitEnemy(e, dmg, isCrit = false, fxCol = '#ffe082') {
    const shredMult = e.armorShred > 0 ? 1.45 : 1.0;
    const finalDmg = dmg * shredMult;
    e.hp -= finalDmg;
    e.hitFlash = 0.07;
    if (isCrit || Math.random() < 0.22) {
      this.spawnDamageText(e.x, e.y, finalDmg, isCrit);
    }
    if (isCrit) {
      this.spawnStarburst(e.x, e.y, fxCol, 22);
      sfx.hit(true);
    }
  }

  spawnEnemyWave() {
    const s = this.state;
    const W = this.viewW;
    const tierScale = (1 + (s.region.tier - 1) * 0.16) * s.loopMult;
    // ★ 1번~10번(어비스 커맨더) 전 기종 빠짐없이 등장!
    const maxIdx = s.sector >= 4 ? 9 : Math.min(9, 2 + s.sector * 2);
    const count = Math.min(5, (s.sector >= 3 ? 3 : 2) + (s.region.tier >= 5 ? 1 : 0));
    for (let k = 0; k < count; k++) {
      let idx = Math.floor(Math.random() * (maxIdx + 1));
      if (k === 0 && Math.random() < 0.08) idx = 8; // 9번 황금 보급선
      if (s.sector >= 4 && k === count - 1 && Math.random() < 0.22) idx = 9; // 10번 어비스 커맨더 보장!
      const spec = ENEMIES[idx];
      s.enemies.push({
        spec,
        x: Math.max(36, Math.min(W - 36, 44 + Math.random() * (W - 88))),
        y: -spec.size * 0.6 - k * 38,
        hp: Math.round(spec.hp * tierScale),
        maxHp: Math.round(spec.hp * tierScale),
        slowTimer: 0,
        armorShred: 0,
        hitFlash: 0,
        age: Math.random() * 5,
        fireCd: 460 + Math.random() * spec.fireInt
      });
    }
  }

  // ★ 천안 3단계 보스 체계:
  // 1) mini: 정예 고속 비행체 (어비스 커맨더)
  // 2) mid: 부위 파괴 거대 적 모함 (좌·우 파란 방어막 생성기 -> 회전 포탑 2기 -> 중앙 오렌지 원자로 코어)
  // 3) final: 애프터버너 워프 -> 천안 랜드마크 최종 보스 (고유 3패턴 + 50% 이하 2페이즈 폭주 궤도 레이저·재생 방어막)
  spawnBoss(kind) {
    const s = this.state;
    const W = this.viewW;
    const scale = (1 + (s.region.tier - 1) * 0.14) * s.loopMult;
    sfx.warning();

    if (kind === 'mini') {
      const sp = MINI_BOSS_SPEC;
      const hp = Math.round(sp.hp * scale);
      s.boss = {
        kind: 'mini',
        name: s.lang === 'ko' ? sp.ko : sp.en,
        sprite: sp.sprite, pillarSprite: null,
        x: W * 0.5, y: -90, targetY: 138,
        size: Math.min(W * 0.30, sp.size),
        hp, maxHp: hp,
        shield: 0, maxShield: 0, phase: 1,
        color: sp.color, auraColor: 'rgba(255, 59, 92, 0.38)',
        age: 0, fireCd: 760, laserCd: 3.3, patternIdx: 0, hitFlash: 0, armorShred: 0,
        pillars: [], parts: null
      };
      this.notifyTop(s.lang === 'ko' ? `⚠️ 작은 보스 출현 — ${sp.ko}` : `⚠️ ELITE INTERCEPTOR — ${sp.en}`, true);
    } else if (kind === 'mid') {
      const sp = MID_BOSS_SPEC;
      const hp = Math.round(sp.hp * scale);
      const genHp = Math.round(420 * scale);
      const turHp = Math.round(480 * scale);
      const coreHp = Math.round(620 * scale);
      s.boss = {
        kind: 'mid',
        name: s.lang === 'ko' ? sp.ko : sp.en,
        sprite: sp.sprite, pillarSprite: sp.pillarSprite,
        x: W * 0.5, y: -125, targetY: 152,
        size: Math.min(W * 0.48, sp.size),
        hp, maxHp: hp,
        shield: Math.round(700 * scale), maxShield: Math.round(700 * scale),
        phase: 1,
        color: sp.color, auraColor: 'rgba(255, 155, 48, 0.46)',
        age: 0, fireCd: 880, laserCd: 4.5, patternIdx: 0, hitFlash: 0, armorShred: 0,
        pillars: [],
        // ★ 블렌더 3D 분리 파츠 5기 (1단계 방어막 생성기 -> 2단계 회전 포탑 -> 3단계 원자로 코어)
        parts: [
          { id: 'shield_L', kind: 'shield', sprite: sp.partSprites.shield, stage: 1, label: '방어막 생성기(좌)', ox: -72, oy: -10, r: 26, hp: genHp, maxHp: genHp, col: '#38c8ff', hitFlash: 0 },
          { id: 'shield_R', kind: 'shield', sprite: sp.partSprites.shield, stage: 1, label: '방어막 생성기(우)', ox:  72, oy: -10, r: 26, hp: genHp, maxHp: genHp, col: '#38c8ff', hitFlash: 0 },
          { id: 'turret_L', kind: 'turret', sprite: sp.partSprites.turret, stage: 2, label: '회전 포탑(좌)',     ox: -46, oy: 34,  r: 24, hp: turHp, maxHp: turHp, col: '#ffd24c', hitFlash: 0 },
          { id: 'turret_R', kind: 'turret', sprite: sp.partSprites.turret, stage: 2, label: '회전 포탑(우)',     ox:  46, oy: 34,  r: 24, hp: turHp, maxHp: turHp, col: '#ffd24c', hitFlash: 0 },
          { id: 'core_C',   kind: 'core',   sprite: sp.partSprites.core,   stage: 3, label: '중앙 원자로 코어',  ox:   0, oy: 12,  r: 30, hp: coreHp, maxHp: coreHp, col: '#ff6a1c', hitFlash: 0 }
        ]
      };
      this.notifyTop(s.lang === 'ko' ? `⚠️ 거대 모함 출현 — 파란 방어막 생성기부터 파괴하세요!` : `⚠️ MOTHERSHIP — DESTROY BLUE SHIELD GENERATORS FIRST!`, true);
    } else {
      const r = s.region;
      const hp = Math.round(r.bossHp * s.loopMult);
      const pHp = Math.round((560 + r.tier * 85) * s.loopMult);
      s.warpTimer = 1.6; // ★ 애프터버너 워프로 랜드마크 도착 연출!
      sfx.warp();
      s.boss = {
        kind: 'final',
        name: s.lang === 'ko' ? `${r.ko.city} · ${r.ko.boss}` : `${r.en.city} · ${r.en.boss}`,
        sprite: r.bossSprite, pillarSprite: COMMON_BOSSES[0].pillarSprite,
        x: W * 0.5, y: -160, targetY: 152,
        size: Math.min(W * 0.46, 186),
        hp, maxHp: hp,
        shield: 0, maxShield: Math.round(hp * 0.28),
        phase: 1,
        color: r.bossColor, auraColor: r.auraColor,
        age: 0, fireCd: 950, laserCd: 3.4, patternIdx: 0, patternTimer: 4.5, hitFlash: 0, armorShred: 0,
        pillars: [
          { angleOff: 0, hp: pHp, maxHp: pHp, hitFlash: 0 },
          { angleOff: (Math.PI * 2) / 3, hp: pHp, maxHp: pHp, hitFlash: 0 },
          { angleOff: (Math.PI * 4) / 3, hp: pHp, maxHp: pHp, hitFlash: 0 }
        ],
        parts: null
      };
      this.notifyTop(s.lang === 'ko' ? `🚀 애프터버너 워프! ${r.ko.city} 최종 보스 ${r.ko.boss} 강림!` : `🚀 AFTERBURNER WARP! ${r.en.boss} ARRIVES!`, true);
    }
  }

  getActiveMothershipStage(b) {
    if (!b || !b.parts) return 0;
    if (b.parts.some(pt => pt.stage === 1 && pt.hp > 0)) return 1;
    if (b.parts.some(pt => pt.stage === 2 && pt.hp > 0)) return 2;
    if (b.parts.some(pt => pt.stage === 3 && pt.hp > 0)) return 3;
    return 4; // 모든 부위 파괴 -> 본체 완전 노출!
  }

  damageBoss(dmg, ignoreDefense = false, isCrit = false) {
    const b = this.state.boss;
    if (!b) return;
    let armorMult = 1.0;
    if (!ignoreDefense) {
      if (b.parts) {
        const st = this.getActiveMothershipStage(b);
        armorMult = st === 1 ? 0.12 : (st === 2 ? 0.30 : (st === 3 ? 0.55 : 1.30));
        if (st <= 2) sfx.deflect(); // 부위가 남아있으면 금속 튕김음!
      } else if (b.pillars && b.pillars.some(pl => pl.hp > 0)) {
        armorMult = 0.25;
        sfx.deflect();
      }
    }
    if (b.armorShred > 0) armorMult *= 1.35;
    let finalDmg = dmg * armorMult;
    if (b.shield > 0) {
      const abs = Math.min(b.shield, finalDmg);
      b.shield -= abs;
      finalDmg -= abs;
    }
    b.hp -= finalDmg;
    b.hitFlash = 0.06;
    if (isCrit || Math.random() < 0.20) {
      this.spawnDamageText(b.x + (Math.random() - 0.5) * 40, b.y, finalDmg, isCrit);
    }
  }

  // ★ 상시 메인 발칸([P] 3발->5발->7발) + 지형 공명 특수무기 3종 + 기체 5종 발사형태 차별화!
  firePlayerWeapon() {
    const s = this.state;
    const p = s.player;
    const f = s.fighter;
    const el = this.resonance.activeElement;
    const mk = this.resonance.getMkLevel(el);
    const meta = TERRAIN_META[el];
    const pwrMult = 1 + (p.power - 1) * 0.20;
    const dmg = f.damage * (1 + (s.upgrades.weapon - 1) * 0.15) * (1 + (mk - 1) * 0.20) * pwrMult;
    sfx.shot(el);

    const isCryo = el === 'water';
    const chainCnt = el === 'electric' ? (2 + mk) : 0;
    const bioHoming = el === 'forest';
    const col = meta.color;

    // 1) 상시 메인 발칸: [P] 레벨에 따라 3발 -> 5발 -> 7발 시원한 플라즈마 발칸!
    const vulcanLanes =
      p.power >= 3 ? [-24, -16, -8, 0, 8, 16, 24]
      : (p.power === 2 ? [-18, -9, 0, 9, 18] : [-11, 0, 11]);
    for (const ox of vulcanLanes) {
      s.bullets.push({
        x: p.x + ox, y: p.y - 24, vx: ox * 1.4, vy: -760,
        dmg: dmg * 0.42, col: f.bulletColor,
        pierce: 0, cryo: isCryo, chain: 0, homing: false, w: 3.4, h: 14
      });
    }

    // 2) 기체(5종 발사 형태) × 지형(3종 속성) = 15가지 고유 무기 차별화
    if (f.fireStyle === 'straight') {
      const lanes = p.power >= 3 ? [-14, 14] : [0];
      for (const ox of lanes) {
        s.bullets.push({
          x: p.x + ox, y: p.y - 28, vx: 0, vy: -810,
          dmg: dmg * 0.90, col, pierce: isCryo ? 2 : 0, cryo: isCryo, chain: chainCnt, homing: bioHoming, w: 5.2, h: 20
        });
      }
    } else if (f.fireStyle === 'pierce') {
      const lanes = p.power >= 2 ? [-12, 12] : [0];
      for (const ox of lanes) {
        s.bullets.push({
          x: p.x + ox, y: p.y - 30, vx: 0, vy: -900,
          dmg: dmg * 1.20, col, pierce: 3 + mk, cryo: isCryo, chain: chainCnt, homing: false, w: 6.2, h: 28
        });
      }
    } else if (f.fireStyle === 'spread') {
      const count = 3 + p.power;
      for (let i = 0; i < count; i++) {
        const a = -Math.PI / 2 + (i - (count - 1) / 2) * 0.14;
        s.bullets.push({
          x: p.x, y: p.y - 24, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720,
          dmg: dmg * 0.66, col, pierce: isCryo ? 1 : 0, cryo: isCryo, chain: chainCnt, homing: bioHoming, w: 4.5, h: 16
        });
      }
    } else if (f.fireStyle === 'homing') {
      const count = 1 + Math.min(3, p.power);
      for (let i = 0; i < count; i++) {
        const ox = (i - (count - 1) / 2) * 18;
        s.bullets.push({
          x: p.x + ox, y: p.y - 22, vx: ox * 5, vy: -580,
          dmg: dmg * 0.85, col, pierce: 0, cryo: isCryo, chain: chainCnt, homing: true, w: 6, h: 15
        });
      }
    } else if (f.fireStyle === 'orbital') {
      s.bullets.push({
        x: p.x, y: p.y - 34, vx: 0, vy: -950,
        dmg: dmg * 1.30, col, pierce: 4, cryo: isCryo, chain: chainCnt, homing: false, w: 8.5, h: 32
      });
    }
  }

  // ★ 지형별 시그니처 특수 공격 (빙결 헬릭스 빔 / 프랙탈 번개 / 에메랄드 유도 드론)
  fireTerrainSignature() {
    const s = this.state;
    const p = s.player;
    const el = this.resonance.activeElement;
    const mk = this.resonance.getMkLevel(el);
    const dmg = s.fighter.damage * (1 + (s.upgrades.weapon - 1) * 0.15) * (1.2 + mk * 0.45);

    if (el === 'water') {
      // 🌊 다중 락온 빙결 헬릭스(나선형) 관통 빔
      const targets = [];
      for (const e of s.enemies) if (e.y > 0 && e.y < p.y) targets.push(e);
      if (s.boss) targets.push(s.boss);
      targets.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
      const lockCnt = Math.min(targets.length, 1 + mk);
      for (let i = 0; i < lockCnt; i++) {
        const t = targets[i];
        s.helixBeams.push({ x1: p.x, y1: p.y - 20, x2: t.x, y2: t.y, life: 0.24, col: '#52f0ff' });
        if (t === s.boss) this.damageBoss(dmg * 1.35, false, mk >= 2);
        else {
          t.slowTimer = 3.0;
          this.hitEnemy(t, dmg * 1.45, mk >= 2, '#52f0ff');
        }
      }
    } else if (el === 'electric') {
      // ⚡ 골든-오렌지 프랙탈 연쇄 번개 거미줄 타격
      let startTarget = null, bestD = 360;
      for (const e of s.enemies) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < bestD) { bestD = d; startTarget = e; }
      }
      if (!startTarget && s.boss) startTarget = s.boss;
      if (startTarget) {
        sfx.chainLightning();
        this.addFractalArc(p.x, p.y - 22, startTarget.x, startTarget.y, '#ffd24c', 2.8, 1);
        this.spawnStarburst(startTarget.x, startTarget.y, '#ffbe3b', 22);
        if (startTarget === s.boss) this.damageBoss(dmg * 1.3, false, true);
        else {
          this.hitEnemy(startTarget, dmg * 1.3, true, '#ffbe3b');
          this.triggerFractalChain(startTarget.x, startTarget.y, dmg * 0.9, 2 + mk * 2, new Set([startTarget]));
        }
      }
    } else if (el === 'forest') {
      // 🌿 꼬리 잔상 에메랄드 유도 드론 발사
      this.spawnDrones(p.x, p.y - 18, 1 + mk, dmg * 0.95, false);
    }
  }

  triggerFractalChain(x, y, dmg, jumps, hitSet = new Set()) {
    const s = this.state;
    let cx = x, cy = y;
    for (let j = 0; j < jumps; j++) {
      let best = null, bestD = 185;
      for (const e of s.enemies) {
        if (hitSet.has(e) || e.hp <= 0) continue;
        const d = Math.hypot(e.x - cx, e.y - cy);
        if (d < bestD) { bestD = d; best = e; }
      }
      if (!best) break;
      hitSet.add(best);
      this.hitEnemy(best, dmg * 0.72, j === 0, '#ffbe3b');
      this.addFractalArc(cx, cy, best.x, best.y, '#ffb838', 2.2, 1);
      this.spawnStarburst(best.x, best.y, '#ffd86b', 16);
      cx = best.x; cy = best.y;
    }
  }

  loop(ts) {
    if (!this.running || !this.state) return;
    if (!this.paused) {
      const rawDt = Math.min(0.05, (ts - this.state.lastTs) / 1000);
      this.state.lastTs = ts;
      if (this.state.hitstopCd > 0) this.state.hitstopCd = Math.max(0, this.state.hitstopCd - rawDt);
      if (this.state.hitstop > 0) {
        this.state.hitstop = Math.max(0, this.state.hitstop - rawDt);
      } else {
        this.update(rawDt);
      }
    }
    this.draw();
    this.rafId = requestAnimationFrame(t => this.loop(t));
  }

  update(dt) {
    const s = this.state;
    const W = this.viewW;
    const H = this.viewH;
    const p = s.player;
    s.time += dt;

    // ★ 독립기념관 기념탑 원복(정화) 시네마틱 이벤트 진행 중
    if (s.purifyEvent) {
      const pe = s.purifyEvent;
      pe.timer -= dt;
      pe.progress = Math.min(1, 1 - pe.timer / pe.duration);
      this.mapBg.update(dt * 0.4);
      if (s.trauma > 0) s.trauma = Math.max(0, s.trauma - dt * 1.4);
      if (Math.random() < 0.45) {
        this.spawnBurst(pe.x + (Math.random() - 0.5) * 110, pe.y + (Math.random() - 0.5) * 90, '#ffe878', 4);
      }
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i]; pt.x += pt.vx; pt.y += pt.vy; pt.life -= dt * 1.6;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.hexWaves.length - 1; i >= 0; i--) {
        const hw = s.hexWaves[i]; hw.r += (hw.maxR - hw.r) * Math.min(1, dt * 6); hw.life -= dt * 1.5;
        if (hw.life <= 0) s.hexWaves.splice(i, 1);
      }
      for (let i = s.starbursts.length - 1; i >= 0; i--) {
        s.starbursts[i].life -= dt * 2.2;
        if (s.starbursts[i].life <= 0) s.starbursts.splice(i, 1);
      }
      if (pe.timer <= 0) {
        s.purifyEvent = null;
        s.phase = 'victory';
        this.running = false;
        this.cb.onFinish && this.cb.onFinish({ victory: true, score: s.score, region: s.region, revivedThisRun: s.revivedThisRun });
      }
      return;
    }

    // 애프터버너 워프 시 지도 일시 고속 가속
    this.mapBg.update(s.warpTimer > 0 ? dt * 9.5 : dt);
    if (s.warpTimer > 0) s.warpTimer = Math.max(0, s.warpTimer - dt);
    if (s.trauma > 0) s.trauma = Math.max(0, s.trauma - dt * 1.65);
    if (s.empFlash > 0) s.empFlash = Math.max(0, s.empFlash - dt * 2.2);
    if (s.jamTimer > 0) s.jamTimer = Math.max(0, s.jamTimer - dt);
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);

    const moveRate = (s.jamTimer > 0 ? 7.5 : 15.5) * (s.fighter.speedMult || 1.0);
    const dx = p.tx - p.x;
    p.dx = dx;
    p.x += dx * Math.min(1, dt * moveRate);
    p.y += (p.ty - p.y) * Math.min(1, dt * moveRate);

    // ★ 지형 공명 · 원소 교차 폭발 3종 · 3-노드 화염 태양광 각성
    const radarBonus = (s.fighter.radarBonus || 1.0) * (1 + (s.upgrades.radar - 1) * 0.12);
    this.resonance.update(
      dt, W, H, p, radarBonus,
      react => {
        sfx.reaction();
        this.addTrauma(0.55);
        this.triggerHitstop(0.05);
        this.notifyTop(s.lang === 'ko' ? react.ko : react.en, true);
        this.spawnBurst(p.x, p.y - 30, react.color, 26);
        this.spawnStarburst(p.x, p.y - 24, react.color, 58);
        this.spawnHexWave(p.x, p.y - 20, react.color, 185);

        if (react.id === 'superconduct') {
          // ⚡❄️ 초전도 파쇄: 광역 연쇄 방전 충격파
          for (const e of s.enemies) {
            if (Math.hypot(e.x - p.x, e.y - p.y) < 320) {
              this.hitEnemy(e, 145, true, '#78f4ff');
              this.addFractalArc(p.x, p.y - 20, e.x, e.y, '#78f4ff', 2.4, 1);
            }
          }
          if (s.boss) {
            this.addFractalArc(p.x, p.y - 20, s.boss.x, s.boss.y, '#78f4ff', 3.0, 1);
            this.damageBoss(240, true, true);
          }
        } else if (react.id === 'overload') {
          // 🌿⚡ 과부하 폭주: 황금 추적 드론 12~18기 일제 돌격!
          const droneCnt = 12 + this.resonance.getMkLevel('forest') * 2;
          this.spawnDrones(p.x, p.y - 20, droneCnt, 48 + s.upgrades.weapon * 8, true);
        } else if (react.id === 'crystal') {
          // ❄️🌿 결정 붕괴: 주변 적 탄막 대량 소거 + 장갑 파쇄(6초간 피해 +45%)!
          s.eBullets = s.eBullets.filter(eb => Math.hypot(eb.x - p.x, eb.y - p.y) > 240);
          for (const e of s.enemies) {
            e.slowTimer = 3.5;
            e.armorShred = 6.0;
            this.hitEnemy(e, 95, true, '#6effc8');
          }
          if (s.boss) {
            s.boss.armorShred = 6.0;
            this.damageBoss(190, true, true);
          }
        }
      },
      () => {
        sfx.solarOverdrive();
        this.addTrauma(0.75);
        this.triggerHitstop(0.065);
        this.spawnHexWave(p.x, p.y, '#ffd24c', 260);
        this.spawnStarburst(p.x, p.y, '#fff5cc', 84);
        this.notifyTop(s.lang === 'ko' ? '☀️ 3-노드 화염 태양광 오버드라이브 각성!' : '☀️ 3-NODE SOLAR OVERDRIVE UNLEASHED!', true);
        s.eBullets = [];
      }
    );

    // ★ 태양광 기둥 오버드라이브 지속 피해 + 화면 전체 골든 연쇄 번개 폭주!
    if (this.resonance.solarTimer > 0) {
      for (const e of s.enemies) {
        if (Math.abs(e.x - p.x) < 56 && e.y < p.y) e.hp -= 360 * dt;
      }
      if (s.boss && Math.abs(s.boss.x - p.x) < s.boss.size * 0.58) {
        this.damageBoss(340 * dt, true, false);
      }
      s.solarBoltCd -= dt;
      if (s.solarBoltCd <= 0) {
        s.solarBoltCd = 0.24;
        sfx.chainLightning();
        const pool = [...s.enemies];
        if (s.boss) pool.push(s.boss);
        for (let k = 0; k < Math.min(3, pool.length); k++) {
          const tgt = pool[Math.floor(Math.random() * pool.length)];
          this.addFractalArc(p.x, p.y - 36, tgt.x, tgt.y, '#ffe45e', 2.8, 1);
          this.spawnStarburst(tgt.x, tgt.y, '#ffe45e', 24);
          if (tgt === s.boss) this.damageBoss(95, true, true);
          else this.hitEnemy(tgt, 110, true, '#ffe45e');
        }
      }
    }

    // 메인 발칸 + 기체 고유 무기 발사
    p.fireCd -= dt * 1000;
    if (p.fireCd <= 0) {
      p.fireCd = s.fighter.fireRate * Math.max(0.70, 1 - (p.power - 1) * 0.08);
      this.firePlayerWeapon();
    }

    // 지형 시그니처 무기 발사 (헬릭스 빔 / 프랙탈 번개 / 에메랄드 드론)
    p.specialCd -= dt;
    if (p.specialCd <= 0) {
      p.specialCd = Math.max(0.42, 0.86 - this.resonance.getMkLevel(this.resonance.activeElement) * 0.14);
      this.fireTerrainSignature();
    }

    // 아군 탄환 이동
    for (let i = s.bullets.length - 1; i >= 0; i--) {
      const b = s.bullets[i];
      if (b.homing) {
        let tgt = s.boss || null, bestD = 300;
        for (const e of s.enemies) {
          const d = Math.hypot(e.x - b.x, e.y - b.y);
          if (d < bestD) { bestD = d; tgt = e; }
        }
        if (tgt) {
          const ang = Math.atan2(tgt.y - b.y, tgt.x - b.x);
          b.vx += (Math.cos(ang) * 580 - b.vx) * Math.min(1, dt * 8.5);
          b.vy += (Math.sin(ang) * 580 - b.vy) * Math.min(1, dt * 8.5);
        }
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < -30 || b.y > H + 30 || b.x < -30 || b.x > W + 30) s.bullets.splice(i, 1);
    }

    // ★ 에메랄드 유도 드론 & 과부하 황금 드론 업데이트 (꼬리 잔상 포함)
    for (let i = s.drones.length - 1; i >= 0; i--) {
      const d = s.drones[i];
      d.life -= dt;
      d.trail.push({ x: d.x, y: d.y });
      if (d.trail.length > 9) d.trail.shift();

      let tgt = s.boss || null, bestD = 520;
      for (const e of s.enemies) {
        const dist = Math.hypot(e.x - d.x, e.y - d.y);
        if (dist < bestD) { bestD = dist; tgt = e; }
      }
      if (tgt) {
        const ang = Math.atan2(tgt.y - d.y, tgt.x - d.x);
        d.vx += (Math.cos(ang) * 440 - d.vx) * Math.min(1, dt * 7.5);
        d.vy += (Math.sin(ang) * 440 - d.vy) * Math.min(1, dt * 7.5);
      }
      d.x += d.vx * dt; d.y += d.vy * dt;

      let hit = false;
      for (const e of s.enemies) {
        if (Math.hypot(e.x - d.x, e.y - d.y) < e.spec.size * 0.45) {
          this.hitEnemy(e, d.dmg, true, d.col);
          this.spawnBurst(d.x, d.y, d.col, 6);
          hit = true; break;
        }
      }
      if (!hit && s.boss && Math.hypot(s.boss.x - d.x, s.boss.y - d.y) < s.boss.size * 0.44) {
        this.damageBoss(d.dmg, false, true);
        this.spawnBurst(d.x, d.y, d.col, 6);
        hit = true;
      }
      if (hit || d.life <= 0) s.drones.splice(i, 1);
    }

    // ★ 스테이지 5구역 진행 -> 작은 보스(32%) -> 거대 적 모함(66%) -> 애프터버너 워프 최종 보스(100%)
    if (s.phase === 'sector') {
      const prog = s.kills / s.targetKills;
      const nextSec = Math.min(5, Math.floor(prog * 5) + 1);
      if (nextSec > s.sector) {
        s.sector = nextSec;
        this.notifyTop(`SECTOR ${s.sector} / 5 · ${s.region[s.lang].city}`, false);
      }
      if (!s.miniBossDone && prog >= 0.32) {
        s.miniBossDone = true;
        s.phase = 'boss';
        this.spawnBoss('mini');
      } else if (!s.midBossDone && prog >= 0.66) {
        s.midBossDone = true;
        s.phase = 'boss';
        this.spawnBoss('mid');
      } else if (s.kills >= s.targetKills) {
        s.phase = 'boss';
        this.spawnBoss('final');
      } else {
        s.spawnTimer -= dt * 1000;
        if (s.spawnTimer <= 0 && s.enemies.length < 16) {
          s.spawnTimer = Math.max(430, 820 - s.sector * 60 - s.region.tier * 14);
          this.spawnEnemyWave();
        }
      }
    }

    // 일반 적기 10종 업데이트
    for (let i = s.enemies.length - 1; i >= 0; i--) {
      const e = s.enemies[i];
      e.age += dt;
      if (e.slowTimer > 0) e.slowTimer -= dt;
      if (e.armorShred > 0) e.armorShred -= dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;

      const spdMult = e.slowTimer > 0 ? 0.44 : 1.0;
      e.y += e.spec.speed * 56 * spdMult * dt;
      if (e.spec.role === 'swarm' || e.spec.role === 'fast') {
        e.x += Math.sin(e.age * 3.8) * 84 * spdMult * dt;
      }
      e.x = Math.max(26, Math.min(W - 26, e.x));

      e.fireCd -= dt * 1000 * spdMult;
      if (e.fireCd <= 0 && e.y > 24 && e.y < H * 0.72) {
        e.fireCd = Math.max(680, e.spec.fireInt / (1 + (s.region.tier - 1) * 0.04));
        const ang = Math.atan2(p.y - e.y, p.x - e.x);
        if (e.spec.role === 'sniper') {
          s.beams.push({ x: e.x, y: e.y + 18, tx: p.x, ty: H, warn: 0.85, active: 0.28, col: '#ff30b0', sfxPlayed: false });
        } else if (e.spec.role === 'jammer') {
          s.eBullets.push({ x: e.x, y: e.y + 14, vx: Math.cos(ang) * 190, vy: Math.sin(ang) * 190, r: 7, col: '#b460ff', jam: true });
        } else if (e.spec.role === 'missile') {
          s.eBullets.push({ x: e.x, y: e.y + 16, vx: Math.cos(ang) * 158, vy: Math.sin(ang) * 158, r: 5.5, col: '#ffaa30', homing: 1.7 });
        } else {
          s.eBullets.push({ x: e.x, y: e.y + 16, vx: Math.cos(ang) * 225, vy: Math.sin(ang) * 225, r: 4.5, col: '#ff5848' });
          if (e.spec.role === 'elite' || e.spec.role === 'gunship') {
            s.eBullets.push({ x: e.x, y: e.y + 16, vx: Math.cos(ang - 0.22) * 205, vy: Math.sin(ang - 0.22) * 205, r: 4.2, col: '#ff9040' });
            s.eBullets.push({ x: e.x, y: e.y + 16, vx: Math.cos(ang + 0.22) * 205, vy: Math.sin(ang + 0.22) * 205, r: 4.2, col: '#ff9040' });
          }
        }
      }

      if (p.invuln <= 0 && Math.hypot(e.x - p.x, e.y - p.y) < e.spec.size * 0.36 + 15) {
        this.damagePlayer(18);
        this.hitEnemy(e, 55, true);
      }

      const hitR = e.spec.size * 0.44;
      for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
        const b = s.bullets[bi];
        if (Math.hypot(b.x - e.x, b.y - e.y) < hitR) {
          const shieldCut = (e.spec.role === 'shield' && b.y > e.y) ? 0.45 : 1.0;
          this.hitEnemy(e, b.dmg * shieldCut, false, b.col);
          if (b.cryo) e.slowTimer = 2.2;
          if (b.chain) this.triggerFractalChain(e.x, e.y, b.dmg, b.chain, new Set([e]));
          this.spawnBurst(b.x, b.y, b.col, 3);
          if (b.pierce > 0) b.pierce--;
          else s.bullets.splice(bi, 1);
          if (e.hp <= 0) break;
        }
      }

      if (e.hp <= 0) {
        s.score += e.spec.score;
        s.kills++;
        p.empCharge = Math.min(100, p.empCharge + 4.5);
        this.resonance.solarGauge = Math.min(100, this.resonance.solarGauge + 1.2);
        const isElite = e.spec.role === 'elite' || e.spec.role === 'supply';
        sfx.explode(isElite);
        this.addTrauma(isElite ? 0.32 : 0.14);
        this.spawnBurst(e.x, e.y, e.spec.role === 'supply' ? '#ffe078' : '#ff7a45', isElite ? 18 : 11);
        this.spawnStarburst(e.x, e.y, isElite ? '#ffe45e' : '#ff9a52', isElite ? 34 : 20);
        this.spawnHexWave(e.x, e.y, isElite ? '#ffe078' : '#ff7a45', isElite ? 66 : 38);
        if (e.spec.role === 'supply' || Math.random() < 0.085) {
          s.pickups.push({ x: e.x, y: e.y, type: Math.random() < 0.58 ? 'power' : 'heal' });
        }
        s.enemies.splice(i, 1);
      } else if (e.y > H + 60) s.enemies.splice(i, 1);
    }

    // ★ 천안 3단계 보스 업데이트 (작은 보스 / 부위파괴 거대 모함 / 최종 랜드마크 보스 2페이즈 폭주)
    if (s.boss) {
      const b = s.boss;
      b.age += dt;
      if (b.hitFlash > 0) b.hitFlash -= dt;
      if (b.armorShred > 0) b.armorShred -= dt;

      if (b.y < b.targetY) b.y += 95 * dt;
      else if (b.kind === 'mini') {
        b.x = W * 0.5 + Math.sin(b.age * 2.2) * (W * 0.34);
        b.y = b.targetY + Math.sin(b.age * 3.1) * 30;
      } else {
        b.x = W * 0.5 + Math.sin(b.age * 0.85) * (W * 0.22);
      }

      // 최종 보스 체력 50% 이하 -> 2페이즈 폭주 (예고선 궤도 레이저 + 재생 방어막!)
      const hpPct = b.hp / b.maxHp;
      if (b.kind === 'final') {
        if (b.phase === 1 && hpPct <= 0.50) {
          b.phase = 2;
          b.shield = b.maxShield;
          sfx.warning();
          this.addTrauma(0.65);
          this.triggerHitstop(0.065);
          this.spawnHexWave(b.x, b.y, b.color, 180);
          this.notifyTop(s.lang === 'ko' ? '🔥 PHASE 2 폭주! 예고선 궤도 레이저 + 재생 방어막 가동!' : '🔥 PHASE 2 ENRAGE! ORBITAL LASER + REGEN SHIELD!', true);
        }
        if (b.phase >= 2 && b.shield < b.maxShield) {
          b.shield = Math.min(b.maxShield, b.shield + b.maxShield * 0.028 * dt);
        }
      }

      // 예고선 궤도 레이저 (작은 보스 & 최종 보스 2페이즈 폭주)
      if ((b.kind === 'mini' || (b.kind === 'final' && b.phase >= 2)) && b.y >= b.targetY - 12) {
        b.laserCd -= dt;
        if (b.laserCd <= 0) {
          b.laserCd = b.kind === 'mini' ? 3.2 : 3.0;
          s.beams.push({ x: b.x, y: b.y + 24, tx: p.x, ty: H, warn: 1.0, active: 0.45, col: b.color, sfxPlayed: false });
        }
      }

      if (p.invuln <= 0 && Math.hypot(b.x - p.x, b.y - p.y) < b.size * 0.38 + 16) {
        this.damagePlayer(22);
      }

      // ★ 중간 보스(거대 적 모함) 순차 부위 파괴 처리: 실제 3D 파츠가 뜯겨 날아가고 검은 연기·스파크 발생!
      if (b.parts) {
        const activeStage = this.getActiveMothershipStage(b);
        for (const pt of b.parts) {
          if (pt.hitFlash > 0) pt.hitFlash -= dt;
          pt.x = b.x + pt.ox;
          pt.y = b.y + pt.oy;
          if (pt.hp <= 0) {
            // 파괴된 자리에 검은 연기 + 전기 스파크 지속 분출!
            if (Math.random() < 0.32) {
              s.smoke.push({ x: pt.x + (Math.random() - 0.5) * 12, y: pt.y + (Math.random() - 0.5) * 10, vx: (Math.random() - 0.5) * 14, vy: -22 - Math.random() * 18, r: 6 + Math.random() * 7, life: 1.0 });
            }
            if (Math.random() < 0.14) {
              this.spawnBurst(pt.x, pt.y, '#ffbe3b', 2);
            }
            continue;
          }
          if (pt.stage !== activeStage) continue;

          for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
            const bl = s.bullets[bi];
            if (Math.hypot(bl.x - pt.x, bl.y - pt.y) < pt.r + 12) {
              pt.hp -= bl.dmg;
              pt.hitFlash = 0.08;
              sfx.hit(true);
              this.spawnBurst(bl.x, bl.y, pt.col, 4);
              s.bullets.splice(bi, 1);
              if (pt.hp <= 0) {
                sfx.partBreak();
                this.addTrauma(0.68);
                this.triggerHitstop(0.065);
                this.spawnBurst(pt.x, pt.y, pt.col, 28);
                this.spawnStarburst(pt.x, pt.y, '#ffe45e', 58);
                this.spawnHexWave(pt.x, pt.y, pt.col, 125);
                this.spawnDamageText(pt.x, pt.y, 480, true, 'PART BREAK!');
                // 실제 뜯겨 날아가는 3D 파츠 잔해 스폰!
                s.debris.push({
                  sprite: pt.sprite, x: pt.x, y: pt.y, size: pt.r * 2.1,
                  vx: (pt.ox >= 0 ? 1 : -1) * (65 + Math.random() * 45),
                  vy: -45 + Math.random() * 30,
                  rot: 0, vrot: (Math.random() < 0.5 ? 1 : -1) * 5.2,
                  life: 1.15
                });
                const nextSt = this.getActiveMothershipStage(b);
                if (pt.stage === 1 && nextSt >= 2) {
                  b.shield = 0;
                  this.notifyTop(s.lang === 'ko' ? '💥 방어막 생성기 파괴! 다음 목표: 회전 포탑!' : '💥 SHIELD DOWN! TARGET: TURRETS!', true);
                } else if (pt.stage === 2 && nextSt >= 3) {
                  this.notifyTop(s.lang === 'ko' ? '💥 회전 포탑 파괴! 중앙 오렌지 원자로 코어 노출!' : '💥 TURRETS DOWN! EXPOSED REACTOR CORE!', true);
                } else if (pt.stage === 3) {
                  this.notifyTop(s.lang === 'ko' ? '🔥 원자로 코어 붕괴! 모함 본체 최종 타격!' : '🔥 CORE BREACHED! FINISH MOTHERSHIP!', true);
                }
              }
            }
          }
        }
      }

      // 최종 보스 회전 방어 기둥 실체 충돌
      if (b.pillars && b.pillars.length) {
        const orbitR = b.size * 0.62;
        for (const pl of b.pillars) {
          if (pl.hitFlash > 0) pl.hitFlash -= dt;
          if (pl.hp <= 0) continue;
          const a = b.age * 1.45 + pl.angleOff;
          pl.x = b.x + Math.cos(a) * orbitR;
          pl.y = b.y + Math.sin(a) * orbitR;
          for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
            const bl = s.bullets[bi];
            if (Math.hypot(bl.x - pl.x, bl.y - pl.y) < 26) {
              pl.hp -= bl.dmg;
              pl.hitFlash = 0.07;
              this.spawnBurst(bl.x, bl.y, '#ff9040', 3);
              s.bullets.splice(bi, 1);
              if (pl.hp <= 0) {
                sfx.partBreak();
                this.addTrauma(0.45);
                this.triggerHitstop(0.05);
                this.spawnBurst(pl.x, pl.y, '#ffe082', 18);
                this.spawnStarburst(pl.x, pl.y, '#ffe082', 38);
                this.spawnHexWave(pl.x, pl.y, '#ff9040', 80);
                this.notifyTop(s.lang === 'ko' ? '💥 방어 기둥 파괴! 본체 장갑 약화!' : '💥 PYLON DESTROYED!', false);
              }
            }
          }
        }
      }

      // ★ 보스 공격 패턴 (최종 보스 고유 3종 순환: 부채꼴 / 전방위 회전 링 / 고속 관통탄)
      if (b.kind === 'final') {
        b.patternTimer -= dt;
        if (b.patternTimer <= 0) {
          b.patternTimer = 4.2;
          b.patternIdx = (b.patternIdx + 1) % 3;
        }
      }

      b.fireCd -= dt * 1000;
      if (b.fireCd <= 0 && b.y >= b.targetY - 12) {
        const angToP = Math.atan2(p.y - b.y, p.x - b.x);
        const speedBoost = 1 + (s.region.tier - 1) * 0.04;
        if (b.kind === 'mini') {
          b.fireCd = 780;
          for (let k = -2; k <= 2; k++) {
            const a = angToP + k * 0.17;
            s.eBullets.push({ x: b.x, y: b.y + 18, vx: Math.cos(a) * 220 * speedBoost, vy: Math.sin(a) * 220 * speedBoost, r: 5.0, col: '#ff5268' });
          }
        } else if (b.kind === 'mid') {
          b.fireCd = 820;
          for (let k = -3; k <= 3; k++) {
            const a = angToP + k * 0.16;
            s.eBullets.push({ x: b.x, y: b.y + 24, vx: Math.cos(a) * 210 * speedBoost, vy: Math.sin(a) * 210 * speedBoost, r: 5.2, col: '#ff9b30' });
          }
        } else {
          // 최종 보스 고유 패턴 3종 (2페이즈 폭주 시 발사 속도 및 밀도 증가)
          const p2 = b.phase >= 2;
          if (b.patternIdx === 0) {
            // 패턴 1: 광역 부채꼴 탄막
            b.fireCd = p2 ? 580 : 760;
            const span = p2 ? 4 : 3;
            for (let k = -span; k <= span; k++) {
              const a = angToP + k * 0.14;
              s.eBullets.push({ x: b.x, y: b.y + 20, vx: Math.cos(a) * 225 * speedBoost, vy: Math.sin(a) * 225 * speedBoost, r: 5.4, col: b.color });
            }
          } else if (b.patternIdx === 1) {
            // 패턴 2: 전방위 회전 링 탄막
            b.fireCd = p2 ? 640 : 840;
            const count = p2 ? 14 : 10;
            const baseA = b.age * 1.65;
            for (let k = 0; k < count; k++) {
              const a = baseA + (Math.PI * 2 * k) / count;
              s.eBullets.push({ x: b.x, y: b.y + 12, vx: Math.cos(a) * 200 * speedBoost, vy: Math.sin(a) * 200 * speedBoost, r: 5.2, col: b.color });
            }
          } else {
            // 패턴 3: 고속 관통 조준탄 (초고속 3연발)
            b.fireCd = p2 ? 480 : 640;
            for (let k = -1; k <= 1; k++) {
              const a = angToP + k * 0.08;
              s.eBullets.push({ x: b.x, y: b.y + 20, vx: Math.cos(a) * 320 * speedBoost, vy: Math.sin(a) * 320 * speedBoost, r: 5.8, col: '#ff4238' });
            }
          }
        }
      }

      const bHitR = b.size * 0.40;
      for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
        const bl = s.bullets[bi];
        if (Math.hypot(bl.x - b.x, bl.y - b.y) < bHitR) {
          this.damageBoss(bl.dmg, false, false);
          this.spawnBurst(bl.x, bl.y, b.color, 3);
          s.bullets.splice(bi, 1);
        }
      }

      if (b.hp <= 0) {
        sfx.explode(true);
        this.addTrauma(0.95);
        this.triggerHitstop(0.08);
        this.spawnBurst(b.x, b.y, b.color, 46);
        this.spawnStarburst(b.x, b.y, '#fff2b0', 96);
        this.spawnHexWave(b.x, b.y, b.color, 240);
        s.score += b.kind === 'final' ? 10000 : (b.kind === 'mid' ? 3500 : 1600);
        p.empCharge = 100;
        s.eBullets = []; s.beams = [];
        const knd = b.kind;
        s.boss = null;
        if (knd !== 'final') {
          s.phase = 'sector';
          s.pickups.push({ x: W * 0.5 - 26, y: 185, type: 'power' });
          s.pickups.push({ x: W * 0.5 + 26, y: 190, type: 'heal' });
        } else if (s.region.hasPurifyEvent && s.region.purifiedSprite) {
          // ★ 독립기념관 상공 기념탑 원복(정화) 시네마틱 이벤트!
          sfx.purify();
          this.spawnHexWave(b.x, b.y, '#ffe45e', 280);
          this.spawnStarburst(b.x, b.y, '#ffffff', 110);
          this.notifyTop(
            s.lang === 'ko' ? '✨ 독립기념관 상공 쌍날개 기념탑 정화 · 원복 완료!' : '✨ INDEPENDENCE MONUMENT PURIFIED & RESTORED!',
            true
          );
          s.purifyEvent = {
            x: b.x, y: b.y, size: b.size,
            corruptSprite: s.region.bossSprite,
            pureSprite: s.region.purifiedSprite,
            duration: 2.8, timer: 2.8, progress: 0
          };
          return;
        } else {
          s.phase = 'victory';
          this.running = false;
          this.cb.onFinish && this.cb.onFinish({ victory: true, score: s.score, region: s.region, revivedThisRun: s.revivedThisRun });
          return;
        }
      }
    }

    // 예고선 궤도 레이저 업데이트 & 발사음 + 피격
    for (let i = s.beams.length - 1; i >= 0; i--) {
      const bm = s.beams[i];
      if (bm.warn > 0) bm.warn -= dt;
      else {
        if (!bm.sfxPlayed) {
          bm.sfxPlayed = true;
          sfx.bossLaser();
          this.addTrauma(0.32);
        }
        bm.active -= dt;
        if (p.invuln <= 0 && this.pointToSegDist(p.x, p.y, bm.x, bm.y, bm.tx, bm.ty) < 18) {
          this.damagePlayer(22);
        }
        if (bm.active <= 0) s.beams.splice(i, 1);
      }
    }

    // 적 탄환 업데이트
    for (let i = s.eBullets.length - 1; i >= 0; i--) {
      const eb = s.eBullets[i];
      if (eb.homing && eb.homing > 0) {
        eb.homing -= dt;
        const ang = Math.atan2(p.y - eb.y, p.x - eb.x);
        eb.vx += (Math.cos(ang) * 215 - eb.vx) * Math.min(1, dt * 2.6);
        eb.vy += (Math.sin(ang) * 215 - eb.vy) * Math.min(1, dt * 2.6);
      }
      eb.x += eb.vx * dt; eb.y += eb.vy * dt;
      if (eb.y > H + 30 || eb.y < -30 || eb.x < -30 || eb.x > W + 30) { s.eBullets.splice(i, 1); continue; }
      if (p.invuln <= 0 && Math.hypot(eb.x - p.x, eb.y - p.y) < 15) {
        if (eb.jam) s.jamTimer = 2.0;
        this.damagePlayer(16);
        s.eBullets.splice(i, 1);
      }
    }

    // 보급 아이템 ([P] 3발->5발->7발 + 화력 실효!)
    for (let i = s.pickups.length - 1; i >= 0; i--) {
      const pk = s.pickups[i];
      pk.y += 108 * dt;
      if (Math.hypot(pk.x - p.x, pk.y - p.y) < 34) {
        sfx.pickup();
        if (pk.type === 'power') {
          p.power = Math.min(4, p.power + 1);
          const shots = p.power >= 3 ? 7 : (p.power === 2 ? 5 : 3);
          this.notifyTop(s.lang === 'ko' ? `🔥 [P] 화력 강화! LV.${p.power} (발칸 ${shots}발)` : `🔥 [P] POWER UP! LV.${p.power} (${shots}-SHOT)`, false);
        } else {
          p.hp = Math.min(p.maxHp, p.hp + 40);
          this.notifyTop(s.lang === 'ko' ? '💚 기체 실드 회복 +40' : '💚 SHIELD RESTORED +40', false);
        }
        this.spawnBurst(p.x, p.y, pk.type === 'power' ? '#38e8ff' : '#4dff99', 12);
        this.spawnStarburst(p.x, p.y, '#ffe45e', 28);
        s.pickups.splice(i, 1);
      } else if (pk.y > H + 20) s.pickups.splice(i, 1);
    }

    // 이펙트 감쇠 (파티클 · 프랙탈 번개 · 헬릭스 빔 · 스타버스트 · 육각 충격파 · 데미지 텍스트)
    for (let i = s.particles.length - 1; i >= 0; i--) {
      const pt = s.particles[i];
      pt.x += pt.vx; pt.y += pt.vy; pt.life -= dt * 2.3;
      if (pt.life <= 0) s.particles.splice(i, 1);
    }
    for (let i = s.arcs.length - 1; i >= 0; i--) {
      s.arcs[i].life -= dt;
      if (s.arcs[i].life <= 0) s.arcs.splice(i, 1);
    }
    for (let i = s.helixBeams.length - 1; i >= 0; i--) {
      s.helixBeams[i].life -= dt;
      if (s.helixBeams[i].life <= 0) s.helixBeams.splice(i, 1);
    }
    for (let i = s.starbursts.length - 1; i >= 0; i--) {
      s.starbursts[i].life -= dt * 3.8;
      if (s.starbursts[i].life <= 0) s.starbursts.splice(i, 1);
    }
    for (let i = s.hexWaves.length - 1; i >= 0; i--) {
      const hw = s.hexWaves[i];
      hw.r += (hw.maxR - hw.r) * Math.min(1, dt * 8.5);
      hw.life -= dt * 2.5;
      if (hw.life <= 0) s.hexWaves.splice(i, 1);
    }
    for (let i = s.dmgTexts.length - 1; i >= 0; i--) {
      const dtTxt = s.dmgTexts[i];
      dtTxt.age += dt;
      dtTxt.y += dtTxt.vy * dt;
      dtTxt.vy *= 0.92;
      dtTxt.life -= dt * 1.35;
      if (dtTxt.life <= 0) s.dmgTexts.splice(i, 1);
    }
    for (let i = s.debris.length - 1; i >= 0; i--) {
      const db = s.debris[i];
      db.x += db.vx * dt; db.y += db.vy * dt; db.vy += 120 * dt;
      db.rot += db.vrot * dt; db.life -= dt;
      if (db.life <= 0) s.debris.splice(i, 1);
    }
    for (let i = s.smoke.length - 1; i >= 0; i--) {
      const sm = s.smoke[i];
      sm.x += sm.vx * dt; sm.y += sm.vy * dt; sm.r += dt * 14; sm.life -= dt * 1.4;
      if (sm.life <= 0) s.smoke.splice(i, 1);
    }

    this.cb.onHud && this.cb.onHud(this.getHudSnapshot());
  }

  damagePlayer(amount) {
    const s = this.state;
    const p = s.player;
    p.hp -= amount;
    p.invuln = 0.85;
    p.hitFlash = 0.14;
    this.addTrauma(0.45);
    sfx.damage();
    this.spawnBurst(p.x, p.y, '#ff5268', 16);
    if (p.hp <= 0) {
      p.hp = 0;
      this.running = false;
      sfx.explode(true);
      this.cb.onHud && this.cb.onHud(this.getHudSnapshot());
      this.cb.onFinish && this.cb.onFinish({ victory: false, score: s.score, region: s.region, revivedThisRun: s.revivedThisRun });
    }
  }

  pointToSegDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const lenSq = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  drawHexagon(ctx, x, y, r, color, alpha) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 6;
      const hx = x + Math.cos(a) * r;
      const hy = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  drawStarburst(ctx, sb) {
    ctx.save();
    ctx.translate(sb.x, sb.y);
    ctx.rotate(sb.rot);
    ctx.globalAlpha = Math.max(0, sb.life);
    const len = sb.size * (1.35 - sb.life * 0.45);
    ctx.strokeStyle = sb.color;
    ctx.shadowColor = sb.color;
    ctx.shadowBlur = 14;
    ctx.lineWidth = 2.8 * sb.life;
    ctx.beginPath();
    ctx.moveTo(-len, 0); ctx.lineTo(len, 0);
    ctx.moveTo(0, -len); ctx.lineTo(0, len);
    ctx.stroke();
    ctx.lineWidth = 1.6 * sb.life;
    const d = len * 0.55;
    ctx.beginPath();
    ctx.moveTo(-d, -d); ctx.lineTo(d, d);
    ctx.moveTo(-d, d); ctx.lineTo(d, -d);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2, 6 * sb.life), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawThrusterFlame(ctx, x, y, w, h, color = '#ff8c24', flipUp = false) {
    const fl = h * (0.75 + Math.random() * 0.45);
    const dir = flipUp ? -1 : 1;
    ctx.save();
    const g = ctx.createLinearGradient(x, y, x, y + fl * dir);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, color);
    g.addColorStop(1, 'rgba(255, 80, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y);
    ctx.lineTo(x + w * 0.5, y);
    ctx.lineTo(x, y + fl * dir);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  draw() {
    const s = this.state;
    if (!s) return;
    const ctx = this.ctx;
    const W = this.viewW;
    const H = this.viewH;
    const p = s.player;

    ctx.save();
    // ★ Juice 1: 트라우마 제곱(Trauma²) 화면 흔들림
    if (s.trauma > 0.005) {
      const mag = s.trauma * s.trauma * 15;
      ctx.translate((Math.random() * 2 - 1) * mag, (Math.random() * 2 - 1) * mag);
    }

    // 1) 천안 VWorld 오프라인 위성 배경
    this.mapBg.draw(ctx, W, H, s.lang);

    // 애프터버너 워프 스피드라인 연출
    if (s.warpTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(130, 238, 255, 0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 20; i++) {
        const lx = (i * 37 + s.time * 120) % W;
        const ly = (i * 89 + s.time * 1400) % H;
        ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly + 65); ctx.stroke();
      }
      ctx.restore();
    }

    // 2) 지형 에너지 존 & 지상 에너지 흡수 볼텍스
    this.resonance.drawZones(ctx);

    // 3) 🌊 수변 빙결 헬릭스(이중 나선) 관통 빔
    for (const hb of s.helixBeams) {
      const alpha = Math.min(1, hb.life * 4.5);
      const dx = hb.x2 - hb.x1, dy = hb.y2 - hb.y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      ctx.save();
      ctx.globalAlpha = alpha;
      // 중심 빙결 코어 빔
      ctx.strokeStyle = '#e0fbff';
      ctx.shadowColor = '#38e8ff';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 4.2;
      ctx.beginPath(); ctx.moveTo(hb.x1, hb.y1); ctx.lineTo(hb.x2, hb.y2); ctx.stroke();
      // 이중 나선 헬릭스 파동
      ctx.strokeStyle = '#38e8ff';
      ctx.lineWidth = 2.0;
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        const segs = 18;
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const wave = Math.sin(t * Math.PI * 5 + s.time * 24) * 9 * sign;
          const px = hb.x1 + dx * t + nx * wave;
          const py = hb.y1 + dy * t + ny * wave;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4) ⚡ 도심 골든-오렌지 프랙탈 연쇄 번개
    for (const a of s.arcs) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, a.life * 5);
      ctx.strokeStyle = a.col;
      ctx.shadowColor = a.col;
      ctx.shadowBlur = 12;
      ctx.lineWidth = a.width;
      ctx.beginPath();
      a.pts.forEach((pt, idx) => idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = a.width * 0.42;
      ctx.stroke();
      ctx.restore();
    }

    // 5) 예고선 궤도 레이저
    for (const bm of s.beams) {
      ctx.save();
      if (bm.warn > 0) {
        ctx.strokeStyle = bm.col;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(bm.tx, bm.ty); ctx.stroke();
      } else {
        ctx.strokeStyle = bm.col;
        ctx.shadowColor = bm.col;
        ctx.shadowBlur = 18;
        ctx.lineWidth = 18;
        ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(bm.tx, bm.ty); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(bm.tx, bm.ty); ctx.stroke();
      }
      ctx.restore();
    }

    // 6) 일반 적기 10종 (고도 그림자 + 추진기 화염 + 피격 백색 섬광 + 장갑파쇄 표시)
    for (const e of s.enemies) {
      // 고도 그림자
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      ctx.beginPath();
      ctx.ellipse(e.x + 9, e.y + 13, e.spec.size * 0.34, e.spec.size * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();

      // 후방 추진기 화염 (위쪽에서 내려오므로 상단 추진기)
      this.drawThrusterFlame(ctx, e.x, e.y - e.spec.size * 0.36, 6, 13, '#ff6830', true);

      const img = this.getImg(e.spec.sprite);
      ctx.save();
      if (e.slowTimer > 0) ctx.filter = 'hue-rotate(150deg) brightness(1.2)';
      if (e.hitFlash > 0) ctx.filter = 'brightness(2.8) contrast(1.4)';
      if (img) ctx.drawImage(img, e.x - e.spec.size / 2, e.y - e.spec.size / 2, e.spec.size, e.spec.size);
      ctx.restore();

      if (e.armorShred > 0) {
        ctx.strokeStyle = '#6effc8';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.spec.size * 0.44, 0, Math.PI * 2); ctx.stroke();
      }
      if (e.hp < e.maxHp) {
        const bw = e.spec.size * 0.72;
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillRect(e.x - bw / 2, e.y - e.spec.size / 2 - 7, bw, 4);
        ctx.fillStyle = '#ff5268';
        ctx.fillRect(e.x - bw / 2, e.y - e.spec.size / 2 - 7, bw * Math.max(0, e.hp / e.maxHp), 4);
      }
    }

    // 7) 3단계 보스 렌더링 (에너지 아우라 + 고도 그림자 + 피격 섬광 + 부위 파괴 UI)
    if (s.boss) {
      const b = s.boss;
      const pulse = 1 + Math.sin(b.age * 4.5) * 0.08;
      const auraR = b.size * 0.80 * pulse;
      const auraGrad = ctx.createRadialGradient(b.x, b.y, b.size * 0.14, b.x, b.y, auraR);
      auraGrad.addColorStop(0, b.auraColor || 'rgba(255, 80, 60, 0.45)');
      auraGrad.addColorStop(0.65, 'rgba(0,0,0,0.08)');
      auraGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath(); ctx.arc(b.x, b.y, auraR, 0, Math.PI * 2); ctx.fill();

      // 고도 그림자
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.beginPath();
      ctx.ellipse(b.x + 12, b.y + 18, b.size * 0.42, b.size * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();

      // 추진기 화염 (비행체/모함 보스)
      if (b.kind !== 'final') {
        this.drawThrusterFlame(ctx, b.x - b.size * 0.18, b.y - b.size * 0.36, 12, 24, b.color, true);
        this.drawThrusterFlame(ctx, b.x + b.size * 0.18, b.y - b.size * 0.36, 12, 24, b.color, true);
      }

      const bImg = this.getImg(b.sprite);
      ctx.save();
      if (b.hitFlash > 0) ctx.filter = 'brightness(2.5)';
      if (bImg) ctx.drawImage(bImg, b.x - b.size / 2, b.y - b.size / 2, b.size, b.size);
      ctx.restore();

      if (b.shield > 0) {
        ctx.strokeStyle = '#66f0ff';
        ctx.lineWidth = 3.2;
        ctx.shadowColor = '#66f0ff';
        ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.size * 0.54, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // ★ 거대 적 모함 실제 블렌더 3D 분리 파츠 렌더링 (파괴 시 검게 탄 구멍 + 연기!)
      if (b.parts) {
        const activeSt = this.getActiveMothershipStage(b);
        for (const pt of b.parts) {
          const px = b.x + pt.ox, py = b.y + pt.oy;
          if (pt.hp <= 0) {
            // 파괴되어 뜯겨 나간 자리: 검게 그을린 크레이터
            ctx.fillStyle = 'rgba(10, 6, 4, 0.85)';
            ctx.beginPath(); ctx.arc(px, py, pt.r * 0.55, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(255, 110, 30, 0.55)';
            ctx.lineWidth = 1.6; ctx.stroke();
            continue;
          }
          const isTarget = pt.stage === activeSt;
          const ptImg = pt.sprite ? this.getImg(pt.sprite) : null;
          ctx.save();
          ctx.translate(px, py);
          if (pt.kind === 'turret') {
            const aim = Math.atan2(p.y - py, p.x - px) - Math.PI / 2;
            ctx.rotate(aim);
          }
          if (pt.hitFlash > 0) ctx.filter = 'brightness(2.8)';
          if (ptImg) {
            const sz = pt.r * 2.15;
            ctx.drawImage(ptImg, -sz / 2, -sz / 2, sz, sz);
          } else {
            ctx.fillStyle = pt.col;
            ctx.beginPath(); ctx.arc(0, 0, pt.r * 0.55, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();

          if (isTarget) {
            ctx.save();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([4, 3]);
            ctx.beginPath(); ctx.arc(px, py, pt.r * 0.98, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = 'rgba(0,0,0,0.78)';
            ctx.fillRect(px - 20, py - pt.r - 9, 40, 4.5);
            ctx.fillStyle = pt.col;
            ctx.fillRect(px - 20, py - pt.r - 9, 40 * Math.max(0, pt.hp / pt.maxHp), 4.5);
            ctx.restore();
          }
        }
      }

      // 최종 보스 회전 방어 기둥
      const pImg = b.pillarSprite ? this.getImg(b.pillarSprite) : null;
      if (b.pillars) {
        for (const pl of b.pillars) {
          if (pl.hp <= 0) continue;
          ctx.save();
          if (pl.hitFlash > 0) ctx.filter = 'brightness(2.5)';
          if (pImg) ctx.drawImage(pImg, pl.x - 22, pl.y - 22, 44, 44);
          ctx.restore();
          ctx.fillStyle = '#ff9040';
          ctx.fillRect(pl.x - 14, pl.y - 26, 28 * (pl.hp / pl.maxHp), 3.5);
        }
      }
    }

    // 7-B) ★ 독립기념관 쌍날개 기념탑 원복(정화) 시네마틱 렌더링
    if (s.purifyEvent) {
      const pe = s.purifyEvent;
      const t = pe.progress;
      const pureImg = this.getImg(pe.pureSprite);
      const corrImg = this.getImg(pe.corruptSprite);
      // 순백·황금 정화 광선 오라
      const rad = pe.size * (0.9 + t * 0.55);
      const pg = ctx.createRadialGradient(pe.x, pe.y, 12, pe.x, pe.y, rad);
      pg.addColorStop(0, 'rgba(255, 252, 220, 0.95)');
      pg.addColorStop(0.5, 'rgba(255, 214, 88, 0.52)');
      pg.addColorStop(1, 'rgba(255, 214, 88, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(pe.x, pe.y, rad, 0, Math.PI * 2); ctx.fill();

      if (corrImg && t < 0.55) {
        ctx.save(); ctx.globalAlpha = Math.max(0, 1 - t * 2);
        ctx.drawImage(corrImg, pe.x - pe.size / 2, pe.y - pe.size / 2, pe.size, pe.size);
        ctx.restore();
      }
      if (pureImg) {
        ctx.save(); ctx.globalAlpha = Math.min(1, t * 1.6);
        ctx.drawImage(pureImg, pe.x - pe.size / 2, pe.y - pe.size / 2, pe.size, pe.size);
        ctx.restore();
      }
    }

    // 7-C) 뜯겨 날아가는 3D 파츠 잔해 & 검은 연기
    for (const sm of s.smoke) {
      ctx.fillStyle = `rgba(28, 28, 34, ${Math.max(0, sm.life * 0.55)})`;
      ctx.beginPath(); ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2); ctx.fill();
    }
    for (const db of s.debris) {
      const dImg = db.sprite ? this.getImg(db.sprite) : null;
      if (!dImg) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, db.life));
      ctx.translate(db.x, db.y);
      ctx.rotate(db.rot);
      ctx.drawImage(dImg, -db.size / 2, -db.size / 2, db.size, db.size);
      ctx.restore();
    }

    // 8) 🌿 에메랄드 유도 드론 & 과부하 황금 드론 (꼬리 잔상)
    for (const d of s.drones) {
      ctx.save();
      if (d.trail.length > 1) {
        ctx.strokeStyle = d.col;
        ctx.lineWidth = 3.0;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        d.trail.forEach((tp, idx) => idx === 0 ? ctx.moveTo(tp.x, tp.y) : ctx.lineTo(tp.x, tp.y));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = d.col;
      ctx.shadowColor = d.glow;
      ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(d.x, d.y, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 9) 아군 탄환 · 적 탄환 · 보급 아이템
    for (const b of s.bullets) {
      ctx.fillStyle = b.col;
      ctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
    }
    for (const eb of s.eBullets) {
      ctx.fillStyle = eb.col;
      ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r * 0.45, 0, Math.PI * 2); ctx.fill();
    }
    for (const pk of s.pickups) {
      ctx.fillStyle = pk.type === 'power' ? '#38e8ff' : '#4dff99';
      ctx.beginPath(); ctx.arc(pk.x, pk.y, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#04101c';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(pk.type === 'power' ? 'P' : '+', pk.x, pk.y + 4);
    }

    // 10) 아군 전투기 (블렌더 3D 투명 PNG + 고도 그림자 + 쌍발 추진기 화염 + 3-노드 공전 위성 소켓)
    const bankKey = p.dx < -3.5 ? 'left' : (p.dx > 3.5 ? 'right' : 'center');
    const shipImg = this.getImg(s.fighter.sprites[bankKey]);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.40)';
    ctx.beginPath();
    ctx.ellipse(p.x + 10, p.y + 14, 24, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    this.drawThrusterFlame(ctx, p.x - 9, p.y + 24, 7, 18, s.fighter.accent, false);
    this.drawThrusterFlame(ctx, p.x + 9, p.y + 24, 7, 18, s.fighter.accent, false);

    ctx.save();
    if (p.invuln > 0 && Math.floor(s.time * 16) % 2 === 0) ctx.globalAlpha = 0.45;
    if (p.hitFlash > 0) ctx.filter = 'brightness(2.5)';
    if (shipImg) ctx.drawImage(shipImg, p.x - 35, p.y - 35, 70, 70);
    ctx.restore();

    this.resonance.drawOrbitSockets(ctx, p);

    // 11) 화염 태양광 오버드라이브 (좌·우·하단 붉은 화염 오라 + 백색/황금 태양광 기둥)
    this.resonance.drawSolarOverdrive(ctx, W, H, p);

    // 12) 광학 스타버스트 · 육각 충격파 · 파티클
    for (const hw of s.hexWaves) this.drawHexagon(ctx, hw.x, hw.y, hw.r, hw.color, hw.life);
    for (const sb of s.starbursts) this.drawStarburst(ctx, sb);
    for (const pt of s.particles) {
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 13) ★ 폭주 데미지 텍스트 (K 단위 팝인 확대→축소 + 붉은/황금 외곽선)
    for (const dtTxt of s.dmgTexts) {
      ctx.save();
      const pop = dtTxt.age < 0.12 ? (0.7 + (dtTxt.age / 0.12) * 0.72) : Math.max(1.0, 1.42 - (dtTxt.age - 0.12) * 1.8);
      ctx.translate(dtTxt.x, dtTxt.y);
      ctx.scale(pop, pop);
      ctx.globalAlpha = Math.max(0, Math.min(1, dtTxt.life * 1.4));
      ctx.font = dtTxt.isCrit ? '900 17px "Malgun Gothic", sans-serif' : '700 12px "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = dtTxt.isCrit ? 3.5 : 2.2;
      ctx.strokeStyle = dtTxt.stroke;
      ctx.strokeText(dtTxt.text, 0, 0);
      ctx.fillStyle = dtTxt.col;
      ctx.fillText(dtTxt.text, 0, 0);
      ctx.restore();
    }

    if (s.empFlash > 0) {
      ctx.fillStyle = `rgba(56, 232, 255, ${s.empFlash * 0.35})`;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }
}
