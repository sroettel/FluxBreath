# 🌬️ FluxBreath

A minimal, ambient breathing companion built as a **Progressive Web App**. Installs on your iPhone home screen and behaves like a native app — no App Store required.

![Vanilla JS](https://img.shields.io/badge/Vanilla_JS-zero_deps-f7df1e?style=flat-square)
![PWA](https://img.shields.io/badge/PWA-offline_ready-5a0fc8?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)

## Features

- **One animated circle** — smooth GPU-accelerated breathing guide with glow pulse
- **4 breathing modes** — Box (4-4-4-4), 4-7-8, Resonant (5.5-5.5), and fully custom
- **Unlimited custom patterns** — define any number of phases, save and load presets
- **4 color themes** — Calm, Focus, Sleep, Sunset Ember with smooth gradient transitions
- **Audio cues** — rising/falling ping on inhale/exhale, soft chime on hold, ambient swell tones
- **Offline-first** — service worker caches the full app shell
- **iPhone-native feel** — standalone display, safe-area notch support, wake lock
- **Accessible** — reduced-motion support, ARIA labels, keyboard navigation

## Quick Start

```bash
# Clone
git clone https://github.com/sroettel/FluxBreath.git
cd FluxBreath

# Serve (any static server works)
npx serve . -l 3000
```

Open **http://localhost:3000** in your browser.

### Install on iPhone

1. Open the URL in **Safari**
2. Tap **Share** → **Add to Home Screen**
3. Launch from home screen — runs full-screen without Safari UI

## Project Structure

```
FluxBreath/
├── index.html              # App shell with PWA meta tags
├── manifest.json           # Web app manifest (standalone, icons)
├── sw.js                   # Service worker (cache-first offline)
├── .gitignore
├── icons/
│   ├── icon-192.svg        # App icon (192×192)
│   └── icon-512.svg        # App icon (512×512)
└── src/
    ├── css/
    │   └── app.css          # Design tokens, themes, animations, layout
    └── js/
        ├── app.js           # Main orchestrator — wires UI, controls, settings
        ├── breathing.js     # Phase scheduler engine (rAF-driven, drift-free)
        ├── animations.js    # Circle scale/glow transitions, cue text fades
        ├── audio.js         # Web Audio synthesized cues (ping, chime, swell)
        └── settings.js      # localStorage persistence with schema versioning
```

## Breathing Modes

| Mode | Inhale | Hold | Exhale | Hold |
|------|--------|------|--------|------|
| **Box** | 4s | 4s | 4s | 4s |
| **4-7-8** | 4s | 7s | 8s | — |
| **Resonant** | 5.5s | — | 5.5s | — |
| **Custom** | User-defined | User-defined | User-defined | User-defined |

Custom mode supports unlimited phases per cycle with saveable/loadable presets.

## Themes

| Theme | Gradient |
|-------|----------|
| Calm | Pastel blue → Lavender |
| Focus | Teal → Deep navy |
| Sleep | Warm peach → Dim purple |
| Ember | Sunset peach → Plum (default) |

Themes transition smoothly using CSS `@property` registered custom properties.

## Audio

All sounds are synthesized at runtime via the Web Audio API — no audio files to load.

- **Inhale** — rising two-note ping (E5 → A5) + soft swell
- **Exhale** — falling two-note ping (A5 → E5) + warm fade
- **Hold** — gentle sine chime (528 Hz)
- Volume slider + mute toggle, default volume < 20%
- Gated behind user gesture for iOS autoplay compliance

## Tech Stack

- **Vanilla JS** — ES modules, zero dependencies, no build step
- **CSS** — custom properties, `@property` for animated gradients, `env()` safe areas
- **Web Audio API** — synthesized tones
- **Service Worker** — cache-first with versioned cache invalidation
- **localStorage** — schema-versioned settings and preset persistence

## Browser Support

- Safari 15.4+ (iOS PWA target)
- Chrome / Edge 90+
- Firefox 100+

## Development

No build step required. Edit any file and refresh. Bump the cache version in `sw.js` when deploying changes:

```js
const CACHE = 'fluxbreath-v4'; // increment on each deploy
```

For HTTPS (required for PWA install on real devices), use a tunneling tool:

```bash
npx localtunnel --port 3000
```

## License

MIT
