# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the app

This is a static, no-build project. Open `index.html` directly in a browser, or serve it with:

```bash
npx serve .
# or
python3 -m http.server 8080
```

## Testing with Playwright

Playwright (Chromium) is pre-installed via the Dev Container's `post_create.sh`. Use it for browser-driven tests:

```bash
npx playwright test
```

## Architecture

The game is a vanilla JS breakout (ブロック崩し) with two files:

- **`index.html`** — layout, styles, and DOM elements (canvas, score/lives/level HUD, start button)
- **`main.js`** — all game logic; no modules, no bundler

Key data flow in `main.js`:
- `reset()` → `initLevel()` initializes global state (`ball`, `paddle`, `bricks`, `score`, `lives`, `level`)
- `gameLoop()` runs each animation frame: `updatePaddle()` → `moveBall()` → `draw()`
- Paddle is controlled by mouse (`mousemove` on canvas) or keyboard (`ArrowLeft`/`ArrowRight`/`a`/`d`)
- Ball launch is triggered by Space, Enter, or canvas click when `ball.launched === false`
- Level progression: clearing all bricks increments `level`, re-runs `initLevel()` with higher speed (`4 + (level-1) * 0.5`)
