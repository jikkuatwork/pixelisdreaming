---
updated_at: "25 Dec 2026 | 07:43 PM IST"
---

# Koder State

Pixel is dreaming (first called Scrollbrain): a tiny GPT called Pixel dreams an endless side-scroller.
`README.md` owns how it works, file roles, traps and results. This file is the handoff.

## Past

- 23 Dec 2026: koder-pattern, parallel training, first site and two videos, open-sourced as Scrollbrain.
- 23 Dec 2026: retold as Pixel's dream: richer rules, bigger brain, new site, new film, new name.
- 23 Dec 2026: planned the game that teaches (plan 001); measured training in the browser (research 001).

## Present

- Live: pixelisdreaming.zyt.app (`holm_app_NOT4JDfBUbzI`). Code: github.com/jikkuatwork/pixelisdreaming (public).
- Deploy: `holm @zyt app deploy . --spec-v1 --host pixelisdreaming.zyt.app --force` (only `web/` is served).
- scrollbrain.zyt.app redirects there, from the small app in `koder/ops/old_address/`.
- Film: `python video/render.py --seed 592` writes `video/pixel.mp4` (not in Git; copy in `~/scrap/`).
- Test: `TORCH_PYTHON=$(python3 -c 'import sys;print(sys.executable)') uv run --no-project --with playwright==1.58.0 python test_game.py`
- Plan 001 (`koder/plans/001_pixel_learns_to_dream/`) is a draft. None of it is built, and its decisions
  D1 to D11 wait for the owner. Proposal 001 stays a draft until they are answered.
- Research 001 (`koder/research/001_train_in_the_browser/`) holds a JavaScript trainer that matches PyTorch.
- Small (14,568 numbers) learned doors on 1 seed of 3. The "Small" on the site is the lucky seed.
- **Heavy CPU work is paused** at the owner's request (23 Dec, Holm's busy period). Ask before any training run.

| Issue | Pri | Status | What |
| --- | --- | --- | --- |
| 001_fast_safe_loop | P1 | resolved | Parallel training, no rebuild for page edits |
| 003_watch_it_learn | P2 | resolved | Training slider on the site |
| 006_pixel_is_dreaming | P1 | resolved | New world, brain, site, film and name |
| 002_test_the_cliff | P1 | open | Small learns doors on 1 seed of 3; the five-seed sweep is still owed |
| 005_mac_baseline | P2 | open | Run it on an M4 Air; play it on a phone |
| 004_harder_memory_rule | P3 | open | Two keys at once, reverse-order doors |

## Future

- **Start here:** `koder/plans/001_pixel_learns_to_dream/INDEX.md`. First the owner answers D1 to D11. D6
  first: the leaderboard ranks each player's brain, not points in the hero.
- Then the plan's "Settle the last stage": about 30 PyTorch runs to find the smallest brain that learns
  doors reliably. It is CPU-heavy and needs the owner's go-ahead. Layers 0 and 1 can be built beside it.
- Before layer 0, have a second model review the plan: `ENGINE.md` section 6.1 and `SERVER.md` section 7.
- Not measured: browser training on a quiet machine, the Mac or a phone; the model inside a Holm request.
- The README still says Small follows nearly every story. Reword it when the sweep is in (issue 002).
- The owner loved the present version. Tweet, reply and film are in `~/scrap/`; not known to be posted.
- Not checked: the film's sound by ear, and the site on a real phone.
