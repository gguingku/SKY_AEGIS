// ============================================================================
// SKY AEGIS v1.4.0 — 100배 근사한 블렌더 텍스처 기반 지형 원소 공명 (물 · 불 · 번개)
// - 블렌더 512x512 실사급 원소 지형 텍스처(수변 커스틱스 / 용암 균열 / 고압 플라즈마 폭풍)
// - 속성별 고유 실시간 이펙트: 물(퍼지는 수면 파문+빙결 결정) / 불(상승 불똥+열기 화염) / 번개(지상 번개 아크)
// - ★ 지형 내부에 있을 때만 해당 속성탄 발동 -> 벗어나면 즉시 기체 원래 고유 탄환으로 원복!
// ============================================================================

export const ELEMENTS = {
  water: {
    key: 'water', icon: '🌊', name: '빙결 · 수변', en: 'CRYO',
    tex: 'assets/vfx/field_water.png',
    primary: '#38e8ff', secondary: '#b8fcff', glow: 'rgba(40, 216, 255, 0.36)'
  },
  fire: {
    key: 'fire', icon: '🔥', name: '화염 · 용암', en: 'THERMAL',
    tex: 'assets/vfx/field_fire.png',
    primary: '#ff6a24', secondary: '#ffe478', glow: 'rgba(255, 96, 28, 0.40)'
  },
  lightning: {
    key: 'lightning', icon: '⚡', name: '번개 · 고압', en: 'VOLT',
    tex: 'assets/vfx/field_lightning.png',
    primary: '#ffd24c', secondary: '#b478ff', glow: 'rgba(180, 120, 255, 0.38)'
  }
};

export const ELEMENT_REACTIONS = {
  'lightning+water': { id: 'superconduct', col: '#6cf4ff', label: '⚡❄️ 초전도 방전! 광역 테슬라 연쇄 충격!' },
  'fire+lightning':  { id: 'overload',     col: '#ff9630', label: '🔥⚡ 과부하 폭주! 열압력 유도 미사일 일제 발사!' },
  'fire+water':      { id: 'thermalshock', col: '#ffe8b0', label: '🌊🔥 열충격 증기 폭발! 적 탄막 소거 · 장갑 파쇄!' }
};

export class LuxuryElementalSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.fields = [];
    this.lastElement = null;
    this.locks = { water: false, fire: false, lightning: false };
    this.mastery = { water: 0, fire: 0, lightning: 0 };
    this.overdriveTimer = 0;
    this.reactCd = 0;
    this.spawnCd = 0.6;
    this.siphoningField = null;
    this.shards = [];
    this.shockRings = [];
    this.groundFx = []; // 속성별 지상 실시간 파문/불똥/번개 아크
    this.t = 0;
  }

  // ★ 지형 내부에 있을 때만 해당 속성 반환! 벗어나면 null(기체 원래 탄환으로 원복!)
  getActiveZoneElement() {
    if (this.siphoningField) return this.siphoningField.key;
    return null;
  }

  getMk(el) {
    const v = this.mastery[el] || 0;
    return v >= 75 ? 3 : (v >= 35 ? 2 : 1);
  }

  spawnField(W, yStart = -165) {
    const keys = ['water', 'fire', 'lightning'];
    const key = keys[Math.floor(Math.random() * keys.length)];
    const r = 96 + Math.random() * 26;
    this.fields.push({
      key,
      x: r + 10 + Math.random() * Math.max(20, W - r * 2 - 20),
      y: yStart,
      r,
      rot: Math.random() * Math.PI * 2,
      fxCd: 0.1
    });
  }

  update(dt, W, H, player, onReaction, onOverdrive) {
    this.t += dt;
    if (this.reactCd > 0) this.reactCd -= dt;
    if (this.overdriveTimer > 0) this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);

    this.spawnCd -= dt;
    if (this.spawnCd <= 0 && this.fields.length < 3) {
      this.spawnCd = 3.4;
      this.spawnField(W);
    }

    this.siphoningField = null;
    for (let i = this.fields.length - 1; i >= 0; i--) {
      const f = this.fields[i];
      f.y += 28 * dt;
      f.rot += dt * (f.key === 'lightning' ? 0.55 : 0.28);
      if (Math.hypot(player.x - f.x, player.y - f.y) <= f.r * 0.92) {
        this.siphoningField = f;
      }

      // ★ 속성별 지상 전용 라이브 이펙트 생성!
      f.fxCd -= dt;
      if (f.fxCd <= 0) {
        if (f.key === 'water') {
          f.fxCd = 0.38;
          // 수변: 퍼지는 동심원 물결 파문 + 반짝이는 빙결 눈꽃 결정
          this.groundFx.push({ kind: 'ripple', x: f.x + (Math.random() - 0.5) * f.r * 0.5, y: f.y + (Math.random() - 0.5) * f.r * 0.5, r: 8, maxR: f.r * 0.65, life: 1.0 });
          this.groundFx.push({ kind: 'frost', x: f.x + (Math.random() - 0.5) * f.r * 1.1, y: f.y + (Math.random() - 0.5) * f.r * 1.1, vx: (Math.random() - 0.5) * 18, vy: -22 - Math.random() * 18, sz: 4 + Math.random() * 4, life: 1.0 });
        } else if (f.key === 'fire') {
          f.fxCd = 0.09;
          // 용암: 솟구치는 뜨거운 불똥/화염 입자
          const a = Math.random() * Math.PI * 2, d = Math.random() * f.r * 0.72;
          this.groundFx.push({ kind: 'ember', x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d, vx: (Math.random() - 0.5) * 28, vy: -45 - Math.random() * 55, sz: 2.5 + Math.random() * 3.5, life: 0.9 });
        } else {
          f.fxCd = 0.16;
          // 고압 번개: 지면 위에서 불규칙하게 튀는 지그재그 전기 방전 아크!
          const a1 = Math.random() * Math.PI * 2, d1 = Math.random() * f.r * 0.65;
          const a2 = a1 + (Math.random() - 0.5) * 1.8, d2 = Math.random() * f.r * 0.72;
          this.groundFx.push({
            kind: 'arc',
            x1: f.x + Math.cos(a1) * d1, y1: f.y + Math.sin(a1) * d1,
            x2: f.x + Math.cos(a2) * d2, y2: f.y + Math.sin(a2) * d2,
            life: 0.22
          });
        }
      }

      if (f.y - f.r > H + 70) this.fields.splice(i, 1);
    }

    if (this.siphoningField) {
      const el = this.siphoningField.key;
      const meta = ELEMENTS[el];
      this.mastery[el] = Math.min(100, this.mastery[el] + dt * 15);

      if (Math.random() < 0.75) {
        const a = Math.random() * Math.PI * 2;
        const d = 28 + Math.random() * 56;
        this.shards.push({
          x: player.x + Math.cos(a) * d,
          y: player.y + 18 + Math.sin(a) * d * 0.75,
          col: Math.random() < 0.6 ? meta.primary : meta.secondary,
          size: 2.8 + Math.random() * 3.2,
          life: 1.0
        });
      }

      if (this.lastElement && el !== this.lastElement) {
        this.locks[this.lastElement] = true;
        this.locks[el] = true;
        if (this.reactCd <= 0) {
          this.reactCd = 2.4;
          const pair = [this.lastElement, el].sort().join('+');
          const rx = ELEMENT_REACTIONS[pair];
          if (rx) {
            this.shockRings.push({ x: player.x, y: player.y, r: 16, maxR: 220, col: rx.col, life: 1.0 });
            if (onReaction) onReaction(rx);
          }
        }
        if (this.locks.water && this.locks.fire && this.locks.lightning && this.overdriveTimer <= 0) {
          this.overdriveTimer = 6.2;
          this.locks = { water: false, fire: false, lightning: false };
          this.shockRings.push({ x: player.x, y: player.y, r: 20, maxR: 280, col: '#ffe878', life: 1.0 });
          if (onOverdrive) onOverdrive();
        }
      } else {
        this.locks[el] = true;
      }
      this.lastElement = el;
    }

    for (let i = this.groundFx.length - 1; i >= 0; i--) {
      const fx = this.groundFx[i];
      if (fx.kind === 'ripple') { fx.r += (fx.maxR - fx.r) * Math.min(1, dt * 3.2); fx.life -= dt * 0.9; }
      else if (fx.kind === 'arc') { fx.life -= dt; }
      else { fx.x += fx.vx * dt; fx.y += fx.vy * dt; fx.life -= dt * 1.1; }
      if (fx.life <= 0) this.groundFx.splice(i, 1);
    }

    for (let i = this.shards.length - 1; i >= 0; i--) {
      const sh = this.shards[i];
      const dx = player.x - sh.x, dy = player.y - sh.y;
      sh.x += (dx * 8.5 - dy * 3.6) * dt; sh.y += (dy * 8.5 + dx * 3.6) * dt;
      sh.life -= dt * 2.2;
      if (sh.life <= 0 || Math.hypot(dx, dy) < 9) this.shards.splice(i, 1);
    }

    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const sr = this.shockRings[i];
      sr.r += (sr.maxR - sr.r) * Math.min(1, dt * 7.5);
      sr.life -= dt * 1.9;
      if (sr.life <= 0) this.shockRings.splice(i, 1);
    }
  }

  // ★ 블렌더 512x512 실사 원소 지형 + 속성 특화 실시간 애니메이션 렌더링
  drawGroundFields(ctx, imgGetter) {
    for (const f of this.fields) {
      const m = ELEMENTS[f.key];
      const activeHere = this.siphoningField === f;
      const tex = imgGetter ? imgGetter(m.tex) : null;
      const pulse = 1 + Math.sin(this.t * 3.2 + f.rot) * 0.04;
      const sz = f.r * 2.15 * pulse;

      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot * 0.35);
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = activeHere ? 0.96 : 0.78;
      if (tex) ctx.drawImage(tex, -sz / 2, -sz / 2, sz, sz);
      ctx.restore();

      // 활성 진입 시 부드러운 외곽 오라 글로우
      if (activeHere) {
        ctx.save();
        ctx.strokeStyle = m.secondary;
        ctx.shadowColor = m.primary;
        ctx.shadowBlur = 18;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 2.0;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 0.88, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }

    // 속성별 지상 전용 라이브 이펙트 (물결 파문/빙결 결정 · 용암 불똥 · 지상 번개 아크)
    for (const fx of this.groundFx) {
      ctx.save();
      if (fx.kind === 'ripple') {
        ctx.strokeStyle = '#8ef4ff'; ctx.globalAlpha = Math.max(0, fx.life * 0.55); ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, fx.r, 0, Math.PI * 2); ctx.stroke();
      } else if (fx.kind === 'frost') {
        ctx.strokeStyle = '#d8fcff'; ctx.globalAlpha = Math.max(0, fx.life * 0.85); ctx.lineWidth = 1.4;
        ctx.translate(fx.x, fx.y); ctx.rotate(this.t * 2);
        for (let k = 0; k < 3; k++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath(); ctx.moveTo(-fx.sz, 0); ctx.lineTo(fx.sz, 0); ctx.stroke();
        }
      } else if (fx.kind === 'ember') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = fx.life > 0.45 ? '#ffe878' : '#ff5514';
        ctx.globalAlpha = Math.max(0, fx.life);
        ctx.beginPath(); ctx.arc(fx.x, fx.y, fx.sz * fx.life, 0, Math.PI * 2); ctx.fill();
      } else if (fx.kind === 'arc') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#9cf4ff'; ctx.shadowColor = '#b478ff'; ctx.shadowBlur = 12;
        ctx.lineWidth = 2.0; ctx.globalAlpha = Math.min(1, fx.life * 5);
        const mx = (fx.x1 + fx.x2) * 0.5 + (Math.random() - 0.5) * 26;
        const my = (fx.y1 + fx.y2) * 0.5 + (Math.random() - 0.5) * 26;
        ctx.beginPath(); ctx.moveTo(fx.x1, fx.y1); ctx.lineTo(mx, my); ctx.lineTo(fx.x2, fx.y2); ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 기체 주변 3가닥 나선형 플라즈마 흡수 스트림 + 교차 충격파 (지형 내부에서만 흡수 오라 활성화!)
  drawPlayerAuraAndStreams(ctx, player, W, H) {
    if (this.siphoningField) {
      const sf = this.siphoningField;
      const sm = ELEMENTS[sf.key];
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let s = 0; s < 3; s++) {
        const ang = this.t * 3.8 + s * (Math.PI * 2 / 3);
        const sx = sf.x + Math.cos(ang) * sf.r * 0.45;
        const sy = sf.y + Math.sin(ang) * sf.r * 0.45;
        const cx = (sx + player.x) * 0.5 + Math.cos(ang + 1.4) * 34;
        const cy = (sy + player.y) * 0.5 + Math.sin(ang + 1.4) * 34;
        ctx.strokeStyle = s === 0 ? sm.secondary : sm.primary;
        ctx.lineWidth = s === 0 ? 2.6 : 1.5;
        ctx.globalAlpha = 0.78;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(cx, cy, player.x, player.y); ctx.stroke();
      }
      // 기체 하단 속성 공명 링
      ctx.strokeStyle = sm.primary; ctx.shadowColor = sm.primary; ctx.shadowBlur = 14;
      ctx.lineWidth = 2.0; ctx.globalAlpha = 0.85;
      for (let k = 0; k < 3; k++) {
        const a = this.t * 2.8 + k * (Math.PI * 2 / 3);
        ctx.beginPath(); ctx.arc(player.x, player.y, 40, a, a + 1.1); ctx.stroke();
      }
      ctx.restore();
    }

    for (const sh of this.shards) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sh.life);
      ctx.fillStyle = sh.col; ctx.shadowColor = sh.col; ctx.shadowBlur = 10;
      ctx.translate(sh.x, sh.y); ctx.rotate(this.t * 6);
      ctx.beginPath(); ctx.moveTo(0, -sh.size); ctx.lineTo(sh.size * 0.7, 0); ctx.lineTo(0, sh.size); ctx.lineTo(-sh.size * 0.7, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    for (const sr of this.shockRings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sr.life);
      ctx.strokeStyle = sr.col; ctx.shadowColor = sr.col; ctx.shadowBlur = 18; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(sr.x, sr.y, sr.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    if (this.overdriveTimer > 0) {
      ctx.save();
      const pulse = 0.55 + Math.sin(this.t * 16) * 0.25;
      ctx.strokeStyle = `rgba(255, 214, 88, ${pulse})`;
      ctx.lineWidth = 10; ctx.shadowColor = '#ff8818'; ctx.shadowBlur = 24;
      ctx.strokeRect(4, 4, W - 8, H - 8);
      ctx.restore();
    }
  }
}
