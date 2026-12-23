// ============================================================================
// SKY AEGIS v0.3.1 — 천안 한정 마스터 전투 엔진
// - 긴급 버그 9종 전수 수정 (P아이템 실제 효과 · 15종 기체×지형 무기 · 적 10번 정상 출현 ·
//   중앙 배너 제거 · 부활 1회 제한 · 천안 저속 위성 순회 · 60~90초 3단계 보스 결전)
// - 천안 3단계 보스 체계:
//   1) 작은 보스 (Sector 2): 고속 비행체 어비스 커맨더 (돌격·유도 미사일·예고선 저격)
//   2) 중간 보스 (Sector 4): 중장갑 전함 발키리 시타델 (날개 포탑 2기·방어막·부채꼴 탄막)
//   3) 천안 최종 보스 (Sector 5): 야우리/천호지/독립기념관 상징 구조물 (강력한 에너지 아우라 + 3단계 기믹)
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
      const sens = 1.15 * (this.state.fighter.speedMult || 1.0);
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
    p.invuln = 2.5;
    this.state.eBullets = [];
    this.state.beams = [];
    this.state.phase = this.state.boss ? 'boss' : 'sector';
    this.running = true;
    this.paused = false;
    this.state.lastTs = performance.now();
    this.rafId = requestAnimationFrame(ts => this.loop(ts));
    return true;
  }

  start({ fighter, region, upgrades, useSatellite, lang = 'ko' }) {
    this.resizeHiDPI();
    this.paused = false;
    this.dragging = false;
    this.mapBg.setLocation(region.lat, region.lng, useSatellite);
    this.resonance.reset(['electric', 'water', 'forest']);
    this.resonance.spawnZone(this.viewW, this.viewH * 0.34);
    this.resonance.spawnZone(this.viewW, this.viewH * 0.72);

    const maxHp = Math.round(fighter.hp + (upgrades.shield - 1) * 24);
    const targetKills = region.enemyTarget || 160;

    this.state = {
      lang,
      fighter,
      region,
      upgrades,
      phase: 'sector',
      miniBossDone: false,
      midBossDone: false,
      revivedThisRun: false,     // ★ 판당 부활 1회 제한
      sector: 1,
      targetKills,
      kills: 0,
      time: 0,
      lastTs: performance.now(),
      score: 0,
      spawnTimer: 0,
      empFlash: 0,
      jamTimer: 0,
      player: {
        x: this.viewW * 0.5, y: this.viewH * 0.78,
        tx: this.viewW * 0.5, ty: this.viewH * 0.78,
        dx: 0,
        hp: maxHp, maxHp,
        power: 1,                // ★ P 아이템으로 1 -> 4단계 실시간 강화!
        fireCd: 0,
        specialCd: 0,
        invuln: 0,
        empCharge: 100
      },
      bullets: [],
      eBullets: [],
      beams: [],
      arcs: [],
      enemies: [],
      pickups: [],
      particles: [],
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
    // ★ 화면 중앙을 가리는 배너 대신 최상단 얇은 상태 알림 띠로 전달 (시야 방해 0%)
    this.cb.onAlert && this.cb.onAlert(text, isAlert);
  }

  triggerEmp() {
    if (!this.running || this.paused || !this.state) return false;
    const p = this.state.player;
    if (p.empCharge < 100) return false;
    p.empCharge = 0;
    this.state.empFlash = 1.0;
    this.state.eBullets = [];
    sfx.reaction();
    for (const e of this.state.enemies) {
      e.hp -= 120;
      this.spawnBurst(e.x, e.y, '#38e8ff', 8);
    }
    if (this.state.boss) this.damageBoss(260, true);
    return true;
  }

  getHudSnapshot() {
    const s = this.state;
    const res = this.resonance;
    return {
      hp: Math.max(0, Math.round(s.player.hp)),
      maxHp: s.player.maxHp,
      power: s.player.power,
      score: s.score,
      emp: Math.floor(s.player.empCharge),
      sector: s.sector,
      kills: s.kills,
      targetKills: s.targetKills,
      activeEl: res.activeElement,
      mastery: {
        water:    { pct: Math.round(res.mastery.water),    mk: res.getMkLevel('water') },
        electric: { pct: Math.round(res.mastery.electric), mk: res.getMkLevel('electric') },
        forest:   { pct: Math.round(res.mastery.forest),   mk: res.getMkLevel('forest') }
      },
      boss: s.boss ? {
        name: s.boss.name,
        hpPct: Math.max(0, s.boss.hp / s.boss.maxHp),
        shieldPct: s.boss.maxShield > 0 ? Math.max(0, s.boss.shield / s.boss.maxShield) : 0,
        phase: s.boss.phase,
        pillarsAlive: s.boss.pillars.filter(pl => pl.hp > 0).length
      } : null
    };
  }

  spawnBurst(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = Math.random() * 3.8 + 0.9;
      this.state.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: Math.random() * 2.8 + 1.4, color, life: 1.0
      });
    }
  }

  spawnEnemyWave() {
    const s = this.state;
    const W = this.viewW;
    const tierScale = 1 + (s.region.tier - 1) * 0.14;
    // ★ 적기 10번 '어비스 커맨더'(인덱스 9) 정상 등장 수정!
    // S1: 0~3, S2: 0~5, S3: 0~7, S4~5: 0~9 (10종 전원 출현!)
    const maxIdx = s.sector >= 4 ? 9 : Math.min(9, 1 + s.sector * 2);
    const count = s.sector >= 3 ? 3 : 2;
    for (let k = 0; k < count; k++) {
      const idx = (k === 0 && Math.random() < 0.08) ? 8 : Math.floor(Math.random() * (maxIdx + 1));
      const spec = ENEMIES[idx];
      s.enemies.push({
        spec,
        x: Math.max(36, Math.min(W - 36, 48 + Math.random() * (W - 96))),
        y: -spec.size * 0.6 - k * 36,
        hp: Math.round(spec.hp * tierScale),
        maxHp: Math.round(spec.hp * tierScale),
        slowTimer: 0,
        age: Math.random() * 5,
        fireCd: 420 + Math.random() * spec.fireInt
      });
    }
  }

  // ★ 천안 3단계 보스 체계: mini(고속 비행체) -> mid(중장갑 비행체) -> final(천안 상징 구조물 + 아우라)
  spawnBoss(kind) {
    const s = this.state;
    const W = this.viewW;
    sfx.warning();

    if (kind === 'mini') {
      const sp = MINI_BOSS_SPEC;
      s.boss = {
        kind: 'mini',
        name: s.lang === 'ko' ? sp.ko : sp.en,
        sprite: sp.sprite, pillarSprite: null,
        x: W * 0.5, y: -90, targetY: 138,
        size: Math.min(W * 0.30, sp.size),
        hp: sp.hp, maxHp: sp.hp,
        shield: 0, maxShield: 0, phase: 1,
        color: sp.color, auraColor: 'rgba(255, 59, 92, 0.35)',
        age: 0, fireCd: 780, laserCd: 3.4,
        pillars: []
      };
      this.notifyTop(s.lang === 'ko' ? `⚠️ 소형 보스 출현 — ${sp.ko}` : `⚠️ ELITE INTERCEPTOR — ${sp.en}`, true);
    } else if (kind === 'mid') {
      const sp = MID_BOSS_SPEC;
      s.boss = {
        kind: 'mid',
        name: s.lang === 'ko' ? sp.ko : sp.en,
        sprite: sp.sprite, pillarSprite: sp.pillarSprite,
        x: W * 0.5, y: -115, targetY: 146,
        size: Math.min(W * 0.42, sp.size),
        hp: sp.hp, maxHp: sp.hp,
        shield: 420, maxShield: 420, phase: 1,
        color: sp.color, auraColor: 'rgba(255, 155, 48, 0.42)',
        age: 0, fireCd: 920, laserCd: 4.5,
        // 날개 포탑 2기 (파괴 가능!)
        pillars: [
          { wingOffX: -64, wingOffY: 16, hp: 320, maxHp: 320, isWingTurret: true },
          { wingOffX:  64, wingOffY: 16, hp: 320, maxHp: 320, isWingTurret: true }
        ]
      };
      this.notifyTop(s.lang === 'ko' ? `⚠️ 중간 보스 출현 — ${sp.ko}` : `⚠️ DREADNOUGHT — ${sp.en}`, true);
    } else {
      const r = s.region;
      const hp = r.bossHp; // 5600 ~ 7400 (최대 강화 5호기 기준 60~90초 결전!)
      const pHp = Math.round(520 + r.tier * 90);
      s.boss = {
        kind: 'final',
        name: s.lang === 'ko' ? `${r.ko.city} · ${r.ko.boss}` : `${r.en.city} · ${r.en.boss}`,
        sprite: r.bossSprite, pillarSprite: COMMON_BOSSES[0].pillarSprite,
        x: W * 0.5, y: -135, targetY: 152,
        size: Math.min(W * 0.46, 182),
        hp, maxHp: hp,
        shield: 0, maxShield: Math.round(hp * 0.28),
        phase: 1,
        color: r.bossColor, auraColor: r.auraColor,
        age: 0, fireCd: 880, laserCd: 3.4,
        pillars: [
          { angleOff: 0, hp: pHp, maxHp: pHp },
          { angleOff: (Math.PI * 2) / 3, hp: pHp, maxHp: pHp },
          { angleOff: (Math.PI * 4) / 3, hp: pHp, maxHp: pHp }
        ]
      };
      this.notifyTop(s.lang === 'ko' ? `🔥 천안 최종 보스 — ${r.ko.boss} 강림!` : `🔥 REGIONAL BOSS — ${r.en.boss}!`, true);
    }
  }

  damageBoss(dmg, ignorePillars = false) {
    const b = this.state.boss;
    if (!b) return;
    const alivePillars = b.pillars.filter(pl => pl.hp > 0).length;
    const mult = (!ignorePillars && alivePillars > 0) ? 0.22 : 1.0;
    let finalDmg = dmg * mult;
    if (b.shield > 0) {
      const abs = Math.min(b.shield, finalDmg);
      b.shield -= abs;
      finalDmg -= abs;
    }
    b.hp -= finalDmg;
  }

  // ★ 기체(5종 발사 형태) × 지형(3종 속성) = 15가지 조합 + P 아이템 실제 효과 + 상시 메인 발칸!
  firePlayerWeapon() {
    const s = this.state;
    const p = s.player;
    const f = s.fighter;
    const el = this.resonance.activeElement;
    const mk = this.resonance.getMkLevel(el);
    const meta = TERRAIN_META[el];
    // ★ P 아이템(power 1~4)이 화력(+18%/단계)과 탄수에 직접 반영!
    const pwrMult = 1 + (p.power - 1) * 0.18;
    const dmg = f.damage * (1 + (s.upgrades.weapon - 1) * 0.14) * (1 + (mk - 1) * 0.18) * pwrMult;
    sfx.shot(el);

    const isCryo = el === 'water';
    const chainCnt = el === 'electric' ? (1 + mk) : 0;
    const bioHoming = el === 'forest';
    const col = meta.color;

    // 1) 상시 메인 발칸 화력 유지 (시원한 트윈/트리플 플라즈마 기본탄)
    const vulcanX = p.power >= 3 ? [-16, 0, 16] : [-10, 10];
    for (const ox of vulcanX) {
      s.bullets.push({
        x: p.x + ox, y: p.y - 24, vx: 0, vy: -740,
        dmg: dmg * 0.48, col: f.bulletColor,
        pierce: 0, cryo: isCryo, chain: 0, homing: false, w: 3.5, h: 14
      });
    }

    // 2) 기체 고유 발사 형태(5종) × 지형 원소 속성(3종) = 15가지 고유 무기!
    if (f.fireStyle === 'straight') {
      const lanes = p.power >= 4 ? [-18, -6, 6, 18] : (p.power >= 2 ? [-10, 10] : [0]);
      for (const ox of lanes) {
        s.bullets.push({
          x: p.x + ox, y: p.y - 28, vx: 0, vy: -780,
          dmg: dmg * 0.85, col, pierce: isCryo ? 2 : 0, cryo: isCryo, chain: chainCnt, homing: bioHoming, w: 5, h: 20
        });
      }
    } else if (f.fireStyle === 'pierce') {
      const lanes = p.power >= 3 ? [-12, 12] : [0];
      for (const ox of lanes) {
        s.bullets.push({
          x: p.x + ox, y: p.y - 30, vx: 0, vy: -860,
          dmg: dmg * 1.15, col, pierce: 3 + mk, cryo: isCryo, chain: chainCnt, homing: false, w: 6, h: 26
        });
      }
    } else if (f.fireStyle === 'spread') {
      const count = 2 + p.power; // 3~6발 부채꼴 확산!
      for (let i = 0; i < count; i++) {
        const a = -Math.PI / 2 + (i - (count - 1) / 2) * 0.14;
        s.bullets.push({
          x: p.x, y: p.y - 24, vx: Math.cos(a) * 700, vy: Math.sin(a) * 700,
          dmg: dmg * 0.65, col, pierce: isCryo ? 1 : 0, cryo: isCryo, chain: chainCnt, homing: bioHoming, w: 4.5, h: 15
        });
      }
    } else if (f.fireStyle === 'homing') {
      const count = 1 + Math.min(3, p.power);
      for (let i = 0; i < count; i++) {
        const ox = (i - (count - 1) / 2) * 18;
        s.bullets.push({
          x: p.x + ox, y: p.y - 22, vx: ox * 5, vy: -560,
          dmg: dmg * 0.82, col, pierce: 0, cryo: isCryo, chain: chainCnt, homing: true, w: 6, h: 14
        });
      }
    } else if (f.fireStyle === 'orbital') {
      // 5호기 솔라 아이기스: 중앙 초고속 궤도 빔 탄 + 측면 유도탄
      s.bullets.push({
        x: p.x, y: p.y - 34, vx: 0, vy: -920,
        dmg: dmg * 1.25, col, pierce: 4, cryo: isCryo, chain: chainCnt, homing: false, w: 8, h: 30
      });
      if (p.power >= 2) {
        s.bullets.push({ x: p.x - 20, y: p.y - 18, vx: -80, vy: -580, dmg: dmg * 0.65, col, pierce: 0, cryo: isCryo, chain: 0, homing: true, w: 5, h: 14 });
        s.bullets.push({ x: p.x + 20, y: p.y - 18, vx:  80, vy: -580, dmg: dmg * 0.65, col, pierce: 0, cryo: isCryo, chain: 0, homing: true, w: 5, h: 14 });
      }
    }
  }

  triggerChainLightning(x, y, dmg, jumps) {
    const s = this.state;
    let cx = x, cy = y;
    const hitSet = new Set();
    for (let j = 0; j < jumps; j++) {
      let best = null, bestD = 145;
      for (const e of s.enemies) {
        if (hitSet.has(e) || e.hp <= 0) continue;
        const d = Math.hypot(e.x - cx, e.y - cy);
        if (d < bestD) { bestD = d; best = e; }
      }
      if (!best) break;
      hitSet.add(best);
      best.hp -= dmg * 0.55;
      s.arcs.push({ x1: cx, y1: cy, x2: best.x, y2: best.y, life: 0.16, col: '#ffe16b' });
      cx = best.x; cy = best.y;
    }
  }

  loop(ts) {
    if (!this.running || !this.state) return;
    if (!this.paused) {
      const dt = Math.min(0.05, (ts - this.state.lastTs) / 1000);
      this.state.lastTs = ts;
      this.update(dt);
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

    this.mapBg.update(dt);
    if (s.empFlash > 0) s.empFlash = Math.max(0, s.empFlash - dt * 2.2);
    if (s.jamTimer > 0) s.jamTimer = Math.max(0, s.jamTimer - dt);
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);

    const moveRate = (s.jamTimer > 0 ? 7.5 : 15.5) * (s.fighter.speedMult || 1.0);
    const dx = p.tx - p.x;
    p.dx = dx;
    p.x += dx * Math.min(1, dt * moveRate);
    p.y += (p.ty - p.y) * Math.min(1, dt * moveRate);

    // 지형 공명 · 원소 교차 폭발 · 3-노드 태양광 기둥 각성
    const radarBonus = (s.fighter.radarBonus || 1.0) * (1 + (s.upgrades.radar - 1) * 0.12);
    this.resonance.update(
      dt, W, H, p, radarBonus,
      react => {
        sfx.reaction();
        this.notifyTop(s.lang === 'ko' ? react.ko : react.en, false);
        this.spawnBurst(p.x, p.y - 36, react.color, 22);
        s.eBullets = s.eBullets.filter(eb => Math.hypot(eb.x - p.x, eb.y - p.y) > 155);
        for (const e of s.enemies) {
          if (Math.hypot(e.x - p.x, e.y - p.y) < 220) {
            e.hp -= 105;
            if (react.id === 'crystal') e.slowTimer = 3.0;
          }
        }
        if (s.boss) this.damageBoss(160, true);
      },
      () => {
        sfx.solarOverdrive();
        this.notifyTop(s.lang === 'ko' ? '☀️ 3-노드 태양광 기둥 각성!' : '☀️ 3-NODE SOLAR OVERDRIVE!', true);
        s.eBullets = [];
      }
    );

    // 태양광 기둥 오버드라이브 지속 데미지
    if (this.resonance.solarTimer > 0) {
      for (const e of s.enemies) {
        if (Math.abs(e.x - p.x) < 44 && e.y < p.y) e.hp -= 300 * dt;
      }
      if (s.boss && Math.abs(s.boss.x - p.x) < s.boss.size * 0.55) {
        this.damageBoss(290 * dt, true);
      }
    }

    // ★ P 아이템이 연사 속도에도 직접 반영 (-8%/단계 빨라짐!)
    p.fireCd -= dt * 1000;
    if (p.fireCd <= 0) {
      p.fireCd = s.fighter.fireRate * Math.max(0.72, 1 - (p.power - 1) * 0.08);
      this.firePlayerWeapon();
    }

    // 아군 탄환 이동
    for (let i = s.bullets.length - 1; i >= 0; i--) {
      const b = s.bullets[i];
      if (b.homing) {
        let tgt = s.boss || null, bestD = 280;
        for (const e of s.enemies) {
          const d = Math.hypot(e.x - b.x, e.y - b.y);
          if (d < bestD) { bestD = d; tgt = e; }
        }
        if (tgt) {
          const ang = Math.atan2(tgt.y - b.y, tgt.x - b.x);
          b.vx += (Math.cos(ang) * 560 - b.vx) * Math.min(1, dt * 8.5);
          b.vy += (Math.sin(ang) * 560 - b.vy) * Math.min(1, dt * 8.5);
        }
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < -30 || b.y > H + 30 || b.x < -30 || b.x > W + 30) s.bullets.splice(i, 1);
    }

    // 5개 세부 구역 돌파 -> 소형 보스(S2) -> 중형 보스(S4) -> 천안 최종 보스(S5)
    if (s.phase === 'sector') {
      const prog = s.kills / s.targetKills;
      const nextSec = Math.min(5, Math.floor(prog * 5) + 1);
      if (nextSec > s.sector) {
        s.sector = nextSec;
        this.notifyTop(`SECTOR ${s.sector} / 5`, false);
      }
      if (!s.miniBossDone && prog >= 0.32) {
        s.miniBossDone = true;
        s.phase = 'boss';
        this.spawnBoss('mini');
      } else if (!s.midBossDone && prog >= 0.68) {
        s.midBossDone = true;
        s.phase = 'boss';
        this.spawnBoss('mid');
      } else if (s.kills >= s.targetKills) {
        s.phase = 'boss';
        this.spawnBoss('final');
      } else {
        s.spawnTimer -= dt * 1000;
        if (s.spawnTimer <= 0 && s.enemies.length < 15) {
          s.spawnTimer = Math.max(420, 780 - s.sector * 65);
          this.spawnEnemyWave();
        }
      }
    }

    // 일반 적기 10종 업데이트
    for (let i = s.enemies.length - 1; i >= 0; i--) {
      const e = s.enemies[i];
      e.age += dt;
      if (e.slowTimer > 0) e.slowTimer -= dt;
      const spdMult = e.slowTimer > 0 ? 0.45 : 1.0;
      e.y += e.spec.speed * 58 * spdMult * dt;
      if (e.spec.role === 'swarm' || e.spec.role === 'fast') {
        e.x += Math.sin(e.age * 3.8) * 84 * spdMult * dt;
      }
      e.x = Math.max(26, Math.min(W - 26, e.x));

      e.fireCd -= dt * 1000 * spdMult;
      if (e.fireCd <= 0 && e.y > 24 && e.y < H * 0.72) {
        e.fireCd = e.spec.fireInt;
        const ang = Math.atan2(p.y - e.y, p.x - e.x);
        if (e.spec.role === 'sniper') {
          s.beams.push({ x: e.x, y: e.y + 18, tx: p.x, ty: H, warn: 0.85, active: 0.28, col: '#ff30b0' });
        } else if (e.spec.role === 'jammer') {
          s.eBullets.push({ x: e.x, y: e.y + 14, vx: Math.cos(ang) * 190, vy: Math.sin(ang) * 190, r: 7, col: '#b460ff', jam: true });
        } else if (e.spec.role === 'missile') {
          s.eBullets.push({ x: e.x, y: e.y + 16, vx: Math.cos(ang) * 155, vy: Math.sin(ang) * 155, r: 5.5, col: '#ffaa30', homing: 1.7 });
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
        e.hp -= 45;
      }

      const hitR = e.spec.size * 0.42;
      for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
        const b = s.bullets[bi];
        if (Math.hypot(b.x - e.x, b.y - e.y) < hitR) {
          const shieldCut = (e.spec.role === 'shield' && b.y > e.y) ? 0.45 : 1.0;
          e.hp -= b.dmg * shieldCut;
          if (b.cryo) e.slowTimer = 2.2;
          if (b.chain) this.triggerChainLightning(e.x, e.y, b.dmg, b.chain);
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
        sfx.explode(false);
        this.spawnBurst(e.x, e.y, e.spec.role === 'supply' ? '#ffe078' : '#ff7a45', 11);
        if (e.spec.role === 'supply' || Math.random() < 0.08) {
          s.pickups.push({ x: e.x, y: e.y, type: Math.random() < 0.55 ? 'power' : 'heal' });
        }
        s.enemies.splice(i, 1);
      } else if (e.y > H + 60) s.enemies.splice(i, 1);
    }

    // ★ 천안 3단계 보스 업데이트 (소형 고속 비행체 / 중형 전함 / 천안 최종 보스 3페이즈)
    if (s.boss) {
      const b = s.boss;
      b.age += dt;
      if (b.y < b.targetY) b.y += 95 * dt;
      else if (b.kind === 'mini') {
        // 소형 보스: 고속 좌우 기동 + 간헐적 전방 돌격
        b.x = W * 0.5 + Math.sin(b.age * 2.1) * (W * 0.34);
        b.y = b.targetY + Math.sin(b.age * 3.2) * 32;
      } else {
        b.x = W * 0.5 + Math.sin(b.age * 0.9) * (W * 0.24);
      }

      // 최종 보스 3단계 페이즈 전환
      const hpPct = b.hp / b.maxHp;
      if (b.kind === 'final') {
        if (b.phase === 1 && hpPct <= 0.66) {
          b.phase = 2; sfx.warning();
          this.notifyTop(s.lang === 'ko' ? '⚡ PHASE 2 — 예고선 레이저 가동!' : '⚡ PHASE 2 — TELEGRAPH LASER!', true);
        } else if (b.phase === 2 && hpPct <= 0.33) {
          b.phase = 3; b.shield = b.maxShield; sfx.warning();
          this.notifyTop(s.lang === 'ko' ? '🛡️ PHASE 3 — 재생 방어막 전개!' : '🛡️ PHASE 3 — REGEN SHIELD!', true);
        }
        if (b.phase === 3 && b.shield < b.maxShield) {
          b.shield = Math.min(b.maxShield, b.shield + b.maxShield * 0.032 * dt);
        }
      }

      // 예고선 레이저 (소형 보스 & 최종 보스 2~3단계)
      if ((b.kind === 'mini' || (b.kind === 'final' && b.phase >= 2)) && b.y >= b.targetY - 12) {
        b.laserCd -= dt;
        if (b.laserCd <= 0) {
          b.laserCd = b.kind === 'mini' ? 3.2 : (b.phase === 3 ? 2.8 : 3.6);
          s.beams.push({ x: b.x, y: b.y + 24, tx: p.x, ty: H, warn: 1.05, active: 0.42, col: b.color });
        }
      }

      if (p.invuln <= 0 && Math.hypot(b.x - p.x, b.y - p.y) < b.size * 0.38 + 16) {
        this.damagePlayer(22);
      }

      // 방어 기둥 / 중형 보스 날개 포탑 실체 충돌
      const orbitR = b.size * 0.62;
      for (const pl of b.pillars) {
        if (pl.hp <= 0) continue;
        if (pl.isWingTurret) {
          pl.x = b.x + pl.wingOffX;
          pl.y = b.y + pl.wingOffY;
        } else {
          const a = b.age * 1.45 + pl.angleOff;
          pl.x = b.x + Math.cos(a) * orbitR;
          pl.y = b.y + Math.sin(a) * orbitR;
        }
        for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
          const bl = s.bullets[bi];
          if (Math.hypot(bl.x - pl.x, bl.y - pl.y) < 25) {
            pl.hp -= bl.dmg;
            this.spawnBurst(bl.x, bl.y, '#ff9040', 3);
            s.bullets.splice(bi, 1);
            if (pl.hp <= 0) {
              sfx.explode(true);
              this.spawnBurst(pl.x, pl.y, '#ffe082', 16);
              this.notifyTop(s.lang === 'ko' ? '💥 방어 기둥 파괴! 본체 약점 노출!' : '💥 PYLON DESTROYED!', false);
            }
          }
        }
      }

      // 보스별 고유 탄막 패턴 (난이도 현실화!)
      b.fireCd -= dt * 1000;
      if (b.fireCd <= 0 && b.y >= b.targetY - 12) {
        const angToP = Math.atan2(p.y - b.y, p.x - b.x);
        if (b.kind === 'mini') {
          b.fireCd = 820;
          // 유도 미사일 2발 + 조준탄
          s.eBullets.push({ x: b.x - 24, y: b.y + 18, vx: Math.cos(angToP - 0.3) * 165, vy: Math.sin(angToP - 0.3) * 165, r: 5.5, col: '#ff5268', homing: 1.5 });
          s.eBullets.push({ x: b.x + 24, y: b.y + 18, vx: Math.cos(angToP + 0.3) * 165, vy: Math.sin(angToP + 0.3) * 165, r: 5.5, col: '#ff5268', homing: 1.5 });
        } else if (b.kind === 'mid') {
          b.fireCd = 860;
          // 부채꼴 7발 탄막
          for (let k = -3; k <= 3; k++) {
            const a = angToP + k * 0.16;
            s.eBullets.push({ x: b.x, y: b.y + 20, vx: Math.cos(a) * 215, vy: Math.sin(a) * 215, r: 5.2, col: '#ff9b30' });
          }
        } else {
          // 최종 보스: 페이즈별 회전 탄막 + 플레이어 조준 3연사 동시 발사!
          b.fireCd = b.phase === 3 ? 620 : (b.phase === 2 ? 760 : 920);
          const count = b.phase === 3 ? 12 : (b.phase === 2 ? 9 : 7);
          const baseA = b.age * 1.4;
          for (let k = 0; k < count; k++) {
            const a = baseA + (Math.PI * 2 * k) / count;
            s.eBullets.push({ x: b.x, y: b.y + 12, vx: Math.cos(a) * 205, vy: Math.sin(a) * 205, r: 5.5, col: b.color });
          }
          for (let k = -1; k <= 1; k++) {
            const a = angToP + k * 0.14;
            s.eBullets.push({ x: b.x, y: b.y + 18, vx: Math.cos(a) * 255, vy: Math.sin(a) * 255, r: 4.8, col: '#ff4a3d' });
          }
        }
      }

      const bHitR = b.size * 0.40;
      for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
        const bl = s.bullets[bi];
        if (Math.hypot(bl.x - b.x, bl.y - b.y) < bHitR) {
          this.damageBoss(bl.dmg, false);
          this.spawnBurst(bl.x, bl.y, b.color, 3);
          s.bullets.splice(bi, 1);
        }
      }

      if (b.hp <= 0) {
        sfx.explode(true);
        this.spawnBurst(b.x, b.y, b.color, 40);
        s.score += b.kind === 'final' ? 8000 : (b.kind === 'mid' ? 2800 : 1400);
        p.empCharge = 100;
        s.eBullets = []; s.beams = [];
        const knd = b.kind;
        s.boss = null;
        if (knd !== 'final') {
          s.phase = 'sector';
          s.pickups.push({ x: W * 0.5 - 24, y: 180, type: 'power' });
          s.pickups.push({ x: W * 0.5 + 24, y: 185, type: 'heal' });
        } else {
          s.phase = 'victory';
          this.running = false;
          this.cb.onFinish && this.cb.onFinish({ victory: true, score: s.score, region: s.region, revivedThisRun: s.revivedThisRun });
          return;
        }
      }
    }

    // 예고선 레이저 업데이트 & 피격
    for (let i = s.beams.length - 1; i >= 0; i--) {
      const bm = s.beams[i];
      if (bm.warn > 0) bm.warn -= dt;
      else {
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

    // 보급 아이템 (★ P 아이템 획득 즉시 1~4단계 화력·탄수·연사 체감!)
    for (let i = s.pickups.length - 1; i >= 0; i--) {
      const pk = s.pickups[i];
      pk.y += 110 * dt;
      if (Math.hypot(pk.x - p.x, pk.y - p.y) < 34) {
        sfx.pickup();
        if (pk.type === 'power') {
          p.power = Math.min(4, p.power + 1);
          this.notifyTop(s.lang === 'ko' ? `🔥 화력 파워업! LV.${p.power}` : `🔥 WEAPON POWER UP! LV.${p.power}`, false);
        } else {
          p.hp = Math.min(p.maxHp, p.hp + 38);
          this.notifyTop(s.lang === 'ko' ? '💚 기체 실드 회복 +38' : '💚 SHIELD RESTORED +38', false);
        }
        this.spawnBurst(p.x, p.y, pk.type === 'power' ? '#38e8ff' : '#4dff99', 10);
        s.pickups.splice(i, 1);
      } else if (pk.y > H + 20) s.pickups.splice(i, 1);
    }

    for (let i = s.particles.length - 1; i >= 0; i--) {
      const pt = s.particles[i];
      pt.x += pt.vx; pt.y += pt.vy; pt.life -= dt * 2.3;
      if (pt.life <= 0) s.particles.splice(i, 1);
    }
    for (let i = s.arcs.length - 1; i >= 0; i--) {
      s.arcs[i].life -= dt;
      if (s.arcs[i].life <= 0) s.arcs.splice(i, 1);
    }

    this.cb.onHud && this.cb.onHud(this.getHudSnapshot());
  }

  damagePlayer(amount) {
    const p = this.state.player;
    p.hp -= amount;
    p.invuln = 0.70;
    sfx.damage();
    this.spawnBurst(p.x, p.y, '#ff4545', 14);
    if (p.hp <= 0) {
      this.state.phase = 'defeat';
      this.running = false;
      this.cb.onFinish && this.cb.onFinish({
        victory: false,
        score: this.state.score,
        region: this.state.region,
        revivedThisRun: this.state.revivedThisRun
      });
    }
  }

  pointToSegDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const lenSq = dx * dx + dy * dy + 1e-6;
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  draw() {
    const s = this.state;
    const ctx = this.ctx;
    const W = this.viewW;
    const H = this.viewH;

    // 1) 천안 안전 구역 오프라인 내장 위성 배경 (15px/s 초저속 순회)
    this.mapBg.draw(ctx, W, H, s.lang);

    // 2) 지형 에너지 존 & 흡수 볼텍스 오브
    this.resonance.drawZones(ctx);

    // 3) 보급 아이템
    for (const pk of s.pickups) {
      ctx.fillStyle = pk.type === 'power' ? '#38e8ff' : '#4dff99';
      ctx.beginPath(); ctx.arc(pk.x, pk.y, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#04121b'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(pk.type === 'power' ? 'P' : '+', pk.x, pk.y + 4);
    }

    // 4) 일반 적기 10종
    for (const e of s.enemies) {
      const img = this.getImg(e.spec.sprite);
      const sz = e.spec.size;
      if (img) ctx.drawImage(img, e.x - sz / 2, e.y - sz / 2, sz, sz);
      if (e.slowTimer > 0) {
        ctx.strokeStyle = '#6cf0ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(e.x, e.y, sz * 0.44, 0, Math.PI * 2); ctx.stroke();
      }
      if (e.hp < e.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(e.x - 20, e.y - sz / 2 - 6, 40, 4);
        ctx.fillStyle = '#ff5848'; ctx.fillRect(e.x - 20, e.y - sz / 2 - 6, 40 * (e.hp / e.maxHp), 4);
      }
    }

    // 5) 보스 + 강력한 에너지 아우라 + 실체 방어 기둥 + 재생 방어막
    if (s.boss) {
      const b = s.boss;
      // ★ 천안 최종 보스 화면을 압도하는 붉은/청록/황금 에너지 아우라!
      const auraR = b.size * (0.78 + Math.sin(b.age * 4.2) * 0.08);
      const aura = ctx.createRadialGradient(b.x, b.y, b.size * 0.2, b.x, b.y, auraR);
      aura.addColorStop(0, b.auraColor || 'rgba(255,80,60,0.45)');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(b.x, b.y, auraR, 0, Math.PI * 2); ctx.fill();

      const bImg = this.getImg(b.sprite);
      const pImg = this.getImg(b.pillarSprite);
      if (bImg) ctx.drawImage(bImg, b.x - b.size / 2, b.y - b.size / 2, b.size, b.size);

      if (b.shield > 0) {
        ctx.strokeStyle = 'rgba(80, 230, 255, 0.88)';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.size * 0.50, 0, Math.PI * 2); ctx.stroke();
      }
      for (const pl of b.pillars) {
        if (pl.hp <= 0) continue;
        if (pImg) ctx.drawImage(pImg, pl.x - 22, pl.y - 22, 44, 44);
        ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(pl.x - 16, pl.y - 27, 32, 4);
        ctx.fillStyle = '#ff9838'; ctx.fillRect(pl.x - 16, pl.y - 27, 32 * (pl.hp / pl.maxHp), 4);
      }
    }

    // 6) 예고선 레이저 & 연쇄 번개 아크
    for (const bm of s.beams) {
      ctx.save();
      if (bm.warn > 0) {
        ctx.strokeStyle = 'rgba(255, 65, 65, 0.78)'; ctx.lineWidth = 2; ctx.setLineDash([7, 7]);
        ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(bm.tx, bm.ty); ctx.stroke();
      } else {
        ctx.strokeStyle = bm.col; ctx.lineWidth = 14; ctx.globalAlpha = 0.78;
        ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(bm.tx, bm.ty); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(bm.tx, bm.ty); ctx.stroke();
      }
      ctx.restore();
    }
    for (const a of s.arcs) {
      ctx.strokeStyle = a.col; ctx.lineWidth = 2.5;
      const mx = (a.x1 + a.x2) * 0.5 + (Math.random() - 0.5) * 18;
      const my = (a.y1 + a.y2) * 0.5 + (Math.random() - 0.5) * 18;
      ctx.beginPath(); ctx.moveTo(a.x1, a.y1); ctx.lineTo(mx, my); ctx.lineTo(a.x2, a.y2); ctx.stroke();
    }

    // 7) 아군 탄환 & 적 탄환
    for (const bl of s.bullets) {
      ctx.fillStyle = bl.col;
      ctx.fillRect(bl.x - bl.w / 2, bl.y - bl.h / 2, bl.w, bl.h);
    }
    for (const eb of s.eBullets) {
      ctx.fillStyle = eb.col;
      ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r * 0.42, 0, Math.PI * 2); ctx.fill();
    }

    // 8) 3-노드 태양광 기둥 오버드라이브
    this.resonance.drawSolarOverdrive(ctx, W, H, s.player);

    // 9) 아군 전투기 (3각도 투명 PNG)
    const p = s.player;
    const sprUrl = p.dx < -3.5 ? s.fighter.sprites.left : (p.dx > 3.5 ? s.fighter.sprites.right : s.fighter.sprites.center);
    const pImg = this.getImg(sprUrl);
    const pSz = Math.min(W * 0.24, 98);
    if (pImg) {
      ctx.globalAlpha = p.invuln > 0 ? (Math.sin(s.time * 36) > 0 ? 0.4 : 0.95) : 1;
      ctx.drawImage(pImg, p.x - pSz / 2, p.y - pSz / 2, pSz, pSz);
      ctx.globalAlpha = 1;
    }

    for (const pt of s.particles) {
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (s.empFlash > 0) {
      ctx.fillStyle = `rgba(56, 232, 255, ${s.empFlash * 0.35})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}
