// ============================================================================
// SKY AEGIS v0.3 — 마스터 게임 데이터 (기체 해금 비용 · 고유 무기 · 적 10종 · 전국 13대 거점)
// ============================================================================

export const FIGHTERS = [
  {
    id: 1, key: 'fighter_01', cost: 0,
    showroom: 'assets/hangar/fighter_01_aether_vanguard_showroom.jpg',
    sprites: {
      center: 'assets/sprites/player_fighter_01_center.png',
      left:   'assets/sprites/player_fighter_01_left.png',
      right:  'assets/sprites/player_fighter_01_right.png'
    },
    accent: '#38e8ff', glow: 'rgba(56,232,255,0.45)', bulletColor: '#56f0ff',
    stats: { fire: 72, speed: 84, radar: 70 },
    fireRate: 155, damage: 13, hp: 100, speedMult: 1.0, radarBonus: 1.0,
    signature: 'balanced',
    ko: { tier: '1호기 · 기본 밸런스기', name: '에테르 뱅가드', weapon: '고속 플라즈마 연사', desc: '새틴 티타늄 장갑과 아이스 시안 에너지 라인을 갖춘 차세대 다목적 요격기.' },
    en: { tier: 'UNIT 01 · BALANCED', name: 'Aether Vanguard', weapon: 'Rapid Plasma', desc: 'Next-gen multi-role interceptor with satin titanium armor and ice-cyan intakes.' }
  },
  {
    id: 2, key: 'fighter_02', cost: 1200,
    showroom: 'assets/hangar/fighter_02_crimson_valkyrie_showroom.jpg',
    sprites: {
      center: 'assets/sprites/player_fighter_02_center.png',
      left:   'assets/sprites/player_fighter_02_left.png',
      right:  'assets/sprites/player_fighter_02_right.png'
    },
    accent: '#ff5268', glow: 'rgba(255,82,104,0.48)', bulletColor: '#ff7058',
    stats: { fire: 92, speed: 78, radar: 74 },
    fireRate: 175, damage: 21, hp: 120, speedMult: 0.94, radarBonus: 1.08,
    signature: 'pierce',
    ko: { tier: '2호기 · 중급 화력기', name: '크림슨 발키리', weapon: '관통 레일건', desc: '버건디 아노다이징 장갑과 공격적 전진익·관통 레일건을 탑재한 고화력 타격기.' },
    en: { tier: 'UNIT 02 · HEAVY STRIKE', name: 'Crimson Valkyrie', weapon: 'Piercing Railgun', desc: 'Forward-swept strike fighter with armor-piercing dual railguns.' }
  },
  {
    id: 3, key: 'fighter_03', cost: 2400,
    showroom: 'assets/hangar/fighter_03_glacier_seraphim_showroom.jpg',
    sprites: {
      center: 'assets/sprites/player_fighter_03_center.png',
      left:   'assets/sprites/player_fighter_03_left.png',
      right:  'assets/sprites/player_fighter_03_right.png'
    },
    accent: '#7cd4ff', glow: 'rgba(124,212,255,0.50)', bulletColor: '#9ce2ff',
    stats: { fire: 80, speed: 94, radar: 92 },
    fireRate: 135, damage: 15, hp: 110, speedMult: 1.12, radarBonus: 1.25,
    signature: 'cryo',
    ko: { tier: '3호기 · 상급 빙결·정찰기', name: '글래시어 세라핌', weapon: '빙결 둔화 탄막', desc: '펄 화이트 세라믹 복합 동체와 적을 얼려 느리게 만드는 빙결 정찰기.' },
    en: { tier: 'UNIT 03 · CRYO RECON', name: 'Glacier Seraphim', weapon: 'Cryo Slow Beam', desc: 'Stratospheric recon interceptor firing cryo bolts that chill and slow hostiles.' }
  },
  {
    id: 4, key: 'fighter_04', cost: 4000,
    showroom: 'assets/hangar/fighter_04_obsidian_phantom_showroom.jpg',
    sprites: {
      center: 'assets/sprites/player_fighter_04_center.png',
      left:   'assets/sprites/player_fighter_04_left.png',
      right:  'assets/sprites/player_fighter_04_right.png'
    },
    accent: '#b96cff', glow: 'rgba(185,108,255,0.52)', bulletColor: '#d088ff',
    stats: { fire: 95, speed: 96, radar: 90 },
    fireRate: 125, damage: 19, hp: 125, speedMult: 1.16, radarBonus: 1.32,
    signature: 'chain',
    ko: { tier: '4호기 · 최상급 스텔스기', name: '옵시디언 팬텀', weapon: '연쇄 번개 유도탄', desc: '블랙 카본 무미익 전익기 동체와 주변 적을 감전시키는 바이올렛 플라즈마기.' },
    en: { tier: 'UNIT 04 · APEX STEALTH', name: 'Obsidian Phantom', weapon: 'Chain Lightning', desc: 'Flying-wing stealth craft unleashing arcing violet plasma chains.' }
  },
  {
    id: 5, key: 'fighter_05', cost: 6500, unlocksSatellite: true,
    showroom: 'assets/hangar/fighter_05_solar_aegis_showroom.jpg',
    sprites: {
      center: 'assets/sprites/player_fighter_05_center.png',
      left:   'assets/sprites/player_fighter_05_left.png',
      right:  'assets/sprites/player_fighter_05_right.png'
    },
    accent: '#f5c869', glow: 'rgba(245,200,105,0.55)', bulletColor: '#ffe082',
    stats: { fire: 100, speed: 98, radar: 100 },
    fireRate: 112, damage: 23, hp: 150, speedMult: 1.20, radarBonus: 1.50,
    signature: 'solar',
    ko: { tier: '5호기 · 전설 플래그십', name: '솔라 아이기스', weapon: '궤도 광선 + 유도 미사일', desc: '딥 네이비 & 로열 골드 플래그십. 해금 시 실사 위성지도 레이더 활성화.' },
    en: { tier: 'UNIT 05 · LEGENDARY', name: 'Solar Aegis', weapon: 'Orbital Beam + Homing', desc: 'Legendary orbital flagship unlocking real-world satellite imagery radar.' }
  }
];

export const ENEMIES = [
  { id: 1, sprite: 'assets/sprites/enemy_01.png', hp: 22,  speed: 2.9, size: 50, score: 110, fireInt: 2100, role: 'swarm',   ko: '블레이드 스웜',   en: 'Blade Swarm' },
  { id: 2, sprite: 'assets/sprites/enemy_02.png', hp: 32,  speed: 2.5, size: 56, score: 150, fireInt: 1650, role: 'fast',    ko: '스팅어 인터셉터', en: 'Stinger Interceptor' },
  { id: 3, sprite: 'assets/sprites/enemy_03.png', hp: 56,  speed: 1.5, size: 66, score: 210, fireInt: 1750, role: 'bomber',  ko: '벌칸 스트라이커', en: 'Vulcan Striker' },
  { id: 4, sprite: 'assets/sprites/enemy_04.png', hp: 88,  speed: 1.25,size: 74, score: 300, fireInt: 1450, role: 'gunship', ko: '타이탄 건십',     en: 'Titan Gunship' },
  { id: 5, sprite: 'assets/sprites/enemy_05.png', hp: 54,  speed: 1.85,size: 64, score: 260, fireInt: 2200, role: 'jammer',  ko: '쉐도우 재머',     en: 'Shadow Jammer' },
  { id: 6, sprite: 'assets/sprites/enemy_06.png', hp: 76,  speed: 1.35,size: 70, score: 290, fireInt: 1850, role: 'missile', ko: '헤비 배라지',     en: 'Heavy Barrage' },
  { id: 7, sprite: 'assets/sprites/enemy_07.png', hp: 46,  speed: 1.9, size: 64, score: 260, fireInt: 2400, role: 'sniper',  ko: '빔 레일건',       en: 'Beam Railgun' },
  { id: 8, sprite: 'assets/sprites/enemy_08.png', hp: 105, speed: 1.15,size: 76, score: 340, fireInt: 1800, role: 'shield',  ko: '이지스 디펜더',   en: 'Aegis Defender' },
  { id: 9, sprite: 'assets/sprites/enemy_09.png', hp: 62,  speed: 1.45,size: 72, score: 600, fireInt: 3000, role: 'supply',  ko: '골든 아크',       en: 'Golden Ark' },
  { id: 10,sprite: 'assets/sprites/enemy_10.png', hp: 135, speed: 1.4, size: 82, score: 520, fireInt: 1250, role: 'elite',   ko: '어비스 커맨더',   en: 'Abyss Commander' }
];

export const COMMON_BOSSES = [
  { id: 'common_01', sprite: 'assets/sprites/boss_common_01.png', pillarSprite: 'assets/sprites/boss_common_01_pillar.png', hp: 780, size: 152, color: '#ff5244', ko: '오벨리스크 Mk-IV', en: 'Obelisk Mk-IV' },
  { id: 'common_02', sprite: 'assets/sprites/boss_common_02.png', pillarSprite: 'assets/sprites/boss_common_01_pillar.png', hp: 900, size: 160, color: '#ff9b30', ko: '발키리 아크 시타델', en: 'Valkyrie Arc Citadel' }
];

// 전국 13대 거점 (실제 위경도 · 지형 편성 · 고유 보스 패턴 스타일)
export const REGIONS_13 = [
  { id: 1,  code: 'cheonan',   lat: 36.8151, lng: 127.1139, bossSprite: 'assets/sprites/boss_region_01_cheonan.png',   bossColor: '#28d8ff', pattern: 'neon_ring',   terrains: ['electric','forest','water'], ko: { city: '천안 (본부)', landmark: '야우리 · 독립기념관', boss: '아크-네온 오벨리스크' }, en: { city: 'Cheonan (HQ)', landmark: 'Independence Hall', boss: 'Arc-Neon Obelisk' } },
  { id: 2,  code: 'cheongju',  lat: 36.6424, lng: 127.4890, bossSprite: 'assets/sprites/boss_region_02_cheongju.png',  bossColor: '#ff9824', pattern: 'fusion_orb',  terrains: ['water','electric','forest'], ko: { city: '청주', landmark: '청남대 · 오창호수공원', boss: '오창 메가-에너지 코어' }, en: { city: 'Cheongju', landmark: 'Ochang Lake Park', boss: 'Ochang Mega-Energy Core' } },
  { id: 3,  code: 'seoul',     lat: 37.5130, lng: 127.1025, bossSprite: 'assets/sprites/boss_region_03_seoul.png',     bossColor: '#38e8ff', pattern: 'spire_laser', terrains: ['electric','water','electric'], ko: { city: '서울 (확장)', landmark: '롯데월드타워 · 남산타워', boss: '천공 제니스 스파이어' }, en: { city: 'Seoul', landmark: 'Lotte World · Namsan', boss: 'Sky Zenith Spire' } },
  { id: 4,  code: 'incheon',   lat: 37.3860, lng: 126.6400, bossSprite: 'assets/sprites/boss_region_04_incheon.png',   bossColor: '#48c8ff', pattern: 'tidal_wave',  terrains: ['water','electric','water'], ko: { city: '인천', landmark: '인천대교 · 송도', boss: '타이달 브리지 타이탄' }, en: { city: 'Incheon', landmark: 'Incheon Bridge · Songdo', boss: 'Tidal Bridge Titan' } },
  { id: 5,  code: 'suwon',     lat: 37.2858, lng: 127.0190, bossSprite: 'assets/sprites/boss_region_05_suwon.png',     bossColor: '#e8a848', pattern: 'siege_flak',  terrains: ['forest','electric','water'], ko: { city: '수원', landmark: '수원화성 외곽 · 광교', boss: '시타델 크라운 포트리스' }, en: { city: 'Suwon', landmark: 'Hwaseong · Gwanggyo', boss: 'Citadel Crown Fortress' } },
  { id: 6,  code: 'daejeon',   lat: 36.3765, lng: 127.3880, bossSprite: 'assets/sprites/boss_region_06_daejeon.png',   bossColor: '#b066ff', pattern: 'quantum_arc', terrains: ['electric','forest','electric'], ko: { city: '대전', landmark: '한빛탑 · 엑스포 공원', boss: '퀀텀 코어 베히모스' }, en: { city: 'Daejeon', landmark: 'Hanbit Tower · Expo', boss: 'Quantum Core Behemoth' } },
  { id: 7,  code: 'gangwon',   lat: 37.7950, lng: 128.8960, bossSprite: 'assets/sprites/boss_region_07_gangwon.png',   bossColor: '#78e2ff', pattern: 'cryo_spiral', terrains: ['water','forest','water'], ko: { city: '춘천·강릉', landmark: '소양강 · 경포 해안', boss: '크라이오 리바이어던' }, en: { city: 'Chuncheon·Gangneung', landmark: 'Soyang · Gyeongpo', boss: 'Cryo Leviathan' } },
  { id: 8,  code: 'jeonju',    lat: 35.8475, lng: 127.1210, bossSprite: 'assets/sprites/boss_region_08_jeonju.png',    bossColor: '#ff7030', pattern: 'phoenix_fan', terrains: ['forest','water','electric'], ko: { city: '전주', landmark: '한옥 외곽 · 덕진공원', boss: '에테르 피닉스 아크' }, en: { city: 'Jeonju', landmark: 'Deokjin Park', boss: 'Aether Phoenix Arc' } },
  { id: 9,  code: 'gwangju',   lat: 34.7450, lng: 127.7660, bossSprite: 'assets/sprites/boss_region_09_gwangju.png',   bossColor: '#9878ff', pattern: 'prism_split', terrains: ['water','forest','electric'], ko: { city: '광주·여수', landmark: '무등산 · 오동도', boss: '오로라 프리즘 캐리어' }, en: { city: 'Gwangju·Yeosu', landmark: 'Mudeungsan · Odongdo', boss: 'Aurora Prism Carrier' } },
  { id: 10, code: 'daegu',     lat: 35.8280, lng: 128.6180, bossSprite: 'assets/sprites/boss_region_10_daegu.png',     bossColor: '#ff4820', pattern: 'inferno_bar', terrains: ['electric','water','forest'], ko: { city: '대구·포항', landmark: '수성못 · 호미곶', boss: '솔라 인페르노 시타델' }, en: { city: 'Daegu·Pohang', landmark: 'Suseong · Homigot', boss: 'Solar Inferno Citadel' } },
  { id: 11, code: 'busan',     lat: 35.1470, lng: 129.1300, bossSprite: 'assets/sprites/boss_region_11_busan.png',     bossColor: '#28d8ff', pattern: 'marine_rail', terrains: ['water','electric','water'], ko: { city: '부산·울산', landmark: '광안대교 · 간절곶', boss: '마린 펄스 아이언 바스티온' }, en: { city: 'Busan·Ulsan', landmark: 'Gwangan Bridge · Ganjeolgot', boss: 'Marine Pulse Iron Bastion' } },
  { id: 12, code: 'gyeongnam', lat: 35.1900, lng: 128.0820, bossSprite: 'assets/sprites/boss_region_12_gyeongnam.png', bossColor: '#f5c858', pattern: 'dragon_lamp', terrains: ['water','forest','electric'], ko: { city: '경남 (창원·진주·거제)', landmark: '남강 · 거제·통영 해안', boss: '남강 골든 드래곤 포트리스' }, en: { city: 'Gyeongnam', landmark: 'Namgang · Geoje Coast', boss: 'Namgang Golden Dragon' } },
  { id: 13, code: 'jeju',      lat: 33.4580, lng: 126.9425, bossSprite: 'assets/sprites/boss_region_13_jeju.png',      bossColor: '#ff3b14', pattern: 'volcanic_erupt', terrains: ['forest','water','electric'], ko: { city: '제주', landmark: '한라산 · 성산일출봉', boss: '볼캐닉 드레드노트' }, en: { city: 'Jeju', landmark: 'Hallasan · Seongsan', boss: 'Volcanic Dreadnought' } }
];
