// ============================================================================
// SKY AEGIS v0.3.1 — 천안 전용 오프라인 내장 위성 배경 (국토교통부 VWorld 기준)
// - 상업용 라이선스 문제가 있는 CARTO/Esri 무단 호출 완전 제거
// - 천안 안전 민간 구역(야우리·천호지·신불당·독립기념관)만 초저속(1/3 이하) 순회
// - 북한·군사/보안 구역 노출 0%, 오프라인 100% 작동
// ============================================================================

export class TacticalMapBackground {
  constructor() {
    this.img = new Image();
    this.loaded = false;
    this.img.onload = () => { this.loaded = true; };
    this.img.src = 'assets/maps/cheonan_vworld_loop.jpg';
    this.useSatellite = false;
    this.offsetY = 0;
  }

  setLocation(_lat, _lng, useSatellite = false) {
    this.useSatellite = !!useSatellite;
    this.offsetY = 0;
  }

  update(dt) {
    // 기존(62px/s) 대비 1/4 수준인 15px/s 초저속 감속 순회 (천안 상공을 천천히 감상)
    this.offsetY += 15 * dt;
  }

  draw(ctx, W, H, lang = 'ko') {
    ctx.fillStyle = '#050b14';
    ctx.fillRect(0, 0, W, H);

    if (this.loaded && this.img.naturalWidth > 0) {
      const scale = W / this.img.naturalWidth;
      const drawH = Math.max(H, this.img.naturalHeight * scale);
      const yLoop = this.offsetY % drawH;

      // 상하 미러 루프로 경계선 없이 천안 안전 구역(야우리↔천호지↔독립기념관) 영구 순환
      ctx.save();
      ctx.drawImage(this.img, 0, yLoop - drawH, W, drawH);
      ctx.drawImage(this.img, 0, yLoop, W, drawH);
      ctx.restore();

      // 전술 다크 모드 vs 실사 위성 모드 밝기 조절
      ctx.fillStyle = this.useSatellite ? 'rgba(5, 11, 20, 0.34)' : 'rgba(4, 10, 20, 0.62)';
      ctx.fillRect(0, 0, W, H);
    }

    // 은은한 전술 레이더 격자 (시야 방해 최소화)
    ctx.strokeStyle = this.useSatellite ? 'rgba(56, 232, 255, 0.05)' : 'rgba(56, 232, 255, 0.10)';
    ctx.lineWidth = 1;
    const gyOff = this.offsetY % 52;
    for (let x = 0; x < W; x += 52) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = gyOff; y < H; y += 52) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // 화면 우하단 구석 출처 표기 (법적 출처 준수)
    ctx.fillStyle = 'rgba(200, 225, 245, 0.42)';
    ctx.font = '9px "Malgun Gothic", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(
      lang === 'ko' ? '출처: 국토교통부 VWorld · 천안 민간 안전구역 순찰' : 'Map: MOLIT VWorld · Cheonan Safe Sector',
      W - 8, H - 4
    );
  }
}
