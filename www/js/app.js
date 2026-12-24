// ============================================================================
// SKY AEGIS v0.3.1 — 천안 마스터 통합 컨트롤러
// - 일일 무료 보급 3회 제한 · 판당 부활 1회 제한 · 패배 보상 30% 이하 제한
// - 최대 강화(LV.5) 버튼 MAX 비활성화(재화 차감 버그 차단)
// - 전투 중 화면 중앙 배너 제거(최상단 얇은 상태 띠) · 앱 전환/뒤로가기 자동 일시정지
// ============================================================================

import { FIGHTERS, ENEMIES, COMMON_BOSSES, CHEONAN_SECTORS } from './data.js';
import { resolveSafeRegion } from './security.js';
import { loadSave, writeSave, getTodayKey } from './storage.js';
import { sfx } from './sfx.js';
import { CombatEngine } from './combat.js';

const MAX_UPGRADE_LV = 5;
const DAILY_SUPPLY_LIMIT = 3;
const SAT_RADAR_COST = 1500;

const I18N = {
  ko: {
    btnMap: '천안 8대 거점', btnSortie: '출격', btnDemo: '⚔️ 무기 시연',
    statFire: '화력', statSpeed: '기동', statRadar: '레이더',
    actWeapon: '무기 강화', actRadar: '레이더 강화', actSat: '위성 레이더',
    btnIap: '💎 파일럿 상점',
    mapTitle: '충남 천안 8대 거점 순회 작전',
    mapSub: '야우리 → 신불당 → 천호지 → 천안역 → 두정동 → 성성호수 → 삼거리 → 독립기념관 순차 돌파 (1회전 후 상위 루프 지속 · 북한/보안구역 영구 차단)',
    btnAutoLocate: '📍 현재 위치 안전 거점 확인 (GPS)',
    btnClose: '닫기', btnPause: '일시정지', btnResume: '전투 재개', btnBack: '격납고 복귀',
    empReady: '⚡ EMP 발동', empCharging: 'EMP',
    victoryTitle: '천안 거점 탈환 성공!', defeatTitle: '기체 귀환 · 재정비',
    btnRevive: '🎬 보상형 부활 (판당 1회)', btnReviveUsed: '부활 사용 완료',
    btnDouble: '🎬 승리 보상 2배', btnRetry: '다시 출격',
    toastUnlockShip: '해금 완료! 이제 출격할 수 있습니다.',
    toastNeedCr: '크레딧이 부족합니다!',
    toastMax: '이미 최고 레벨(MAX)입니다.',
    toastUpW: '무기 강화 완료! LV.', toastUpR: '레이더 강화 완료! LV.',
    toastSatOn: '🛰️ 저고도 실제 동네 항공사진 ON! (출격 시 실제 동네 상공 비행)',
    toastSatOff: '🗺️ 3D 입체 전술 레이더 지형 모드 전환',
    toastSatTierLock: '🔒 하위 1~3호기는 3D 전술 지형 전용입니다. 4·5호기에서 실제 동네 지도가 열립니다!',
    toastSatBuy: '🛰️ 위성 레이더 모듈 장착 완료! 이제 4·5호기로 저고도 실제 동네 상공을 비행할 수 있습니다!',
    toastDemoStart: '⚔️ 선택한 기체의 고유 무기를 시연합니다!',
    toastRew: '🎁 무료 보급 상자 수령 (+600 CR)',
    toastRewLimit: '오늘의 무료 보급(3회)을 모두 수령했습니다. 내일 다시 이용해 주세요!',
    toastIap: '💎 파일럿 상점 (광고 제거 · 시즌 패스 · 기체 스킨)',
    locDenied: '위치 권한 미허용 → 천안 본부(야우리) 안전 구역으로 안내했습니다.',
    locBlocked: '보안·금지 구역 차단 → 천안 안전 구역으로 자동 안내했습니다.',
    locSafe: '현재 위치 확인 완료 → 천안 안전 작전 구역과 연결되었습니다.'
  },
  en: {
    btnMap: 'Cheonan 8 Hubs', btnSortie: 'Sortie', btnDemo: '⚔️ Test Fire',
    statFire: 'FIRE', statSpeed: 'SPEED', statRadar: 'RADAR',
    actWeapon: 'Weapon Up', actRadar: 'Radar Up', actSat: 'Sat Radar',
    btnIap: '💎 Pilot Shop',
    mapTitle: 'Cheonan 8-Hub Patrol Campaign',
    mapSub: 'Yauri → Sinbuldang → Cheonhoji → Station → Dujeong → Seongseong → Samgeori → Independence Hall (Endless Loop · MDL Blocked)',
    btnAutoLocate: '📍 Verify Current Safe Location (GPS)',
    btnClose: 'Close', btnPause: 'Paused', btnResume: 'Resume', btnBack: 'Hangar',
    empReady: '⚡ FIRE EMP', empCharging: 'EMP',
    victoryTitle: 'SECTOR LIBERATED!', defeatTitle: 'EMERGENCY RETURN',
    btnRevive: '🎬 Reward Revive (1/Run)', btnReviveUsed: 'Revive Used',
    btnDouble: '🎬 2x Victory Reward', btnRetry: 'Sortie Again',
    toastUnlockShip: 'Unlocked! Ready for sortie.',
    toastNeedCr: 'Not enough Credits!',
    toastMax: 'Already at MAX level.',
    toastUpW: 'Weapon Upgraded! LV.', toastUpR: 'Radar Upgraded! LV.',
    toastSatOn: '🛰️ Low-Altitude Real Neighborhood Map ON!',
    toastSatOff: '🗺️ 3D Tactical Terrain Mode ON',
    toastSatTierLock: '🔒 Units 1-3 use 3D Tactical Terrain. Unlock Unit 4 or 5 for real neighborhood satellite maps!',
    toastSatBuy: '🛰️ Satellite Radar Module Installed! Real neighborhood maps unlocked on Units 4-5!',
    toastDemoStart: '⚔️ Demonstrating selected fighter weapon!',
    toastRew: '🎁 Free Supply Crate (+600 CR)',
    toastRewLimit: 'Daily free supply limit (3/3) reached. Come back tomorrow!',
    toastIap: '💎 Pilot Store (Remove Ads · Season Pass · Skins)',
    locDenied: 'Location denied → Routed to Cheonan Safe HQ.',
    locBlocked: 'Restricted security zone blocked → Routed to Cheonan Safe Sector.',
    locSafe: 'Location verified → Connected to Cheonan Safe Sector.'
  }
};

const save = loadSave();
sfx.setEnabled(save.soundOn);

let lastResultReward = 0;
let alertTimer = null;

const layerBg = document.getElementById('layer-bg');
const layerShip = document.getElementById('layer-ship');
const holoStage = document.getElementById('holo-stage');
const radarRing = document.getElementById('radar-ring-overlay');
const bracketL = document.getElementById('bracket-left');
const bracketR = document.getElementById('bracket-right');
const toastEl = document.getElementById('unlock-toast');
const combatStage = document.getElementById('combat-stage');
const combatAlertBar = document.getElementById('combat-top-alert');
const mapModal = document.getElementById('map-modal');
const pauseModal = document.getElementById('pause-modal');
const resultModal = document.getElementById('result-modal');

let toastTimer = null;
function showToast(msg, isGold = false) {
  toastEl.textContent = msg;
  toastEl.className = isGold ? 'show gold' : 'show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.className = ''; }, 2400);
}

function showCombatTopAlert(text, isDanger = false) {
  combatAlertBar.textContent = text;
  combatAlertBar.className = isDanger ? 'combat-top-alert show danger' : 'combat-top-alert show';
  clearTimeout(alertTimer);
  alertTimer = setTimeout(() => { combatAlertBar.className = 'combat-top-alert'; }, 2200);
}

function getSelectedShip() {
  return FIGHTERS.find(f => f.id === save.selectedShipId) || FIGHTERS[0];
}
function getSelectedRegion() {
  return CHEONAN_SECTORS.find(r => r.id === save.selectedRegionId) || CHEONAN_SECTORS[0];
}
function persist() { writeSave(save); }

const combat = new CombatEngine(document.getElementById('combat-canvas'), {
  onAlert(text, isDanger) {
    showCombatTopAlert(text, isDanger);
  },
  onHud(hud) {
    document.getElementById('hud-score').textContent = hud.score.toLocaleString();
    document.getElementById('hud-sector').textContent = `S${hud.sector}/5 · P${hud.power} · ${hud.kills}/${hud.targetKills}`;
    document.getElementById('hud-hp-bar').style.width = `${(hud.hp / hud.maxHp) * 100}%`;

    for (const el of ['water', 'electric', 'forest']) {
      const m = hud.mastery[el];
      const cell = document.getElementById(`m-${el}`);
      cell.classList.toggle('active', hud.activeEl === el);
      document.getElementById(`m-${el}-mk`).textContent = `MK.${m.mk}`;
      document.getElementById(`m-${el}-bar`).style.width = `${m.pct}%`;
    }

    const empBtn = document.getElementById('btn-emp');
    empBtn.disabled = hud.emp < 100;
    empBtn.classList.toggle('ready', hud.emp >= 100);
    empBtn.textContent = hud.emp >= 100 ? I18N[save.lang].empReady : `${I18N[save.lang].empCharging} ${hud.emp}%`;

    const bossWrap = document.getElementById('hud-boss-wrap');
    if (hud.boss) {
      bossWrap.style.display = 'block';
      const pTxt = hud.boss.pillarsAlive > 0 ? ` · 기둥 ${hud.boss.pillarsAlive}` : '';
      document.getElementById('hud-boss-name').textContent = `${hud.boss.name} (P${hud.boss.phase}${pTxt})`;
      document.getElementById('hud-boss-fill').style.width = `${hud.boss.hpPct * 100}%`;
      document.getElementById('hud-boss-shield').style.width = `${hud.boss.shieldPct * 100}%`;
    } else {
      bossWrap.style.display = 'none';
    }
  },
  onFinish({ victory, score, region, revivedThisRun }) {
    if (score > save.highScore) save.highScore = score;
    // ★ 보상 밸런스 정상화: 패배 보상은 승리 보상의 30% 이하로 엄격 제한!
    const maxDefeatReward = Math.floor(region.rewardCredits * 0.30);
    lastResultReward = victory ? region.rewardCredits : Math.min(maxDefeatReward, Math.round(score * 0.08));
    save.credits += lastResultReward;
    if (victory) {
      if (!save.clearedRegions.includes(region.id)) save.clearedRegions.push(region.id);
      // ★ 천안 8대 거점 순차 돌파 -> 다음 거점 자동 선택 / 8번 독립기념관 돌파 시 상위 루프(LOOP 2+) 진입!
      if (region.id < CHEONAN_SECTORS.length) {
        save.selectedRegionId = region.id + 1;
      } else {
        save.loopCount = (save.loopCount || 1) + 1;
        save.selectedRegionId = 1;
        save.clearedRegions = [];
        showToast(
          save.lang === 'ko'
            ? `🏆 천안 8대 거점 1회전 완료! LOOP ${save.loopCount} 상위 난이도 순회 개시!`
            : `🏆 CHEONAN LOOP COMPLETE! ENTERING LOOP ${save.loopCount}!`,
          true
        );
      }
    }
    persist();
    updateHeader();
    renderRegionList();

    document.getElementById('res-title').textContent = victory ? I18N[save.lang].victoryTitle : I18N[save.lang].defeatTitle;
    document.getElementById('res-detail').textContent =
      `${region[save.lang].city} · SCORE ${score.toLocaleString()} · +${lastResultReward} CR`;

    const bonusBtn = document.getElementById('btn-res-bonus');
    if (victory) {
      bonusBtn.textContent = I18N[save.lang].btnDouble;
      bonusBtn.dataset.mode = 'double';
      bonusBtn.disabled = false;
    } else {
      // ★ 판당 부활 1회 엄격 제한!
      bonusBtn.dataset.mode = 'revive';
      bonusBtn.disabled = !!revivedThisRun;
      bonusBtn.textContent = revivedThisRun ? I18N[save.lang].btnReviveUsed : I18N[save.lang].btnRevive;
    }
    resultModal.classList.add('open');
  }
});

// 전체 에셋 프리로드 (저고도 거점 지도 3종 + 블렌더 3D 파츠·타워 보스 포함)
const allAssetUrls = [
  'assets/maps/cheonan_vworld_loop.jpg',
  'assets/maps/map_cheonan_yauri.jpg',
  'assets/maps/map_cheonan_cheonhoji.jpg',
  'assets/maps/map_cheonan_independence.jpg',
  'assets/sprites/mothership_hull.png',
  'assets/sprites/part_shield_gen.png',
  'assets/sprites/part_turret.png',
  'assets/sprites/part_reactor_core.png',
  'assets/sprites/boss_tower_yauri.png',
  'assets/sprites/boss_tower_cheonhoji.png',
  'assets/sprites/boss_tower_independence_corrupt.png',
  'assets/sprites/boss_tower_independence_pure.png',
  ...FIGHTERS.flatMap(f => [f.showroom, f.sprites.center, f.sprites.left, f.sprites.right]),
  ...ENEMIES.map(e => e.sprite),
  ...COMMON_BOSSES.flatMap(b => [b.sprite, b.pillarSprite]),
  ...CHEONAN_SECTORS.map(r => r.bossSprite),
  'assets/hangar/overlay_radar_holo_ring.png',
  'assets/hangar/overlay_weapon_bracket.png'
];
combat.preload(allAssetUrls).then(res => {
  const broken = res.filter(r => !r.ok);
  window.__SKY_AEGIS_ASSET_CHECK__ = { total: res.length, brokenCount: broken.length, broken };
});

// ★ 앱 전환 / 뒤로가기 시 자동 일시정지 처리!
function autoPauseIfFighting() {
  if (combat.running && !combat.paused) {
    combat.setPaused(true);
    pauseModal.classList.add('open');
  }
}
window.__SKY_AEGIS_AUTO_PAUSE__ = autoPauseIfFighting;
document.addEventListener('visibilitychange', () => { if (document.hidden) autoPauseIfFighting(); });
window.addEventListener('blur', autoPauseIfFighting);

function updateHeader() {
  document.getElementById('hud-credits').textContent = `CR ${save.credits.toLocaleString()}`;
  document.getElementById('btn-sfx').textContent = save.soundOn ? '🔊' : '🔇';
  const r = getSelectedRegion();
  const lp = save.loopCount || 1;
  const lpTag = lp > 1 ? `LOOP ${lp} · ` : '';
  document.getElementById('active-region-chip').textContent =
    `📍 [${lpTag}LV.${r.tier}] ${r[save.lang].city} · ${r[save.lang].boss}`;

  // 일일 무료 보급 남은 횟수 표시 (하루 3회 제한)
  if (save.dailySupplyDate !== getTodayKey()) {
    save.dailySupplyDate = getTodayKey();
    save.dailySupplyCount = 0;
  }
  const remain = Math.max(0, DAILY_SUPPLY_LIMIT - save.dailySupplyCount);
  const rewBtn = document.getElementById('btn-reward');
  rewBtn.disabled = remain <= 0;
  rewBtn.textContent = save.lang === 'ko'
    ? `🎁 무료 보급 (${remain}/${DAILY_SUPPLY_LIMIT})`
    : `🎁 Free Supply (${remain}/${DAILY_SUPPLY_LIMIT})`;
}

function applyLang() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.getAttribute('data-i18n');
    if (I18N[save.lang][k]) el.textContent = I18N[save.lang][k];
  });
  renderShipSelector();
  renderRegionList();
  selectShip(save.selectedShipId, false);
  updateHeader();
}

function renderShipSelector() {
  const wrap = document.getElementById('ship-selector');
  wrap.innerHTML = '';
  FIGHTERS.forEach(f => {
    const unlocked = save.unlockedShips.includes(f.id);
    const b = document.createElement('button');
    b.className = 'ship-tab' + (f.id === save.selectedShipId ? ' active' : '') + (unlocked ? '' : ' locked');
    b.innerHTML = `<img class="ship-thumb" src="${f.showroom}" alt="" /><div class="tab-name">${unlocked ? '' : '🔒'}${f[save.lang].name}</div>`;
    b.onclick = () => selectShip(f.id, true);
    wrap.appendChild(b);
  });
}

function selectShip(shipId, fx = true) {
  save.selectedShipId = shipId;
  persist();
  const f = getSelectedShip();
  const unlocked = save.unlockedShips.includes(f.id);

  document.documentElement.style.setProperty('--accent', f.accent);
  document.documentElement.style.setProperty('--accent-glow', f.glow);

  layerBg.style.backgroundImage = `url('${f.showroom}')`;
  if (fx) {
    layerShip.style.opacity = '0.35';
    setTimeout(() => { layerShip.style.backgroundImage = `url('${f.showroom}')`; layerShip.style.opacity = '1'; }, 90);
  } else {
    layerShip.style.backgroundImage = `url('${f.showroom}')`;
  }

  document.getElementById('ship-tier').textContent = f[save.lang].tier;
  document.getElementById('ship-name').textContent = f[save.lang].name;
  document.getElementById('ship-weapon-tag').textContent = `⚔️ ${f[save.lang].weapon}`;
  document.getElementById('ship-desc').textContent = f[save.lang].desc;

  const fire = Math.min(100, f.stats.fire + (save.upgrades.weapon - 1) * 5);
  const radar = Math.min(100, f.stats.radar + (save.upgrades.radar - 1) * 5);
  document.getElementById('val-fire').textContent = fire;
  document.getElementById('val-speed').textContent = f.stats.speed;
  document.getElementById('val-radar').textContent = radar;
  document.getElementById('bar-fire').style.width = `${fire}%`;
  document.getElementById('bar-speed').style.width = `${f.stats.speed}%`;
  document.getElementById('bar-radar').style.width = `${radar}%`;

  const sortieBtn = document.getElementById('btn-sortie');
  sortieBtn.textContent = unlocked ? I18N[save.lang].btnSortie : `🔓 ${f.cost} CR`;

  // ★ 최대 강화(LV.5) 도달 시 버튼 비활성화(MAX) 처리 — 재화 차감 버그 원천 차단!
  const wBtn = document.getElementById('btn-weapon');
  const rBtn = document.getElementById('btn-radar');
  const wMax = save.upgrades.weapon >= MAX_UPGRADE_LV;
  const rMax = save.upgrades.radar >= MAX_UPGRADE_LV;
  wBtn.disabled = wMax;
  rBtn.disabled = rMax;
  document.getElementById('tag-weapon').textContent = wMax ? 'MAX' : `LV.${save.upgrades.weapon} (${save.upgrades.weapon * 400})`;
  document.getElementById('tag-radar').textContent  = rMax ? 'MAX' : `LV.${save.upgrades.radar} (${save.upgrades.radar * 400})`;

  // ★ 하위 1~3호기 = 3D 전술 지형 / 상위 4~5호기 + 위성 레이더 모듈 보유 시 = 저고도 실제 동네 지도!
  const satBtn = document.getElementById('btn-sat');
  const satTag = document.getElementById('tag-sat');
  if (!f.canUseSatellite) {
    satTag.textContent = save.lang === 'ko' ? '3D 지형 (4·5호기 전용)' : '3D ONLY (U4-5)';
    satBtn.classList.remove('on');
    radarRing.classList.remove('gold-mode');
  } else if (!save.satelliteRadarOwned) {
    satTag.textContent = `🔒 ${SAT_RADAR_COST} CR`;
    satBtn.classList.remove('on');
    radarRing.classList.remove('gold-mode');
  } else {
    satTag.textContent = save.satelliteMapOn ? '실사 ON' : '3D 지형';
    satBtn.classList.toggle('on', save.satelliteMapOn);
    radarRing.classList.toggle('gold-mode', save.satelliteMapOn);
  }
  if (!(f.canUseSatellite && save.satelliteRadarOwned && save.satelliteMapOn) && save.upgrades.radar > 1) {
    radarRing.classList.add('active');
  }

  document.querySelectorAll('.ship-tab').forEach((el, idx) => el.classList.toggle('active', FIGHTERS[idx].id === shipId));
}

function renderRegionList() {
  const list = document.getElementById('region-list');
  list.innerHTML = '';
  CHEONAN_SECTORS.forEach(r => {
    const card = document.createElement('button');
    card.className = 'region-item' + (r.id === save.selectedRegionId ? ' active' : '');
    const cleared = save.clearedRegions.includes(r.id) ? ' ✅' : '';
    card.innerHTML = `
      <img class="region-boss-thumb" src="${r.bossSprite}" alt="" />
      <div>
        <div class="region-city">[LV.${r.tier}] ${r[save.lang].city}${cleared}</div>
        <div class="region-lm">${r[save.lang].landmark} · 3단계 보스 결전</div>
        <div class="region-boss">BOSS: ${r[save.lang].boss} (+${r.rewardCredits} CR)</div>
      </div>`;
    card.onclick = () => {
      save.selectedRegionId = r.id;
      persist();
      updateHeader();
      renderRegionList();
      mapModal.classList.remove('open');
      showToast(`📍 ${r[save.lang].city} · ${r[save.lang].boss}`);
    };
    list.appendChild(card);
  });
}

document.getElementById('btn-lang').onclick = () => {
  save.lang = save.lang === 'ko' ? 'en' : 'ko';
  persist(); applyLang();
};
document.getElementById('btn-sfx').onclick = () => {
  save.soundOn = !save.soundOn; sfx.setEnabled(save.soundOn); persist(); updateHeader();
};
document.getElementById('btn-map').onclick = () => mapModal.classList.add('open');
document.getElementById('btn-map-close').onclick = () => mapModal.classList.remove('open');

document.getElementById('btn-auto-locate').onclick = () => {
  const applyRes = res => {
    save.selectedRegionId = 1; // 천안 마스터 거점으로 안전 안내
    persist();
    renderRegionList(); updateHeader();
    if (res.reason === 'north_korea_blocked' || res.reason === 'security_facility_blocked') {
      showToast(I18N[save.lang].locBlocked, true);
    } else if (res.reason === 'permission_denied') {
      showToast(I18N[save.lang].locDenied);
    } else {
      showToast(I18N[save.lang].locSafe);
    }
  };
  if (!navigator.geolocation) return applyRes(resolveSafeRegion(null, null));
  navigator.geolocation.getCurrentPosition(
    pos => applyRes(resolveSafeRegion(pos.coords.latitude, pos.coords.longitude)),
    () => applyRes(resolveSafeRegion(null, null)),
    { timeout: 5000 }
  );
};

document.getElementById('btn-weapon').onclick = () => {
  if (save.upgrades.weapon >= MAX_UPGRADE_LV) return showToast(I18N[save.lang].toastMax);
  const cost = save.upgrades.weapon * 400;
  if (save.credits < cost) return showToast(I18N[save.lang].toastNeedCr);
  save.credits -= cost;
  save.upgrades.weapon += 1;
  persist(); sfx.pickup();
  bracketL.classList.add('active'); bracketR.classList.add('active');
  setTimeout(() => { bracketL.classList.remove('active'); bracketR.classList.remove('active'); }, 2000);
  updateHeader(); selectShip(save.selectedShipId, false);
  showToast(I18N[save.lang].toastUpW + save.upgrades.weapon);
};

document.getElementById('btn-radar').onclick = () => {
  if (save.upgrades.radar >= MAX_UPGRADE_LV) return showToast(I18N[save.lang].toastMax);
  const cost = save.upgrades.radar * 400;
  if (save.credits < cost) return showToast(I18N[save.lang].toastNeedCr);
  save.credits -= cost;
  save.upgrades.radar += 1;
  persist(); sfx.pickup();
  radarRing.classList.add('active');
  updateHeader(); selectShip(save.selectedShipId, false);
  showToast(I18N[save.lang].toastUpR + save.upgrades.radar);
};

document.getElementById('btn-sat').onclick = () => {
  const f = getSelectedShip();
  if (!f.canUseSatellite) {
    return showToast(I18N[save.lang].toastSatTierLock, true);
  }
  if (!save.satelliteRadarOwned) {
    if (save.credits < SAT_RADAR_COST) return showToast(I18N[save.lang].toastNeedCr);
    save.credits -= SAT_RADAR_COST;
    save.satelliteRadarOwned = true;
    save.satelliteMapOn = true;
    persist();
    sfx.purify();
    ['wave-1', 'wave-2', 'wave-3'].forEach((id, k) => {
      const w = document.getElementById(id);
      w.classList.remove('fire'); void w.offsetWidth;
      setTimeout(() => w.classList.add('fire'), k * 200);
    });
    updateHeader();
    selectShip(save.selectedShipId, false);
    return showToast(I18N[save.lang].toastSatBuy, true);
  }

  save.satelliteMapOn = !save.satelliteMapOn;
  persist();
  if (save.satelliteMapOn) {
    sfx.solarOverdrive();
    ['wave-1', 'wave-2', 'wave-3'].forEach((id, k) => {
      const w = document.getElementById(id);
      w.classList.remove('fire'); void w.offsetWidth;
      setTimeout(() => w.classList.add('fire'), k * 200);
    });
    showToast(I18N[save.lang].toastSatOn, true);
  } else {
    showToast(I18N[save.lang].toastSatOff);
  }
  selectShip(save.selectedShipId, false);
};

// ★ 무료 보급 상자 하루 3회 제한!
document.getElementById('btn-reward').onclick = () => {
  if (save.dailySupplyDate !== getTodayKey()) {
    save.dailySupplyDate = getTodayKey();
    save.dailySupplyCount = 0;
  }
  if (save.dailySupplyCount >= DAILY_SUPPLY_LIMIT) {
    return showToast(I18N[save.lang].toastRewLimit);
  }
  save.dailySupplyCount += 1;
  save.credits += 600;
  persist(); sfx.pickup(); updateHeader();
  showToast(I18N[save.lang].toastRew);
};
document.getElementById('btn-iap').onclick = () => showToast(I18N[save.lang].toastIap, true);

function launchSortie() {
  const f = getSelectedShip();
  if (!save.unlockedShips.includes(f.id)) {
    if (save.credits < f.cost) return showToast(I18N[save.lang].toastNeedCr);
    save.credits -= f.cost;
    save.unlockedShips.push(f.id);
    if (f.unlocksSatellite) {
      save.satelliteRadarOwned = true;
      save.satelliteMapOn = true;
    }
    persist(); sfx.solarOverdrive();
    renderShipSelector(); updateHeader(); selectShip(f.id, false);
    showToast(`${f[save.lang].name} ${I18N[save.lang].toastUnlockShip}`, true);
    return;
  }

  resultModal.classList.remove('open');
  pauseModal.classList.remove('open');
  combatStage.classList.add('open');
  const r = getSelectedRegion();
  document.getElementById('hud-region-tag').textContent = r[save.lang].city;
  const useRealMap = !!(f.canUseSatellite && save.satelliteRadarOwned && save.satelliteMapOn);
  combat.start({
    fighter: f,
    region: r,
    upgrades: save.upgrades,
    useSatellite: useRealMap,
    loopCount: save.loopCount || 1,
    lang: save.lang
  });
}

document.getElementById('btn-sortie').onclick = launchSortie;
document.getElementById('btn-res-retry').onclick = launchSortie;
document.getElementById('btn-emp').onclick = () => combat.triggerEmp();

document.getElementById('btn-pause').onclick = () => {
  combat.setPaused(true);
  pauseModal.classList.add('open');
};
document.getElementById('btn-resume').onclick = () => {
  pauseModal.classList.remove('open');
  combat.setPaused(false);
};
document.getElementById('btn-pause-quit').onclick = () => {
  pauseModal.classList.remove('open');
  combat.stop();
  combatStage.classList.remove('open');
};
document.getElementById('btn-res-hangar').onclick = () => {
  resultModal.classList.remove('open');
  combat.stop();
  combatStage.classList.remove('open');
};
document.getElementById('btn-res-bonus').onclick = e => {
  const mode = e.currentTarget.dataset.mode;
  if (mode === 'revive') {
    if (combat.revivePlayer()) resultModal.classList.remove('open');
  } else {
    e.currentTarget.disabled = true;
    save.credits += lastResultReward;
    persist(); updateHeader(); sfx.pickup();
    showToast(`🎬 +${lastResultReward} CR (2x)`, true);
  }
};

// 2.5D 패럴랙스
const vp = document.getElementById('showroom-viewport');
let tx = 0, ty = 0, cx = 0, cy = 0;
function setPtr(x, y) {
  const r = vp.getBoundingClientRect();
  tx = Math.max(-1, Math.min(1, ((x - r.left) / r.width - 0.5) * 2));
  ty = Math.max(-1, Math.min(1, ((y - r.top) / r.height - 0.5) * 2));
}
vp.addEventListener('mousemove', e => setPtr(e.clientX, e.clientY));
vp.addEventListener('touchmove', e => { if (e.touches[0]) setPtr(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });

const mc = document.getElementById('mist-canvas'), mctx = mc.getContext('2d');
let pts = [];
function resizeMist() {
  mc.width = vp.clientWidth || 420; mc.height = vp.clientHeight || 340;
  pts = Array.from({ length: 24 }, () => ({
    x: Math.random() * mc.width, y: Math.random() * mc.height,
    r: Math.random() * 1.8 + 0.6, vx: (Math.random() - 0.5) * 0.25, vy: -Math.random() * 0.3 - 0.08, a: Math.random() * 0.5 + 0.15
  }));
}
window.addEventListener('resize', resizeMist);
resizeMist();

// ★ 격납고 「무기 시연 미리보기」 (구매 전에도 기체별 고유 무기·타격감을 직접 체험!)
const demoCanvas = document.getElementById('demo-canvas');
const dctx = demoCanvas.getContext('2d');
const demoBtn = document.getElementById('btn-demo');
let demoTimer = 0;
let demoBullets = [];
let demoSparks = [];
let demoFireCd = 0;

function startWeaponDemo() {
  const f = getSelectedShip();
  demoCanvas.width = vp.clientWidth || 420;
  demoCanvas.height = vp.clientHeight || 300;
  demoTimer = 4.2;
  demoBullets = [];
  demoSparks = [];
  demoFireCd = 0;
  demoCanvas.classList.add('active');
  demoBtn.classList.add('playing');
  sfx.shot(f.fireStyle === 'orbital' ? 'electric' : 'water');
  showToast(`${f[save.lang].name} · ${f[save.lang].weapon} — ${I18N[save.lang].toastDemoStart}`, f.canUseSatellite);
}
demoBtn.onclick = startWeaponDemo;

function tickDemo(dt) {
  if (demoTimer <= 0) return;
  demoTimer -= dt;
  const W = demoCanvas.width, H = demoCanvas.height;
  const f = getSelectedShip();
  const ox = W * 0.5, oy = H * 0.64;
  const tx = W * 0.5 + Math.sin(performance.now() * 0.004) * (W * 0.24);
  const ty = H * 0.18;

  demoFireCd -= dt;
  if (demoFireCd <= 0) {
    demoFireCd = 0.15;
    sfx.shot(f.fireStyle === 'spread' ? 'water' : (f.fireStyle === 'homing' ? 'forest' : 'electric'));
    if (f.fireStyle === 'straight') {
      [-14, 0, 14].forEach(dx => demoBullets.push({ x: ox + dx, y: oy, vx: 0, vy: -520, col: f.accent, w: 4, h: 18 }));
    } else if (f.fireStyle === 'pierce') {
      [-12, 12].forEach(dx => demoBullets.push({ x: ox + dx, y: oy, vx: 0, vy: -680, col: f.accent, w: 6, h: 30 }));
    } else if (f.fireStyle === 'spread') {
      for (let k = -2; k <= 2; k++) {
        const a = -Math.PI / 2 + k * 0.16;
        demoBullets.push({ x: ox, y: oy, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, col: f.accent, w: 5, h: 16 });
      }
    } else if (f.fireStyle === 'homing') {
      [-24, 0, 24].forEach(dx => demoBullets.push({ x: ox + dx, y: oy, vx: dx * 4, vy: -380, col: f.accent, w: 6, h: 14, homing: true }));
    } else if (f.fireStyle === 'orbital') {
      demoBullets.push({ x: ox, y: oy, vx: 0, vy: -760, col: '#ffe478', w: 12, h: 38 });
      [-22, 22].forEach(dx => demoBullets.push({ x: ox + dx, y: oy, vx: dx * 3, vy: -460, col: '#38e8ff', w: 5, h: 16, homing: true }));
    }
  }

  dctx.clearRect(0, 0, W, H);
  // 홀로그램 표적 타겟 링
  dctx.save();
  dctx.strokeStyle = 'rgba(255, 92, 92, 0.75)';
  dctx.lineWidth = 2;
  dctx.beginPath(); dctx.arc(tx, ty, 18, 0, Math.PI * 2); dctx.stroke();
  dctx.beginPath(); dctx.moveTo(tx - 24, ty); dctx.lineTo(tx + 24, ty); dctx.moveTo(tx, ty - 24); dctx.lineTo(tx, ty + 24); dctx.stroke();
  dctx.restore();

  for (let i = demoBullets.length - 1; i >= 0; i--) {
    const b = demoBullets[i];
    if (b.homing) {
      const a = Math.atan2(ty - b.y, tx - b.x);
      b.vx += (Math.cos(a) * 480 - b.vx) * Math.min(1, dt * 8);
      b.vy += (Math.sin(a) * 480 - b.vy) * Math.min(1, dt * 8);
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    dctx.fillStyle = b.col;
    dctx.shadowColor = b.col; dctx.shadowBlur = 10;
    dctx.fillRect(b.x - b.w / 2, b.y - b.h / 2, b.w, b.h);
    dctx.shadowBlur = 0;

    if (Math.hypot(b.x - tx, b.y - ty) < 26 || b.y < 14) {
      for (let k = 0; k < 5; k++) {
        const a = Math.random() * Math.PI * 2;
        demoSparks.push({ x: b.x, y: b.y, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, col: b.col, life: 0.4 });
      }
      demoBullets.splice(i, 1);
    }
  }
  for (let i = demoSparks.length - 1; i >= 0; i--) {
    const sp = demoSparks[i];
    sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt;
    dctx.globalAlpha = Math.max(0, sp.life * 2.5);
    dctx.fillStyle = sp.col;
    dctx.beginPath(); dctx.arc(sp.x, sp.y, 3, 0, Math.PI * 2); dctx.fill();
    if (sp.life <= 0) demoSparks.splice(i, 1);
  }
  dctx.globalAlpha = 1;

  if (demoTimer <= 0) {
    dctx.clearRect(0, 0, W, H);
    demoCanvas.classList.remove('active');
    demoBtn.classList.remove('playing');
  }
}

let lastHangarTs = performance.now();
function animHangar(ts = performance.now()) {
  const dt = Math.min(0.05, (ts - lastHangarTs) / 1000);
  lastHangarTs = ts;
  tickDemo(dt);
  cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
  layerBg.style.transform = `scale(1.16) translate3d(${-cx * 10}px, ${-cy * 8}px, 0)`;
  layerShip.style.transform = `rotateY(${cx * 4.5}deg) rotateX(${-cy * 3.0}deg) translate3d(${-cx * 14}px, ${-cy * 10}px, 0)`;
  holoStage.style.transform = `translate3d(${-cx * 22}px, ${-cy * 14}px, 0)`;

  mctx.clearRect(0, 0, mc.width, mc.height);
  const col = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#38e8ff';
  for (const p of pts) {
    p.x += p.vx - cx * 0.25; p.y += p.vy;
    if (p.y < -8) { p.y = mc.height + 8; p.x = Math.random() * mc.width; }
    if (p.x < -8) p.x = mc.width + 8; if (p.x > mc.width + 8) p.x = -8;
    mctx.beginPath(); mctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    mctx.fillStyle = col; mctx.globalAlpha = p.a; mctx.fill();
  }
  mctx.globalAlpha = 1;
  requestAnimationFrame(animHangar);
}

applyLang();
animHangar();
