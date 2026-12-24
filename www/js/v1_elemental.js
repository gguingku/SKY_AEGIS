// ============================================================================
// SKY AEGIS v1.3.0 — 100배 세련되고 고급스러운 지형 원소 공명 시스템 (물 · 불 · 번개)
// - 구식 점선 원 완전 폐기 -> 육각 전술 스캔 격자 + 역회전 소나 콤파스 아크 + 상승 에너지 입자
// - 3가닥 나선형 플라즈마 흡수 스트림(지상 -> 기체 코어) + 기체 하단 회전 홀로그램 HUD 링
// - 원소 교차 폭발 3종: 초전도 방전(물+번개) / 과부하 폭주(불+번개) / 열충격 증기 폭발(물+불)
// - 3속성 완충 -> 솔라 이지스 오버드라이브 (전투 중단·팝업 없이 MK.1 -> MK.3 자동 진화)
// ============================================================================

export const ELEMENTS = {
  water: {
    key: 'water', icon: '🌊', name: '빙결 · 수변', en: 'CRYO',
    primary: '#38e8ff', secondary: '#a8f8ff', glow: 'rgba(40, 216, 255, 0.34)', dark: 'rgba(8, 48, 82, 0.38)'
  },
  fire: {
    key: 'fire', icon: '🔥', name: '화염 · 열원', en: 'THERMAL',
    primary: '#ff6a24', secondary: '#ffe078', glow: 'rgba(255, 96, 28, 0.36)', dark: 'rgba(86, 22, 8, 0.40)'
  },
  lightning: {
    key: 'lightning', icon: '⚡', name: '번개 · 고압', en: 'VOLT',
    primary: '#ffd24c', secondary: '#b878ff', glow: 'rgba(255, 210, 76, 0.34)', dark: 'rgba(54, 34, 88, 0.38)'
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
    this.active = 'lightning';
    this.prev = null;
    this.locks = { water: false, fire: false, lightning: false };
    this.mastery = { water: 0, fire: 0, lightning: 0 };
    this.overdriveTimer = 0;
    this.reactCd = 0;
    this.spawnCd = 0.6;
    this.siphoningField = null;
    this.shards = [];      // 지상에서 기체로 빨려 올라가는 다면체 에너지 파편
    this.shockRings = [];  // 원소 교차 시 퍼지는 고급 육각+이중 광학 충격파
    this.t = 0;
  }

  getMk(el) {
    const v = this.mastery[el] || 0;
    return v >= 75 ? 3 : (v >= 35 ? 2 : 1);
  }

  spawnField(W, yStart = -150) {
    const keys = ['water', 'fire', 'lightning'];
    const key = keys[Math.floor(Math.random() * keys.length)];
    const r = 82 + Math.random() * 28;
    this.fields.push({
      key,
      x: r + 16 + Math.random() * Math.max(30, W - r * 2 - 32),
      y: yStart,
      r,
      rot: Math.random() * Math.PI * 2
    });
  }

  update(dt, W, H, player, onReaction, onOverdrive) {
    this.t += dt;
    if (this.reactCd > 0) this.reactCd -= dt;
    if (this.overdriveTimer > 0) this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);

    this.spawnCd -= dt;
    if (this.spawnCd <= 0 && this.fields.length < 3) {
      this.spawnCd = 3.2;
      this.spawnField(W);
    }

    this.siphoningField = null;
    for (let i = this.fields.length - 1; i >= 0; i--) {
      const f = this.fields[i];
      f.y += 30 * dt; // 저고도 지도에 맞춘 고급스러운 저속 이동
      f.rot += dt * 0.65;
      if (Math.hypot(player.x - f.x, player.y - f.y) <= f.r * 1.08) {
        this.siphoningField = f;
      }
      if (f.y - f.r > H + 60) this.fields.splice(i, 1);
    }

    if (this.siphoningField) {
      const el = this.siphoningField.key;
      const meta = ELEMENTS[el];
      this.mastery[el] = Math.min(100, this.mastery[el] + dt * 13);

      // 다면체 에너지 파편 상승 생성 (지상 필드 -> 기체 코어)
      if (Math.random() < 0.72) {
        const a = Math.random() * Math.PI * 2;
        const d = 26 + Math.random() * 54;
        this.shards.push({
          x: player.x + Math.cos(a) * d,
          y: player.y + 18 + Math.sin(a) * d * 0.75,
          col: Math.random() < 0.6 ? meta.primary : meta.secondary,
          size: 2.5 + Math.random() * 3.0,
          life: 1.0
        });
      }

      if (el !== this.active) {
        this.prev = this.active;
        this.active = el;
        this.locks[this.prev] = true;
        this.locks[el] = true;

        if (this.reactCd <= 0) {
          this.reactCd = 2.4;
          const pair = [this.prev, el].sort().join('+');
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
    }

    for (let i = this.shards.length - 1; i >= 0; i--) {
      const sh = this.shards[i];
      const dx = player.x - sh.x, dy = player.y - sh.y;
      sh.x += (dx * 8.5 - dy * 3.6) * dt;
      sh.y += (dy * 8.5 + dx * 3.6) * dt;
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

  drawHex(ctx, x, y, r, rot) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = rot + (Math.PI / 3) * i;
      const hx = x + Math.cos(a) * r, hy = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
  }

  // 바닥 위 고급 홀로그램 지형 스캔 필드 렌더링
  drawGroundFields(ctx) {
    for (const f of this.fields) {
      const m = ELEMENTS[f.key];
      const activeHere = this.siphoningField === f;
      ctx.save();

      // 1) 깊은 반투명 방사형 광원 필드
      const g = ctx.createRadialGradient(f.x, f.y, 10, f.x, f.y, f.r);
      g.addColorStop(0, m.glow);
      g.addColorStop(0.55, m.dark);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();

      // 2) 외곽 정밀 육각 전술 프레임 (이중 역회전!)
      ctx.strokeStyle = m.primary;
      ctx.globalAlpha = activeHere ? 0.85 : 0.48;
      ctx.lineWidth = activeHere ? 2.0 : 1.3;
      this.drawHex(ctx, f.x, f.y, f.r * 0.82, f.rot * 0.5);
      ctx.stroke();

      ctx.strokeStyle = m.secondary;
      ctx.globalAlpha = activeHere ? 0.65 : 0.30;
      ctx.lineWidth = 1.0;
      this.drawHex(ctx, f.x, f.y, f.r * 0.56, -f.rot * 0.8);
      ctx.stroke();

      // 3) 정밀 소나 아크 3조각 (JARVIS / 첨단 군사 레이더 느낌)
      ctx.strokeStyle = m.primary;
      ctx.globalAlpha = activeHere ? 0.92 : 0.55;
      ctx.lineWidth = 2.2;
      for (let k = 0; k < 3; k++) {
        const a0 = f.rot + k * (Math.PI * 2 / 3);
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 0.94, a0, a0 + 0.65);
        ctx.stroke();
      }

      // 4) 중앙 속성 영문 전술 코드 (CRYO / THERMAL / VOLT)
      ctx.globalAlpha = activeHere ? 0.95 : 0.62;
      ctx.fillStyle = m.secondary;
      ctx.font = '900 10px "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${m.icon} ${m.en}`, f.x, f.y + 3);
      ctx.restore();
    }
  }

  // 기체 주변 3가닥 나선형 플라즈마 흡수 스트림 + 회전 홀로그램 HUD 링 + 교차 충격파
  drawPlayerAuraAndStreams(ctx, player, W, H) {
    const m = ELEMENTS[this.active];

    // 1) 기체 하단 회전 홀로그램 속성 HUD 링 (현재 장착 원소를 세련되게 표시)
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.strokeStyle = this.overdriveTimer > 0 ? '#ffe878' : m.primary;
    ctx.shadowColor = this.overdriveTimer > 0 ? '#ff9b30' : m.primary;
    ctx.shadowBlur = this.siphoningField ? 16 : 8;
    ctx.globalAlpha = this.siphoningField ? 0.88 : 0.46;
    ctx.lineWidth = 1.8;
    for (let k = 0; k < 3; k++) {
      const a = this.t * 2.4 + k * (Math.PI * 2 / 3);
      ctx.beginPath(); ctx.arc(0, 0, 42, a, a + 1.15); ctx.stroke();
    }
    // 3-속성 공명 소켓 (물/불/번개) 정밀 다이아몬드 인디케이터
    const keys = ['water', 'fire', 'lightning'];
    keys.forEach((k, idx) => {
      const a = -this.t * 1.8 + idx * (Math.PI * 2 / 3);
      const sx = Math.cos(a) * 42, sy = Math.sin(a) * 42;
      const locked = this.locks[k] || this.overdriveTimer > 0;
      ctx.fillStyle = locked ? ELEMENTS[k].primary : 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 5); ctx.lineTo(sx + 5, sy); ctx.lineTo(sx, sy + 5); ctx.lineTo(sx - 5, sy);
      ctx.closePath(); ctx.fill();
    });
    ctx.restore();

    // 2) 지상 필드 위 비행 시: 3가닥 유려한 플라즈마 에너지 흡수 스트림!
    if (this.siphoningField) {
      const sf = this.siphoningField;
      const sm = ELEMENTS[sf.key];
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let s = 0; s < 3; s++) {
        const ang = this.t * 3.6 + s * (Math.PI * 2 / 3);
        const sx = sf.x + Math.cos(ang) * sf.r * 0.42;
        const sy = sf.y + Math.sin(ang) * sf.r * 0.42;
        const cx = (sx + player.x) * 0.5 + Math.cos(ang + 1.4) * 32;
        const cy = (sy + player.y) * 0.5 + Math.sin(ang + 1.4) * 32;
        ctx.strokeStyle = s === 0 ? sm.secondary : sm.primary;
        ctx.lineWidth = s === 0 ? 2.4 : 1.5;
        ctx.globalAlpha = 0.72;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(cx, cy, player.x, player.y); ctx.stroke();
      }
      ctx.restore();
    }

    // 3) 상승 다면체 에너지 파편
    for (const sh of this.shards) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sh.life);
      ctx.fillStyle = sh.col;
      ctx.shadowColor = sh.col; ctx.shadowBlur = 10;
      ctx.translate(sh.x, sh.y);
      ctx.rotate(this.t * 6);
      ctx.beginPath();
      ctx.moveTo(0, -sh.size); ctx.lineTo(sh.size * 0.7, 0); ctx.lineTo(0, sh.size); ctx.lineTo(-sh.size * 0.7, 0);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // 4) 원소 교차 폭발 이중 육각 충격파
    for (const sr of this.shockRings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sr.life);
      ctx.strokeStyle = sr.col; ctx.shadowColor = sr.col; ctx.shadowBlur = 18; ctx.lineWidth = 3.2;
      this.drawHex(ctx, sr.x, sr.y, sr.r, this.t);
      ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(sr.x, sr.y, sr.r * 1.12, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // 5) 솔라 이지스 오버드라이브 (화면 외곽 황금 플라즈마 비네팅)
    if (this.overdriveTimer > 0) {
      ctx.save();
      const pulse = 0.55 + Math.sin(this.t * 16) * 0.25;
      ctx.strokeStyle = `rgba(255, 214, 88, ${pulse})`;
      ctx.lineWidth = 10;
      ctx.shadowColor = '#ff8818'; ctx.shadowBlur = 24;
      ctx.strokeRect(4, 4, W - 8, H - 8);
      ctx.restore();
    }
  }
}
