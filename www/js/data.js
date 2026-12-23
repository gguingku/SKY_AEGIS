// ============================================================================
// SKY AEGIS — 마스터 게임 데이터 (아군 5종 · 적기 10종 · 공용 보스 2종 · 전국 13대 거점 보스 13종)
// ============================================================================

export const FIGHTERS = [
  {
    id: 1, key: 'fighter_01',
    showroom: 'assets/hangar/fighter_01_aether_vanguard_showroom.jpg',
    sprites: {
      center: 'assets/sprites/player_fighter_01_center.png',
      left:   'assets/sprites/player_fighter_01_left.png',
      right:  'assets/sprites/player_fighter_01_right.png'
    },
    accent: '#38e8ff', glow: 'rgba(56,232,255,0.45)', bulletColor: '#56f0ff',
    stats: { fire: 72, speed: 84, radar: 70 },
    fireRate: 150, damage: 14, hp: 100,
    ko: { tier: '1호기 · 기본 밸런스기', name: '에테르 뱅가드', desc: '새틴 티타늄 장갑과 아이스 시안 에너지 라인을 갖춘 차세대 다목적 요격기.' },
    en: { tier: 'UNIT 01 · BALANCED', name: 'Aether Vanguard', desc: 'Next-gen multi-role interceptor with satin titanium armor and ice-cyan intakes.' }
  },
  {
    id: 2, key: 'fighter_02',
    showroom: 'assets/hangar/fighter_02_crimson_valkyrie_showroom.jpg',
    sprites: {
      center: 'assets/sprites/player_fighter_02_center.png',
      left:   'assets/sprites/player_fighter_02_left.png',
      right:  'assets/sprites/player_fighter_02_right.png'
    },
    accent: '#ff5268', glow: 'rgba(255,82,104,0.48)', bulletColor: '#ff7058',
    stats: { fire: 92, speed: 78, radar: 74 },
    fireRate: 145, damage: 19, hp: 115,
    ko: { tier: '2호기 · 중급 화력기', name: '크림슨 발키리', desc: '버건디 아노다이징 장갑과 공격적 전진익·쌍발 레일건을 탑재한 고화력 타격기.' },
    en: { tier: 'UNIT 02 · HEAVY STRIKE', name: 'Crimson Valkyrie', desc: 'Forward-swept twin-engine strike fighter clad in anodized burgundy and forged carbon.' }
  },
  {
    id: 3, key: 'fighter_03',
    showroom: 'assets/hangar/fighter_03_glacier_seraphim_showroom.jpg',
    sprites: {
      center: 'assets/sprites/player_fighter_03_center.png',
      left:   'assets/sprites/player_fighter_03_left.png',
      right:  'assets/sprites/player_fighter_03_right.png'
    },
    accent: '#7cd4ff', glow: 'rgba(124,212,255,0.50)', bulletColor: '#9ce2ff',
    stats: { fire: 80, speed: 94, radar: 92 },
    fireRate: 120, damage: 15, hp: 105,
    ko: { tier: '3호기 · 상급 빙결·정찰기', name: '글래시어 세라핌', desc: '펄 화이트 세라믹 복합 동체와 코발트 센서 핀을 장착한 성층권 초고속 정찰기.' },
    en: { tier: 'UNIT 03 · CRYO RECON', name: 'Glacier Seraphim', desc: 'Stratospheric recon interceptor with pearl ceramic composite body and cobalt sensors.' }
  },
  {
    id: 4, key: 'fighter_04',
    showroom: 'assets/hangar/fighter_04_obsidian_phantom_showroom.jpg',
    sprites: {
      center: 'assets/sprites/player_fighter_04_center.png',
      left:   'assets/sprites/player_fighter_04_left.png',
      right:  'assets/sprites/player_fighter_04_right.png'
    },
    accent: '#b96cff', glow: 'rgba(185,108,255,0.52)', bulletColor: '#d088ff',
    stats: { fire: 95, speed: 96, radar: 90 },
    fireRate: 115, damage: 21, hp: 120,
    ko: { tier: '4호기 · 최상급 스텔스기', name: '옵시디언 팬텀', desc: '블랙 카본 무미익 전익기 동체와 전기 바이올렛 플라즈마 도관을 품은 스텔스기.' },
    en: { tier: 'UNIT 04 · APEX STEALTH', name: 'Obsidian Phantom', desc: 'Experimental flying-wing stealth fighter with obsidian carbon and electric-violet plasma.' }
  },
  {
    id: 5, key: 'fighter_05',
    showroom: 'assets/hangar/fighter_05_solar_aegis_showroom.jpg',
    sprites: {
      center: 'assets/sprites/player_fighter_05_center.png',
      left:   'assets/sprites/player_fighter_05_left.png',
      right:  'assets/sprites/player_fighter_05_right.png'
    },
    accent: '#f5c869', glow: 'rgba(245,200,105,0.55)', bulletColor: '#ffe082',
    stats: { fire: 100, speed: 98, radar: 100 },
    fireRate: 105, damage: 24, hp: 140,
    ko: { tier: '5호기 · 전설 플래그십', name: '솔라 아이기스', desc: '딥 네이비 장갑과 로열 골드 트림, 실물 위성 레이더를 해금하는 궤도 지휘 플래그십.' },
    en: { tier: 'UNIT 05 · LEGENDARY', name: 'Solar Aegis', desc: 'Legendary orbital command fighter unlocking real-world satellite radar.' }
  }
];

export const ENEMIES = [
  { id: 1, sprite: 'assets/sprites/enemy_01.png', hp: 28,  speed: 2.8, size: 54, score: 120, fireInt: 1800, role: 'swarm',   ko: '블레이드 스웜',   en: 'Blade Swarm' },
  { id: 2, sprite: 'assets/sprites/enemy_02.png', hp: 36,  speed: 2.5, size: 60, score: 160, fireInt: 1500, role: 'fast',    ko: '스팅어 인터셉터', en: 'Stinger Interceptor' },
  { id: 3, sprite: 'assets/sprites/enemy_03.png', hp: 62,  speed: 1.6, size: 70, score: 220, fireInt: 1650, role: 'bomber',  ko: '벌칸 스트라이커', en: 'Vulcan Striker' },
  { id: 4, sprite: 'assets/sprites/enemy_04.png', hp: 95,  speed: 1.3, size: 78, score: 320, fireInt: 1400, role: 'gunship', ko: '타이탄 건십',     en: 'Titan Gunship' },
  { id: 5, sprite: 'assets/sprites/enemy_05.png', hp: 58,  speed: 1.9, size: 68, score: 260, fireInt: 1550, role: 'jammer',  ko: '쉐도우 재머',     en: 'Shadow Jammer' },
  { id: 6, sprite: 'assets/sprites/enemy_06.png', hp: 82,  speed: 1.4, size: 74, score: 290, fireInt: 1450, role: 'missile', ko: '헤비 배라지',     en: 'Heavy Barrage' },
  { id: 7, sprite: 'assets/sprites/enemy_07.png', hp: 48,  speed: 2.1, size: 66, score: 250, fireInt: 1350, role: 'sniper',  ko: '빔 레일건',       en: 'Beam Railgun' },
  { id: 8, sprite: 'assets/sprites/enemy_08.png', hp: 110, speed: 1.2, size: 80, score: 340, fireInt: 1700, role: 'shield',  ko: '이지스 디펜더',   en: 'Aegis Defender' },
  { id: 9, sprite: 'assets/sprites/enemy_09.png', hp: 70,  speed: 1.5, size: 76, score: 600, fireInt: 2600, role: 'supply',  ko: '골든 아크',       en: 'Golden Ark' },
  { id: 10,sprite: 'assets/sprites/enemy_10.png', hp: 140, speed: 1.5, size: 86, score: 500, fireInt: 1150, role: 'elite',   ko: '어비스 커맨더',   en: 'Abyss Commander' }
];

export const COMMON_BOSSES = [
  {
    id: 'common_01',
    sprite: 'assets/sprites/boss_common_01.png',
    pillarSprite: 'assets/sprites/boss_common_01_pillar.png',
    hp: 620, size: 156, color: '#ff5244',
    ko: '오벨리스크 Mk-IV', en: 'Obelisk Mk-IV'
  },
  {
    id: 'common_02',
    sprite: 'assets/sprites/boss_common_02.png',
    pillarSprite: 'assets/sprites/boss_common_01_pillar.png',
    hp: 720, size: 164, color: '#ff9b30',
    ko: '발키리 아크 시타델', en: 'Valkyrie Arc Citadel'
  }
];

// 전국 13대 핵심 거점 (천안 본부 포함 · 보안구역/휴전선 이북 영구 제외)
export const REGIONS_13 = [
  { id: 1,  code: 'cheonan',   lat: 36.8151, lng: 127.1139, isHQ: true,  bossSprite: 'assets/sprites/boss_region_01_cheonan.png',   bossColor: '#28d8ff', bossHp: 1100, ko: { city: '천안 (본부)', landmark: '야우리 · 독립기념관', boss: '아크-네온 오벨리스크' }, en: { city: 'Cheonan (HQ)', landmark: 'Independence Hall', boss: 'Arc-Neon Obelisk' } },
  { id: 2,  code: 'cheongju',  lat: 36.6424, lng: 127.4890, isHQ: false, bossSprite: 'assets/sprites/boss_region_02_cheongju.png',  bossColor: '#ff9824', bossHp: 1250, ko: { city: '청주', landmark: '청남대 · 오창호수공원', boss: '오창 메가-에너지 코어' }, en: { city: 'Cheongju', landmark: 'Ochang Lake Park', boss: 'Ochang Mega-Energy Core' } },
  { id: 3,  code: 'seoul',     lat: 37.5130, lng: 127.1025, isHQ: false, bossSprite: 'assets/sprites/boss_region_03_seoul.png',     bossColor: '#38e8ff', bossHp: 1450, ko: { city: '서울 (확장)', landmark: '롯데월드타워 · 남산타워', boss: '천공 제니스 스파이어' }, en: { city: 'Seoul (Expanded)', landmark: 'Lotte World · Namsan', boss: 'Sky Zenith Spire' } },
  { id: 4,  code: 'incheon',   lat: 37.3860, lng: 126.6400, isHQ: false, bossSprite: 'assets/sprites/boss_region_04_incheon.png',   bossColor: '#48c8ff', bossHp: 1400, ko: { city: '인천', landmark: '인천대교 · 송도', boss: '타이달 브리지 타이탄' }, en: { city: 'Incheon', landmark: 'Incheon Bridge · Songdo', boss: 'Tidal Bridge Titan' } },
  { id: 5,  code: 'suwon',     lat: 37.2858, lng: 127.0190, isHQ: false, bossSprite: 'assets/sprites/boss_region_05_suwon.png',     bossColor: '#e8a848', bossHp: 1450, ko: { city: '수원', landmark: '수원화성 외곽 · 광교', boss: '시타델 크라운 포트리스' }, en: { city: 'Suwon', landmark: 'Hwaseong · Gwanggyo', boss: 'Citadel Crown Fortress' } },
  { id: 6,  code: 'daejeon',   lat: 36.3765, lng: 127.3880, isHQ: false, bossSprite: 'assets/sprites/boss_region_06_daejeon.png',   bossColor: '#b066ff', bossHp: 1500, ko: { city: '대전', landmark: '한빛탑 · 엑스포 공원', boss: '퀀텀 코어 베히모스' }, en: { city: 'Daejeon', landmark: 'Hanbit Tower · Expo', boss: 'Quantum Core Behemoth' } },
  { id: 7,  code: 'gangwon',   lat: 37.7950, lng: 128.8960, isHQ: false, bossSprite: 'assets/sprites/boss_region_07_gangwon.png',   bossColor: '#78e2ff', bossHp: 1550, ko: { city: '춘천·강릉', landmark: '소양강 · 경포 해안', boss: '크라이오 리바이어던' }, en: { city: 'Chuncheon·Gangneung', landmark: 'Soyang · Gyeongpo', boss: 'Cryo Leviathan' } },
  { id: 8,  code: 'jeonju',    lat: 35.8475, lng: 127.1210, isHQ: false, bossSprite: 'assets/sprites/boss_region_08_jeonju.png',    bossColor: '#ff7030', bossHp: 1600, ko: { city: '전주', landmark: '한옥 외곽 · 덕진공원', boss: '에테르 피닉스 아크' }, en: { city: 'Jeonju', landmark: 'Deokjin Park', boss: 'Aether Phoenix Arc' } },
  { id: 9,  code: 'gwangju',   lat: 34.7450, lng: 127.7660, isHQ: false, bossSprite: 'assets/sprites/boss_region_09_gwangju.png',   bossColor: '#9878ff', bossHp: 1650, ko: { city: '광주·여수', landmark: '무등산 · 오동도', boss: '오로라 프리즘 캐리어' }, en: { city: 'Gwangju·Yeosu', landmark: 'Mudeungsan · Odongdo', boss: 'Aurora Prism Carrier' } },
  { id: 10, code: 'daegu',     lat: 35.8280, lng: 128.6180, isHQ: false, bossSprite: 'assets/sprites/boss_region_10_daegu.png',     bossColor: '#ff4820', bossHp: 1700, ko: { city: '대구·포항', landmark: '수성못 · 호미곶', boss: '솔라 인페르노 시타델' }, en: { city: 'Daegu·Pohang', landmark: 'Suseong · Homigot', boss: 'Solar Inferno Citadel' } },
  { id: 11, code: 'busan',     lat: 35.1470, lng: 129.1300, isHQ: false, bossSprite: 'assets/sprites/boss_region_11_busan.png',     bossColor: '#28d8ff', bossHp: 1800, ko: { city: '부산·울산', landmark: '광안대교 · 간절곶', boss: '마린 펄스 아이언 바스티온' }, en: { city: 'Busan·Ulsan', landmark: 'Gwangan Bridge · Ganjeolgot', boss: 'Marine Pulse Iron Bastion' } },
  { id: 12, code: 'gyeongnam', lat: 35.1900, lng: 128.0820, isHQ: false, bossSprite: 'assets/sprites/boss_region_12_gyeongnam.png', bossColor: '#f5c858', bossHp: 1900, ko: { city: '경남 (창원·진주·거제)', landmark: '남강 · 거제·통영 해안', boss: '남강 골든 드래곤 포트리스' }, en: { city: 'Gyeongnam', landmark: 'Namgang · Geoje Coast', boss: 'Namgang Golden Dragon' } },
  { id: 13, code: 'jeju',      lat: 33.4580, lng: 126.9425, isHQ: false, bossSprite: 'assets/sprites/boss_region_13_jeju.png',      bossColor: '#ff3b14', bossHp: 2100, ko: { city: '제주', landmark: '한라산 · 성산일출봉', boss: '볼캐닉 드레드노트' }, en: { city: 'Jeju', landmark: 'Hallasan · Seongsan', boss: 'Volcanic Dreadnought' } }
];
