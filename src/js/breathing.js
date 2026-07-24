export const MODES = {
  box: {
    name: 'Box Breathing',
    phases: [
      { label: 'Inhale', type: 'inhale', duration: 4 },
      { label: 'Hold', type: 'hold', duration: 4 },
      { label: 'Exhale', type: 'exhale', duration: 4 },
      { label: 'Hold', type: 'hold', duration: 4 },
    ],
  },
  478: {
    name: '4-7-8 Breathing',
    phases: [
      { label: 'Inhale', type: 'inhale', duration: 4 },
      { label: 'Hold', type: 'hold', duration: 7 },
      { label: 'Exhale', type: 'exhale', duration: 8 },
    ],
  },
  resonant: {
    name: 'Resonant Breathing',
    phases: [
      { label: 'Inhale', type: 'inhale', duration: 5.5 },
      { label: 'Exhale', type: 'exhale', duration: 5.5 },
    ],
  },
};

export class BreathingEngine {
  constructor({ onPhaseChange, onTick, onCycleComplete }) {
    this._onPhaseChange = onPhaseChange;
    this._onTick = onTick;
    this._onCycleComplete = onCycleComplete;

    this.phases = MODES.box.phases;
    this.phaseIndex = 0;
    this.cycleCount = 0;
    this.running = false;
    this.paused = false;

    this._sessionStart = 0;
    this._phaseStart = 0;
    this._pausedAt = 0;
    this._totalPaused = 0;
    this._raf = null;
  }

  setMode(name) {
    const m = MODES[name];
    if (m) this.phases = m.phases;
  }

  setCustomPhases(raw) {
    const mapped = raw
      .filter((p) => p.duration > 0)
      .map((p) => ({
        label: p.label,
        type: inferType(p.label),
        duration: Math.max(0.5, Number(p.duration) || 1),
      }));
    this.phases = mapped.length ? mapped : MODES.box.phases;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.paused = false;
    this.phaseIndex = 0;
    this.cycleCount = 0;
    this._totalPaused = 0;

    const now = performance.now();
    this._sessionStart = now;
    this._phaseStart = now;

    this._onPhaseChange(this.currentPhase, 0);
    this._tick();
  }

  pause() {
    if (!this.running || this.paused) return;
    this.paused = true;
    this._pausedAt = performance.now();
    this._cancelRaf();
  }

  resume() {
    if (!this.running || !this.paused) return;
    const gap = performance.now() - this._pausedAt;
    this._totalPaused += gap;
    this._phaseStart += gap;
    this.paused = false;
    this._tick();
  }

  reset() {
    this.running = false;
    this.paused = false;
    this.phaseIndex = 0;
    this.cycleCount = 0;
    this._totalPaused = 0;
    this._cancelRaf();
  }

  get currentPhase() {
    return this.phases[this.phaseIndex] || this.phases[0];
  }

  /* ---- internal ---- */

  _tick() {
    if (!this.running || this.paused) return;

    const now = performance.now();
    const phaseElapsed = (now - this._phaseStart) / 1000;
    const phase = this.currentPhase;
    const progress = Math.min(phaseElapsed / phase.duration, 1);
    const sessionElapsed = (now - this._sessionStart - this._totalPaused) / 1000;

    this._onTick({ phase, progress, phaseElapsed, sessionElapsed, cycleCount: this.cycleCount });

    if (phaseElapsed >= phase.duration) {
      this._advance();
    } else {
      this._raf = requestAnimationFrame(() => this._tick());
    }
  }

  _advance() {
    this.phaseIndex++;
    if (this.phaseIndex >= this.phases.length) {
      this.phaseIndex = 0;
      this.cycleCount++;
      this._onCycleComplete(this.cycleCount);
    }
    this._phaseStart = performance.now();
    this._onPhaseChange(this.currentPhase, this.phaseIndex);
    this._raf = requestAnimationFrame(() => this._tick());
  }

  _cancelRaf() {
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = null;
    }
  }
}

function inferType(label) {
  const l = (label || '').toLowerCase().trim();
  if (l === 'inhale' || l === 'breathe in') return 'inhale';
  if (l === 'exhale' || l === 'breathe out') return 'exhale';
  return 'hold';
}
