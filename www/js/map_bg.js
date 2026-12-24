// ============================================================================
// SKY AEGIS v0.5.0 — 저고도 실제 동네 위성지도 + 하위 기종용 3D 입체 전술 지형 엔진
// - 스크롤 속도 8.5px/s 초저속 감속 + 저고도(1.18x) 클로즈업으로 건물·호수·도로가 한눈에!
// - 하위 1~3호기: 거점 테마별(도심/호수/산림) 3D 입체 와이어프레임 전술 지형
// - 상위 4·5호기 + 위성 레이더 모듈 보유 시: 거점 전용 저고도 실제 동네 항공사진 해금!
// - GPS는 출발 지역 배정 전용, 전투 중에는 사전 내장 오프라인 지도 100% 사용
// ============================================================================

export class TacticalMapBackground {
  constructor() {
    this.cache = new Map();
    this.activeMapUrl = 'assets/maps/map_cheonan_yauri.jpg';
    this.terrainTheme = 'urban'; // 'urban' | 'lake' | 'forest'
    this.useRealMap = false;
    this.offsetY = 0;
    this.buildings = this.build3DBlocks();
  }

  build3DBlocks() {
    const arr = [];
    for (let i = 0; i < 24; i++) {
      arr.push({
        rx: ((i * 37) % 86) / 100 + 0.07,
        ry: (i / 24),
        w: 30 + ((i * 19) % 36),
        h: 26 + ((i * 23) % 38),
        elev: 10 + ((i * 13) % 24)
      });
    }
    return arr;
  }

  getMapImg(url) {
    if (!this.cache.has(url)) {
      const img = new Image();
      img.src = url;
      this.cache.set(url, img);
    }
    return this.cache.get(url);
  }

  setSector(region, useRealMap = false) {
    this.activeMapUrl = (region && region.mapImage) || 'assets/maps/cheonan_vworld_loop.jpg';
    this.terrainTheme = (region && region.terrainTheme) || 'urban';
    this.useRealMap = !!useRealMap;
    this.offsetY = 0;
    this.getMapImg(this.activeMapUrl);
  }

  update(dt) {
    // 초저속 저고도 비행 (기존 15px/s -> 8.5px/s로 약 절반 추가 감속!)
    this.offsetY += 8.5 * dt;
  }

  draw3DTacticalTerrain(ctx, W, H, lang) {
    const theme = this.terrainTheme;
    // 테마별 깊은 전술 배경색
    const bgCol = theme === 'lake' ? '#04121d' : (theme === 'forest' ? '#05140e' : '#060c16');
    const lineCol = theme === 'lake' ? 'rgba(64, 224, 255, 0.24)' : (theme === 'forest' ? 'rgba(72, 240, 152, 0.22)' : 'rgba(56, 200, 255, 0.22)');
    const topCol = theme === 'lake' ? 'rgba(30, 140, 185, 0.22)' : (theme === 'forest' ? 'rgba(30, 130, 78, 0.20)' : 'rgba(24, 82, 136, 0.24)');

    ctx.fillStyle = bgCol;
    ctx.fillRect(0, 0, W, H);

    // 1) 전술 지형 기본 격자
    ctx.strokeStyle = lineCol;
    ctx.lineWidth = 1;
    const step = 48;
    const yOff = this.offsetY % step;
    for (let x = 0; x < W; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = yOff; y < H; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // 2) 거점 테마별 3D 입체 지형 렌더링 (건물 / 호수 등고선 / 산림 능선)
    if (theme === 'urban') {
      // 3D 입체 돌출 도심 빌딩 블록 (시점 원근 오프셋)
      const loopH = H + 220;
      for (const b of this.buildings) {
        const bx = b.rx * W - b.w * 0.5;
        const by = ((b.ry * loopH + this.offsetY * 1.15) % loopH) - 110;
        const ox = (bx + b.w * 0.5 - W * 0.5) * 0.08;
        const oy = -b.elev;

        // 건물 바닥 그림자
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fillRect(bx + 6, by + 8, b.w, b.h);
        // 3D 기둥 측면
        ctx.fillStyle = 'rgba(14, 42, 74, 0.55)';
        ctx.strokeStyle = 'rgba(56, 224, 255, 0.32)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(bx, by); ctx.lineTo(bx + ox, by + oy);
        ctx.lineTo(bx + b.w + ox, by + oy); ctx.lineTo(bx + b.w, by);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // 3D 빌딩 옥상면
        ctx.fillStyle = topCol;
        ctx.strokeStyle = 'rgba(92, 232, 255, 0.52)';
        ctx.fillRect(bx + ox, by + oy, b.w, b.h);
        ctx.strokeRect(bx + ox, by + oy, b.w, b.h);
      }
    } else if (theme === 'lake') {
      // 천호지 3D 수변 등심선 + 중앙 수변 교량 와이어프레임
      ctx.strokeStyle = 'rgba(82, 238, 255, 0.28)';
      ctx.lineWidth = 1.4;
      const cy = ((this.offsetY * 0.9) % (H + 300)) - 150;
      for (let r = 60; r <= 240; r += 36) {
        ctx.beginPath();
        ctx.ellipse(W * 0.5, cy + H * 0.45, r * 0.82, r * 1.15, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // 수변 데크 교량 라인
      ctx.strokeStyle = 'rgba(130, 245, 255, 0.48)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, (this.offsetY * 1.1) % H);
      ctx.lineTo(W, ((this.offsetY * 1.1) % H) + 34);
      ctx.stroke();
    } else {
      // 독립기념관 3D 산림 등고선 + 대칭 진입 광장 전술 라인
      ctx.strokeStyle = 'rgba(78, 245, 162, 0.28)';
      ctx.lineWidth = 1.3;
      const loopH = H + 260;
      for (let k = 0; k < 5; k++) {
        const py = ((k * 220 + this.offsetY) % loopH) - 100;
        for (let r = 38; r <= 120; r += 26) {
          ctx.beginPath();
          ctx.ellipse(k % 2 === 0 ? W * 0.16 : W * 0.84, py, r, r * 0.62, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      // 중앙 대칭 기념 진입로 와이어프레임
      ctx.strokeStyle = 'rgba(255, 214, 96, 0.30)';
      ctx.lineWidth = 2;
      ctx.strokeRect(W * 0.38, 0, W * 0.24, H);
    }

    // 하단 3D 전술 지형 안내 문구 (상위 4·5호기 실사 지도 해금 동기 부여)
    ctx.fillStyle = 'rgba(140, 218, 248, 0.55)';
    ctx.font = '9px "Malgun Gothic", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(
      lang === 'ko' ? '3D 전술 레이더 지형 · 4·5호기 위성 레이더 장착 시 실사 지도 해금' : '3D Tactical Terrain · Unlock Real Satellite on Unit 4-5',
      W - 8, H - 4
    );
  }

  draw(ctx, W, H, lang = 'ko') {
    if (!this.useRealMap) {
      this.draw3DTacticalTerrain(ctx, W, H, lang);
      return;
    }

    // ★ 상위 4·5호기 + 위성 레이더 해금 시: 거점 전용 저고도 실제 동네 항공사진!
    ctx.fillStyle = '#050b14';
    ctx.fillRect(0, 0, W, H);

    const img = this.getMapImg(this.activeMapUrl);
    if (img && img.complete && img.naturalWidth > 0) {
      // 저고도(1.22배 확대) 클로즈업으로 건물·교차로·호수가 바로 눈에 띄게!
      const zoom = 1.22;
      const drawW = W * zoom;
      const offsetX = -(drawW - W) * 0.5;
      const drawH = Math.max(H * zoom, img.naturalHeight * (drawW / img.naturalWidth));
      const yLoop = this.offsetY % drawH;

      ctx.save();
      ctx.drawImage(img, offsetX, yLoop - drawH, drawW, drawH);
      ctx.drawImage(img, offsetX, yLoop, drawW, drawH);
      ctx.restore();

      // 탄막·적기가 또렷이 보이도록 최소한의 전술 틴트만 적용 (동네 풍경 선명 유지)
      ctx.fillStyle = 'rgba(5, 11, 20, 0.28)';
      ctx.fillRect(0, 0, W, H);
    } else {
      this.draw3DTacticalTerrain(ctx, W, H, lang);
      return;
    }

    // 미세한 전술 조준선 격자
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.05)';
    ctx.lineWidth = 1;
    const gyOff = this.offsetY % 56;
    for (let x = 0; x < W; x += 56) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = gyOff; y < H; y += 56) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // 우하단 법적 출처 표기
    ctx.fillStyle = 'rgba(220, 240, 255, 0.58)';
    ctx.font = '9px "Malgun Gothic", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(
      lang === 'ko' ? '출처: 국토교통부 VWorld · 저고도 천안 민간 안전구역' : 'Map: MOLIT VWorld · Low-Altitude Cheonan Safe Sector',
      W - 8, H - 4
    );
  }
}
