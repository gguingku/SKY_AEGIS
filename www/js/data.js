// ============================================================================
// SKY AEGIS v0.3.1 — 천안 한정 마스터 데이터 (기체 5종 발사형태 × 지형 3종 = 15종 조합)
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
    fireRate: 155, damage: 13, hp: 110, speedMult: 1.0, radarBonus: 1.0,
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
    fireRate: 185, damage: 22, hp: 130, speedMult: 0.94, radarBonus: 1.08,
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
    fireRate: 145, damage: 14, hp: 120, speedMult: 1.12, radarBonus: 1.25,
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
    fireRate: 135, damage: 18, hp: 135, speedMult: 1.16, radarBonus: 1.32,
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
    fireRate: 120, damage: 22, hp: 155, speedMult: 1.20, radarBonus: 1.50,
    ko: { tier: '5호기 · 전설 플래그십', name: '솔라 아이기스', weapon: '궤도 광선 빔 + 측면포', desc: '중앙 초고속 궤도 빔과 측면 보조포를 동시에 투사하는 전설 플래그십.' },
    en: { tier: 'UNIT 05 · LEGENDARY', name: 'Solar Aegis', weapon: 'Orbital Beam + Wing Guns', desc: 'Legendary flagship unleashing a central orbital beam and twin flank cannons.' }
  }
];

export const ENEMIES = [
  { id: 1, sprite: 'assets/sprites/enemy_01.png', hp: 28,  speed: 2.9, size: 50, score: 110, fireInt: 1850, role: 'swarm',   ko: '블레이드 스웜',   en: 'Blade Swarm' },
  { id: 2, sprite: 'assets/sprites/enemy_02.png', hp: 40,  speed: 2.5, size: 56, score: 150, fireInt: 1500, role: 'fast',    ko: '스팅어 인터셉터', en: 'Stinger Interceptor' },
  { id: 3, sprite: 'assets/sprites/enemy_03.png', hp: 70,  speed: 1.5, size: 66, score: 210, fireInt: 1600, role: 'bomber',  ko: '벌칸 스트라이커', en: 'Vulcan Striker' },
  { id: 4, sprite: 'assets/sprites/enemy_04.png', hp: 108, speed: 1.25,size: 74, score: 300, fireInt: 1350, role: 'gunship', ko: '타이탄 건십',     en: 'Titan Gunship' },
  { id: 5, sprite: 'assets/sprites/enemy_05.png', hp: 66,  speed: 1.85,size: 64, score: 260, fireInt: 2000, role: 'jammer',  ko: '쉐도우 재머',     en: 'Shadow Jammer' },
  { id: 6, sprite: 'assets/sprites/enemy_06.png', hp: 92,  speed: 1.35,size: 70, score: 290, fireInt: 1700, role: 'missile', ko: '헤비 배라지',     en: 'Heavy Barrage' },
  { id: 7, sprite: 'assets/sprites/enemy_07.png', hp: 58,  speed: 1.9, size: 64, score: 260, fireInt: 2100, role: 'sniper',  ko: '빔 레일건',       en: 'Beam Railgun' },
  { id: 8, sprite: 'assets/sprites/enemy_08.png', hp: 130, speed: 1.15,size: 76, score: 340, fireInt: 1650, role: 'shield',  ko: '이지스 디펜더',   en: 'Aegis Defender' },
  { id: 9, sprite: 'assets/sprites/enemy_09.png', hp: 78,  speed: 1.45,size: 72, score: 600, fireInt: 2800, role: 'supply',  ko: '골든 아크',       en: 'Golden Ark' },
  { id: 10,sprite: 'assets/sprites/enemy_10.png', hp: 165, speed: 1.5, size: 82, score: 520, fireInt: 1150, role: 'elite',   ko: '어비스 커맨더',   en: 'Abyss Commander' }
];

// 천안 3단계 보스 체계용 소형(고속 비행체) & 중형(중장갑 비행체) 보스
export const MINI_BOSS_SPEC = {
  id: 'mini_abyss',
  sprite: 'assets/sprites/enemy_10.png',
  hp: 950, size: 114, color: '#ff3b5c',
  ko: '고속 정예기 · 어비스 커맨더', en: 'High-Speed Elite · Abyss Commander'
};

export const MID_BOSS_SPEC = {
  id: 'mid_valkyrie',
  sprite: 'assets/sprites/boss_common_02.png',
  pillarSprite: 'assets/sprites/boss_common_01_pillar.png',
  hp: 2100, size: 162, color: '#ff9b30',
  ko: '중장갑 전함 · 발키리 아크 시타델', en: 'Heavy Dreadnought · Valkyrie Citadel'
};

export const COMMON_BOSSES = [
  { id: 'common_01', sprite: 'assets/sprites/boss_common_01.png', pillarSprite: 'assets/sprites/boss_common_01_pillar.png', hp: 1800, size: 152, color: '#ff5244', ko: '오벨리스크 Mk-IV', en: 'Obelisk Mk-IV' },
  MID_BOSS_SPEC
];

// 천안 3대 랜드마크 마스터 섹터 (v0.3.1 집중 완성!)
export const CHEONAN_SECTORS = [
  {
    id: 1, code: 'cheonan_yauri', lat: 36.8194, lng: 127.1565,
    bossSprite: 'assets/sprites/boss_region_01_cheonan.png',
    bossColor: '#28d8ff', auraColor: 'rgba(40, 216, 255, 0.55)',
    bossHp: 5600, rewardCredits: 900, enemyTarget: 160, tier: 1, isHQ: true,
    ko: { city: '천안 · 야우리', landmark: '도심 핵심 상공', boss: '아크-네온 오벨리스크' },
    en: { city: 'Cheonan · Yauri', landmark: 'Urban Core Airspace', boss: 'Arc-Neon Obelisk' }
  },
  {
    id: 2, code: 'cheonan_cheonhoji', lat: 36.8355, lng: 127.1710,
    bossSprite: 'assets/sprites/boss_region_07_gangwon.png',
    bossColor: '#66f0ff', auraColor: 'rgba(102, 240, 255, 0.55)',
    bossHp: 6400, rewardCredits: 1100, enemyTarget: 185, tier: 2, isHQ: false,
    ko: { city: '천안 · 천호지', landmark: '수변 호수 상공', boss: '크라이오 리바이어던 타워' },
    en: { city: 'Cheonan · Cheonhoji', landmark: 'Lakeside Airspace', boss: 'Cryo Leviathan Tower' }
  },
  {
    id: 3, code: 'cheonan_independence', lat: 36.7835, lng: 127.2230,
    bossSprite: 'assets/sprites/boss_region_03_seoul.png',
    bossColor: '#ffd24c', auraColor: 'rgba(255, 210, 76, 0.58)',
    bossHp: 7400, rewardCredits: 1400, enemyTarget: 210, tier: 3, isHQ: false,
    ko: { city: '천안 · 독립기념관', landmark: '목천 녹지 상공', boss: '오메가 디멘션 스파이어' },
    en: { city: 'Cheonan · Independence Hall', landmark: 'Forest Memorial Sector', boss: 'Omega Dimension Spire' }
  }
];

// 전국 13대 거점 참조 (보안 라우팅용)
export const REGIONS_13 = CHEONAN_SECTORS;
