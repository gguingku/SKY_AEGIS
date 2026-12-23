// ============================================================================
// SKY AEGIS v0.3 — 정밀 휴전선(MDL) 보안 구역 영구 차단 & 동적 난이도 계산기
// - 춘천(37.88°) · 속초(38.20°) 등 대한민국 강원도 정상 개방!
// - 실제 군사분계선(MDL) 이북 북한 전 지역 & 국내 군사·보안 시설 영구 차단
// - 어느 도시를 본부로 선택하든 내 본부가 1단계(입문) -> 멀어질수록 13단계로 동적 스케일링
// ============================================================================

import { REGIONS_13 } from './data.js';

// 실제 휴전선(MDL) 경도별 위도 근사선 (이 선 이북은 북한 영구 차단, 이남은 대한민국 정상 개방)
const MDL_LINE = [
  { lng: 124.5, lat: 37.75 },
  { lng: 126.5, lat: 37.82 },
  { lng: 126.8, lat: 37.96 }, // 파주 판문점 이북
  { lng: 127.2, lat: 38.24 }, // 철원·연천 이북 (춘천 37.88° 정상 개방!)
  { lng: 127.8, lat: 38.30 }, // 화천·양구 이북
  { lng: 128.4, lat: 38.60 }, // 고성 DMZ 이북 (속초 38.20° 정상 개방!)
  { lng: 131.0, lat: 38.65 }
];

// 국내 비공개·군사/보안 시설 영구 제외 좌표 및 보호 반경(km)
const RESTRICTED_FACILITIES = [
  { name: 'Security_Core_01', lat: 37.5326, lng: 126.9800, radiusKm: 3.5 },
  { name: 'Airbase_Zone_01',  lat: 37.0905, lng: 127.0296, radiusKm: 5.5 },
  { name: 'Airbase_Zone_02',  lat: 36.9600, lng: 127.0300, radiusKm: 5.5 },
  { name: 'Airbase_Zone_03',  lat: 37.2390, lng: 127.0070, radiusKm: 5.0 },
  { name: 'Airbase_Zone_04',  lat: 35.9038, lng: 126.6158, radiusKm: 5.5 },
  { name: 'Airbase_Zone_05',  lat: 36.7166, lng: 127.4990, radiusKm: 4.0 },
  { name: 'Airbase_Zone_06',  lat: 35.8941, lng: 128.6589, radiusKm: 4.5 },
  { name: 'Airbase_Zone_07',  lat: 37.7535, lng: 128.9439, radiusKm: 4.5 },
  { name: 'Naval_Zone_01',    lat: 35.1400, lng: 128.6600, radiusKm: 5.0 }
];

export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = d => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getMdlLatAtLng(lng) {
  if (lng <= MDL_LINE[0].lng) return MDL_LINE[0].lat;
  for (let i = 0; i < MDL_LINE.length - 1; i++) {
    const a = MDL_LINE[i], b = MDL_LINE[i + 1];
    if (lng >= a.lng && lng <= b.lng) {
      const t = (lng - a.lng) / (b.lng - a.lng);
      return a.lat + (b.lat - a.lat) * t;
    }
  }
  return MDL_LINE[MDL_LINE.length - 1].lat;
}

export function isRestrictedLocation(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
    return { restricted: true, reason: 'invalid' };
  }
  // 1) 정밀 휴전선(MDL) 이북 북한 전 지역 영구 차단
  if (lat >= getMdlLatAtLng(lng)) {
    return { restricted: true, reason: 'north_korea_blocked' };
  }
  // 2) 국내 비공개·군사/보안 시설 반경 영구 차단
  for (const z of RESTRICTED_FACILITIES) {
    if (haversineKm(lat, lng, z.lat, z.lng) <= z.radiusKm) {
      return { restricted: true, reason: 'security_facility_blocked' };
    }
  }
  return { restricted: false, reason: 'safe' };
}

export function resolveSafeRegion(lat, lng) {
  if (lat == null || lng == null) {
    return { region: REGIONS_13[0], redirected: true, reason: 'permission_denied', distKm: 0 };
  }
  const check = isRestrictedLocation(lat, lng);
  let nearest = REGIONS_13[0];
  let bestDist = Infinity;
  for (const r of REGIONS_13) {
    const d = haversineKm(lat, lng, r.lat, r.lng);
    if (d < bestDist) { bestDist = d; nearest = r; }
  }
  if (check.restricted) {
    return { region: nearest, redirected: true, reason: check.reason, distKm: Math.round(bestDist) };
  }
  return {
    region: nearest,
    redirected: bestDist > 40,
    reason: bestDist > 40 ? 'nearest_safe_hub' : 'direct_match',
    distKm: Math.round(bestDist)
  };
}

/**
 * 동적 난이도 계산:
 * 플레이어의 본부 거점(hqRegionId)이 무조건 1단계(입문)가 되고,
 * 거리가 멀어질수록 2단계 -> 13단계로 공정하게 강해지는 전국 정복 순서를 반환합니다.
 */
export function computeDynamicRegions(hqRegionId = 1) {
  const hq = REGIONS_13.find(r => r.id === hqRegionId) || REGIONS_13[0];
  const withDist = REGIONS_13.map(r => ({
    ...r,
    distFromHqKm: Math.round(haversineKm(hq.lat, hq.lng, r.lat, r.lng))
  }));
  withDist.sort((a, b) => a.distFromHqKm - b.distFromHqKm);
  return withDist.map((r, idx) => {
    const tier = idx + 1; // 1 ~ 13단계
    const hpScale = 1 + (tier - 1) * 0.14;
    return {
      ...r,
      tier,
      isHQ: r.id === hq.id,
      enemyTarget: Math.round(160 + (tier - 1) * 10), // 160~280기 (5개 세부 구역 돌파 후 보스!)
      bossHp: Math.round(1600 * hpScale),
      rewardCredits: Math.round(600 + tier * 140)
    };
  });
}
