// ============================================================================
// SKY AEGIS v0.4.0 — 지형 공명 · 지상 에너지 흡수 볼텍스 · 3-노드 공전 소켓 · 화염 태양광 각성
// - 비행 중 기체 아래 지형에서 회오리 링 + 빛나는 에너지 오브 상시 흡수 연출
// - 수변(빙결 헬릭스 빔) · 도심(프랙탈 골든 번개) · 녹지(에메랄드 유도 드론 + 실드 회복)
// - 원소 교차 폭발 3종: 초전도 파쇄 · 과부하 폭주(황금 드론 10~18기 돌격) · 결정 붕괴(탄막 소거+장갑 파쇄)
// - 3-노드 공전 위성 잠금 OR 태양광 게이지 100% -> 화면 좌/우/하단 화염 오라 + 백색/황금 태양광 기둥!
// ============================================================================

export const TERRAIN_META = {
  water: {
    key: 'water', color: '#38e8ff', glow: 'rgba(56,232,255,0.48)',
    ko: { name: '수변 · 빙결', weapon: '빙결 헬릭스 관통 빔' },
    en: { name: 'WATER · CRYO', weapon: 'Cryo Helix Beam' }
  },
  electric: {
    key: 'electric', color: '#ffb838', glow: 'rgba(255,184,56,0.48)',
    ko: { name: '도심 · 전기', weapon: '프랙탈 골든 번개' },
    en: { name: 'URBAN · VOLT', weapon: 'Fractal Chain Lightning' }
  },
  forest: {
    key: 'forest', color: '#45f59b', glow: 'rgba(69,245,155,0.48)',
    ko: { name: '녹지 · 생체', weapon: '에메랄드 유도 드론 + 회복' },
    en: { name: 'FOREST · BIO', weapon: 'Emerald Homing + Regen' }
  }
};

export const REACTIONS = {
  'electric+water': {
    id: 'superconduct', color: '#78f4ff',
    ko: '⚡❄️ 초전도 파쇄! 광역 연쇄 방전!', en: '⚡❄️ SUPERCONDUCT SHATTER!'
  },
  'electric+forest': {
    id: 'overload', color: '#ffae38',
    ko: '🌿⚡ 과부하 폭주! 황금 드론 일제 돌격!', en: '🌿⚡ OVERLOAD SURGE! GOLDEN DRONES!'
  },
  'forest+water': {
    id: 'crystal', color: '#6effc8',
    ko: '❄️🌿 결정 붕괴! 탄막 소거 · 장갑 파쇄!', en: '❄️🌿 CRYSTAL COLLAPSE! ARMOR SHRED!'
  }
};

export class TerrainResonanceSystem {
  constructor() {
    this.reset(['electric', 'water', 'forest']);
  }

  reset(regionTerrains) {
    this.palette = regionTerrains && regionTerrains.length ? regionTerrains : ['electric', 'water', 'forest'];
    this.zones = [];
    this.activeElement = this.palette[0];
    this.prevElement = null;
    this.sockets = { water: false, electric: false, forest: false };
    this.mastery = { water: 0, electric: 0, forest: 0 };
    this.solarGauge = 0;         // 0~100%
    this.solarTimer = 0;         // 3-노드 화염 태양광 각성 남은 시간(초)
    this.reactionCooldown = 0;
    this.vortexOrbs = [];
    this.vortexRings = [];
    this.flameEmbers = [];
    this.orbitAngle = 0;
    this.spawnTimer = 0;
    this.ringTimer = 0;
  }

  getMkLevel(el) {
    const v = this.mastery[el] || 0;
    if (v >= 75) return 3;
    if (v >= 35) return 2;
    return 1;
  }

  spawnZone(W, yStart = -135) {
    const types = ['water', 'electric', 'forest'];
    const type = types[Math.floor(Math.random() * types.length)];
    const r = 78 + Math.random() * 34;
    this.zones.push({
      type,
      x: r + 10 + Math.random() * Math.max(40, W - r * 2 - 20),
      y: yStart,
      r,
      pulse: Math.random() * Math.PI * 2
    });
  }

  triggerSolar(onSolar) {
    this.solarTimer = 6.5;
    this.solarGauge = 0;
    this.sockets = { water: false, electric: false, forest: false };
    if (onSolar) onSolar();
  }

  update(dt, W, H, player, radarBonus = 1.0, onReaction, onSolar) {
    this.orbitAngle += dt * 2.6;
    if (this.reactionCooldown > 0) this.reactionCooldown -= dt;
    if (this.solarTimer > 0) this.solarTimer = Math.max(0, this.solarTimer - dt);

    // 지형 에너지 존 생성 및 저속 스크롤
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 2.6;
      this.spawnZone(W);
    }

    let insideZone = null;
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.y += 42 * dt; // 지도 감속에 맞춰 지형 구역도 여유롭게 통과
      z.pulse += dt * 3.0;
      if (Math.hypot(player.x - z.x, player.y - z.y) <= z.r * (0.98 + (radarBonus - 1) * 0.25)) {
        insideZone = z;
      }
      if (z.y - z.r > H + 50) this.zones.splice(i, 1);
    }

    const activeEl = insideZone ? insideZone.type : this.activeElement;
    const activeCol = TERRAIN_META[activeEl].color;

    // ★ 지상 에너지 흡수 볼텍스: 상시 회오리 링 + 흡수 오브 연출 (구역 안에선 2배 증폭)
    this.ringTimer -= dt;
    if (this.ringTimer <= 0) {
      this.ringTimer = insideZone ? 0.22 : 0.48;
      this.vortexRings.push({
        x: player.x, y: player.y + 18,
        r: insideZone ? 54 : 38,
        col: activeCol,
        life: 1.0
      });
    }
    if (Math.random() < (insideZone ? 0.78 : 0.28)) {
      const a = Math.random() * Math.PI * 2;
      const dist = (insideZone ? 48 : 34) + Math.random() * 44;
      this.vortexOrbs.push({
        x: player.x + Math.cos(a) * dist,
        y: player.y + 12 + Math.sin(a) * dist * 0.85,
        color: activeCol,
        r: insideZone ? 3.4 : 2.3,
        life: 1.0
      });
    }

    if (insideZone) {
      const el = insideZone.type;
      this.mastery[el] = Math.min(100, this.mastery[el] + dt * 11.5 * radarBonus);
      if (this.solarTimer <= 0) {
        this.solarGauge = Math.min(100, this.solarGauge + dt * 6.5 * radarBonus);
      }

      // 녹지·생체 지형: 실드/HP 자동 재생
      if (el === 'forest' && player.hp < player.maxHp) {
        player.hp = Math.min(player.maxHp, player.hp + dt * 3.8 * this.getMkLevel('forest'));
      }

      // 서로 다른 지형 진입 -> 무기 전환 + 원소 교차 폭발 + 소켓 잠금!
      if (el !== this.activeElement) {
        this.prevElement = this.activeElement;
        this.activeElement = el;
        this.sockets[this.prevElement] = true;
        this.sockets[el] = true;
        if (this.solarTimer <= 0) this.solarGauge = Math.min(100, this.solarGauge + 16);

        if (this.reactionCooldown <= 0) {
          this.reactionCooldown = 2.0;
          const pairKey = [this.prevElement, el].sort().join('+');
          const react = REACTIONS[pairKey];
          if (react && onReaction) onReaction(react);
        }
      } else {
        this.sockets[el] = true;
      }

      // 3-노드 공명 잠금 OR 게이지 100% -> 화염 태양광 오버드라이브 발동!
      const allLocked = this.sockets.water && this.sockets.electric && this.sockets.forest;
      if ((allLocked || this.solarGauge >= 100) && this.solarTimer <= 0) {
        this.triggerSolar(onSolar);
      }
    }

    // 회오리 링 수축 (지상 -> 기체로 빨려 올라옴)
    for (let i = this.vortexRings.length - 1; i >= 0; i--) {
      const vr = this.vortexRings[i];
      vr.x += (player.x - vr.x) * Math.min(1, dt * 8);
      vr.y += (player.y - vr.y) * Math.min(1, dt * 8);
      vr.r = Math.max(4, vr.r - dt * 92);
      vr.life -= dt * 2.1;
      if (vr.life <= 0) this.vortexRings.splice(i, 1);
    }

    // 에너지 오브 볼텍스 회전 흡수
    for (let i = this.vortexOrbs.length - 1; i >= 0; i--) {
      const o = this.vortexOrbs[i];
      const dx = player.x - o.x;
      const dy = player.y - o.y;
      o.x += (dx * 7.8 - dy * 3.8) * dt;
      o.y += (dy * 7.8 + dx * 3.8) * dt;
      o.life -= dt * 2.3;
      if (o.life <= 0 || Math.hypot(dx, dy) < 8) this.vortexOrbs.splice(i, 1);
    }

    // 태양광 오버드라이브 발동 시 화면 좌·우·하단 화염 불꽃 입자 생성
    if (this.solarTimer > 0) {
      for (let k = 0; k < 4; k++) {
        const edge = Math.random();
        let ex, ey, evx, evy;
        if (edge < 0.34) { // 좌측 화염
          ex = Math.random() * 24; ey = H * 0.25 + Math.random() * H * 0.75;
          evx = 25 + Math.random() * 45; evy = -85 - Math.random() * 110;
        } else if (edge < 0.68) { // 우측 화염
          ex = W - Math.random() * 24; ey = H * 0.25 + Math.random() * H * 0.75;
          evx = -25 - Math.random() * 45; evy = -85 - Math.random() * 110;
        } else { // 하단 화염
          ex = Math.random() * W; ey = H - Math.random() * 20;
          evx = (Math.random() - 0.5) * 40; evy = -110 - Math.random() * 130;
        }
        this.flameEmbers.push({ x: ex, y: ey, vx: evx, vy: evy, r: 3 + Math.random() * 5, life: 0.7 + Math.random() * 0.4 });
      }
    }
    for (let i = this.flameEmbers.length - 1; i >= 0; i--) {
      const f = this.flameEmbers[i];
      f.x += f.vx * dt; f.y += f.vy * dt; f.life -= dt * 1.4;
      if (f.life <= 0) this.flameEmbers.splice(i, 1);
    }
  }

  drawZones(ctx) {
    // 1) 지형 에너지 존
    for (const z of this.zones) {
      const meta = TERRAIN_META[z.type];
      const pulseR = z.r + Math.sin(z.pulse) * 5;
      const grad = ctx.createRadialGradient(z.x, z.y, 8, z.x, z.y, pulseR);
      grad.addColorStop(0, meta.glow);
      grad.addColorStop(0.65, 'rgba(0,0,0,0.06)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(z.x, z.y, pulseR, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = meta.color;
      ctx.globalAlpha = 0.52;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.r * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // 2) 기체 하단 지상 에너지 흡수 회오리 링
    for (const vr of this.vortexRings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, vr.life * 0.65);
      ctx.strokeStyle = vr.col;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(vr.x, vr.y, vr.r, vr.r * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3) 기체로 빨려 올라가는 빛나는 에너지 오브
    for (const o of this.vortexOrbs) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, o.life);
      ctx.fillStyle = o.color;
      ctx.shadowColor = o.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ★ 기체 주변 3-노드 공전 위성 소켓 렌더링
  drawOrbitSockets(ctx, player) {
    const keys = ['water', 'electric', 'forest'];
    const R = 36;
    for (let i = 0; i < 3; i++) {
      const k = keys[i];
      const locked = this.sockets[k] || this.solarTimer > 0;
      const a = this.orbitAngle + (Math.PI * 2 * i) / 3;
      const sx = player.x + Math.cos(a) * R;
      const sy = player.y + Math.sin(a) * R * 0.72;
      const col = TERRAIN_META[k].color;

      ctx.save();
      if (locked) {
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(sx, sy, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else {
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(sx, sy, 4.0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ★ 화염 태양광 오버드라이브 (좌·우·하단 붉은 화염 오라 + 초대형 백색/황금 태양광 기둥)
  drawSolarOverdrive(ctx, W, H, player) {
    if (this.solarTimer <= 0 && this.flameEmbers.length === 0) return;

    ctx.save();
    if (this.solarTimer > 0) {
      const pulse = 0.75 + Math.sin(performance.now() * 0.025) * 0.25;

      // 1) 좌·우·하단 붉은 화염 오라 그라데이션
      const leftG = ctx.createLinearGradient(0, 0, 52, 0);
      leftG.addColorStop(0, `rgba(255, 62, 18, ${0.62 * pulse})`);
      leftG.addColorStop(1, 'rgba(255, 140, 20, 0)');
      ctx.fillStyle = leftG; ctx.fillRect(0, 0, 52, H);

      const rightG = ctx.createLinearGradient(W, 0, W - 52, 0);
      rightG.addColorStop(0, `rgba(255, 62, 18, ${0.62 * pulse})`);
      rightG.addColorStop(1, 'rgba(255, 140, 20, 0)');
      ctx.fillStyle = rightG; ctx.fillRect(W - 52, 0, 52, H);

      const botG = ctx.createLinearGradient(0, H, 0, H - 76);
      botG.addColorStop(0, `rgba(255, 86, 20, ${0.72 * pulse})`);
      botG.addColorStop(1, 'rgba(255, 196, 40, 0)');
      ctx.fillStyle = botG; ctx.fillRect(0, H - 76, W, 76);

      // 2) 초대형 백색·황금 태양광 기둥 (기체 -> 상공/보스)
      const beamW = 74 + Math.sin(performance.now() * 0.035) * 12;
      const grad = ctx.createLinearGradient(player.x - beamW / 2, 0, player.x + beamW / 2, 0);
      grad.addColorStop(0, 'rgba(255, 96, 18, 0)');
      grad.addColorStop(0.18, 'rgba(255, 155, 36, 0.72)');
      grad.addColorStop(0.38, 'rgba(255, 224, 108, 0.92)');
      grad.addColorStop(0.5, 'rgba(255, 255, 245, 0.98)');
      grad.addColorStop(0.62, 'rgba(255, 224, 108, 0.92)');
      grad.addColorStop(0.82, 'rgba(255, 155, 36, 0.72)');
      grad.addColorStop(1, 'rgba(255, 96, 18, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(player.x - beamW / 2, 0, beamW, player.y - 16);

      // 기체 앞 태양광 코어 플레어
      const flare = ctx.createRadialGradient(player.x, player.y - 24, 4, player.x, player.y - 24, 52);
      flare.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
      flare.addColorStop(0.45, 'rgba(255, 210, 76, 0.75)');
      flare.addColorStop(1, 'rgba(255, 96, 18, 0)');
      ctx.fillStyle = flare;
      ctx.beginPath(); ctx.arc(player.x, player.y - 24, 52, 0, Math.PI * 2); ctx.fill();
    }

    // 3) 화염 불꽃 입자
    for (const f of this.flameEmbers) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.life > 0.45 ? '#ffe078' : '#ff551c';
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * f.life, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
