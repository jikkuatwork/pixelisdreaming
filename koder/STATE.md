---
updated_at: "23 Dec 2026 | 01:15 PM IST"
---

# Koder State

Scrollbrain: an endless side-scroller whose level is generated live by a tiny GPT.
`README.md` owns how it works, file roles, traps and results. This file is the handoff.

## Past

- Four sizes trained; game, sweep and browser test written before this repo existed.
- 23 Dec 2026: koder-pattern set up and the baseline checked on the Linux VM.

## Present

- Browser test passes on the shipped `play.html` (largest logit difference 0.0008).
- A scratch retrain matched the README closely (big: 0.6 rule breaks per 1,000, 1.4% bad doors).
- That retrain took 8 min 48 s; one thread per model in parallel looks about 3x faster (issue 001).
- Stack: Python 3.12, PyTorch (CPU), plain HTML/JS. Playwright is not installed; run the test with
  `uv run --no-project --with playwright==1.58.0 python test_game.py`.

| Issue | Pri | Status | What |
| --- | --- | --- | --- |
| 001_fast_safe_loop | P1 | open | Rebuild without retraining, parallel training |
| 002_test_the_cliff | P1 | open | Seeds and controls for the door rule |
| 003_watch_it_learn | P2 | open | Scrub through training in the game |
| 005_mac_baseline | P2 | open | Owner runs it on the M4 Air |
| 004_harder_memory_rule | P3 | open | After 002 |

## Future

- Proposed order, not yet confirmed by the owner: 001, then 003 (visible) or 002 (scientific).
- Unfiled idea: a level editor, so the data is not only from the rule book.
