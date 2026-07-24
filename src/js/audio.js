export class BreathAudio {
  constructor() {
    this._ctx = null;
    this._gain = null;
    this._volume = 0.15;
    this._muted = false;
    this._ready = false;
  }

  unlock() {
    if (this._ready) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this._ctx = new AC();
    this._gain = this._ctx.createGain();
    this._gain.gain.value = this._muted ? 0 : this._volume;
    this._gain.connect(this._ctx.destination);

    // iOS requires a silent buffer played inside a user-gesture handler
    const buf = this._ctx.createBuffer(1, 1, 22050);
    const src = this._ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this._ctx.destination);
    src.start();

    this._ready = true;
  }

  /* --- public cue triggers --- */

  playInhale(duration) { if (this._ok()) { this._ping(); this._swell(duration, true); } }
  playHold()           { if (this._ok()) this._chime(); }
  playExhale(duration) { if (this._ok()) { this._pingDown(); this._swell(duration, false); } }

  setVolume(v) {
    this._volume = Math.max(0, Math.min(1, v));
    if (this._gain && !this._muted) {
      this._gain.gain.setTargetAtTime(this._volume, this._ctx.currentTime, 0.05);
    }
  }

  setMuted(m) {
    this._muted = m;
    if (this._gain) {
      this._gain.gain.setTargetAtTime(m ? 0 : this._volume, this._ctx.currentTime, 0.05);
    }
  }

  /* --- internal --- */

  _ok() { return this._ready && !this._muted; }

  _swell(dur, rising) {
    const ctx = this._ctx;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'sine';
    filt.type = 'lowpass';

    if (rising) {
      osc.frequency.setValueAtTime(130, t);
      osc.frequency.linearRampToValueAtTime(220, t + dur);
      filt.frequency.setValueAtTime(300, t);
      filt.frequency.linearRampToValueAtTime(900, t + dur);
      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(0.28, t + dur * 0.35);
      env.gain.setValueAtTime(0.28, t + dur * 0.75);
      env.gain.linearRampToValueAtTime(0.001, t + dur);
    } else {
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.linearRampToValueAtTime(110, t + dur);
      filt.frequency.setValueAtTime(900, t);
      filt.frequency.linearRampToValueAtTime(250, t + dur);
      env.gain.setValueAtTime(0.25, t);
      env.gain.linearRampToValueAtTime(0.001, t + dur);
    }

    osc.connect(filt);
    filt.connect(env);
    env.connect(this._gain);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  _chime() {
    const ctx = this._ctx;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, t);       // C5 – warm "love frequency"
    env.gain.setValueAtTime(0.18, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + 1.5);

    osc.connect(env);
    env.connect(this._gain);
    osc.start(t);
    osc.stop(t + 1.6);
  }

  /** Short rising two-note ping to mark the start of inhale.
   *  Routed through its own gain so it cuts through the swell. */
  _ping() {
    const ctx = this._ctx;
    const t = ctx.currentTime;

    // Dedicated ping gain — louder than ambient cues
    const bus = ctx.createGain();
    bus.gain.value = this._volume * 4;          // ~4× master so the ping is prominent
    bus.connect(ctx.destination);

    // Note 1 — bright tap
    const o1 = ctx.createOscillator();
    const e1 = ctx.createGain();
    o1.type = 'triangle';
    o1.frequency.setValueAtTime(660, t);        // E5
    e1.gain.setValueAtTime(0.7, t);
    e1.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o1.connect(e1); e1.connect(bus);
    o1.start(t); o1.stop(t + 0.22);

    // Note 2 — higher confirmation
    const o2 = ctx.createOscillator();
    const e2 = ctx.createGain();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(880, t + 0.12); // A5
    e2.gain.setValueAtTime(0.001, t);
    e2.gain.setValueAtTime(0.6, t + 0.12);
    e2.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o2.connect(e2); e2.connect(bus);
    o2.start(t + 0.12); o2.stop(t + 0.4);
  }

  /** Descending two-note ping to mark the start of exhale */
  _pingDown() {
    const ctx = this._ctx;
    const t = ctx.currentTime;

    const bus = ctx.createGain();
    bus.gain.value = this._volume * 4;
    bus.connect(ctx.destination);

    // Note 1 — high start
    const o1 = ctx.createOscillator();
    const e1 = ctx.createGain();
    o1.type = 'triangle';
    o1.frequency.setValueAtTime(880, t);        // A5
    e1.gain.setValueAtTime(0.7, t);
    e1.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o1.connect(e1); e1.connect(bus);
    o1.start(t); o1.stop(t + 0.22);

    // Note 2 — lower resolution
    const o2 = ctx.createOscillator();
    const e2 = ctx.createGain();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(660, t + 0.12); // E5
    e2.gain.setValueAtTime(0.001, t);
    e2.gain.setValueAtTime(0.6, t + 0.12);
    e2.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o2.connect(e2); e2.connect(bus);
    o2.start(t + 0.12); o2.stop(t + 0.4);
  }
}
