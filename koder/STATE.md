---
updated_at: "23 Dec 2026 | 05:04 PM IST"
---

# Koder State

Pixel is dreaming (first called Scrollbrain; the local folder still is): a tiny GPT called Pixel dreams an
endless side-scroller. `README.md` owns how it works, file roles, traps and results. This file is the handoff.

## Past

- 23 Dec 2026: koder-pattern, parallel training, first site and two videos, open-sourced as Scrollbrain.
- 23 Dec 2026: retold as Pixel's dream: richer rules, bigger brain, new site, new film, new name.

## Present

- Live: pixelisdreaming.zyt.app (`holm_app_NOT4JDfBUbzI`). Code: github.com/jikkuatwork/pixelisdreaming (public).
- Deploy: `holm @zyt app deploy . --spec-v1 --host pixelisdreaming.zyt.app --force` (only `web/` is served).
- scrollbrain.zyt.app redirects there, from the small app in `koder/ops/old_address/`.
- Film: `python video/render.py --seed 592` writes `video/pixel.mp4` (not in Git; copy in `~/scrap/`).
- Test: `TORCH_PYTHON=$(python3 -c 'import sys;print(sys.executable)') uv run --no-project --with playwright==1.58.0 python test_game.py`

| Issue | Pri | Status | What |
| --- | --- | --- | --- |
| 001_fast_safe_loop | P1 | resolved | Parallel training, no rebuild for page edits |
| 003_watch_it_learn | P2 | resolved | Training slider on the site |
| 006_pixel_is_dreaming | P1 | resolved | New world, brain, site, film and name |
| 002_test_the_cliff | P1 | open | What lets Small follow stories when Tiny can't? |
| 005_mac_baseline | P2 | open | Run it on an M4 Air; play it on a phone |
| 004_harder_memory_rule | P3 | open | Two keys at once, reverse-order doors |

## Future

- **Start here:** `koder/proposals/001_pixel_learns_to_dream/`. The site becomes a game that teaches a beginner to
  build the model, told as Pixel's dream. Settle the story and lessons with the owner before building.
- First probe: can the 14,568-number model train in the browser?
- The owner loved the present version. Tweet, reply and film are in `~/scrap/`; not known to be posted.
- Not checked: the film's sound by ear, and the site on a real phone.
- 002 still matters: five seeds per size, before the lessons claim what a second layer does.
