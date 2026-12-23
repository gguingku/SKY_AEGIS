// ============================================================================
// SKY AEGIS — 영구 저장소 (localStorage) · 성장/해금/설정/언어 자동 감지
// ============================================================================

const STORAGE_KEY = 'sky_aegis_save_v03';

function detectDeviceLang() {
  const nav = (navigator.language || 'ko').toLowerCase();
  return nav.startsWith('ko') ? 'ko' : 'en';
}

export function getDefaultSave() {
  return {
    lang: detectDeviceLang(),
    credits: 1500,
    hqRegionId: 1,            // 기본 본부: 천안 (어느 도시를 선택하든 내 첫 본부가 1단계 입문!)
    selectedRegionId: 1,
    selectedShipId: 1,
    unlockedShips: [1],       // 1호기 기본 해금, 2~5호기 크레딧 해금
    clearedRegions: [],
    upgrades: { weapon: 1, shield: 1, radar: 1 },
    satelliteMapOn: false,    // 실사 위성지도 토글 (5호기 해금 또는 위성 해금 시 활성화)
    soundOn: true,
    adFreePurchased: false,
    highScore: 0
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultSave();
    const parsed = JSON.parse(raw);
    return {
      ...getDefaultSave(),
      ...parsed,
      upgrades: { ...getDefaultSave().upgrades, ...(parsed.upgrades || {}) }
    };
  } catch {
    return getDefaultSave();
  }
}

export function writeSave(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 저장 공간 부족 시 무시
  }
}
