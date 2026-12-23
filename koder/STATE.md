---
updated_at: "23 Dec 2026 | 02:15 PM IST"
---

# Koder State

Scrollbrain: an endless side-scroller whose level is generated live by a tiny GPT.
`README.md` owns how it works, file roles, traps and results. This file is the handoff.

## Past

- 23 Dec 2026: koder-pattern set up; parallel training; site with a live explanation; video; open-sourced.

## Present

- Live: scrollbrain.zyt.app. Code: github.com/jikkuatwork/scrollbrain (public, MIT; `koder/` is public too).
- Deploy: `holm @zyt app deploy . --spec-v1 --host scrollbrain.zyt.app --force` (only `web/` is served).
- Video: `python video/render.py` writes `video/scrollbrain.mp4` (not in Git).
- Test: `uv run --no-project --with playwright==1.58.0 python test_game.py`.

| Issue | Pri | Status | What |
| --- | --- | --- | --- |
| 001_fast_safe_loop | P1 | resolved | Parallel training, no rebuild for page edits |
| 003_watch_it_learn | P2 | resolved | Training slider on the site |
| 006_pixel_is_dreaming | P1 | open | Rename, richer world, told by Pixel; awaiting owner on name |
| 002_test_the_cliff | P1 | open | Seeds and controls for the door rule |
| 005_mac_baseline | P2 | open | Run it on an M4 Air; play it on a phone |
| 004_harder_memory_rule | P3 | open | After 002 |

## Future

- 006 is the main direction. 002 still matters: the site and README call the sudden jump a clue, because each size was trained once.
