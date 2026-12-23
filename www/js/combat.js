// ============================================================================
// SKY AEGIS v0.3 — 고해상도(HiDPI) 60fps 종스크롤 전투 엔진
// - 상대 드래그(Relative Drag) 조작: 손가락이 기체를 가리지 않음
// - 실제 지도 타일 배경(CARTO Dark / Esri Satellite) + 지형 공명·무기 자동 전환
// - 원소 교차 폭발 + 3-노드 태양광 각성 + MK.1~MK.3 자동 진화
// - 적/보스 몸체 충돌 판정 + 적 10종 고유 능력 + 일시정지 + 효과음
// - 5개 세부 구역 돌파(160~280기 규모) -> 보스 3단계 결전 기믹
//   (1단계: 파괴 가능한 회전 방어 기둥 / 2단계: 예고선 레이저 / 3단계: 재생 방어막)
// ============================================================================

import { ENEMIES, COMMON_BOSSES } from './data.js';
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

    // 상대 드래그(Relative Drag) 포인터 상태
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
    if (!this.state) return;
    const p = this.state.player;
    p.hp = p.maxHp;
    p.invuln = 2.5;
    this.state.eBullets = [];
    this.state.phase = this.state.boss ? (this.state.boss.isRegion ? 'regionboss' : 'midboss') : 'sector';
    this.running = true;
    this.paused = false;
    this.state.lastTs = performance.now();
    this.rafId = requestAnimationFrame(ts => this.loop(ts));
  }

  start({ fighter, region, upgrades, useSatellite, lang = 'ko' }) {
    this.resizeHiDPI();
    this.paused = false;
    this.dragging = false;
    this.mapBg.setLocation(region.lat, region.lng, useSatellite);
    this.resonance.reset(region.terrains);
    this.resonance.spawnZone(this.viewW, this.viewH * 0.35);
    this.resonance.spawnZone(this.viewW, this.viewH * 0.72);

    const midBoss = COMMON_BOSSES[(region.id - 1) % COMMON_BOSSES.length];
    const maxHp = Math.round(fighter.hp + (upgrades.shield - 1) * 28);
    const targetKills = region.enemyTarget || 160; // 160~280기 (5개 세부 구역 돌파 후 보스)

    this.state = {
      lang,
      fighter,
      region,
      upgrades,
      midBossSpec: midBoss,
      phase: 'sector', // sector (1~5) -> midboss (after sector 2) -> sector 3~5 -> regionboss -> victory/defeat
      midBossDone: false,
      sector: 1,
      targetKills,
      kills: 0,
      time: 0,
      lastTs: performance.now(),
      score: 0,
      spawnTimer: 0,
      bannerTimer: 0,
      bannerText: '',
      bannerColor: '#38e8ff',
      empFlash: 0,
      jamTimer: 0,
      player: {
        x: this.viewW * 0.5, y: this.viewH * 0.78,
        tx: this.viewW * 0.5, ty: this.viewH * 0.78,
        dx: 0,
        hp: maxHp, maxHp,
        power: Math.min(3, upgrades.weapon),
        fireCd: 0,
        invuln: 0,
        empCharge: 100
      },
      bullets: [],
      eBullets: [],
      beams: [],       // 예고선 레이저 (적 저격기 & 보스 2단계)
      arcs: [],        // 프랙탈 연쇄 번개 아크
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
      this.spawnBurst(e.x, e.y, '#38e8ff', 10);
    }
    if (this.state.boss) {
      this.damageBoss(220, true);
    }
    return true;
  }

  showBanner(text, color = '#38e8ff', dur = 2.1) {
    this.state.bannerText = text;
    this.state.bannerColor = color;
    this.state.bannerTimer = dur;
  }

  getHudSnapshot() {
    const s = this.state;
    const res = this.resonance;
    return {
      hp: Math.max(0, Math.round(s.player.hp)),
      maxHp: s.player.maxHp,
      score: s.score,
      emp: Math.floor(s.player.empCharge),
      sector: s.sector,
      kills: s.kills,
      targetKills: s.targetKills,
      activeEl: res.activeElement,
      sockets: { ...res.sockets },
      mastery: {
        water:    { pct: Math.round(res.mastery.water),    mk: res.getMkLevel('water') },
        electric: { pct: Math.round(res.mastery.electric), mk: res.getMkLevel('electric') },
        forest:   { pct: Math.round(res.mastery.forest),   mk: res.getMkLevel('forest') }
      },
      solarSec: res.solarTimer,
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
    const tierScale = 1 + (s.region.tier - 1) * 0.12;
    const maxIdx = Math.min(ENEMIES.length - 1, 3 + s.sector);
    // 편대 스폰 (2~4기 동시 출격으로 160~280기 규모가 2~3분 내 쾌적하게 소화됨!)
    const count = s.sector >= 3 ? 3 : 2;
    const baseSpecIdx = Math.floor(Math.random() * (maxIdx + 1));
    for (let k = 0; k < count; k++) {
      const idx = (k === 0 && Math.random() < 0.08) ? 8 : Math.min(ENEMIES.length - 1, baseSpecIdx + (k % 2 === 1 ? 0 : 0));
      const spec = ENEMIES[idx];
      s.enemies.push({
        spec,
        x: Math.max(36, Math.min(W - 36, 48 + Math.random() * (W - 96))),
        y: -spec.size * 0.6 - k * 34,
        hp: Math.round(spec.hp * tierScale),
        maxHp: Math.round(spec.hp * tierScale),
        slowTimer: 0,
        age: Math.random() * 5,
        fireCd: 450 + Math.random() * spec.fireInt
      });
    }
  }

  spawnBoss(isRegionBoss) {
    const s = this.state;
    const W = this.viewW;
    sfx.warning();
    if (!isRegionBoss) {
      const b = s.midBossSpec;
      const hp = Math.round(b.hp * (1 + (s.region.tier - 1) * 0.12));
      s.boss = {
        isRegion: false,
        name: s.lang === 'ko' ? b.ko : b.en,
        sprite: b.sprite,
        pillarSprite: b.pillarSprite,
        x: W * 0.5, y: -110, targetY: 145,
        size: Math.min(W * 0.40, b.size),
        hp, maxHp: hp,
        shield: 0, maxShield: 0,
        phase: 1,
        color: b.color, pattern: 'mid_common',
        age: 0, fireCd: 1100, laserCd: 4.5,
        pillars: [
          { angleOff: 0, hp: 140, maxHp: 140 },
          { angleOff: Math.PI, hp: 140, maxHp: 140 }
        ]
      };
    } else {
      const r = s.region;
      const hp = r.bossHp || 1600;
      const pillarHp = Math.round(180 + r.tier * 25);
      s.boss = {
        isRegion: true,
        name: s.lang === 'ko' ? `${r.ko.city} · ${r.ko.boss}` : `${r.en.city} · ${r.en.boss}`,
        sprite: r.bossSprite,
        pillarSprite: COMMON_BOSSES[0].pillarSprite,
        x: W * 0.5, y: -130, targetY: 152,
        size: Math.min(W * 0.45, 178),
        hp, maxHp: hp,
        shield: 0, maxShield: Math.round(hp * 0.22),
        phase: 1,
        color: r.bossColor, pattern: r.pattern,
        age: 0, fireCd: 980, laserCd: 3.8,
        pillars: [
          { angleOff: 0, hp: pillarHp, maxHp: pillarHp },
          { angleOff: (Math.PI * 2) / 3, hp: pillarHp, maxHp: pillarHp },
          { angleOff: (Math.PI * 4) / 3, hp: pillarHp, maxHp: pillarHp }
        ]
      };
    }
    this.showBanner(
      isRegionBoss
        ? (s.lang === 'ko' ? `⚠️ WARNING! 지역 보스 — ${s.region.ko.boss}` : `⚠️ WARNING! BOSS — ${s.region.en.boss}`)
        : (s.lang === 'ko' ? `⚠️ WARNING! 중간 요새 — ${s.midBossSpec.ko}` : `⚠️ WARNING! MID-BOSS — ${s.midBossSpec.en}`),
      '#ff4a3d', 2.8
    );
  }

  damageBoss(dmg, ignorePillars = false) {
    const b = this.state.boss;
    if (!b) return;
    const alivePillars = b.pillars.filter(pl => pl.hp > 0).length;
    // 1단계 기믹: 회전 방어 기둥이 살아있으면 본체 피해 80% 경감 (기둥을 먼저 부숴야 본체에 온전한 피해!)
    const mult = (!ignorePillars && alivePillars > 0) ? 0.20 : 1.0;
    let finalDmg = dmg * mult;
    // 3단계 기믹: 재생 방어막이 있으면 방어막 먼저 흡수
    if (b.shield > 0) {
      const absorbed = Math.min(b.shield, finalDmg);
      b.shield -= absorbed;
      finalDmg -= absorbed;
    }
    b.hp -= finalDmg;
  }

  firePlayerWeapon() {
    const s = this.state;
    const p = s.player;
    const el = this.resonance.activeElement;
    const mk = this.resonance.getMkLevel(el);
    const dmgBase = s.fighter.damage * (1 + (s.upgrades.weapon - 1) * 0.16) * (1 + (mk - 1) * 0.22);
    const meta = TERRAIN_META[el];
    sfx.shot(el);

    if (el === 'water') {
      // 수변·물: 빙결 관통 레이저 (관통 + 적 둔화!)
      const shots = mk >= 3 ? [-14, 0, 14] : (mk === 2 ? [-9, 9] : [0]);
      for (const ox of shots) {
        s.bullets.push({
          x: p.x + ox, y: p.y - 28, vx: 0, vy: -760,
          dmg: dmgBase * 1.15, col: meta.color,
          pierce: 2 + mk, cryo: true, homing: false, w: 5, h: 22
        });
      }
    } else if (el === 'electric') {
      // 도심·전기: 고압 연쇄 번개 탄 (명중 시 주변 적에게 프랙탈 가지치기 아크!)
      const shots = mk >= 2 ? [-12, 12] : [0];
      for (const ox of shots) {
        s.bullets.push({
          x: p.x + ox, y: p.y - 26, vx: ox * 2.5, vy: -700,
          dmg: dmgBase * 1.05, col: meta.color,
          pierce: s.fighter.signature === 'pierce' ? 2 : 0,
          chain: 2 + mk, homing: false, w: 4.5, h: 16
        });
      }
    } else {
      // 녹지·생체: 유도 생체 드론 탄 (자동 적 추적!)
      const count = 1 + mk;
      for (let i = 0; i < count; i++) {
        const spread = (i - (count - 1) / 2) * 16;
        s.bullets.push({
          x: p.x + spread, y: p.y - 24, vx: spread * 4, vy: -520,
          dmg: dmgBase * 0.95, col: meta.color,
          pierce: 0, homing: true, w: 6, h: 12
        });
      }
    }
  }

  triggerChainLightning(x, y, dmg, jumps) {
    const s = this.state;
    let cx = x, cy = y;
    const hitSet = new Set();
    for (let j = 0; j < jumps; j++) {
      let best = null, bestD = 140;
      for (const e of s.enemies) {
        if (hitSet.has(e) || e.hp <= 0) continue;
        const d = Math.hypot(e.x - cx, e.y - cy);
        if (d < bestD) { bestD = d; best = e; }
      }
      if (!best) break;
      hitSet.add(best);
      best.hp -= dmg * 0.65;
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

    this.mapBg.update(dt, 62);
    if (s.bannerTimer > 0) s.bannerTimer = Math.max(0, s.bannerTimer - dt);
    if (s.empFlash > 0) s.empFlash = Math.max(0, s.empFlash - dt * 2.2);
    if (s.jamTimer > 0) s.jamTimer = Math.max(0, s.jamTimer - dt);
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);

    // 플레이어 부드러운 상대 이동 (기동력 수치 + 교란기 둔화 반영)
    const moveRate = (s.jamTimer > 0 ? 7.5 : 15.5) * (s.fighter.speedMult || 1.0);
    const dx = p.tx - p.x;
    p.dx = dx;
    p.x += dx * Math.min(1, dt * moveRate);
    p.y += (p.ty - p.y) * Math.min(1, dt * moveRate);

    // 지형 공명 · 원소 교차 폭발 · 3-노드 태양광 각성 업데이트
    const radarBonus = (s.fighter.radarBonus || 1.0) * (1 + (s.upgrades.radar - 1) * 0.12);
    this.resonance.update(
      dt, W, H, p, radarBonus,
      react => {
        sfx.reaction();
        this.showBanner(s.lang === 'ko' ? react.ko : react.en, react.color, 1.8);
        this.spawnBurst(p.x, p.y - 40, react.color, 24);
        // 광역 원소 교차 폭발 데미지 + 주변 적탄 소거
        s.eBullets = s.eBullets.filter(eb => Math.hypot(eb.x - p.x, eb.y - p.y) > 150);
        for (const e of s.enemies) {
          if (Math.hypot(e.x - p.x, e.y - p.y) < 220) {
            e.hp -= 95;
            if (react.id === 'crystal') e.slowTimer = 3.0;
          }
        }
        if (s.boss) this.damageBoss(130, true);
      },
      () => {
        sfx.solarOverdrive();
        this.showBanner(s.lang === 'ko' ? '☀️ 3-노드 태양광 각성 오버드라이브!' : '☀️ 3-NODE SOLAR OVERDRIVE!', '#ffd24c', 2.8);
        s.eBullets = [];
      }
    );

    // 태양광 기둥 오버드라이브 지속 데미지
    if (this.resonance.solarTimer > 0) {
      for (const e of s.enemies) {
        if (Math.abs(e.x - p.x) < 42 && e.y < p.y) {
          e.hp -= 280 * dt;
        }
      }
      if (s.boss && Math.abs(s.boss.x - p.x) < s.boss.size * 0.55) {
        this.damageBoss(260 * dt, true);
      }
    }

    // 아군 자동 연사
    p.fireCd -= dt * 1000;
    if (p.fireCd <= 0) {
      p.fireCd = s.fighter.fireRate;
      this.firePlayerWeapon();
    }

    // 아군 탄환 이동 (유도 생체 드론 포함)
    for (let i = s.bullets.length - 1; i >= 0; i--) {
      const b = s.bullets[i];
      if (b.homing) {
        let tgt = s.boss || null;
        let bestD = 260;
        for (const e of s.enemies) {
          const d = Math.hypot(e.x - b.x, e.y - b.y);
          if (d < bestD) { bestD = d; tgt = e; }
        }
        if (tgt) {
          const ang = Math.atan2(tgt.y - b.y, tgt.x - b.x);
          b.vx += (Math.cos(ang) * 520 - b.vx) * Math.min(1, dt * 8);
          b.vy += (Math.sin(ang) * 520 - b.vy) * Math.min(1, dt * 8);
        }
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < -30 || b.y > H + 30 || b.x < -30 || b.x > W + 30) s.bullets.splice(i, 1);
    }

    // 5개 세부 구역 돌파 진행 (160~280기)
    if (s.phase === 'sector') {
      const progress = s.kills / s.targetKills;
      const nextSec = Math.min(5, Math.floor(progress * 5) + 1);
      if (nextSec > s.sector) {
        s.sector = nextSec;
        this.showBanner(s.lang === 'ko' ? `SECTOR ${s.sector} / 5 진입` : `ENTERING SECTOR ${s.sector} / 5`, '#38e8ff', 1.6);
      }
      if (!s.midBossDone && progress >= 0.42) {
        s.midBossDone = true;
        s.phase = 'midboss';
        this.spawnBoss(false);
      } else if (s.kills >= s.targetKills) {
        s.phase = 'regionboss';
        this.spawnBoss(true);
      } else {
        s.spawnTimer -= dt * 1000;
        if (s.spawnTimer <= 0 && s.enemies.length < 14) {
          s.spawnTimer = Math.max(460, 820 - s.sector * 65);
          this.spawnEnemyWave();
        }
      }
    }

    // 일반 적기 10종 업데이트 + 고유 능력 + 몸체 충돌 판정!
    for (let i = s.enemies.length - 1; i >= 0; i--) {
      const e = s.enemies[i];
      e.age += dt;
      if (e.slowTimer > 0) e.slowTimer -= dt;
      const spdMult = e.slowTimer > 0 ? 0.45 : 1.0;
      e.y += e.spec.speed * 56 * spdMult * dt;
      if (e.spec.role === 'swarm' || e.spec.role === 'fast') {
        e.x += Math.sin(e.age * 3.8) * 80 * spdMult * dt;
      }
      e.x = Math.max(26, Math.min(W - 26, e.x));

      // 적기 10종 고유 공격 패턴
      e.fireCd -= dt * 1000 * spdMult;
      if (e.fireCd <= 0 && e.y > 24 && e.y < H * 0.68) {
        e.fireCd = e.spec.fireInt;
        const ang = Math.atan2(p.y - e.y, p.x - e.x);
        if (e.spec.role === 'sniper') {
          // 레이저 저격기: 붉은 예고선 후 고속 빔!
          s.beams.push({ x: e.x, y: e.y + 18, tx: p.x, ty: H, warn: 0.9, active: 0.25, col: '#ff30b0' });
        } else if (e.spec.role === 'jammer') {
          // 교란기: 광역 전자기 파동 (맞으면 기체 잠시 둔화)
          s.eBullets.push({ x: e.x, y: e.y + 14, vx: Math.cos(ang) * 175, vy: Math.sin(ang) * 175, r: 7, col: '#b460ff', jam: true });
        } else if (e.spec.role === 'missile') {
          // 미사일 코르벳: 유도 미사일!
          s.eBullets.push({ x: e.x, y: e.y + 16, vx: Math.cos(ang) * 140, vy: Math.sin(ang) * 140, r: 5.5, col: '#ffaa30', homing: 1.6 });
        } else {
          s.eBullets.push({ x: e.x, y: e.y + 16, vx: Math.cos(ang) * 200, vy: Math.sin(ang) * 200, r: 4.5, col: '#ff5848' });
          if (e.spec.role === 'elite' || e.spec.role === 'gunship') {
            s.eBullets.push({ x: e.x, y: e.y + 16, vx: Math.cos(ang - 0.24) * 185, vy: Math.sin(ang - 0.24) * 185, r: 4, col: '#ff9040' });
            s.eBullets.push({ x: e.x, y: e.y + 16, vx: Math.cos(ang + 0.24) * 185, vy: Math.sin(ang + 0.24) * 185, r: 4, col: '#ff9040' });
          }
        }
      }

      // ★ 몸체 충돌 판정 (클로드 QA 반영!)
      if (p.invuln <= 0 && Math.hypot(e.x - p.x, e.y - p.y) < e.spec.size * 0.36 + 15) {
        this.damagePlayer(18);
        e.hp -= 45;
      }

      // 아군 탄환 충돌 (방패기 enemy_08은 전면 데미지 55% 경감!)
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
        this.spawnBurst(e.x, e.y, e.spec.role === 'supply' ? '#ffe078' : '#ff7a45', 12);
        if (e.spec.role === 'supply' || Math.random() < 0.08) {
          s.pickups.push({ x: e.x, y: e.y, type: Math.random() < 0.55 ? 'power' : 'heal' });
        }
        s.enemies.splice(i, 1);
      } else if (e.y > H + 60) {
        s.enemies.splice(i, 1);
      }
    }

    // ★ 보스 3단계 결전 기믹 업데이트 (회전 방어 기둥 · 예고선 레이저 · 재생 방어막)
    if (s.boss) {
      const b = s.boss;
      b.age += dt;
      if (b.y < b.targetY) b.y += 90 * dt;
      else b.x = W * 0.5 + Math.sin(b.age * 0.85) * (W * 0.23);

      // 페이즈 전환 (1단계 -> 2단계 -> 3단계)
      const hpPct = b.hp / b.maxHp;
      if (b.phase === 1 && hpPct <= 0.66) {
        b.phase = 2;
        sfx.warning();
        this.showBanner(s.lang === 'ko' ? '⚡ BOSS PHASE 2 — 예고선 레이저 개방!' : '⚡ BOSS PHASE 2 — TELEGRAPH LASER!', '#ff9838', 2.0);
      } else if (b.phase === 2 && hpPct <= 0.33) {
        b.phase = 3;
        b.shield = b.maxShield;
        sfx.warning();
        this.showBanner(s.lang === 'ko' ? '🛡️ BOSS PHASE 3 — 재생 방어막 전개!' : '🛡️ BOSS PHASE 3 — REGEN SHIELD!', '#ff3b30', 2.2);
      }

      // 3단계 기믹: 재생 방어막 서서히 회복
      if (b.phase === 3 && b.maxShield > 0 && b.shield < b.maxShield) {
        b.shield = Math.min(b.maxShield, b.shield + b.maxShield * 0.035 * dt);
      }

      // 2~3단계 기믹: 예고선 레이저
      if (b.phase >= 2 && b.y >= b.targetY - 8) {
        b.laserCd -= dt;
        if (b.laserCd <= 0) {
          b.laserCd = b.phase === 3 ? 3.2 : 4.2;
          s.beams.push({ x: b.x, y: b.y + 24, tx: p.x, ty: H, warn: 1.15, active: 0.42, col: b.color });
        }
      }

      // 보스 몸체 충돌 판정!
      if (p.invuln <= 0 && Math.hypot(b.x - p.x, b.y - p.y) < b.size * 0.38 + 16) {
        this.damagePlayer(22);
      }

      // 1단계 기믹: 공전 방어 기둥 실체 충돌(아군 탄환 차단 & 파괴 가능!)
      const orbitR = b.size * 0.62;
      for (const pl of b.pillars) {
        if (pl.hp <= 0) continue;
        const a = b.age * 1.45 + pl.angleOff;
        pl.x = b.x + Math.cos(a) * orbitR;
        pl.y = b.y + Math.sin(a) * orbitR;
        for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
          const bl = s.bullets[bi];
          if (Math.hypot(bl.x - pl.x, bl.y - pl.y) < 25) {
            pl.hp -= bl.dmg;
            this.spawnBurst(bl.x, bl.y, '#ff9040', 4);
            s.bullets.splice(bi, 1);
            if (pl.hp <= 0) {
              sfx.explode(true);
              this.spawnBurst(pl.x, pl.y, '#ffe082', 18);
              this.showBanner(s.lang === 'ko' ? '💥 방어 기둥 파괴! 보스 약점 노출!' : '💥 DEFENSE PYLON DESTROYED!', '#ffe082', 1.5);
            }
          }
        }
      }

      // 보스 탄막 패턴 (페이즈 & 지역 스타일별 차별화)
      b.fireCd -= dt * 1000;
      if (b.fireCd <= 0 && b.y >= b.targetY - 8) {
        b.fireCd = b.phase === 3 ? 680 : (b.phase === 2 ? 840 : 1020);
        const count = b.phase === 3 ? 11 : (b.phase === 2 ? 8 : 6);
        const baseA = b.age * (b.pattern === 'cryo_spiral' ? 2.2 : 1.2);
        for (let k = 0; k < count; k++) {
          const a = baseA + (Math.PI * 2 * k) / count;
          s.eBullets.push({ x: b.x, y: b.y + 10, vx: Math.cos(a) * 195, vy: Math.sin(a) * 195, r: 5.5, col: b.color });
        }
      }

      // 아군 탄환 -> 보스 본체 명중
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
        s.score += b.isRegion ? 6000 : 2000;
        p.empCharge = 100;
        s.eBullets = [];
        s.beams = [];
        const wasRegion = b.isRegion;
        s.boss = null;
        if (!wasRegion) {
          s.phase = 'sector';
          s.pickups.push({ x: W * 0.5, y: 180, type: 'heal' });
        } else {
          s.phase = 'victory';
          this.running = false;
          this.cb.onFinish && this.cb.onFinish({ victory: true, score: s.score, region: s.region });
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
        // 선분-점 거리로 플레이어 피격 판정
        const d = this.pointToSegDist(p.x, p.y, bm.x, bm.y, bm.tx, bm.ty);
        if (p.invuln <= 0 && d < 18) this.damagePlayer(20);
        if (bm.active <= 0) s.beams.splice(i, 1);
      }
    }

    // 적 탄환 업데이트 & 피격
    for (let i = s.eBullets.length - 1; i >= 0; i--) {
      const eb = s.eBullets[i];
      if (eb.homing && eb.homing > 0) {
        eb.homing -= dt;
        const ang = Math.atan2(p.y - eb.y, p.x - eb.x);
        eb.vx += (Math.cos(ang) * 210 - eb.vx) * Math.min(1, dt * 2.5);
        eb.vy += (Math.sin(ang) * 210 - eb.vy) * Math.min(1, dt * 2.5);
      }
      eb.x += eb.vx * dt; eb.y += eb.vy * dt;
      if (eb.y > H + 30 || eb.y < -30 || eb.x < -30 || eb.x > W + 30) {
        s.eBullets.splice(i, 1);
        continue;
      }
      if (p.invuln <= 0 && Math.hypot(eb.x - p.x, eb.y - p.y) < 15) {
        if (eb.jam) s.jamTimer = 2.0;
        this.damagePlayer(14);
        s.eBullets.splice(i, 1);
      }
    }

    // 보급 아이템
    for (let i = s.pickups.length - 1; i >= 0; i--) {
      const pk = s.pickups[i];
      pk.y += 110 * dt;
      if (Math.hypot(pk.x - p.x, pk.y - p.y) < 34) {
        sfx.pickup();
        if (pk.type === 'power') p.power = Math.min(3, p.power + 1);
        else p.hp = Math.min(p.maxHp, p.hp + 34);
        this.spawnBurst(p.x, p.y, pk.type === 'power' ? '#38e8ff' : '#4dff99', 10);
        s.pickups.splice(i, 1);
      } else if (pk.y > H + 20) s.pickups.splice(i, 1);
    }

    // 파티클 & 연쇄 번개 아크 수명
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
    p.invuln = 0.72;
    sfx.damage();
    this.spawnBurst(p.x, p.y, '#ff4545', 14);
    if (p.hp <= 0) {
      this.state.phase = 'defeat';
      this.running = false;
      this.cb.onFinish && this.cb.onFinish({ victory: false, score: this.state.score, region: this.state.region });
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

    // 1) 실제 지도 타일 배경 (CARTO Dark / Esri 실사 위성)
    this.mapBg.draw(ctx, W, H);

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

    // 5) 보스 + 실체 파괴 가능한 회전 방어 기둥 + 재생 방어막
    if (s.boss) {
      const b = s.boss;
      const bImg = this.getImg(b.sprite);
      const pImg = this.getImg(b.pillarSprite);
      if (bImg) ctx.drawImage(bImg, b.x - b.size / 2, b.y - b.size / 2, b.size, b.size);

      // 3단계 재생 방어막 시각화
      if (b.shield > 0) {
        ctx.strokeStyle = 'rgba(80, 230, 255, 0.85)';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.size * 0.50, 0, Math.PI * 2); ctx.stroke();
      }

      // 1단계 회전 방어 기둥 (실제 체력바 표시)
      for (const pl of b.pillars) {
        if (pl.hp <= 0) continue;
        if (pImg) ctx.drawImage(pImg, pl.x - 22, pl.y - 22, 44, 44);
        ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(pl.x - 16, pl.y - 27, 32, 4);
        ctx.fillStyle = '#ff9838'; ctx.fillRect(pl.x - 16, pl.y - 27, 32 * (pl.hp / pl.maxHp), 4);
      }
    }

    // 6) 예고선 레이저
    for (const bm of s.beams) {
      ctx.save();
      if (bm.warn > 0) {
        ctx.strokeStyle = 'rgba(255, 65, 65, 0.75)';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
        ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(bm.tx, bm.ty); ctx.stroke();
      } else {
        ctx.strokeStyle = bm.col;
        ctx.lineWidth = 14;
        ctx.globalAlpha = 0.78;
        ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(bm.tx, bm.ty); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(bm.tx, bm.ty); ctx.stroke();
      }
      ctx.restore();
    }

    // 7) 프랙탈 연쇄 번개 아크
    for (const a of s.arcs) {
      ctx.strokeStyle = a.col;
      ctx.lineWidth = 2.5;
      const mx = (a.x1 + a.x2) * 0.5 + (Math.random() - 0.5) * 18;
      const my = (a.y1 + a.y2) * 0.5 + (Math.random() - 0.5) * 18;
      ctx.beginPath(); ctx.moveTo(a.x1, a.y1); ctx.lineTo(mx, my); ctx.lineTo(a.x2, a.y2); ctx.stroke();
    }

    // 8) 아군 탄환 & 적 탄환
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

    // 9) 태양광 기둥 오버드라이브
    this.resonance.drawSolarOverdrive(ctx, W, H, s.player);

    // 10) 아군 전투기 (3각도 투명 PNG)
    const p = s.player;
    const sprUrl = p.dx < -3.5 ? s.fighter.sprites.left : (p.dx > 3.5 ? s.fighter.sprites.right : s.fighter.sprites.center);
    const pImg = this.getImg(sprUrl);
    const pSz = Math.min(W * 0.24, 98);
    if (pImg) {
      ctx.globalAlpha = p.invuln > 0 ? (Math.sin(s.time * 36) > 0 ? 0.4 : 0.95) : 1;
      ctx.drawImage(pImg, p.x - pSz / 2, p.y - pSz / 2, pSz, pSz);
      ctx.globalAlpha = 1;
    }

    // 11) 파티클 & EMP 플래시 & 상태 배너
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

    if (s.bannerTimer > 0) {
      ctx.fillStyle = 'rgba(10, 14, 22, 0.86)';
      ctx.fillRect(0, H * 0.39, W, 46);
      ctx.strokeStyle = s.bannerColor;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, H * 0.39); ctx.lineTo(W, H * 0.39); ctx.moveTo(0, H * 0.39 + 46); ctx.lineTo(W, H * 0.39 + 46); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.bannerText, W * 0.5, H * 0.39 + 28);
    }
  }
}
