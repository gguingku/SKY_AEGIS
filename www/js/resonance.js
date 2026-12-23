// ============================================================================
// SKY AEGIS v0.3 — 지형별 에너지 흡수 · 무기 자동 변환 · 원소 교차 폭발 · 3-노드 태양광 각성
// - 수변·물(water): 빙결 관통 레이저 (둔화)
// - 도심·전기(electric): 고압 연쇄 번개 (프랙탈 가지치기 아크)
// - 녹지·생체(forest): 유도 생체 드론 & 실드/HP 자동 회복
// - 원소 교차 폭발: 초전도 파쇄(물+전기) / 과부하 폭주(전기+녹지) / 결정 붕괴(물+녹지)
// - 3개 지형 소켓 모두 잠금 시: 화염 테두리 & 초대형 태양광 기둥 오버드라이브!
// - 지형 숙련 자동 진화 (MK.1 -> MK.2 -> MK.3): 전투 멈춤/팝업 없이 3열 미니 바 자동 진화
// ============================================================================

export const TERRAIN_META = {
  water: {
    key: 'water', color: '#38e8ff', glow: 'rgba(56,232,255,0.45)',
    ko: { name: '수변 · 빙결', weapon: '빙결 관통 레이저' },
    en: { name: 'WATER · CRYO', weapon: 'Cryo Pierce Laser' }
  },
  electric: {
    key: 'electric', color: '#ffd24c', glow: 'rgba(255,210,76,0.45)',
    ko: { name: '도심 · 전기', weapon: '고압 연쇄 번개' },
    en: { name: 'URBAN · VOLT', weapon: 'Chain Lightning' }
  },
  forest: {
    key: 'forest', color: '#45f59b', glow: 'rgba(69,245,155,0.45)',
    ko: { name: '녹지 · 생체', weapon: '유도 생체 드론 + 회복' },
    en: { name: 'FOREST · BIO', weapon: 'Bio Homing + Regen' }
  }
};

export const REACTIONS = {
  'electric+water': {
    id: 'superconduct', color: '#80f4ff',
    ko: '⚡❄️ 초전도 파쇄!', en: '⚡❄️ SUPERCONDUCT SHATTER!'
  },
  'electric+forest': {
    id: 'overload', color: '#ff9640',
    ko: '⚡🌿 과부하 폭주!', en: '⚡🌿 OVERLOAD SURGE!'
  },
  'forest+water': {
    id: 'crystal', color: '#6effc8',
    ko: '❄️🌿 결정 붕괴!', en: '❄️🌿 CRYSTAL COLLAPSE!'
  }
};

export class TerrainResonanceSystem {
  constructor() {
    this.reset(['water', 'electric', 'forest']);
  }

  reset(regionTerrains) {
    this.palette = regionTerrains && regionTerrains.length ? regionTerrains : ['water', 'electric', 'forest'];
    this.zones = [];
    this.activeElement = this.palette[0];
    this.prevElement = null;
    this.sockets = { water: false, electric: false, forest: false };
    this.mastery = { water: 0, electric: 0, forest: 0 }; // 0~100 (MK.1: <35, MK.2: <75, MK.3: >=75)
    this.solarTimer = 0;         // 3-노드 태양광 각성 남은 시간(초)
    this.reactionCooldown = 0;
    this.vortexOrbs = [];
    this.spawnTimer = 0;
  }

  getMkLevel(el) {
    const v = this.mastery[el] || 0;
    if (v >= 75) return 3;
    if (v >= 35) return 2;
    return 1;
  }

  spawnZone(W, yStart = -130) {
    const types = ['water', 'electric', 'forest'];
    const type = types[Math.floor(Math.random() * types.length)];
    const r = 72 + Math.random() * 34;
    this.zones.push({
      type,
      x: r + 10 + Math.random() * Math.max(40, W - r * 2 - 20),
      y: yStart,
      r,
      pulse: Math.random() * Math.PI * 2
    });
  }

  update(dt, W, H, player, radarBonus = 1.0, onReaction, onSolar) {
    if (this.reactionCooldown > 0) this.reactionCooldown -= dt;
    if (this.solarTimer > 0) this.solarTimer = Math.max(0, this.solarTimer - dt);

    // 지형 에너지 존 생성 및 스크롤
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = 2.8;
      this.spawnZone(W);
    }

    let insideZone = null;
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.y += 62 * dt;
      z.pulse += dt * 3.0;
      if (Math.hypot(player.x - z.x, player.y - z.y) <= z.r * (0.95 + (radarBonus - 1) * 0.25)) {
        insideZone = z;
      }
      if (z.y - z.r > H + 40) this.zones.splice(i, 1);
    }

    // 기체가 지형 구역 위에 있으면 에너지 흡수 볼텍스 오브 생성 + 숙련도 자동 진화
    if (insideZone) {
      const el = insideZone.type;
      this.mastery[el] = Math.min(100, this.mastery[el] + dt * 11 * radarBonus);

      // 지형에서 기체로 빨려 들어오는 에너지 흡수 오브
      if (Math.random() < 0.55) {
        const a = Math.random() * Math.PI * 2;
        const dist = 36 + Math.random() * 48;
        this.vortexOrbs.push({
          x: player.x + Math.cos(a) * dist,
          y: player.y + Math.sin(a) * dist,
          color: TERRAIN_META[el].color,
          life: 1.0
        });
      }

      // 녹지·생체 지형: 실드/HP 미세 자동 회복
      if (el === 'forest' && player.hp < player.maxHp) {
        player.hp = Math.min(player.maxHp, player.hp + dt * 3.2 * this.getMkLevel('forest'));
      }

      // 서로 다른 지형 진입 시 무기 전환 + 원소 교차 폭발 + 3-노드 소켓 잠금!
      if (el !== this.activeElement) {
        this.prevElement = this.activeElement;
        this.activeElement = el;
        this.sockets[this.prevElement] = true;
        this.sockets[el] = true;

        if (this.reactionCooldown <= 0) {
          this.reactionCooldown = 2.2;
          const pairKey = [this.prevElement, el].sort().join('+');
          const react = REACTIONS[pairKey];
          if (react && onReaction) onReaction(react);
        }

        // 3개 지형 소켓(물·전기·녹지) 모두 잠금 -> 3-노드 태양광 각성 발동!
        if (this.sockets.water && this.sockets.electric && this.sockets.forest && this.solarTimer <= 0) {
          this.solarTimer = 6.0;
          this.sockets = { water: false, electric: false, forest: false };
          if (onSolar) onSolar();
        }
      } else {
        this.sockets[el] = true;
      }
    }

    // 흡수 오브 이동 (기체 중심으로 볼텍스 회전하며 빨려 들어감)
    for (let i = this.vortexOrbs.length - 1; i >= 0; i--) {
      const o = this.vortexOrbs[i];
      const dx = player.x - o.x;
      const dy = player.y - o.y;
      o.x += (dx * 7.5 - dy * 3.2) * dt;
      o.y += (dy * 7.5 + dx * 3.2) * dt;
      o.life -= dt * 2.4;
      if (o.life <= 0 || Math.hypot(dx, dy) < 8) this.vortexOrbs.splice(i, 1);
    }
  }

  drawZones(ctx) {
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
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.r * 0.85, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // 기체로 빨려 들어오는 에너지 흡수 오브
    for (const o of this.vortexOrbs) {
      ctx.globalAlpha = Math.max(0, o.life);
      ctx.fillStyle = o.color;
      ctx.beginPath();
      ctx.arc(o.x, o.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawSolarOverdrive(ctx, W, H, player) {
    if (this.solarTimer <= 0) return;
    // 1) 화면 화염 황금 테두리
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 196, 64, 0.88)';
    ctx.lineWidth = 10;
    ctx.shadowColor = '#ff7b1c';
    ctx.shadowBlur = 24;
    ctx.strokeRect(4, 4, W - 8, H - 8);

    // 2) 기체 전방 초대형 태양광 기둥 오버드라이브
    const beamW = 54 + Math.sin(performance.now() * 0.03) * 8;
    const grad = ctx.createLinearGradient(player.x - beamW / 2, 0, player.x + beamW / 2, 0);
    grad.addColorStop(0, 'rgba(255, 120, 20, 0)');
    grad.addColorStop(0.25, 'rgba(255, 185, 50, 0.72)');
    grad.addColorStop(0.5, 'rgba(255, 252, 225, 0.96)');
    grad.addColorStop(0.75, 'rgba(255, 185, 50, 0.72)');
    grad.addColorStop(1, 'rgba(255, 120, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(player.x - beamW / 2, 0, beamW, player.y - 18);
    ctx.restore();
  }
}
