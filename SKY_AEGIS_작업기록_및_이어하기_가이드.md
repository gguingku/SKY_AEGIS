# SKY AEGIS — 프로젝트 작업 기록 및 다른 PC 이어하기 가이드

- **최종 업데이트**: 2026-12-23
- **구글 드라이브 프로젝트 루트**: `내 드라이브 > Antigravity > SKY_AEGIS`
- **로컬 작업 경로**: `C:\Users\KJS\work\SKY_AEGIS`
- **3D 제작 환경**: Blender 5.3.1 (공통 수직 탑다운 원근 + 2048px 실사 PBR 금속 텍스처)

---

## 1. 전체 완료 현황 (총 30종 기체·보스 + 2종 레이어 + 2.5D 세로 격납고 앱 완료!)

### ① 안드로이드 세로(9:19 종스크롤) 초고화질 2.5D 격납고 쇼룸 (`www/index.html`) — 완료
- 1~5호기 초고화질 쇼룸 원화 5종 + 진짜 투명 PNG 홀로그램 레이어 2종 + 1~5호기 전투용 투명 PNG 15장을 모두 내장한 올인원 단일 파일 (구글 드라이브·PC·모바일 즉시 실행)
- 2.5D 패럴랙스, 천장 광택 반사 스윕, 미세 안개 입자, 무기 록온 브래킷, 레이더 홀로그램 링, 위성 해금 황금 충격파 연출, 한/영(KR/EN) 동시 지원, 전투 화면 무광고 + 격납고 전용 수익화 바
- **[전투 출격]**에서 선택한 1~5호기 기체로 세로 종스크롤 60fps 기동 테스트 가능

### ② 아군 플레이용 전투기 1~5호기 (쇼룸 원화 5종 + 블렌더 3D 15장 + 원본 5종) — 완료
- `player_fighter_01` (에테르 뱅가드 · + 경량 `.glb` 포함)
- `player_fighter_02` (크림슨 발키리 · 전진익 버건디)
- `player_fighter_03` (글래시어 세라핌 · 펄 화이트 정찰익)
- `player_fighter_04` (옵시디언 팬텀 · 블랙 카본 전익기)
- `player_fighter_05` (솔라 아이기스 · 딥 네이비 & 로열 골드 플래그십)
- 통합 시트: `SKY_AEGIS_all5_combat_fighters_sheet.png`, `SKY_AEGIS_hangar_5fighters_sheet.png`

### ③ 일반 적기 10종 (`enemy_01.png` ~ `enemy_10.png` + `enemies_01_to_10.blend`) — 완료
- 01 블레이드 스웜 / 02 스팅어 인터셉터 / 03 벌칸 스트라이커 / 04 타이탄 건십 / 05 쉐도우 재머 / 06 헤비 배라지 / 07 빔 레일건 / 08 이지스 디펜더 / 09 골든 아크 / 10 어비스 커맨더
- 통합 시트: `SKY_AEGIS_enemies_10_sheet.png`

### ④ 공용 보스 2종 + 공전 방어 기둥 + 전국 13대 거점 지역 대표 특색 보스 13종 — 완료
- 공용 2종: `boss_common_01.png` (오벨리스크 Mk-IV + `boss_common_01_pillar.png`), `boss_common_02.png` (발키리 아크 시타델)
- 전국 13대 거점:
  - `boss_region_01_cheonan.png` (천안 아크-네온 오벨리스크)
  - `boss_region_02_cheongju.png` (청주 오창 메가-에너지 코어)
  - `boss_region_03_seoul.png` (서울 천공 제니스 스파이어)
  - `boss_region_04_incheon.png` (인천 타이달 브리지 타이탄)
  - `boss_region_05_suwon.png` (수원 시타델 크라운 포트리스)
  - `boss_region_06_daejeon.png` (대전 퀀텀 코어 베히모스)
  - `boss_region_07_gangwon.png` (춘천·강릉 크라이오 리바이어던)
  - `boss_region_08_jeonju.png` (전주 에테르 피닉스 아크)
  - `boss_region_09_gwangju.png` (광주·여수 오로라 프리즘 & 하이드로-캐리어)
  - `boss_region_10_daegu.png` (대구·포항 솔라 인페르노 시타델)
  - `boss_region_11_busan.png` (부산·울산 마린 펄스 아이언 바스티온)
  - `boss_region_12_gyeongnam.png` (경남 남강 골든 드래곤 포트리스)
  - `boss_region_13_jeju.png` (제주 볼캐닉 드레드노트)
- 블렌더 원본: `boss_common_01.blend`, `bosses_14_regions.blend`
- 통합 시트: `SKY_AEGIS_bosses_15_sheet.png`

---

## 2. 다음 단계 (바로 이어서 진행 가능)

1. **SKY AEGIS 실제 플레이 가능 본편 게임 구축 & 3종 산출물 배포** (실시간 웹/아이폰 주소 + Preview APK + 정식 업로드용 AAB — 위 30종 전투기·적기·전국 13대 보스 에셋 100% 실제 투입!)
2. **(선택) 적기 10종 / 전국 13대 보스 도감·WARNING 등장 연출용 8K 컨셉 원화 생성** (`SKY_AEGIS_전체_에셋_마스터_프롬프트.md` 기반)

---

## 3. 다른 PC에서 바로 이어서 작업하는 방법

새 PC에서 Antigravity를 열고 아래와 같이 말씀해 주시면 즉시 이어서 작업됩니다:
> *"구글 드라이브 SKY_AEGIS 폴더의 작업기록 문서 읽고, 완성된 30종 에셋을 투입해서 SKY AEGIS 본편 게임 제작 및 웹·APK·AAB 배포 진행해 줘."*
