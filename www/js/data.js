// ============================================================================
// SKY AEGIS v0.4.0 — 천안 8대 거점 순회 · 5×3 무기 차별화 · 3단계 보스(부위파괴 모함 포함)
// ============================================================================

export const FIGHTERS = [
  {
    id: 1, key: 'fighter_01', cost: 0, fireStyle: 'straight',
    showroom: 'assets/hangar/fighter_01_aether_vanguard_showroom.jpg',
    sprites: {
      center: 'assets/sprites/player_fighter_01_center.png',
      left:   'assets/sprites/player_fighter_01_left.png',
      right:  'assets/sprites/player_fighter_01_right.png'
    },
    accent: '#38e8ff', glow: 'rgba(56,232,255,0.45)', bulletColor: '#56f0ff',
    stats: { fire: 74, speed: 84, radar: 72 },
    fireRate: 150, damage: 14, hp: 115, speedMult: 1.0, radarBonus: 1.0,
    ko: { tier: '1호기 · 기본 밸런스기', name: '에테르 뱅가드', weapon: '직선 집중 트윈 발칸', desc: '새틴 티타늄 장갑과 균형 잡힌 직선 집중 화력을 갖춘 차세대 요격기.' },
    en: { tier: 'UNIT 01 · BALANCED', name: 'Aether Vanguard', weapon: 'Focused Twin Vulcan', desc: 'Balanced interceptor with focused straight twin plasma cannons.' }
  },
  {
    id: 2, key: 'fighter_02', cost: 1200, fireStyle: 'pierce',
    showroom: 'assets/hangar/fighter_02_crimson_valkyrie_showroom.jpg',
    sprites: {
      center: 'assets/sprites/player_fighter_02_center.png',
      left:   'assets/sprites/player_fighter_02_left.png',
      right:  'assets/sprites/player_fighter_02_right.png'
    },
    accent: '#ff5268', glow: 'rgba(255,82,104,0.48)', bulletColor: '#ff7058',
    stats: { fire: 92, speed: 78, radar: 74 },
    fireRate: 180, damage: 24, hp: 135, speedMult: 0.94, radarBonus: 1.08,
    ko: { tier: '2호기 · 중급 화력기', name: '크림슨 발키리', weapon: '고위력 관통 레일건', desc: '전진익 쌍발 레일건으로 적 편대를 일직선으로 꿰뚫는 중화력 타격기.' },
    en: { tier: 'UNIT 02 · HEAVY STRIKE', name: 'Crimson Valkyrie', weapon: 'Armor-Piercing Railgun', desc: 'Forward-swept strike fighter firing piercing railgun slugs.' }
  },
  {
    id: 3, key: 'fighter_03', cost: 2400, fireStyle: 'spread',
    showroom: 'assets/hangar/fighter_03_glacier_seraphim_showroom.jpg',
    sprites: {
      center: 'assets/sprites/player_fighter_03_center.png',
      left:   'assets/sprites/player_fighter_03_left.png',
      right:  'assets/sprites/player_fighter_03_right.png'
    },
    accent: '#7cd4ff', glow: 'rgba(124,212,255,0.50)', bulletColor: '#9ce2ff',
    stats: { fire: 82, speed: 94, radar: 92 },
    fireRate: 142, damage: 15, hp: 125, speedMult: 1.12, radarBonus: 1.25,
    ko: { tier: '3호기 · 상급 빙결·정찰기', name: '글래시어 세라핌', weapon: '광역 부채꼴 확산탄', desc: '넓은 부채꼴 확산 사격으로 다수의 적기를 동시에 제압하는 정찰기.' },
    en: { tier: 'UNIT 03 · CRYO RECON', name: 'Glacier Seraphim', weapon: 'Wide Spread Fan', desc: 'High-mobility recon craft sweeping the sky with wide spread volleys.' }
  },
  {
    id: 4, key: 'fighter_04', cost: 4000, fireStyle: 'homing',
    showroom: 'assets/hangar/fighter_04_obsidian_phantom_showroom.jpg',
    sprites: {
      center: 'assets/sprites/player_fighter_04_center.png',
      left:   'assets/sprites/player_fighter_04_left.png',
      right:  'assets/sprites/player_fighter_04_right.png'
    },
    accent: '#b96cff', glow: 'rgba(185,108,255,0.52)', bulletColor: '#d088ff',
    stats: { fire: 95, speed: 96, radar: 90 },
    fireRate: 132, damage: 19, hp: 140, speedMult: 1.16, radarBonus: 1.32,
    ko: { tier: '4호기 · 최상급 스텔스기', name: '옵시디언 팬텀', weapon: '자동 추적 유도탄', desc: '기동 중에도 적과 보스 약점을 자동 추적하는 전익기 스텔스 요격기.' },
    en: { tier: 'UNIT 04 · APEX STEALTH', name: 'Obsidian Phantom', weapon: 'Auto-Homing Plasma', desc: 'Flying-wing stealth craft firing precision auto-homing bolts.' }
  },
  {
    id: 5, key: 'fighter_05', cost: 6500, fireStyle: 'orbital', unlocksSatellite: true,
    showroom: 'assets/hangar/fighter_05_solar_aegis_showroom.jpg',
    sprites: {
      center: 'assets/sprites/player_fighter_05_center.png',
      left:   'assets/sprites/player_fighter_05_left.png',
      right:  'assets/sprites/player_fighter_05_right.png'
    },
    accent: '#f5c869', glow: 'rgba(245,200,105,0.55)', bulletColor: '#ffe082',
    stats: { fire: 100, speed: 98, radar: 100 },
    fireRate: 118, damage: 23, hp: 160, speedMult: 1.20, radarBonus: 1.50,
    ko: { tier: '5호기 · 전설 플래그십', name: '솔라 아이기스', weapon: '궤도 광선 빔 + 측면포', desc: '중앙 초고속 궤도 빔과 측면 보조포를 동시에 투사하는 전설 플래그십.' },
    en: { tier: 'UNIT 05 · LEGENDARY', name: 'Solar Aegis', weapon: 'Orbital Beam + Wing Guns', desc: 'Legendary flagship unleashing a central orbital beam and twin flank cannons.' }
  }
];

export const ENEMIES = [
  { id: 1, sprite: 'assets/sprites/enemy_01.png', hp: 32,  speed: 2.8, size: 52, score: 120, fireInt: 1850, role: 'swarm',   ko: '블레이드 스웜',   en: 'Blade Swarm' },
  { id: 2, sprite: 'assets/sprites/enemy_02.png', hp: 46,  speed: 2.4, size: 58, score: 160, fireInt: 1500, role: 'fast',    ko: '스팅어 인터셉터', en: 'Stinger Interceptor' },
  { id: 3, sprite: 'assets/sprites/enemy_03.png', hp: 78,  speed: 1.5, size: 68, score: 220, fireInt: 1600, role: 'bomber',  ko: '벌칸 스트라이커', en: 'Vulcan Striker' },
  { id: 4, sprite: 'assets/sprites/enemy_04.png', hp: 118, speed: 1.25,size: 76, score: 310, fireInt: 1350, role: 'gunship', ko: '타이탄 건십',     en: 'Titan Gunship' },
  { id: 5, sprite: 'assets/sprites/enemy_05.png', hp: 72,  speed: 1.85,size: 66, score: 270, fireInt: 1950, role: 'jammer',  ko: '쉐도우 재머',     en: 'Shadow Jammer' },
  { id: 6, sprite: 'assets/sprites/enemy_06.png', hp: 102, speed: 1.35,size: 72, score: 300, fireInt: 1680, role: 'missile', ko: '헤비 배라지',     en: 'Heavy Barrage' },
  { id: 7, sprite: 'assets/sprites/enemy_07.png', hp: 66,  speed: 1.85,size: 66, score: 280, fireInt: 2050, role: 'sniper',  ko: '빔 레일건',       en: 'Beam Railgun' },
  { id: 8, sprite: 'assets/sprites/enemy_08.png', hp: 145, speed: 1.15,size: 78, score: 360, fireInt: 1620, role: 'shield',  ko: '이지스 디펜더',   en: 'Aegis Defender' },
  { id: 9, sprite: 'assets/sprites/enemy_09.png', hp: 85,  speed: 1.45,size: 74, score: 650, fireInt: 2600, role: 'supply',  ko: '골든 아크',       en: 'Golden Ark' },
  { id: 10,sprite: 'assets/sprites/enemy_10.png', hp: 185, speed: 1.5, size: 84, score: 560, fireInt: 1120, role: 'elite',   ko: '어비스 커맨더',   en: 'Abyss Commander' }
];

// 1단계: 작은 보스 (중반 등장 · 정예 고속 비행체 — 어비스 커맨더 계열)
export const MINI_BOSS_SPEC = {
  id: 'mini_abyss',
  sprite: 'assets/sprites/enemy_10.png',
  hp: 1350, size: 118, color: '#ff3b5c',
  ko: '정예 고속기 · 어비스 커맨더', en: 'Elite Interceptor · Abyss Commander'
};

// 2단계: 중간 보스 (후반 등장 · 부위 파괴 거대 적 모함)
// 좌·우 파란 방어막 생성기 -> 회전 포탑 2기 -> 중앙 오렌지 원자로 코어 순차 파괴!
export const MID_BOSS_SPEC = {
  id: 'mid_mothership',
  sprite: 'assets/sprites/boss_common_02.png',
  pillarSprite: 'assets/sprites/boss_common_01_pillar.png',
  hp: 2800, size: 182, color: '#ff9b30',
  ko: '거대 적 모함 · 발키리 아크 시타델', en: 'Giant Mothership · Valkyrie Citadel'
};

export const COMMON_BOSSES = [
  { id: 'common_01', sprite: 'assets/sprites/boss_common_01.png', pillarSprite: 'assets/sprites/boss_common_01_pillar.png', hp: 2200, size: 158, color: '#ff5244', ko: '오벨리스크 Mk-IV', en: 'Obelisk Mk-IV' },
  MID_BOSS_SPEC
];

// 천안 8대 거점 순차 돌파 (야우리 -> 신불당 -> 천호지 -> 천안역 -> 두정동 -> 성성호수공원 -> 천안삼거리공원 -> 독립기념관)
// 거점이 올라갈수록 적 편대 규모 · 체력 · 탄막 밀도 · 보스 공격력 계단식 강화 + 1회전 완료 후 LOOP 2+ 지속!
export const CHEONAN_SECTORS = [
  {
    id: 1, code: 'cheonan_yauri', lat: 36.8194, lng: 127.1565,
    bossSprite: 'assets/sprites/boss_region_01_cheonan.png',
    bossColor: '#28d8ff', auraColor: 'rgba(40, 216, 255, 0.55)',
    bossHp: 6200, rewardCredits: 900, enemyTarget: 180, tier: 1, isHQ: true,
    terrains: ['electric', 'water', 'forest'],
    ko: { city: '1. 야우리 (신부동)', landmark: '신부동 도심 상공', boss: '아크-네온 오벨리스크' },
    en: { city: '1. Yauri (Sinbu)', landmark: 'Sinbu Urban Core', boss: 'Arc-Neon Obelisk' }
  },
  {
    id: 2, code: 'cheonan_sinbuldang', lat: 36.8151, lng: 127.1138,
    bossSprite: 'assets/sprites/boss_region_05_suwon.png',
    bossColor: '#ffa940', auraColor: 'rgba(255, 169, 64, 0.55)',
    bossHp: 7100, rewardCredits: 1050, enemyTarget: 200, tier: 2, isHQ: false,
    terrains: ['electric', 'forest', 'water'],
    ko: { city: '2. 신불당 (천안시청)', landmark: '천안시청 행정타운 상공', boss: '시타델 크라운 포트리스' },
    en: { city: '2. Sinbuldang (City Hall)', landmark: 'Cheonan Civic Center', boss: 'Citadel Crown Fortress' }
  },
  {
    id: 3, code: 'cheonan_cheonhoji', lat: 36.8355, lng: 127.1710,
    bossSprite: 'assets/sprites/boss_region_07_gangwon.png',
    bossColor: '#66f0ff', auraColor: 'rgba(102, 240, 255, 0.58)',
    bossHp: 8000, rewardCredits: 1200, enemyTarget: 215, tier: 3, isHQ: false,
    terrains: ['water', 'forest', 'electric'],
    ko: { city: '3. 천호지 (단대호수)', landmark: '단대호수 수변 상공', boss: '크라이오 리바이어던' },
    en: { city: '3. Cheonhoji Lake', landmark: 'Lakeside Reservoir', boss: 'Cryo Leviathan' }
  },
  {
    id: 4, code: 'cheonan_station', lat: 36.8100, lng: 127.1465,
    bossSprite: 'assets/sprites/boss_region_04_incheon.png',
    bossColor: '#ff6e4a', auraColor: 'rgba(255, 110, 74, 0.55)',
    bossHp: 8900, rewardCredits: 1350, enemyTarget: 230, tier: 4, isHQ: false,
    terrains: ['electric', 'water', 'forest'],
    ko: { city: '4. 천안역 (원도심)', landmark: '천안역 철도 관문 상공', boss: '아이언 레일 타이탄' },
    en: { city: '4. Cheonan Station', landmark: 'Central Rail Hub', boss: 'Iron Rail Titan' }
  },
  {
    id: 5, code: 'cheonan_dujeong', lat: 36.8332, lng: 127.1490,
    bossSprite: 'assets/sprites/boss_region_06_daejeon.png',
    bossColor: '#b96cff', auraColor: 'rgba(185, 108, 255, 0.58)',
    bossHp: 9800, rewardCredits: 1500, enemyTarget: 250, tier: 5, isHQ: false,
    terrains: ['electric', 'forest', 'water'],
    ko: { city: '5. 두정동 (북부권)', landmark: '두정 도심 산업단지 상공', boss: '퀀텀 코어 베히모스' },
    en: { city: '5. Dujeong-dong', landmark: 'Northern Tech District', boss: 'Quantum Core Behemoth' }
  },
  {
    id: 6, code: 'cheonan_seongseong', lat: 36.8480, lng: 127.1270,
    bossSprite: 'assets/sprites/boss_region_09_gwangju.png',
    bossColor: '#56ffd6', auraColor: 'rgba(86, 255, 214, 0.58)',
    bossHp: 10800, rewardCredits: 1700, enemyTarget: 265, tier: 6, isHQ: false,
    terrains: ['water', 'electric', 'forest'],
    ko: { city: '6. 성성호수공원', landmark: '성성 수변 생태공원 상공', boss: '오로라 프리즘 캐리어' },
    en: { city: '6. Seongseong Lake Park', landmark: 'Eco-Lake Airspace', boss: 'Aurora Prism Carrier' }
  },
  {
    id: 7, code: 'cheonan_samgeori', lat: 36.7830, lng: 127.1690,
    bossSprite: 'assets/sprites/boss_region_08_jeonju.png',
    bossColor: '#ffbf40', auraColor: 'rgba(255, 191, 64, 0.58)',
    bossHp: 11800, rewardCredits: 1950, enemyTarget: 285, tier: 7, isHQ: false,
    terrains: ['forest', 'electric', 'water'],
    ko: { city: '7. 천안삼거리공원', landmark: '삼거리 녹지 관문 상공', boss: '에테르 피닉스 아크' },
    en: { city: '7. Samgeori Park', landmark: 'Southern Green Gate', boss: 'Aether Phoenix Ark' }
  },
  {
    id: 8, code: 'cheonan_independence', lat: 36.7835, lng: 127.2230,
    bossSprite: 'assets/sprites/boss_region_03_seoul.png',
    bossColor: '#ffd24c', auraColor: 'rgba(255, 210, 76, 0.65)',
    bossHp: 13200, rewardCredits: 2400, enemyTarget: 310, tier: 8, isHQ: false,
    terrains: ['forest', 'water', 'electric'],
    ko: { city: '8. 독립기념관 상공', landmark: '목천 흑성산 최종 결전', boss: '오메가 디멘션 스파이어' },
    en: { city: '8. Independence Hall', landmark: 'Mokcheon Final Summit', boss: 'Omega Dimension Spire' }
  }
];

export const REGIONS_13 = CHEONAN_SECTORS;
