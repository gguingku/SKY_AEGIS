// ============================================================================
// SKY AEGIS v0.3 — 실제 지도 배경 타일 렌더러
// - 기본: 비용 0원 전술 레이더 지도 (CARTO Dark All)
// - 5호기/위성 해금 토글 ON: 실사 위성지도 (Esri World Imagery)
// - 오프라인/타일 로딩 중에도 끊김 없는 전술 레이더 그리드 폴백
// ============================================================================

export class TacticalMapBackground {
  constructor() {
    this.cache = new Map();
    this.zoom = 13;
    this.lat = 36.8151;
    this.lng = 127.1139;
    this.useSatellite = false;
    this.offsetPx = 0;
  }

  setLocation(lat, lng, useSatellite = false) {
    this.lat = lat;
    this.lng = lng;
    this.useSatellite = !!useSatellite;
    this.offsetPx = 0;
  }

  latLngToTileFloat(lat, lng, z) {
    const n = 2 ** z;
    const x = ((lng + 180) / 360) * n;
    const rad = (lat * Math.PI) / 180;
    const y = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n;
    return { x, y };
  }

  getTileUrl(z, x, y, sat) {
    const n = 2 ** z;
    const wx = ((x % n) + n) % n;
    const wy = Math.max(0, Math.min(n - 1, y));
    if (sat) {
      return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${wy}/${wx}`;
    }
    const sub = ['a', 'b', 'c', 'd'][(wx + wy) % 4];
    return `https://${sub}.basemaps.cartocdn.com/dark_all/${z}/${wx}/${wy}.png`;
  }

  getTileImage(z, x, y, sat) {
    const key = `${sat ? 'sat' : 'dark'}_${z}_${x}_${y}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const entry = { img, loaded: false, failed: false };
    img.onload = () => { entry.loaded = true; };
    img.onerror = () => { entry.failed = true; };
    img.src = this.getTileUrl(z, x, y, sat);
    this.cache.set(key, entry);
    if (this.cache.size > 90) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    return entry;
  }

  update(dt, speedPx = 58) {
    this.offsetPx += speedPx * dt;
  }

  draw(ctx, W, H) {
    // 1) 베이스 다크 배경
    ctx.fillStyle = '#060c16';
    ctx.fillRect(0, 0, W, H);

    // 2) 실제 지도 타일 렌더링 (북쪽 방향 스크롤)
    const tileSize = 256;
    const center = this.latLngToTileFloat(this.lat, this.lng, this.zoom);
    const worldCenterX = center.x * tileSize;
    const worldCenterY = center.y * tileSize - this.offsetPx;

    const minTx = Math.floor((worldCenterX - W * 0.5) / tileSize) - 1;
    const maxTx = Math.floor((worldCenterX + W * 0.5) / tileSize) + 1;
    const minTy = Math.floor((worldCenterY - H * 0.5) / tileSize) - 1;
    const maxTy = Math.floor((worldCenterY + H * 0.5) / tileSize) + 1;

    let anyTileLoaded = false;
    ctx.save();
    for (let tx = minTx; tx <= maxTx; tx++) {
      for (let ty = minTy; ty <= maxTy; ty++) {
        const entry = this.getTileImage(this.zoom, tx, ty, this.useSatellite);
        const dx = Math.floor(tx * tileSize - (worldCenterX - W * 0.5));
        const dy = Math.floor(ty * tileSize - (worldCenterY - H * 0.5));
        if (entry.loaded) {
          anyTileLoaded = true;
          ctx.drawImage(entry.img, dx, dy, tileSize + 1, tileSize + 1);
        }
      }
    }
    ctx.restore();

    // 3) 전술 다크 틴트 오버레이 (위성지도 위에서도 3D 기체와 탄막이 또렷하게 보이도록)
    ctx.fillStyle = this.useSatellite ? 'rgba(4, 10, 20, 0.42)' : 'rgba(4, 10, 20, 0.28)';
    ctx.fillRect(0, 0, W, H);

    // 4) 은은한 전술 레이더 격자 (타일 미로드 시에도 깔끔한 전술 배경 유지)
    const gridAlpha = anyTileLoaded ? 0.06 : 0.14;
    ctx.strokeStyle = `rgba(56, 232, 255, ${gridAlpha})`;
    ctx.lineWidth = 1;
    const gyOff = this.offsetPx % 48;
    for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = gyOff; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  }
}
