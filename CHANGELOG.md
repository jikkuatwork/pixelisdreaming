# Changelog

This is a concise, newest-first record of meaningful project changes. Keep
umbrella milestones rather than mirroring every commit. Current readiness belongs
in `koder/STATE.md`, live Git state, and current validation.

## 2026-12-23 — A plan for the game that teaches

- Plan 001 turns the site into ten lessons in which a visitor trains their own Pixel in the browser.
- Measured: plain JavaScript trains the model and matches PyTorch exactly.
- Found: the "Small" brain learns doors on only 1 seed of 3. Its size is not yet a reliable dreamer.

## 2026-12-23 — Pixel is dreaming

- Renamed from Scrollbrain. The site and film are now told as the dream of a small AI called Pixel.
- New world: weather, lightning, fireballs, portals, a sword, a dragon and a princess.
- New model: 65,616 parameters, 96 columns of memory, and running notes instead of rereading.
- The browser and Python rule checkers are now tested against each other.

## 2026-12-23 — Site, faster training and open source

- The game became a plain web page in `web/` that explains the model as you scroll down.
- Sizes train side by side; the big model is saved as it learns.
- Added the video renderer and the MIT licence.

## 2026-12-23 — Koder-pattern adoption

- Added durable operator handoff and shared session skills under `koder/`.
