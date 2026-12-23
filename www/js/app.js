// ============================================================================
// SKY AEGIS — 2.5D 격납고 쇼룸 · 전국 13대 거점 작전 지도 · 전투 통합 컨트롤러
// ============================================================================

import { FIGHTERS, ENEMIES, COMMON_BOSSES, REGIONS_13 } from './data.js';
import { resolveSafeRegion } from './security.js';
import { CombatEngine } from './combat.js';

const I18N = {
  ko: {
    btnMap: '13대 거점 지도', btnSortie: '출격', dragHint: '드래그 · 2.5D 시점',
    statFire: '화력', statSpeed: '기동', statRadar: '레이더',
    actWeapon: '무기 장착', actRadar: '레이더 강화', actSat: '위성 해금',
    btnReward: '🎁 무료 보급 상자', btnIap: '💎 파일럿 상점',
    mapTitle: '전국 13대 거점 작전 지도',
    mapSub: '북한(휴전선 이북) 및 국내 군사·보안 시설은 영구 차단됩니다.',
    btnAutoLocate: '📍 현재 위치 안전 거점 자동 탐색',
    btnClose: '닫기',
    btnBack: '복귀',
    empReady: '⚡ AEGIS EMP 발동',
    empCharging: 'EMP 충전 중',
    victoryTitle: '거점 탈환 성공!',
    defeatTitle: '기체 귀환 · 재정비 필요',
    btnReturnHangar: '격납고로 복귀',
    btnNextSortie: '다시 출격',
    toastWOn: '무기 슬롯 홀로그램 록온 활성화 (멀티샷 강화)',
    toastWOff: '무기 슬롯 강조 해제',
    toastR: '전술 레이더 홀로그램 강화 LV.',
    toastSat: '✨ 실물 위성 레이더 황금 스캔 가동',
    toastRew: '🎁 보상형 보급 상자 (+500 크레딧 · 격납고 전용)',
    toastIap: '💎 파일럿 상점 (격납고 전용 · 전투 무광고)',
    locDenied: '위치 권한 미허용 → 안전 본부 [천안]으로 자동 안내했습니다.',
    locBlocked: '보안·금지 구역 차단 → 가장 가까운 안전 거점으로 자동 안내했습니다.',
    locSafe: '가장 가까운 안전 작전 거점으로 연결되었습니다.'
  },
  en: {
    btnMap: '13-Region Map', btnSortie: 'Sortie', dragHint: 'Drag · 2.5D View',
    statFire: 'FIRE', statSpeed: 'SPEED', statRadar: 'RADAR',
    actWeapon: 'Weapon Slot', actRadar: 'Radar Up', actSat: 'Sat Unlock',
    btnReward: '🎁 Supply Crate', btnIap: '💎 Pilot Shop',
    mapTitle: '13 National Tactical Hubs',
    mapSub: 'North of DMZ & restricted military/security zones are permanently blocked.',
    btnAutoLocate: '📍 Auto-Locate Nearest Safe Hub',
    btnClose: 'Close',
    btnBack: 'Hangar',
    empReady: '⚡ FIRE AEGIS EMP',
    empCharging: 'EMP Charging',
    victoryTitle: 'SECTOR LIBERATED!',
    defeatTitle: 'EMERGENCY RETURN',
    btnReturnHangar: 'Return to Hangar',
    btnNextSortie: 'Sortie Again',
    toastWOn: 'Weapon Hardpoint Lock-On Active (Multi-shot+)',
    toastWOff: 'Weapon Highlight Off',
    toastR: 'Tactical Radar Upgraded LV.',
    toastSat: '✨ Satellite Radar Golden Scan Active',
    toastRew: '🎁 Rewarded Supply Crate (+500 Cr · Hangar Only)',
    toastIap: '💎 Pilot Store (Hangar Only · Ad-Free Combat)',
    locDenied: 'Location denied → Routed to Safe HQ [Cheonan].',
    locBlocked: 'Restricted security zone blocked → Routed to nearest safe hub.',
    locSafe: 'Connected to nearest safe tactical hub.'
  }
};

let lang = 'ko';
let currentShipIdx = 0;
let currentRegionIdx = 0; // 기본 천안 본부
let weaponOn = false;
let radarLevel = 0;
let satUnlocked = false;
let credits = 1200;
let clearedRegions = new Set();

const layerBg = document.getElementById('layer-bg');
const layerShip = document.getElementById('layer-ship');
const holoStage = document.getElementById('holo-stage');
const radarRing = document.getElementById('radar-ring-overlay');
const bracketL = document.getElementById('bracket-left');
const bracketR = document.getElementById('bracket-right');
const toastEl = document.getElementById('unlock-toast');
const combatStage = document.getElementById('combat-stage');
const mapModal = document.getElementById('map-modal');
const resultModal = document.getElementById('result-modal');

let toastTimer = null;
function showToast(msg, isGold = false) {
  toastEl.textContent = msg;
  toastEl.className = isGold ? 'show gold' : 'show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.className = ''; }, 2600);
}

// 전투 엔진 초기화 & 전체 30종 이미지 프리로드
const combat = new CombatEngine(document.getElementById('combat-canvas'), {
  onHud(hud) {
    document.getElementById('hud-score').textContent = hud.score.toLocaleString();
    document.getElementById('hud-hp-bar').style.width = `${(hud.hp / hud.maxHp) * 100}%`;
    const empBtn = document.getElementById('btn-emp');
    empBtn.disabled = hud.emp < 100;
    empBtn.classList.toggle('ready', hud.emp >= 100);
    empBtn.textContent = hud.emp >= 100 ? I18N[lang].empReady : `${I18N[lang].empCharging} (${hud.emp}%)`;

    const bossBarWrap = document.getElementById('hud-boss-wrap');
    if (hud.bossHpPct > 0) {
      bossBarWrap.style.display = 'block';
      document.getElementById('hud-boss-name').textContent = hud.bossName;
      document.getElementById('hud-boss-fill').style.width = `${hud.bossHpPct * 100}%`;
    } else {
      bossBarWrap.style.display = 'none';
    }
  },
  onFinish({ victory, score, region }) {
    if (victory) {
      clearedRegions.add(region.id);
      credits += 800;
      updateCredits();
    }
    document.getElementById('res-title').textContent = victory ? I18N[lang].victoryTitle : I18N[lang].defeatTitle;
    document.getElementById('res-detail').textContent = `${region[lang].city} · ${region[lang].boss} · SCORE ${score.toLocaleString()}`;
    resultModal.classList.add('open');
    renderRegionList();
  }
});

// 모든 30종 전투 에셋 URL 프리로드
const allAssetUrls = [
  ...FIGHTERS.flatMap(f => [f.showroom, f.sprites.center, f.sprites.left, f.sprites.right]),
  ...ENEMIES.map(e => e.sprite),
  ...COMMON_BOSSES.flatMap(b => [b.sprite, b.pillarSprite]),
  ...REGIONS_13.map(r => r.bossSprite),
  'assets/hangar/overlay_radar_holo_ring.png',
  'assets/hangar/overlay_weapon_bracket.png'
];
combat.preload(allAssetUrls).then(results => {
  const broken = results.filter(r => !r.ok);
  window.__SKY_AEGIS_ASSET_CHECK__ = { total: results.length, brokenCount: broken.length, broken };
});

function updateCredits() {
  document.getElementById('hud-credits').textContent = `CR ${credits.toLocaleString()}`;
}

function applyLang() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const k = el.getAttribute('data-i18n');
    if (I18N[lang][k]) el.textContent = I18N[lang][k];
  });
  renderShipSelector();
  renderRegionList();
  selectShip(currentShipIdx, false);
  updateRegionChip();
}

function updateRegionChip() {
  const r = REGIONS_13[currentRegionIdx];
  document.getElementById('active-region-chip').textContent = `📍 ${r[lang].city} · ${r[lang].boss}`;
}

function renderShipSelector() {
  const wrap = document.getElementById('ship-selector');
  wrap.innerHTML = '';
  FIGHTERS.forEach((f, idx) => {
    const b = document.createElement('button');
    b.className = 'ship-tab' + (idx === currentShipIdx ? ' active' : '');
    b.innerHTML = `<img class="ship-thumb" src="${f.showroom}" alt="" /><div class="tab-name">${f[lang].name}</div>`;
    b.onclick = () => selectShip(idx, true);
    wrap.appendChild(b);
  });
}

function selectShip(idx, fx = true) {
  currentShipIdx = idx;
  const f = FIGHTERS[idx];
  document.documentElement.style.setProperty('--accent', f.accent);
  document.documentElement.style.setProperty('--accent-glow', f.glow);

  layerBg.style.backgroundImage = `url('${f.showroom}')`;
  if (fx) {
    layerShip.style.opacity = '0.35';
    setTimeout(() => { layerShip.style.backgroundImage = `url('${f.showroom}')`; layerShip.style.opacity = '1'; }, 100);
  } else {
    layerShip.style.backgroundImage = `url('${f.showroom}')`;
  }

  document.getElementById('ship-tier').textContent = f[lang].tier;
  document.getElementById('ship-name').textContent = f[lang].name;
  document.getElementById('ship-desc').textContent = f[lang].desc;

  const fire = Math.min(100, f.stats.fire + (weaponOn ? 8 : 0));
  const radar = Math.min(100, f.stats.radar + radarLevel * 6);
  document.getElementById('val-fire').textContent = fire;
  document.getElementById('val-speed').textContent = f.stats.speed;
  document.getElementById('val-radar').textContent = radar;
  document.getElementById('bar-fire').style.width = fire + '%';
  document.getElementById('bar-speed').style.width = f.stats.speed + '%';
  document.getElementById('bar-radar').style.width = radar + '%';

  document.querySelectorAll('.ship-tab').forEach((el, i) => el.classList.toggle('active', i === idx));
}

function renderRegionList() {
  const list = document.getElementById('region-list');
  list.innerHTML = '';
  REGIONS_13.forEach((r, idx) => {
    const card = document.createElement('button');
    card.className = 'region-item' + (idx === currentRegionIdx ? ' active' : '');
    const clearedBadge = clearedRegions.has(r.id) ? ' ✅' : '';
    card.innerHTML = `
      <img class="region-boss-thumb" src="${r.bossSprite}" alt="" />
      <div class="region-info">
        <div class="region-city">${r[lang].city}${clearedBadge}</div>
        <div class="region-lm">${r[lang].landmark}</div>
        <div class="region-boss">BOSS: ${r[lang].boss}</div>
      </div>`;
    card.onclick = () => {
      currentRegionIdx = idx;
      updateRegionChip();
      renderRegionList();
      mapModal.classList.remove('open');
      showToast(`📍 ${r[lang].city} (${r[lang].boss})`);
    };
    list.appendChild(card);
  });
}

// 버튼 이벤트
document.getElementById('btn-lang').onclick = () => { lang = lang === 'ko' ? 'en' : 'ko'; applyLang(); };
document.getElementById('btn-map').onclick = () => mapModal.classList.add('open');
document.getElementById('btn-map-close').onclick = () => mapModal.classList.remove('open');

document.getElementById('btn-auto-locate').onclick = () => {
  if (!navigator.geolocation) {
    const res = resolveSafeRegion(null, null);
    currentRegionIdx = res.region.id - 1;
    updateRegionChip(); renderRegionList();
    showToast(I18N[lang].locDenied);
    return;
  }
  navigator.geolocation.getCurrentPosition(
    pos => {
      const res = resolveSafeRegion(pos.coords.latitude, pos.coords.longitude);
      currentRegionIdx = res.region.id - 1;
      updateRegionChip(); renderRegionList();
      if (res.reason === 'north_korea_blocked' || res.reason === 'security_facility_blocked') {
        showToast(I18N[lang].locBlocked, true);
      } else {
        showToast(`${I18N[lang].locSafe} [${res.region[lang].city}]`);
      }
    },
    () => {
      const res = resolveSafeRegion(null, null);
      currentRegionIdx = res.region.id - 1;
      updateRegionChip(); renderRegionList();
      showToast(I18N[lang].locDenied);
    },
    { timeout: 4000 }
  );
};

document.getElementById('btn-weapon').onclick = () => {
  weaponOn = !weaponOn;
  document.getElementById('btn-weapon').classList.toggle('on', weaponOn);
  document.getElementById('tag-weapon').textContent = weaponOn ? 'LOCKED' : 'OFF';
  bracketL.classList.toggle('active', weaponOn);
  bracketR.classList.toggle('active', weaponOn);
  selectShip(currentShipIdx, false);
  showToast(weaponOn ? I18N[lang].toastWOn : I18N[lang].toastWOff);
};

document.getElementById('btn-radar').onclick = () => {
  radarLevel = (radarLevel % 3) + 1;
  document.getElementById('btn-radar').classList.add('on');
  document.getElementById('tag-radar').textContent = 'LV.' + radarLevel;
  satUnlocked = false;
  document.getElementById('btn-sat').classList.remove('on');
  radarRing.classList.remove('gold-mode');
  radarRing.classList.add('active');
  selectShip(currentShipIdx, false);
  showToast(I18N[lang].toastR + radarLevel);
};

document.getElementById('btn-sat').onclick = () => {
  satUnlocked = !satUnlocked;
  document.getElementById('btn-sat').classList.toggle('on', satUnlocked);
  if (satUnlocked) {
    radarRing.classList.remove('active');
    radarRing.classList.add('gold-mode');
    ['wave-1', 'wave-2', 'wave-3'].forEach((id, k) => {
      const w = document.getElementById(id);
      w.classList.remove('fire'); void w.offsetWidth;
      setTimeout(() => w.classList.add('fire'), k * 220);
    });
    showToast(I18N[lang].toastSat, true);
  } else {
    radarRing.classList.remove('gold-mode');
    if (radarLevel > 0) radarRing.classList.add('active');
  }
};

document.getElementById('btn-reward').onclick = () => {
  credits += 500; updateCredits();
  showToast(I18N[lang].toastRew);
};
document.getElementById('btn-iap').onclick = () => showToast(I18N[lang].toastIap, true);

// 전투 출격 & 복귀
function launchSortie() {
  resultModal.classList.remove('open');
  combatStage.classList.add('open');
  const fighter = FIGHTERS[currentShipIdx];
  const region = REGIONS_13[currentRegionIdx];
  document.getElementById('hud-region-tag').textContent = `${region[lang].city} · ${fighter[lang].name}`;
  combat.start({ fighter, region, weaponPower: weaponOn ? 2 : 1, lang });
}

document.getElementById('btn-sortie').onclick = launchSortie;
document.getElementById('btn-res-retry').onclick = launchSortie;
document.getElementById('btn-emp').onclick = () => combat.triggerEmp();
document.getElementById('btn-back-hangar').onclick = () => {
  combat.stop();
  combatStage.classList.remove('open');
};
document.getElementById('btn-res-hangar').onclick = () => {
  resultModal.classList.remove('open');
  combat.stop();
  combatStage.classList.remove('open');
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
  mc.width = vp.clientWidth || 420; mc.height = vp.clientHeight || 360;
  pts = Array.from({ length: 28 }, () => ({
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

// 초기 실행
updateCredits();
applyLang();
animHangar();
