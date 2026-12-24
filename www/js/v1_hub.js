// ============================================================================
// SKY AEGIS v1.0 — 3-Version Showcase Hub Controller
// ============================================================================

import { V1ShowcaseEngine, MODE_CONFIGS, V1_FIGHTERS } from './v1_engine.js';
import { audio } from './v1_audio.js';

const combatScreen = document.getElementById('combat-screen');
const draftModal   = document.getElementById('draft-modal');
const resultModal  = document.getElementById('result-modal');
const topAlert     = document.getElementById('top-alert');
const dockMil      = document.getElementById('dock-military');
const dockBul      = document.getElementById('dock-bullethell');

let activeMode = 'military';
let selectedFighterId = 1;
let soundOn = true;
let alertTimer = null;

function renderFighterStrip() {
  const strip = document.getElementById('fighter-strip');
  const label = document.getElementById('picked-weapon-label');
  if (!strip) return;
  strip.innerHTML = '';
  V1_FIGHTERS.forEach(f => {
    const b = document.createElement('button');
    b.className = 'f-chip' + (f.id === selectedFighterId ? ' active' : '');
    b.innerHTML = `<img src="${f.sprites.center}" alt="" /><span>${f.id}호기</span>`;
    b.onclick = () => {
      selectedFighterId = f.id;
      renderFighterStrip();
    };
    strip.appendChild(b);
  });
  const cur = V1_FIGHTERS.find(f => f.id === selectedFighterId) || V1_FIGHTERS[0];
  if (label) label.textContent = `⚔️ ${cur.name} — ${cur.weaponName}`;
}
renderFighterStrip();

function showAlert(txt, danger = false) {
  topAlert.textContent = txt;
  topAlert.className = danger ? 'show danger' : 'show';
  clearTimeout(alertTimer);
  alertTimer = setTimeout(() => { topAlert.className = ''; }, 2400);
}

const engine = new V1ShowcaseEngine(document.getElementById('v1-canvas'), {
  onAlert: showAlert,
  onHud(h) {
    document.getElementById('hud-score').textContent = h.score.toLocaleString();
    document.getElementById('hud-prog').textContent = h.boss ? 'BOSS BATTLE' : `${h.kills} / ${h.bossThreshold}`;
    document.getElementById('hp-fill').style.width = `${(h.hp / h.maxHp) * 100}%`;

    const bw = document.getElementById('boss-bar-wrap');
    if (h.boss) {
      bw.style.display = 'block';
      const pTxt = h.boss.partsLeft > 0 ? ` · 파괴 부위 ${h.boss.partsLeft}` : '';
      document.getElementById('boss-bar-name').textContent = `${h.boss.name}${pTxt}`;
      document.getElementById('boss-bar-fill').style.width = `${h.boss.hpPct * 100}%`;
    } else {
      bw.style.display = 'none';
    }

    if (h.mode === 'military') {
      const setSkill = (id, pct, label) => {
        const b = document.getElementById(id);
        b.classList.toggle('ready', pct >= 100);
        b.querySelector('span').textContent = pct >= 100 ? 'READY!' : `${Math.floor(pct)}%`;
        b.querySelector('b').textContent = label;
      };
      setSkill('btn-sk-nuke', h.skills.nuke, '☢️ 핵폭격');
      setSkill('btn-sk-emp', h.skills.emp, '🛡️ EMP');
      setSkill('btn-sk-barrage', h.skills.barrage, '🎯 궤도포격');
    } else if (h.mode === 'bullethell') {
      document.getElementById('bul-combo').textContent = `GRAZE ${h.graze} · x${h.combo}`;
      const sm = document.getElementById('btn-slowmo');
      sm.classList.toggle('ready', h.slowmoPct >= 30 || h.slowmoActive);
      sm.querySelector('span').textContent = h.slowmoActive ? 'SLOW ON' : `${h.slowmoPct}%`;
      const hy = document.getElementById('btn-hyper');
      hy.classList.toggle('ready', h.hyperPct >= 100);
      hy.querySelector('span').textContent = h.hyperPct >= 100 ? 'OVERDRIVE!' : `${h.hyperPct}%`;
    }
  },
  onCyberDraft(cards) {
    const list = document.getElementById('draft-list');
    list.innerHTML = '';
    cards.forEach(c => {
      const btn = document.createElement('button');
      btn.className = 'draft-card';
      btn.innerHTML = `<h3>${c.icon} ${c.title}</h3><p>${c.desc}</p>`;
      btn.onclick = () => {
        draftModal.classList.remove('open');
        engine.applyCyberCard(c.id);
        showAlert(`⚡ 전술 적용: ${c.title}`, false);
      };
      list.appendChild(btn);
    });
    draftModal.classList.add('open');
  },
  onFinish({ victory, mode, score }) {
    document.getElementById('res-title').textContent = victory ? '🏆 작전 완수 · 거대 보스 격파!' : '⚠️ 기체 귀환';
    document.getElementById('res-sub').textContent = `${MODE_CONFIGS[mode].title} · SCORE ${score.toLocaleString()}`;
    resultModal.classList.add('open');
  }
});

engine.preload();

function launchMode(modeId) {
  activeMode = modeId;
  resultModal.classList.remove('open');
  draftModal.classList.remove('open');
  combatScreen.classList.add('open');
  dockMil.classList.toggle('active', modeId === 'military');
  dockBul.classList.toggle('active', modeId === 'bullethell');
  document.getElementById('hud-mode-tag').textContent =
    modeId === 'military' ? 'A · 밀리터리 SF' : (modeId === 'cyberpunk' ? 'B · 사이버펑크' : 'C · 초고속 탄막');
  engine.start(modeId, selectedFighterId);
}

document.querySelectorAll('[data-launch]').forEach(btn => {
  btn.onclick = () => launchMode(btn.getAttribute('data-launch'));
});

document.getElementById('btn-sound').onclick = e => {
  soundOn = !soundOn;
  audio.setEnabled(soundOn);
  e.currentTarget.textContent = soundOn ? '🔊 사운드 ON' : '🔇 음소거';
};

document.getElementById('btn-exit').onclick = () => {
  engine.stop();
  combatScreen.classList.remove('open');
  draftModal.classList.remove('open');
  resultModal.classList.remove('open');
};

document.getElementById('btn-sk-nuke').onclick = () => engine.useSkill('nuke');
document.getElementById('btn-sk-emp').onclick = () => engine.useSkill('emp');
document.getElementById('btn-sk-barrage').onclick = () => engine.useSkill('barrage');
document.getElementById('btn-slowmo').onclick = () => engine.triggerSlowmo();
document.getElementById('btn-hyper').onclick = () => engine.triggerHyper();

document.getElementById('btn-res-retry').onclick = () => launchMode(activeMode);
document.getElementById('btn-res-hub').onclick = () => {
  resultModal.classList.remove('open');
  combatScreen.classList.remove('open');
};

// 앱 전환 / 뒤로가기 자동 일시정지
window.__SKY_AEGIS_AUTO_PAUSE__ = () => { if (engine.running) engine.setPaused(true); };
document.addEventListener('visibilitychange', () => {
  if (document.hidden && engine.running) engine.setPaused(true);
});

// URL 파라미터로 바로 진입 지원 (?mode=military | cyberpunk | bullethell)
const params = new URLSearchParams(window.location.search);
const m = params.get('mode');
if (m && MODE_CONFIGS[m]) launchMode(m);
