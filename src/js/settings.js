const SCHEMA = 1;
const SETTINGS_KEY = 'fluxbreath';
const PRESETS_KEY = 'fluxbreath_presets';

const DEFAULTS = {
  version: SCHEMA,
  mode: 'box',
  theme: 'ember',
  soundEnabled: true,
  volume: 0.15,
  wakeLock: true,
  customPhases: [
    { label: 'Inhale', duration: 4 },
    { label: 'Hold', duration: 4 },
    { label: 'Exhale', duration: 4 },
    { label: 'Hold', duration: 4 },
  ],
};

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return structuredClone(DEFAULTS);
    const data = JSON.parse(raw);
    if (data.version !== SCHEMA) return migrate(data);
    return { ...DEFAULTS, ...data };
  } catch {
    return structuredClone(DEFAULTS);
  }
}

export function saveSettings(s) {
  s.version = SCHEMA;
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

function migrate(data) {
  return { ...DEFAULTS, ...data, version: SCHEMA };
}

export function loadPresets() {
  try {
    const raw = localStorage.getItem(PRESETS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function savePreset(name, phases) {
  const list = loadPresets();
  const idx = list.findIndex((p) => p.name === name);
  if (idx >= 0) list[idx].phases = phases;
  else list.push({ name, phases });
  localStorage.setItem(PRESETS_KEY, JSON.stringify(list));
}

export function deletePreset(name) {
  const list = loadPresets().filter((p) => p.name !== name);
  localStorage.setItem(PRESETS_KEY, JSON.stringify(list));
}
