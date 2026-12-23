// ============================================================================
// SKY AEGIS — 60fps 종스크롤 슈팅 전투 엔진 (완전 무광고 · 30종 3D 투명 PNG 연동)
// ============================================================================

import { ENEMIES, COMMON_BOSSES } from './data.js';

export class CombatEngine {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = callbacks || {};
    this.running = false;
    this.rafId = null;
    this.images = new Map();
    this.loadErrors = [];

    this.state = null;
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
            img.onload = () => {
              this.images.set(url, img);
              resolve({ url, ok: true });
            };
            img.onerror = () => {
              this.loadErrors.push(url);
              resolve({ url, ok: false });
            };
            img.src = url;
          })
      )
    );
  }

  getImg(url) {
    return this.images.get(url) || null;
  }

  bindInput() {
    const move = (clientX, clientY) => {
      if (!this.running || !this.state) return;
      const r = this.canvas.getBoundingClientRect();
      this.state.player.tx = Math.max(24, Math.min(this.canvas.width - 24, clientX - r.left));
      this.state.player.ty = Math.max(80, Math.min(this.canvas.height - 46, clientY - r.top));
    };
    this.canvas.addEventListener('mousemove', e => {
      if (e.buttons > 0 || true) move(e.clientX, e.clientY);
    });
    this.canvas.addEventListener('touchstart', e => {
      if (e.touches[0]) move(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    this.canvas.addEventListener('touchmove', e => {
      if (e.touches[0]) move(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
  }

  start({ fighter, region, weaponPower = 1, lang = 'ko' }) {
    this.canvas.width = this.canvas.parentElement.clientWidth || 420;
    this.canvas.height = this.canvas.parentElement.clientHeight || 840;
    const W = this.canvas.width;
    const H = this.canvas.height;

    const midBoss = COMMON_BOSSES[(region.id - 1) % COMMON_BOSSES.length];

    this.state = {
      lang,
      fighter,
      region,
      midBossSpec: midBoss,
      phase: 'wave1', // wave1 -> midboss -> wave2 -> regionboss -> victory / defeat
      time: 0,
      lastTs: performance.now(),
      scrollY: 0,
      score: 0,
      kills: 0,
      waveKills: 0,
      spawnTimer: 0,
      warningTimer: 0,
      warningText: '',
      empFlash: 0,
      player: {
        x: W * 0.5, y: H * 0.80,
        tx: W * 0.5, ty: H * 0.80,
        dx: 0,
        hp: fighter.hp, maxHp: fighter.hp,
        power: Math.min(3, Math.max(1, weaponPower)),
        fireCd: 0,
        invuln: 0,
        empCharge: 100
      },
      bullets: [],
      eBullets: [],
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
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }

  triggerEmp() {
    if (!this.running || !this.state) return false;
    const p = this.state.player;
    if (p.empCharge < 100) return false;
    p.empCharge = 0;
    this.state.empFlash = 1.0;
    this.state.eBullets = [];
    for (const e of this.state.enemies) {
      e.hp -= 80;
      this.spawnBurst(e.x, e.y, '#38e8ff', 10);
    }
    if (this.state.boss) {
      this.state.boss.hp -= 180;
      this.spawnBurst(this.state.boss.x, this.state.boss.y, '#ffe082', 18);
    }
    return true;
  }

  getHudSnapshot() {
    const s = this.state;
    return {
      hp: Math.max(0, Math.round(s.player.hp)),
      maxHp: s.player.maxHp,
      score: s.score,
      emp: Math.floor(s.player.empCharge),
      phase: s.phase,
      bossHpPct: s.boss ? Math.max(0, s.boss.hp / s.boss.maxHp) : 0,
      bossName: s.boss ? s.boss.name : ''
    };
  }

  spawnBurst(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = Math.random() * 3.8 + 1.0;
      this.state.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: Math.random() * 3 + 1.5, color, life: 1.0
      });
    }
  }

  spawnEnemy() {
    const s = this.state;
    const W = this.canvas.width;
    // 웨이브 1은 적기 1~6 + 가끔 보급선(9), 웨이브 2는 적기 1~10 전체 골고루 출현
    let pool = s.phase === 'wave1' ? [0, 1, 2, 3, 4, 8] : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    const spec = ENEMIES[pool[Math.floor(Math.random() * pool.length)]];
    s.enemies.push({
      spec,
      x: 44 + Math.random() * (W - 88),
      y: -spec.size * 0.6,
      hp: spec.hp,
      maxHp: spec.hp,
      age: Math.random() * 6,
      fireCd: 500 + Math.random() * spec.fireInt
    });
  }

  spawnBoss(isRegionBoss) {
    const s = this.state;
    const W = this.canvas.width;
    if (!isRegionBoss) {
      const b = s.midBossSpec;
      s.boss = {
        isRegion: false,
        name: s.lang === 'ko' ? b.ko : b.en,
        sprite: b.sprite,
        pillarSprite: b.pillarSprite,
        x: W * 0.5, y: -110, targetY: 148,
        size: Math.min(W * 0.42, b.size),
        hp: b.hp, maxHp: b.hp,
        color: b.color,
        age: 0, fireCd: 1100,
        pillars: 2
      };
    } else {
      const r = s.region;
      s.boss = {
        isRegion: true,
        name: s.lang === 'ko' ? `${r.ko.city} · ${r.ko.boss}` : `${r.en.city} · ${r.en.boss}`,
        sprite: r.bossSprite,
        pillarSprite: COMMON_BOSSES[0].pillarSprite,
        x: W * 0.5, y: -130, targetY: 158,
        size: Math.min(W * 0.48, 186),
        hp: r.bossHp, maxHp: r.bossHp,
        color: r.bossColor,
        age: 0, fireCd: 950,
        pillars: 3
      };
    }
    s.warningTimer = 2.4;
    s.warningText = isRegionBoss
      ? (s.lang === 'ko' ? `WARNING! 지역 보스 출현 — ${s.region.ko.boss}` : `WARNING! REGIONAL BOSS — ${s.region.en.boss}`)
      : (s.lang === 'ko' ? `WARNING! 중간 보스 출현 — ${s.midBossSpec.ko}` : `WARNING! MID-BOSS — ${s.midBossSpec.en}`);
  }

  loop(ts) {
    if (!this.running || !this.state) return;
    const dt = Math.min(0.05, (ts - this.state.lastTs) / 1000);
    this.state.lastTs = ts;
    this.update(dt);
    this.draw();
    this.rafId = requestAnimationFrame(t => this.loop(t));
  }

  update(dt) {
    const s = this.state;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const p = s.player;
    s.time += dt;
    s.scrollY = (s.scrollY + 185 * dt) % 48;
    if (s.warningTimer > 0) s.warningTimer = Math.max(0, s.warningTimer - dt);
    if (s.empFlash > 0) s.empFlash = Math.max(0, s.empFlash - dt * 2.2);
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);

    // 플레이어 부드러운 이동
    const dx = p.tx - p.x;
    p.dx = dx;
    p.x += dx * Math.min(1, dt * 14);
    p.y += (p.ty - p.y) * Math.min(1, dt * 14);

    // 플레이어 자동 연사
    p.fireCd -= dt * 1000;
    if (p.fireCd <= 0) {
      p.fireCd = s.fighter.fireRate;
      const dmg = s.fighter.damage;
      const col = s.fighter.bulletColor;
      if (p.power === 1) {
        s.bullets.push({ x: p.x - 10, y: p.y - 26, vx: 0, vy: -640, dmg, col });
        s.bullets.push({ x: p.x + 10, y: p.y - 26, vx: 0, vy: -640, dmg, col });
      } else if (p.power === 2) {
        s.bullets.push({ x: p.x, y: p.y - 32, vx: 0, vy: -680, dmg: dmg * 1.1, col });
        s.bullets.push({ x: p.x - 18, y: p.y - 18, vx: -55, vy: -640, dmg, col });
        s.bullets.push({ x: p.x + 18, y: p.y - 18, vx: 55, vy: -640, dmg, col });
      } else {
        s.bullets.push({ x: p.x - 9, y: p.y - 32, vx: 0, vy: -700, dmg: dmg * 1.15, col });
        s.bullets.push({ x: p.x + 9, y: p.y - 32, vx: 0, vy: -700, dmg: dmg * 1.15, col });
        s.bullets.push({ x: p.x - 22, y: p.y - 16, vx: -95, vy: -640, dmg, col });
        s.bullets.push({ x: p.x + 22, y: p.y - 16, vx: 95, vy: -640, dmg, col });
      }
    }

    // 아군 탄환 이동
    for (let i = s.bullets.length - 1; i >= 0; i--) {
      const b = s.bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < -20 || b.x < -20 || b.x > W + 20) s.bullets.splice(i, 1);
    }

    // 웨이브 적기 스폰
    if (s.phase === 'wave1' || s.phase === 'wave2') {
      s.spawnTimer -= dt * 1000;
      if (s.spawnTimer <= 0) {
        s.spawnTimer = s.phase === 'wave1' ? 880 : 720;
        this.spawnEnemy();
      }
      if (s.phase === 'wave1' && s.waveKills >= 10) {
        s.phase = 'midboss';
        s.waveKills = 0;
        this.spawnBoss(false);
      } else if (s.phase === 'wave2' && s.waveKills >= 12) {
        s.phase = 'regionboss';
        s.waveKills = 0;
        this.spawnBoss(true);
      }
    }

    // 일반 적기 업데이트 & 피격
    for (let i = s.enemies.length - 1; i >= 0; i--) {
      const e = s.enemies[i];
      e.age += dt;
      e.y += e.spec.speed * 58 * dt;
      if (e.spec.role === 'swarm' || e.spec.role === 'fast') {
        e.x += Math.sin(e.age * 3.5) * 75 * dt;
      }
      e.x = Math.max(28, Math.min(W - 28, e.x));

      // 적기 발사
      e.fireCd -= dt * 1000;
      if (e.fireCd <= 0 && e.y > 20 && e.y < H * 0.72) {
        e.fireCd = e.spec.fireInt;
        const ang = Math.atan2(p.y - e.y, p.x - e.x);
        const spd = e.spec.role === 'sniper' ? 310 : 210;
        s.eBullets.push({ x: e.x, y: e.y + 18, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 4.5, col: '#ff5848' });
        if (e.spec.role === 'elite' || e.spec.role === 'gunship') {
          s.eBullets.push({ x: e.x, y: e.y + 18, vx: Math.cos(ang - 0.25) * 195, vy: Math.sin(ang - 0.25) * 195, r: 4, col: '#ff9040' });
          s.eBullets.push({ x: e.x, y: e.y + 18, vx: Math.cos(ang + 0.25) * 195, vy: Math.sin(ang + 0.25) * 195, r: 4, col: '#ff9040' });
        }
      }

      // 아군 탄환 충돌
      const hitR = e.spec.size * 0.42;
      for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
        const b = s.bullets[bi];
        if (Math.hypot(b.x - e.x, b.y - e.y) < hitR) {
          e.hp -= b.dmg;
          s.bullets.splice(bi, 1);
          this.spawnBurst(b.x, b.y, s.fighter.bulletColor, 3);
          if (e.hp <= 0) break;
        }
      }

      if (e.hp <= 0) {
        s.score += e.spec.score;
        s.kills++;
        s.waveKills++;
        p.empCharge = Math.min(100, p.empCharge + 7);
        this.spawnBurst(e.x, e.y, e.spec.role === 'supply' ? '#ffe078' : '#ff7a45', 14);
        if (e.spec.role === 'supply' || Math.random() < 0.14) {
          s.pickups.push({ x: e.x, y: e.y, type: Math.random() < 0.55 ? 'power' : 'heal' });
        }
        s.enemies.splice(i, 1);
      } else if (e.y > H + 60) {
        s.enemies.splice(i, 1);
      }
    }

    // 보스 업데이트
    if (s.boss) {
      const b = s.boss;
      b.age += dt;
      if (b.y < b.targetY) {
        b.y += 95 * dt;
      } else {
        b.x = W * 0.5 + Math.sin(b.age * 0.9) * (W * 0.24);
      }

      b.fireCd -= dt * 1000;
      if (b.fireCd <= 0 && b.y >= b.targetY - 10) {
        b.fireCd = b.isRegion ? 820 : 1050;
        const count = b.isRegion ? 9 : 6;
        const baseA = b.age * 1.1;
        for (let k = 0; k < count; k++) {
          const a = baseA + (Math.PI * 2 * k) / count;
          s.eBullets.push({ x: b.x, y: b.y + 12, vx: Math.cos(a) * 185, vy: Math.sin(a) * 185, r: 5.5, col: b.color });
        }
      }

      const bHitR = b.size * 0.42;
      for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
        const bl = s.bullets[bi];
        if (Math.hypot(bl.x - b.x, bl.y - b.y) < bHitR) {
          b.hp -= bl.dmg;
          s.bullets.splice(bi, 1);
          this.spawnBurst(bl.x, bl.y, b.color, 3);
        }
      }

      if (b.hp <= 0) {
        this.spawnBurst(b.x, b.y, b.color, 36);
        s.score += b.isRegion ? 5000 : 1800;
        p.empCharge = 100;
        s.eBullets = [];
        const wasRegion = b.isRegion;
        s.boss = null;
        if (!wasRegion) {
          s.phase = 'wave2';
          s.pickups.push({ x: W * 0.5, y: 180, type: 'power' });
          s.pickups.push({ x: W * 0.5 + 32, y: 195, type: 'heal' });
        } else {
          s.phase = 'victory';
          this.running = false;
          this.cb.onFinish && this.cb.onFinish({ victory: true, score: s.score, region: s.region });
          return;
        }
      }
    }

    // 적 탄환 & 플레이어 피격
    for (let i = s.eBullets.length - 1; i >= 0; i--) {
      const eb = s.eBullets[i];
      eb.x += eb.vx * dt; eb.y += eb.vy * dt;
      if (eb.y > H + 30 || eb.y < -30 || eb.x < -30 || eb.x > W + 30) {
        s.eBullets.splice(i, 1);
        continue;
      }
      if (p.invuln <= 0 && Math.hypot(eb.x - p.x, eb.y - p.y) < 16) {
        p.hp -= 14;
        p.invuln = 0.65;
        s.eBullets.splice(i, 1);
        this.spawnBurst(p.x, p.y, '#ff4545', 14);
        if (p.hp <= 0) {
          s.phase = 'defeat';
          this.running = false;
          this.cb.onFinish && this.cb.onFinish({ victory: false, score: s.score, region: s.region });
          return;
        }
      }
    }

    // 보급 아이템
    for (let i = s.pickups.length - 1; i >= 0; i--) {
      const pk = s.pickups[i];
      pk.y += 110 * dt;
      if (Math.hypot(pk.x - p.x, pk.y - p.y) < 34) {
        if (pk.type === 'power') p.power = Math.min(3, p.power + 1);
        else p.hp = Math.min(p.maxHp, p.hp + 30);
        this.spawnBurst(p.x, p.y, pk.type === 'power' ? '#38e8ff' : '#4dff99', 10);
        s.pickups.splice(i, 1);
      } else if (pk.y > H + 20) {
        s.pickups.splice(i, 1);
      }
    }

    // 파티클
    for (let i = s.particles.length - 1; i >= 0; i--) {
      const pt = s.particles[i];
      pt.x += pt.vx; pt.y += pt.vy; pt.life -= dt * 2.2;
      if (pt.life <= 0) s.particles.splice(i, 1);
    }

    this.cb.onHud && this.cb.onHud(this.getHudSnapshot());
  }

  draw() {
    const s = this.state;
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;

    // 어두운 실사 전술 위성 레이더 배경
    ctx.fillStyle = '#050b15';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(56, 232, 255, 0.10)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = s.scrollY; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // 레이더 동심원
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.07)';
    ctx.beginPath(); ctx.arc(W * 0.5, H * 0.52, W * 0.42, 0, Math.PI * 2); ctx.stroke();

    // 보급 아이템
    for (const pk of s.pickups) {
      ctx.fillStyle = pk.type === 'power' ? '#38e8ff' : '#4dff99';
      ctx.beginPath(); ctx.arc(pk.x, pk.y, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#04121b'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(pk.type === 'power' ? 'P' : '+', pk.x, pk.y + 4);
    }

    // 일반 적기 10종
    for (const e of s.enemies) {
      const img = this.getImg(e.spec.sprite);
      const sz = e.spec.size;
      if (img) ctx.drawImage(img, e.x - sz / 2, e.y - sz / 2, sz, sz);
      if (e.hp < e.maxHp) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(e.x - 20, e.y - sz / 2 - 6, 40, 4);
        ctx.fillStyle = '#ff5848';
        ctx.fillRect(e.x - 20, e.y - sz / 2 - 6, 40 * (e.hp / e.maxHp), 4);
      }
    }

    // 보스 + 공전 방어 기둥
    if (s.boss) {
      const b = s.boss;
      const bImg = this.getImg(b.sprite);
      const pImg = this.getImg(b.pillarSprite);
      if (bImg) ctx.drawImage(bImg, b.x - b.size / 2, b.y - b.size / 2, b.size, b.size);
      if (pImg) {
        const orbitR = b.size * 0.62;
        for (let k = 0; k < b.pillars; k++) {
          const a = b.age * 1.4 + (Math.PI * 2 * k) / b.pillars;
          const px = b.x + Math.cos(a) * orbitR;
          const py = b.y + Math.sin(a) * orbitR;
          ctx.drawImage(pImg, px - 22, py - 22, 44, 44);
        }
      }
    }

    // 아군 탄환
    for (const bl of s.bullets) {
      ctx.fillStyle = bl.col;
      ctx.fillRect(bl.x - 2.2, bl.y - 9, 4.4, 16);
    }

    // 적 탄환
    for (const eb of s.eBullets) {
      ctx.fillStyle = eb.col;
      ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r * 0.45, 0, Math.PI * 2); ctx.fill();
    }

    // 아군 전투기 (좌/정면/우 3각도 투명 PNG 전환)
    const p = s.player;
    const sprUrl = p.dx < -4 ? s.fighter.sprites.left : (p.dx > 4 ? s.fighter.sprites.right : s.fighter.sprites.center);
    const pImg = this.getImg(sprUrl);
    const pSz = Math.min(W * 0.25, 102);
    if (pImg) {
      ctx.globalAlpha = p.invuln > 0 ? (Math.sin(s.time * 35) > 0 ? 0.45 : 0.95) : 1;
      ctx.drawImage(pImg, p.x - pSz / 2, p.y - pSz / 2, pSz, pSz);
      ctx.globalAlpha = 1;
    }

    // 파티클
    for (const pt of s.particles) {
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // EMP 플래시
    if (s.empFlash > 0) {
      ctx.fillStyle = `rgba(56, 232, 255, ${s.empFlash * 0.35})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 보스 경고 배너
    if (s.warningTimer > 0) {
      ctx.fillStyle = 'rgba(180, 18, 28, 0.86)';
      ctx.fillRect(0, H * 0.42, W, 56);
      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold 14px "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.warningText, W * 0.5, H * 0.42 + 33);
    }
  }
}
