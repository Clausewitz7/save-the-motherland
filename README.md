<p align="center">
  <img src="logo.png" alt="Save the Motherland" width="120">
</p>

<h1 align="center">Save the Motherland</h1>

<p align="center">
  A 2.5D pixel-art air defense typing game. Runs entirely in your browser with zero dependencies.
</p>

---

## Features

| Aspect | Details |
| :--- | :--- |
| **Core mechanic** | Type the word above an incoming drone to lock on and automatically fire a homing rocket |
| **Progression** | 10 escalating levels with increasing drone speed, wave size and multi-drone bursts |
| **Base health** | Missed drones damage the HQ perimeter; base HP restores to full (`5/5`) at the start of every level |
| **Word pool** | Top 250 most common English words (always in English regardless of selected UI language) |
| **UI languages** | English (default), Spanish, German, Russian, French, Turkish and Simplified Chinese |
| **Scoring** | Points scaled by word length, level and active combo multiplier, plus end-of-run accuracy stats |

- Zero external assets, fonts or third-party libraries
- Procedural 2.5D pixel-art visuals rendered on HTML5 Canvas
- Real-time synthesized sound effects via the browser's Web Audio API

## Controls

| Key | Action |
| :--- | :--- |
| `A–Z` | Lock onto a matching drone and type its word |
| `Backspace` | Delete the last typed character (unlocks target when cleared) |
| `Esc` | Release current target lock, or pause the game when unlocked |
| `↑` / `↓` / `Enter` | Navigate and select main menu items |

## Usage

No installation, no dependencies, no build step.

1. Download or clone the repository.
2. Open `index.html` in any modern browser.

It works fully offline. Live demo: https://clausewitz7.github.io/save-the-motherland/

```bash
git clone https://github.com/Clausewitz7/save-the-motherland.git
cd save-the-motherland
# then open index.html in your browser
```

## Project structure

```
├── index.html   # page layout and UI overlays
├── style.css    # tactical HUD and menu styling
├── game.js      # canvas renderer, audio synthesis and game loop
├── words.js     # top 250 English word list
├── i18n.js      # UI translations (7 languages)
└── logo.png     # site icon / emblem
```

## Notes

- **Graphics** are generated procedurally onto offscreen pixel-art canvases (`imageSmoothingEnabled = false`) at startup — no external sprite sheets are loaded.
- **Audio** uses the built-in [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) (oscillators and filtered noise buffers), so no `.mp3` or `.wav` files are required.
- **Keyboard layout fallback:** non-Latin layouts (such as Cyrillic) automatically map physical letter keys (`KeyA`–`KeyZ`) during gameplay so English words can still be typed without switching OS input sources.
- User preferences (UI language, sound toggle, master volume and combo display) are saved locally in `localStorage`.

## License

See the [LICENSE](LICENSE) file for details.
