// ============================================================================
// SKY AEGIS — 보안 구역 영구 차단 & 안전 거점 자동 라우팅 시스템
// - 북한 전 지역 (휴전선 이북) 영구 차단
// - 국내 비공개·군사/보안 시설 반경 영구 차단
// - 위치 권한 거부 또는 미공개 중소도시 접속 시 가장 가까운 안전한 13대 거점으로 자동 안내
// ============================================================================

import { REGIONS_13 } from './data.js';

// 휴전선 이북 영구 차단 경계선 (북위 37.85도 이상 전면 차단)
const NORTH_KOREA_LAT_LIMIT = 37.85;

// 국내 비공개·군사/보안 시설 영구 제외 좌표 및 보호 반경(km)
const RESTRICTED_ZONES = [
  { name: 'DMZ_Border_West',  lat: 37.90, lng: 126.70, radiusKm: 25 },
  { name: 'DMZ_Border_East',  lat: 38.20, lng: 128.30, radiusKm: 35 },
  { name: 'Security_Core_01', lat: 37.5326, lng: 126.9800, radiusKm: 4.5 }, // 중앙 보안 구역
  { name: 'Airbase_Zone_01',  lat: 37.0905, lng: 127.0296, radiusKm: 6.0 },
  { name: 'Airbase_Zone_02',  lat: 36.9600, lng: 127.0300, radiusKm: 6.0 },
  { name: 'Airbase_Zone_03',  lat: 37.2390, lng: 127.0070, radiusKm: 5.5 },
  { name: 'Airbase_Zone_04',  lat: 35.9038, lng: 126.6158, radiusKm: 6.0 },
  { name: 'Airbase_Zone_05',  lat: 36.7166, lng: 127.4990, radiusKm: 4.5 },
  { name: 'Airbase_Zone_06',  lat: 35.8941, lng: 128.6589, radiusKm: 5.0 },
  { name: 'Airbase_Zone_07',  lat: 37.7535, lng: 128.9439, radiusKm: 5.0 },
  { name: 'Naval_Zone_01',    lat: 35.1400, lng: 128.6600, radiusKm: 5.5 }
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

export function isRestrictedLocation(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
    return { restricted: true, reason: 'invalid' };
  }
  // 1) 북한 전 지역 (휴전선 이북) 영구 차단
  if (lat >= NORTH_KOREA_LAT_LIMIT) {
    return { restricted: true, reason: 'north_korea_blocked' };
  }
  // 2) 국내 비공개·군사/보안 시설 반경 영구 차단
  for (const z of RESTRICTED_ZONES) {
    if (haversineKm(lat, lng, z.lat, z.lng) <= z.radiusKm) {
      return { restricted: true, reason: 'security_facility_blocked' };
    }
  }
  return { restricted: false, reason: 'safe' };
}

/**
 * 사용자 좌표를 검증하고, 차단 구역·미공개 중소도시·권한 거부 시
 * 가장 가까운 안전한 13대 거점(기본 천안 본부)으로 자동 안내합니다.
 */
export function resolveSafeRegion(lat, lng) {
  if (lat == null || lng == null) {
    return {
      region: REGIONS_13[0], // 천안 본부
      redirected: true,
      reason: 'permission_denied'
    };
  }
  const check = isRestrictedLocation(lat, lng);
  let nearest = REGIONS_13[0];
  let bestDist = Infinity;
  for (const r of REGIONS_13) {
    const d = haversineKm(lat, lng, r.lat, r.lng);
    if (d < bestDist) {
      bestDist = d;
      nearest = r;
    }
  }
  if (check.restricted) {
    return { region: nearest, redirected: true, reason: check.reason, distKm: Math.round(bestDist) };
  }
  // 13대 거점 반경 35km 이내면 해당 거점, 그 외 중소도시면 가장 가까운 안전 거점으로 자동 안내
  return {
    region: nearest,
    redirected: bestDist > 35,
    reason: bestDist > 35 ? 'nearest_safe_hub' : 'direct_match',
    distKm: Math.round(bestDist)
  };
}
