// ============================================================================
// SKY AEGIS v0.5.0 — 영구 저장소 (위성 레이더 모듈 해금 · 천안 8대 거점 루프 · 일일 보급 3회)
// ============================================================================

const STORAGE_KEY = 'sky_aegis_save_v050';
const PREV_STORAGE_KEY = 'sky_aegis_save_v031';

function detectDeviceLang() {
  const nav = (navigator.language || 'ko').toLowerCase();
  return nav.startsWith('ko') ? 'ko' : 'en';
}

export function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getDefaultSave() {
  return {
    lang: detectDeviceLang(),
    credits: 1500,
    hqRegionId: 1,
    selectedRegionId: 1,       // 천안 8대 거점 순회 시작: 1(야우리)
    loopCount: 1,
    selectedShipId: 1,
    unlockedShips: [1],
    clearedRegions: [],
    upgrades: { weapon: 1, shield: 1, radar: 1 },
    satelliteRadarOwned: false, // ★ 상위 4·5호기용 위성 레이더 모듈 (구매 시 저고도 실사 지도 해금!)
    satelliteMapOn: false,
    soundOn: true,
    dailySupplyDate: getTodayKey(),
    dailySupplyCount: 0,
    highScore: 0
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(PREV_STORAGE_KEY);
    const def = getDefaultSave();
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    const merged = {
      ...def,
      ...parsed,
      upgrades: { ...def.upgrades, ...(parsed.upgrades || {}) }
    };
    if (merged.dailySupplyDate !== getTodayKey()) {
      merged.dailySupplyDate = getTodayKey();
      merged.dailySupplyCount = 0;
    }
    return merged;
  } catch {
    return getDefaultSave();
  }
}

export function writeSave(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}
