export class BreathAnimator {
  constructor(circleEl, cueTextEl) {
    this._circle = circleEl;
    this._cueText = cueTextEl;
  }

  setPhase(phase) {
    const { type, duration, label } = phase;

    this._circle.classList.remove('inhale', 'exhale', 'hold', 'idle');

    if (type === 'inhale') {
      this._circle.style.transitionDuration = `${duration}s`;
      this._circle.style.transitionTimingFunction = 'cubic-bezier(.4,0,.2,1)';
      void this._circle.offsetWidth;          // force reflow
      this._circle.style.transform = 'scale(1)';
    } else if (type === 'exhale') {
      this._circle.style.transitionDuration = `${duration}s`;
      this._circle.style.transitionTimingFunction = 'cubic-bezier(.4,0,.2,1)';
      void this._circle.offsetWidth;
      this._circle.style.transform = 'scale(.55)';
    } else {
      /* hold – keep current scale, just add glow pulse class */
      this._circle.style.transitionDuration = '0.3s';
    }

    this._circle.classList.add(type);
    this._fadeCue(label);
  }

  reset() {
    this._circle.classList.remove('inhale', 'exhale', 'hold');
    this._circle.style.transitionDuration = '0.6s';
    this._circle.style.transitionTimingFunction = 'ease';
    this._circle.style.transform = '';          // let CSS / idle animation take over
    void this._circle.offsetWidth;
    this._circle.classList.add('idle');
    this._fadeCue('Ready');
  }

  _fadeCue(text) {
    this._cueText.classList.add('fading');
    setTimeout(() => {
      this._cueText.textContent = text;
      this._cueText.classList.remove('fading');
    }, 180);
  }
}
