// ============================================================================
// SKY AEGIS v0.3 — 2.5D 격납고 · 동적 13대 거점 · 성장/저장 · 지형 공명 전투 통합 컨트롤러
// ============================================================================

import { FIGHTERS, ENEMIES, COMMON_BOSSES, REGIONS_13 } from './data.js';
import { resolveSafeRegion, computeDynamicRegions } from './security.js';
import { loadSave, writeSave } from './storage.js';
import { sfx } from './sfx.js';
import { CombatEngine } from './combat.js';

const I18N = {
  ko: {
    btnMap: '13대 거점', btnSortie: '출격',
    statFire: '화력', statSpeed: '기동', statRadar: '레이더',
    actWeapon: '무기 강화', actRadar: '레이더 강화', actSat: '실사 위성',
    btnReward: '🎁 무료 보급 (+600)', btnIap: '💎 파일럿 상점',
    mapTitle: '전국 13대 거점 작전 지도',
    mapSub: '내 본부가 1단계(입문)이며 멀수록 13단계로 강해집니다. 북한·군사보안구역 영구 차단.',
    btnAutoLocate: '📍 현재 위치 안전 본부 자동 탐색',
    btnClose: '닫기', btnPause: '일시정지', btnResume: '전투 재개', btnBack: '격납고 복귀',
    empReady: '⚡ EMP 발동', empCharging: 'EMP',
    victoryTitle: '거점 탈환 성공!', defeatTitle: '기체 귀환 · 재정비',
    btnRevive: '🎬 보상형 부활', btnDouble: '🎬 승리 보상 2배', btnRetry: '다시 출격',
    toastUnlockShip: '해금 완료! 이제 출격할 수 있습니다.',
    toastNeedCr: '크레딧이 부족합니다. 전투나 무료 보급으로 모아보세요!',
    toastUpW: '무기 강화 완료! LV.', toastUpR: '레이더 강화 완료! LV.',
    toastSatOn: '🛰️ 실사 위성지도(Esri) 활성화!', toastSatOff: '🗺️ 전술 레이더 지도(CARTO Dark) 전환',
    toastRew: '🎁 보상형 보급 상자 수령 (+600 CR)', toastIap: '💎 파일럿 상점 (광고 제거 · 시즌 패스 · 기체 스킨)',
    locDenied: '위치 권한 미허용 → 안전 본부 [천안]으로 자동 안내했습니다.',
    locBlocked: '보안·금지 구역 차단 → 가장 가까운 안전 거점으로 자동 안내했습니다.',
    locSafe: '가장 가까운 안전 작전 거점을 본부(1단계)로 설정했습니다.'
  },
  en: {
    btnMap: '13 Hubs', btnSortie: 'Sortie',
    statFire: 'FIRE', statSpeed: 'SPEED', statRadar: 'RADAR',
    actWeapon: 'Weapon Up', actRadar: 'Radar Up', actSat: 'Satellite',
    btnReward: '🎁 Free Supply (+600)', btnIap: '💎 Pilot Shop',
    mapTitle: '13 National Tactical Hubs',
    mapSub: 'Your HQ starts at Tier 1 and scales to Tier 13 by distance. North of MDL & security zones blocked.',
    btnAutoLocate: '📍 Auto-Locate Nearest Safe HQ',
    btnClose: 'Close', btnPause: 'Pause', btnResume: 'Resume', btnBack: 'Hangar',
    empReady: '⚡ FIRE EMP', empCharging: 'EMP',
    victoryTitle: 'SECTOR LIBERATED!', defeatTitle: 'EMERGENCY RETURN',
    btnRevive: '🎬 Reward Revive', btnDouble: '🎬 2x Reward', btnRetry: 'Sortie Again',
    toastUnlockShip: 'Unlocked! Ready for sortie.',
    toastNeedCr: 'Not enough Credits. Earn via combat or Supply Crate!',
    toastUpW: 'Weapon Upgraded! LV.', toastUpR: 'Radar Upgraded! LV.',
    toastSatOn: '🛰️ Real Satellite Imagery Enabled!', toastSatOff: '🗺️ CARTO Dark Tactical Map Enabled',
    toastRew: '🎁 Rewarded Supply Crate (+600 CR)', toastIap: '💎 Pilot Store (Remove Ads · Season Pass · Skins)',
    locDenied: 'Location denied → Routed to Safe HQ [Cheonan].',
    locBlocked: 'Restricted security zone blocked → Routed to nearest safe hub.',
    locSafe: 'Set nearest safe tactical hub as HQ (Tier 1).'
  }
};

const save = loadSave();
sfx.setEnabled(save.soundOn);

let dynamicRegions = computeDynamicRegions(save.hqRegionId);
let lastResultReward = 0;

const layerBg = document.getElementById('layer-bg');
const layerShip = document.getElementById('layer-ship');
const holoStage = document.getElementById('holo-stage');
const radarRing = document.getElementById('radar-ring-overlay');
const bracketL = document.getElementById('bracket-left');
const bracketR = document.getElementById('bracket-right');
const toastEl = document.getElementById('unlock-toast');
const combatStage = document.getElementById('combat-stage');
const mapModal = document.getElementById('map-modal');
const pauseModal = document.getElementById('pause-modal');
const resultModal = document.getElementById('result-modal');

let toastTimer = null;
function showToast(msg, isGold = false) {
  toastEl.textContent = msg;
  toastEl.className = isGold ? 'show gold' : 'show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.className = ''; }, 2500);
}

function getSelectedShip() {
  return FIGHTERS.find(f => f.id === save.selectedShipId) || FIGHTERS[0];
}
function getSelectedRegion() {
  return dynamicRegions.find(r => r.id === save.selectedRegionId) || dynamicRegions[0];
}
function persist() { writeSave(save); }

// 전투 엔진 초기화
const combat = new CombatEngine(document.getElementById('combat-canvas'), {
  onHud(hud) {
    document.getElementById('hud-score').textContent = hud.score.toLocaleString();
    document.getElementById('hud-sector').textContent = `S${hud.sector}/5 · ${hud.kills}/${hud.targetKills}`;
    document.getElementById('hud-hp-bar').style.width = `${(hud.hp / hud.maxHp) * 100}%`;

    // 3열 지형 숙련 미니 바 (MK.1 -> MK.3 자동 진화)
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
  onFinish({ victory, score, region }) {
    if (score > save.highScore) save.highScore = score;
    lastResultReward = victory ? region.rewardCredits : Math.round(score * 0.15);
    save.credits += lastResultReward;
    if (victory && !save.clearedRegions.includes(region.id)) {
      save.clearedRegions.push(region.id);
    }
    persist();
    updateHeader();
    renderRegionList();

    document.getElementById('res-title').textContent = victory ? I18N[save.lang].victoryTitle : I18N[save.lang].defeatTitle;
    document.getElementById('res-detail').textContent =
      `${region[save.lang].city} (LV.${region.tier}) · SCORE ${score.toLocaleString()} · +${lastResultReward} CR`;
    const bonusBtn = document.getElementById('btn-res-bonus');
    bonusBtn.textContent = victory ? I18N[save.lang].btnDouble : I18N[save.lang].btnRevive;
    bonusBtn.dataset.mode = victory ? 'double' : 'revive';
    bonusBtn.disabled = false;
    resultModal.classList.add('open');
  }
});

// 전체 47개 게임 에셋 프리로드
const allAssetUrls = [
  ...FIGHTERS.flatMap(f => [f.showroom, f.sprites.center, f.sprites.left, f.sprites.right]),
  ...ENEMIES.map(e => e.sprite),
  ...COMMON_BOSSES.flatMap(b => [b.sprite, b.pillarSprite]),
  ...REGIONS_13.map(r => r.bossSprite),
  'assets/hangar/overlay_radar_holo_ring.png',
  'assets/hangar/overlay_weapon_bracket.png'
];
combat.preload(allAssetUrls).then(res => {
  const broken = res.filter(r => !r.ok);
  window.__SKY_AEGIS_ASSET_CHECK__ = { total: res.length, brokenCount: broken.length, broken };
});

function updateHeader() {
  document.getElementById('hud-credits').textContent = `CR ${save.credits.toLocaleString()}`;
  document.getElementById('btn-sfx').textContent = save.soundOn ? '🔊' : '🔇';
  const r = getSelectedRegion();
  document.getElementById('active-region-chip').textContent =
    `📍 [LV.${r.tier}] ${r[save.lang].city} · ${r[save.lang].boss}`;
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

  // 출격 버튼: 잠긴 기체면 해금 가격 표시!
  const sortieBtn = document.getElementById('btn-sortie');
  if (unlocked) {
    sortieBtn.textContent = I18N[save.lang].btnSortie;
  } else {
    sortieBtn.textContent = `🔓 ${f.cost} CR`;
  }

  document.getElementById('tag-weapon').textContent = `LV.${save.upgrades.weapon} (${save.upgrades.weapon * 400})`;
  document.getElementById('tag-radar').textContent  = `LV.${save.upgrades.radar} (${save.upgrades.radar * 400})`;
  document.getElementById('tag-sat').textContent    = save.satelliteMapOn ? 'ON' : 'OFF';
  document.getElementById('btn-sat').classList.toggle('on', save.satelliteMapOn);
  radarRing.classList.toggle('gold-mode', save.satelliteMapOn);
  if (!save.satelliteMapOn && save.upgrades.radar > 1) radarRing.classList.add('active');

  document.querySelectorAll('.ship-tab').forEach((el, idx) => el.classList.toggle('active', FIGHTERS[idx].id === shipId));
}

function renderRegionList() {
  dynamicRegions = computeDynamicRegions(save.hqRegionId);
  const list = document.getElementById('region-list');
  list.innerHTML = '';
  dynamicRegions.forEach(r => {
    const card = document.createElement('button');
    card.className = 'region-item' + (r.id === save.selectedRegionId ? ' active' : '');
    const cleared = save.clearedRegions.includes(r.id) ? ' ✅' : '';
    const hqTag = r.isHQ ? ' 🏠HQ' : ` · ${r.distFromHqKm}km`;
    card.innerHTML = `
      <img class="region-boss-thumb" src="${r.bossSprite}" alt="" />
      <div>
        <div class="region-city">[LV.${r.tier}] ${r[save.lang].city}${hqTag}${cleared}</div>
        <div class="region-lm">${r[save.lang].landmark} · ${r.enemyTarget}기 돌파</div>
        <div class="region-boss">BOSS: ${r[save.lang].boss} (+${r.rewardCredits} CR)</div>
      </div>`;
    card.onclick = () => {
      save.selectedRegionId = r.id;
      persist();
      updateHeader();
      renderRegionList();
      mapModal.classList.remove('open');
      showToast(`📍 [LV.${r.tier}] ${r[save.lang].city}`);
    };
    list.appendChild(card);
  });
}

// 버튼 이벤트
document.getElementById('btn-lang').onclick = () => {
  save.lang = save.lang === 'ko' ? 'en' : 'ko';
  persist();
  applyLang();
};
document.getElementById('btn-sfx').onclick = () => {
  save.soundOn = !save.soundOn;
  sfx.setEnabled(save.soundOn);
  persist();
  updateHeader();
};
document.getElementById('btn-map').onclick = () => mapModal.classList.add('open');
document.getElementById('btn-map-close').onclick = () => mapModal.classList.remove('open');

document.getElementById('btn-auto-locate').onclick = () => {
  const applyRes = res => {
    save.hqRegionId = res.region.id;
    save.selectedRegionId = res.region.id;
    persist();
    renderRegionList();
    updateHeader();
    if (res.reason === 'north_korea_blocked' || res.reason === 'security_facility_blocked') {
      showToast(I18N[save.lang].locBlocked, true);
    } else if (res.reason === 'permission_denied') {
      showToast(I18N[save.lang].locDenied);
    } else {
      showToast(`${I18N[save.lang].locSafe} [${res.region[save.lang].city}]`);
    }
  };
  if (!navigator.geolocation) return applyRes(resolveSafeRegion(null, null));
  navigator.geolocation.getCurrentPosition(
    pos => applyRes(resolveSafeRegion(pos.coords.latitude, pos.coords.longitude)),
    () => applyRes(resolveSafeRegion(null, null)),
    { timeout: 4500 }
  );
};

// 크레딧 성장 업그레이드 (무기 · 레이더) & 실사 위성 토글
document.getElementById('btn-weapon').onclick = () => {
  const cost = save.upgrades.weapon * 400;
  if (save.credits < cost) return showToast(I18N[save.lang].toastNeedCr);
  save.credits -= cost;
  save.upgrades.weapon = Math.min(5, save.upgrades.weapon + 1);
  persist();
  sfx.pickup();
  bracketL.classList.add('active'); bracketR.classList.add('active');
  setTimeout(() => { bracketL.classList.remove('active'); bracketR.classList.remove('active'); }, 2200);
  updateHeader(); selectShip(save.selectedShipId, false);
  showToast(I18N[save.lang].toastUpW + save.upgrades.weapon);
};

document.getElementById('btn-radar').onclick = () => {
  const cost = save.upgrades.radar * 400;
  if (save.credits < cost) return showToast(I18N[save.lang].toastNeedCr);
  save.credits -= cost;
  save.upgrades.radar = Math.min(5, save.upgrades.radar + 1);
  persist();
  sfx.pickup();
  radarRing.classList.add('active');
  updateHeader(); selectShip(save.selectedShipId, false);
  showToast(I18N[save.lang].toastUpR + save.upgrades.radar);
};

document.getElementById('btn-sat').onclick = () => {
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

document.getElementById('btn-reward').onclick = () => {
  save.credits += 600; persist(); sfx.pickup(); updateHeader();
  showToast(I18N[save.lang].toastRew);
};
document.getElementById('btn-iap').onclick = () => showToast(I18N[save.lang].toastIap, true);

// 출격 또는 기체 해금
function launchSortie() {
  const f = getSelectedShip();
  if (!save.unlockedShips.includes(f.id)) {
    if (save.credits < f.cost) return showToast(I18N[save.lang].toastNeedCr);
    save.credits -= f.cost;
    save.unlockedShips.push(f.id);
    if (f.unlocksSatellite) save.satelliteMapOn = true;
    persist();
    sfx.solarOverdrive();
    renderShipSelector();
    updateHeader();
    selectShip(f.id, false);
    showToast(`${f[save.lang].name} ${I18N[save.lang].toastUnlockShip}`, true);
    return;
  }

  resultModal.classList.remove('open');
  pauseModal.classList.remove('open');
  combatStage.classList.add('open');
  const r = getSelectedRegion();
  document.getElementById('hud-region-tag').textContent = `[LV.${r.tier}] ${r[save.lang].city}`;
  combat.start({
    fighter: f,
    region: r,
    upgrades: save.upgrades,
    useSatellite: save.satelliteMapOn,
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
    resultModal.classList.remove('open');
    combat.revivePlayer();
  } else {
    e.currentTarget.disabled = true;
    save.credits += lastResultReward;
    persist();
    updateHeader();
    sfx.pickup();
    showToast(`🎬 +${lastResultReward} CR (2x)`, true);
  }
};

// 2.5D 패럴랙스 & 안개 입자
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
  pts = Array.from({ length: 26 }, () => ({
    x: Math.random() * mc.width, y: Math.random() * mc.height,
    r: Math.random() * 1.8 + 0.6, vx: (Math.random() - 0.5) * 0.25, vy: -Math.random() * 0.3 - 0.08, a: Math.random() * 0.5 + 0.15
  }));
}
window.addEventListener('resize', resizeMist);
resizeMist();

function animHangar() {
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
