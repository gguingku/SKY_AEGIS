// ============================================================================
// SKY AEGIS v0.3.1 — 영구 저장소 (일일 무료 보급 3회 제한 · 성장 · 설정)
// ============================================================================

const STORAGE_KEY = 'sky_aegis_save_v031';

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
    loopCount: 1,              // 8대 거점 1회전 완료 후 상위 난이도 루프 지속!
    selectedShipId: 1,
    unlockedShips: [1],
    clearedRegions: [],
    upgrades: { weapon: 1, shield: 1, radar: 1 },
    satelliteMapOn: false,
    soundOn: true,
    dailySupplyDate: getTodayKey(),
    dailySupplyCount: 0,       // 하루 최대 3회 제한
    highScore: 0
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const def = getDefaultSave();
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    const merged = {
      ...def,
      ...parsed,
      upgrades: { ...def.upgrades, ...(parsed.upgrades || {}) }
    };
    // 날짜가 바뀌면 일일 보급 횟수 자동 초기화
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
