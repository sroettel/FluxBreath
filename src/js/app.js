import { BreathingEngine, MODES } from './breathing.js';
import { BreathAnimator } from './animations.js';
import { BreathAudio } from './audio.js';
import {
  loadSettings, saveSettings,
  loadPresets, savePreset, deletePreset,
} from './settings.js';

/* ===================================================
   DOM references
   =================================================== */

const appEl           = document.getElementById('app');
const circle          = document.getElementById('breathing-circle');
const cueText         = document.getElementById('cue-text');
const sessionTimeEl   = document.getElementById('session-time');
const breathCountEl   = document.getElementById('breath-count');

const startBtn        = document.getElementById('start-btn');
const resetBtn        = document.getElementById('reset-btn');
const settingsBtn     = document.getElementById('settings-btn');
const overlay         = document.getElementById('settings-overlay');
const closeBtn        = document.getElementById('close-settings');

const modePills       = document.querySelectorAll('.mode-pill');
const themeBtns       = document.querySelectorAll('.theme-btn');

const soundToggle     = document.getElementById('sound-toggle');
const volumeSlider    = document.getElementById('volume-slider');
const volumeValue     = document.getElementById('volume-value');
const wakeLockToggle  = document.getElementById('wake-lock-toggle');

const phaseListEl     = document.getElementById('phase-list');
const addPhaseBtn     = document.getElementById('add-phase-btn');
const presetSelect    = document.getElementById('preset-select');
const presetNameInput = document.getElementById('preset-name');
const savePresetBtn   = document.getElementById('save-preset-btn');
const deletePresetBtn = document.getElementById('delete-preset-btn');

const playIcon  = startBtn.querySelector('.icon-play');
const pauseIcon = startBtn.querySelector('.icon-pause');

/* ===================================================
   State
   =================================================== */

let settings       = loadSettings();
let isRunning      = false;
let isPaused       = false;
let wakeSentinel   = null;

/* ===================================================
   Core modules
   =================================================== */

const engine = new BreathingEngine({
  onPhaseChange(phase) {
    animator.setPhase(phase);
    if (settings.soundEnabled) {
      if (phase.type === 'inhale')     audio.playInhale(phase.duration);
      else if (phase.type === 'exhale') audio.playExhale(phase.duration);
      else                              audio.playHold();
    }
  },
  onTick({ sessionElapsed, cycleCount }) {
    sessionTimeEl.textContent = fmtTime(sessionElapsed);
    breathCountEl.textContent = cycleCount;
  },
  onCycleComplete(n) {
    breathCountEl.textContent = n;
  },
});

const animator = new BreathAnimator(circle, cueText);
const audio    = new BreathAudio();

/* ===================================================
   Init
   =================================================== */

(function init() {
  applySettings(settings);
  renderPhases();
  populatePresets();
  generateNoise();
  registerSW();
})();

function applySettings(s) {
  // theme
  appEl.dataset.theme = s.theme;
  themeBtns.forEach((b) => b.classList.toggle('active', b.dataset.theme === s.theme));

  // mode pills
  modePills.forEach((p) => {
    p.classList.toggle('active', p.dataset.mode === s.mode);
    p.setAttribute('aria-selected', String(p.dataset.mode === s.mode));
  });
  if (s.mode === 'custom') engine.setCustomPhases(s.customPhases);
  else engine.setMode(s.mode);

  // sound
  soundToggle.checked = s.soundEnabled;
  volumeSlider.value  = Math.round(s.volume * 100);
  volumeValue.textContent = `${Math.round(s.volume * 100)}%`;
  audio.setVolume(s.volume);
  audio.setMuted(!s.soundEnabled);

  // wake lock
  wakeLockToggle.checked = s.wakeLock;
}

/* ===================================================
   Helpers
   =================================================== */

function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function generateNoise() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 18;
  }
  ctx.putImageData(img, 0, 0);
  document.querySelector('.noise-overlay').style.backgroundImage = `url(${c.toDataURL()})`;
}

/* ===================================================
   Play / Pause / Reset
   =================================================== */

startBtn.addEventListener('click', () => {
  audio.unlock();

  if (!isRunning) {
    engine.start();
    isRunning = true;
    isPaused  = false;
  } else if (isPaused) {
    engine.resume();
    isPaused = false;
  } else {
    engine.pause();
    isPaused = true;
  }
  syncControls();
  if (isRunning && !isPaused) acquireWake();
  else releaseWake();
});

resetBtn.addEventListener('click', stopSession);

function stopSession() {
  engine.reset();
  animator.reset();
  isRunning = false;
  isPaused  = false;
  sessionTimeEl.textContent = '0:00';
  breathCountEl.textContent = '0';
  syncControls();
  releaseWake();
}

function syncControls() {
  const active = isRunning && !isPaused;
  playIcon.hidden  = active;
  pauseIcon.hidden = !active;
  resetBtn.hidden  = !isRunning;
  startBtn.setAttribute('aria-label',
    active ? 'Pause session' : isRunning ? 'Resume session' : 'Start session');
}

/* ===================================================
   Mode Selection
   =================================================== */

modePills.forEach((pill) => {
  pill.addEventListener('click', () => {
    const mode = pill.dataset.mode;
    settings.mode = mode;
    saveSettings(settings);

    modePills.forEach((p) => {
      p.classList.toggle('active', p.dataset.mode === mode);
      p.setAttribute('aria-selected', String(p.dataset.mode === mode));
    });

    if (isRunning) stopSession();

    if (mode === 'custom') engine.setCustomPhases(settings.customPhases);
    else engine.setMode(mode);
  });
});

/* ===================================================
   Theme
   =================================================== */

themeBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    settings.theme = btn.dataset.theme;
    saveSettings(settings);
    appEl.dataset.theme = btn.dataset.theme;
    themeBtns.forEach((b) => b.classList.toggle('active', b === btn));
  });
});

/* ===================================================
   Sound
   =================================================== */

soundToggle.addEventListener('change', () => {
  settings.soundEnabled = soundToggle.checked;
  audio.setMuted(!settings.soundEnabled);
  saveSettings(settings);
});

volumeSlider.addEventListener('input', () => {
  const v = parseInt(volumeSlider.value, 10) / 100;
  settings.volume = v;
  audio.setVolume(v);
  volumeValue.textContent = `${volumeSlider.value}%`;
  saveSettings(settings);
});

/* ===================================================
   Wake Lock
   =================================================== */

wakeLockToggle.addEventListener('change', () => {
  settings.wakeLock = wakeLockToggle.checked;
  saveSettings(settings);
  if (settings.wakeLock && isRunning && !isPaused) acquireWake();
  else releaseWake();
});

async function acquireWake() {
  if (!settings.wakeLock || !('wakeLock' in navigator)) return;
  try {
    wakeSentinel = await navigator.wakeLock.request('screen');
    wakeSentinel.addEventListener('release', () => { wakeSentinel = null; });
  } catch { /* unavailable */ }
}

function releaseWake() {
  if (wakeSentinel) { wakeSentinel.release(); wakeSentinel = null; }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && isRunning && !isPaused) acquireWake();
});

/* ===================================================
   Settings Panel
   =================================================== */

settingsBtn.addEventListener('click', () => {
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
});

function closePanel() {
  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden', 'true');
}

closeBtn.addEventListener('click', closePanel);
overlay.addEventListener('click', (e) => { if (e.target === overlay) closePanel(); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && overlay.classList.contains('open')) closePanel();
});

/* ===================================================
   Custom Pattern Editor
   =================================================== */

function renderPhases() {
  phaseListEl.innerHTML = '';
  settings.customPhases.forEach((p, i) => phaseListEl.appendChild(buildRow(p, i)));
}

function buildRow(phase, idx) {
  const row = document.createElement('div');
  row.className = 'phase-row';

  const sel = document.createElement('select');
  sel.setAttribute('aria-label', `Phase ${idx + 1} type`);
  for (const opt of ['Inhale', 'Hold', 'Exhale']) {
    const o = document.createElement('option');
    o.value = o.textContent = opt;
    if (phase.label === opt) o.selected = true;
    sel.appendChild(o);
  }

  const inp = document.createElement('input');
  inp.type = 'number'; inp.min = '0.5'; inp.max = '60'; inp.step = '0.5';
  inp.value = phase.duration;
  inp.setAttribute('aria-label', `Phase ${idx + 1} seconds`);

  const unit = document.createElement('span');
  unit.className = 'phase-unit';
  unit.textContent = 's';

  const del = document.createElement('button');
  del.className = 'remove-phase';
  del.textContent = '\u00D7';
  del.setAttribute('aria-label', `Remove phase ${idx + 1}`);

  sel.addEventListener('change', () => commitPhase(idx, sel.value, parseFloat(inp.value)));
  inp.addEventListener('change', () => commitPhase(idx, sel.value, parseFloat(inp.value)));
  del.addEventListener('click', () => removePhase(idx));

  row.append(sel, inp, unit, del);
  return row;
}

function commitPhase(idx, label, dur) {
  settings.customPhases[idx] = { label, duration: Math.max(0.5, dur || 1) };
  saveSettings(settings);
  if (settings.mode === 'custom' && !isRunning) engine.setCustomPhases(settings.customPhases);
}

function removePhase(idx) {
  if (settings.customPhases.length <= 1) return;
  settings.customPhases.splice(idx, 1);
  saveSettings(settings);
  renderPhases();
  if (settings.mode === 'custom' && !isRunning) engine.setCustomPhases(settings.customPhases);
}

addPhaseBtn.addEventListener('click', () => {
  settings.customPhases.push({ label: 'Hold', duration: 4 });
  saveSettings(settings);
  renderPhases();
});

/* ===================================================
   Preset Management
   =================================================== */

function populatePresets() {
  const list = loadPresets();
  presetSelect.innerHTML = '<option value="">— Load Preset —</option>';
  list.forEach((p) => {
    const o = document.createElement('option');
    o.value = o.textContent = p.name;
    presetSelect.appendChild(o);
  });
}

presetSelect.addEventListener('change', () => {
  const name = presetSelect.value;
  if (!name) return;
  const preset = loadPresets().find((p) => p.name === name);
  if (!preset) return;
  settings.customPhases = preset.phases.map((p) => ({ ...p }));
  settings.mode = 'custom';
  saveSettings(settings);
  if (isRunning) stopSession();
  applySettings(settings);
  renderPhases();
  engine.setCustomPhases(settings.customPhases);
});

savePresetBtn.addEventListener('click', () => {
  const name = presetNameInput.value.trim();
  if (!name) return;
  savePreset(name, settings.customPhases.map((p) => ({ ...p })));
  presetNameInput.value = '';
  populatePresets();
});

deletePresetBtn.addEventListener('click', () => {
  const name = presetSelect.value;
  if (!name) return;
  deletePreset(name);
  populatePresets();
});

/* ===================================================
   Service Worker
   =================================================== */

function registerSW() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}
