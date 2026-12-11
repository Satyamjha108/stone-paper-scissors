# Stone Paper Scissors Royale · Liquid Glass Edition

**Live Website:** [https://satyamjha108.github.io/stone-paper-scissors/](https://satyamjha108.github.io/stone-paper-scissors/)
**Android App (.apk):** [Download RPS Royale APK (v1.0.0)](https://github.com/Satyamjha108/stone-paper-scissors/releases/download/v1.0.0/rps-royale-v1.0.apk) — *Lightweight offline Android build, zero permissions required.*

A modern **Stone · Paper · Scissors** strategy duel game engineered with zero-dependency HTML5, layered CSS, and modular ES6 JavaScript—featuring custom vector artifacts, rhythmic 3-beat clash animations, **Classic 3-Move** and **Elemental 5-Move** tournaments, Markov-chain AI opponents, **2P Secret Pass & Play**, tactical Power Cards (`Shield` & `2× Surge`), and procedural Web Audio sound & ambient music.

---

## Screenshots & Gameplay

![Gameplay Demo](assets/demo.gif)

---

## Highlights & Game Architecture

| Feature | Implementation |
| :--- | :--- |
| **Liquid Glass Arena (3 Themes)** | Frosted glass cards (`backdrop-filter: blur(28px)`), ambient glowing mesh orbs, `linear()` spring physics, and **Dark Glass / Light Glass / Royal Gold** themes. |
| **Markov & Adaptive AI** | Choose **Rookie Bot**, **Tactician AI** (1st-order Markov transition predictor), **Grandmaster AI** (win-stay/lose-shift + transition counter), or **2P Pass & Play** with secret handoff curtain. |
| **Classic & Elemental 5-Move** | Play traditional **Stone · Paper · Scissors** or toggle **Elemental 5-Move** (adding **Flame** 🔥 & **Wave** 🌊 with balanced 2-win/2-loss matchups). |
| **Tactical Power Cards** | Toggleable once-per-match **🛡️ Shield** (blocks a round loss) and **⚡ 2× Surge** (doubles points on a won round). |
| **Match Telemetry & Stats** | Real-time throw frequency bars, AI prediction confidence readout, clash feed, Career Stats (`localStorage`), speed modes (`1×` / `2×` / `Instant`), haptics, and procedural Web Audio SFX + ambient loop. |

---

## Controls & Shortcuts

- **Throw Sign:** Click a sign card or press <kbd>1</kbd>–<kbd>5</kbd> (or <kbd>R</kbd> Stone, <kbd>P</kbd> Paper, <kbd>S</kbd> Scissors)
- **Power Cards:** Press <kbd>Q</kbd> to arm Shield, <kbd>D</kbd> to arm 2× Surge
- **Audio Mute:** Press <kbd>M</kbd> or click `🔊`

---

## Project Structure

```text
├── android/          # Android APK wrapper / WebView build
├── releases/         # Prebuilt APK artifacts
├── src/
│   ├── engine.js     # Tournament state, Markov AI & Elemental 5-Move rules
│   ├── renderer.js   # Liquid Glass arena, clash animations & telemetry UI
│   ├── audio.js      # Procedural Web Audio synthesizer
│   └── main.js       # Match controller, stats & keyboard shortcuts
├── favicon.svg
├── index.html
├── netlify.toml
├── styles.css
└── LICENSE
```

---

## Local Development

Zero build steps or external dependencies—serve statically:

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080` in your browser.

---

Crafted by **Satyam Jha** ([@Satyamjha108](https://github.com/Satyamjha108)) · Released under the MIT License.
