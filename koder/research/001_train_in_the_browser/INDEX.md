---
status: active
topic: Can Pixel be trained in the browser, and how long does practice take?
tags: training, browser, recipe, door-rule, holm
created: 2026-12-23
updated: 2026-12-23
---

# Research 001: Training in the browser

Evidence for [plan 001](../../plans/001_pixel_learns_to_dream/INDEX.md) and an answer to the first
"thing to find out" in proposal 001.

## Question

1. Can a browser train a Small-sized Pixel (14,568 numbers) with plain JavaScript, and how fast?
2. How much practice does each rule need, and can it be less than `train.py` gives?
3. Can a brain grow in stages (memory first, then a second floor) and keep what it has learned?
4. What does the platform allow: workers on the live site, and work inside one Holm request?

## Sources

All run on 2026-12-23 on the 6-core Linux VM. **The machine was very busy throughout** (load 15 to 55
from other work), so times here are for comparison with each other, not for promises.

| File | What it is |
| --- | --- |
| `trainer.js` | `train.py`'s model, forward and backward, with AdamW, in plain JavaScript |
| `gradcheck.py`, `gradcheck.js` | Compares `trainer.js` with PyTorch on three shapes, then times it |
| `bench.js` | Milliseconds per round in Node |
| `recipes.py` | Trains the lessons' family in PyTorch with different schedules and growth; one line per checkpoint |
| `runs.jsonl` | Every checkpoint from the three job sets in `recipes.py` |
| `workers.py` | Tries a worker from a file and from a Blob, from disk and under the live policy |

```bash
python koder/research/001_train_in_the_browser/gradcheck.py            # needs torch and node
python koder/research/001_train_in_the_browser/recipes.py out.jsonl round3
```

Scores use `train.py`'s own `score()`: 40 dreams of 250 slices at temperature 0.8.

## Findings

### 1. Plain JavaScript can train it, and the port is exact

`trainer.js` gives the same loss as PyTorch to six decimal places and the same gradient for every
table, on three shapes:

| Shape (width, floors, heads, memory) | Numbers | Largest gradient difference | Largest gradient |
| --- | --- | --- | --- |
| 24, 2, 4, 96 (Small) | 14,568 | 0.0000004 | 0.31 |
| 24, 1, 4, 1 | 9,196 | 0.0000014 | 0.52 |
| 16, 3, 2, 40 | 9,440 | 0.0000001 | 0.49 |

One thing a port must not miss: PyTorch's `OneCycleLR`, which `train.py` uses, also moves AdamW's
first beta from 0.95 down to 0.85 and back. `trainer.js` has `oneCycle()` for that. The lessons'
recipe does not need it if it uses a held rate with fixed betas.

### 2. Speed: about 3 to 5 times slower than one PyTorch thread

A round is 32 strips of 144 slices.

| | PyTorch, quiet machine | PyTorch, busy | JavaScript, same busy moment | Ratio |
| --- | --- | --- | --- | --- |
| Sees 1 slice (stage 4) | 18 ms (the Goldfish cousin) | 614 ms | 1,585 ms | 2.6 |
| One floor (stage 5) | not timed | 556 ms | 2,232 ms | 4.0 |
| Two floors (stage 6) | 44 ms | 935 ms | 4,554 ms | 4.9 |

A second pair of readings at a quieter moment gave a ratio of 3.1 for two floors (177 ms against
553 ms). So on this VM, when quiet, expect very roughly 140 to 220 ms a round for stage 6 on one
thread: 5 to 7 rounds a second, and perhaps 15 to 20 with four workers. **This is an estimate from
ratios. Nobody has timed it on a quiet machine, a Mac or a phone.** Nothing was tried to make the
JavaScript faster.

### 3. Counting goes a long way, and stops exactly where a goldfish does

| Dreamer | Ouch on unseen dreams | Slips per 1,000 |
| --- | --- | --- |
| Every kind equally likely | 5.252 (the log of 191) | 871 |
| Counting how common each kind is | 3.646 | 440 |
| Counting what follows what | 1.359 | 106 |
| A network that sees one slice, 300 rounds | 1.37 | 68 |

Only 665 of the 36,481 possible pairs ever occur. The counted dreams were sampled at temperature 1 and
the network's at 0.8, which is some of the gap in slips. This ladder is what lessons 2, 3 and 5 are
built on.

### 4. Every rule but one arrives early

Small from nothing, `train.py`'s schedule over 6,000 rounds, seed 1. Share of the time each rule held:

| Rounds | Ouch | Slips | Doors | Portals | Weather | Lightning | Dragon | Princess |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | 5.136 | 880 | 17 | 2 | 49 | 1 | 11 | 37 |
| 400 | 1.203 | 88 | 18 | 25 | 53 | 0 | 65 | 37 |
| 1,000 | 0.858 | 49 | 17 | 88 | 58 | 100 | 93 | 97 |
| 1,500 | 0.807 | 27 | 18 | 100 | 93 | 98 | 96 | 95 |
| 2,000 | 0.765 | 19 | 31 | 96 | 98 | 100 | 99 | 99 |
| 3,000 | 0.726 | 2.9 | 96 | 98 | 99 | 96 | 99 | 98 |
| 4,000 | 0.713 | 1.5 | 99 | 100 | 100 | 100 | 99 | 99 |
| 6,000 | 0.699 | 0.8 | 98 | 100 | 100 | 100 | 100 | 99 |

Cheaper practice reaches everything except doors:

| Run | Slices practised | Slips at the end | Doors at the end |
| --- | --- | --- | --- |
| The same schedule squeezed into 3,000 rounds | 13.8 million | 23.5 | 16% |
| Squeezed into 1,500 rounds | 6.9 million | 39.8 | 18% |
| 6,000 rounds of 8 strips instead of 32 | 6.9 million | 22.3 | 18% |
| 3,000 rounds of 16 strips of 96 | 4.6 million | 31.3 | 14% |
| Memory of 48 instead of 96, 3,000 rounds | 13.8 million | 23.8 | 17% |

### 5. One floor never learned doors; two floors did

Same width (24), heads (4), memory (96) and schedule; only the number of floors differs. One seed each.

| | Numbers | Ouch | Slips | Doors | Every other rule |
| --- | --- | --- | --- | --- | --- |
| One floor, 6,000 rounds | 9,576 | 0.778 | 24.1 | 21% | 95 to 98% |
| Two floors, 6,000 rounds | 14,568 | 0.699 | 0.8 | 98% | 99 to 100% |

This is issue 002's question with one thing changed at a time, on one seed. A wide single floor with
as many numbers as Small (width 32, 14,688 numbers, 6,000 rounds, one seed) did not learn doors
either: 29% at the end, 20.2 slips, every other rule 96% or more.

**But see finding 7: two floors at this width learned doors on only 1 seed of 3.** The table above is
the lucky seed. It is the same seed, size and schedule as the "Small" cousin on the site.

Note the difference from the "Tiny" cousin on the site, which also has one floor but loses weather and
the quest as well: Tiny is narrower (16) and has 2 heads.

### 6. A brain can grow, with one catch

- **Memory, 1 slice to 96.** Works. New distance numbers start at -3. After 1,000 more rounds: portals
  98%, lightning 94 to 100%, weather 52 to 89%, the quest 74 to 93% (three seeds).
- **A second floor**, added on top with its two output tables at zero, so the brain behaves exactly as
  before until it practises. Everything already learned is kept.
- **The catch is doors.** With a fading rate, a grown brain given 2,200 rounds on two floors ended with
  doors at 13% and 15% (two seeds): no better than one floor. See finding 7.

### 7. Doors arrive late, suddenly, and at a different time every run

Every two-floor run made, and when doors first held 90% of the time. "Rounds" for a grown brain count
from when the second floor was added.

| Run | Seed | Rate | Doors reached 90% | Doors at the last look |
| --- | --- | --- | --- | --- |
| From nothing | 1 | `train.py`'s, over 6,000 | by 3,000 | 98% at 6,000 |
| From nothing | 2 | `train.py`'s, over 6,000 | never | 38% at 6,000, 17.6 slips |
| From nothing | 3 | `train.py`'s, over 6,000 | never | 13% at 6,000, 23.6 slips |
| From nothing | 1 | The same, over 3,000 | never | 16% at 3,000 |
| From nothing | 1 | Held at 0.01 | never in 3,900 | 20% |
| From nothing | 2 | Held at 0.01 | by 3,900 | 92% |
| Grown | 1 | Held at 0.01 | by 3,500 | 97% at 3,900, with 1.0 slips |
| Grown | 2 | Held at 0.01 | never in 3,900 | 12% |
| Grown | 3 | Held at 0.01 | never in 3,900 | 56%, still rising when the rate was cooled |
| Grown | 1 | `train.py`'s, over 4,500 | never | 73% at 4,500, 7.5 slips, still rising |
| Grown | 2 | `train.py`'s, over 4,500 | never | 17% |
| Grown | 1, 2 | Fading over 2,200 | never | 13%, 15% |

Before doors arrive, the ouch sits near 0.78 and slips near 25. When they arrive the ouch falls to
about 0.72 and slips to 5 or fewer within a few hundred rounds.

What this does and does not show:

- **A two-floor brain of 14,568 numbers learns doors only sometimes.** Counting only runs with a full
  budget (3,900 rounds or more on two floors): 3 of 10 reached 90%, 3 more were part of the way (38%,
  56% and 73% at the end), and 4 showed no sign of it. No schedule tried was reliable.
- That includes `train.py`'s own schedule: 1 seed of 3. **The "Small" cousin on the site is the lucky
  one.** What the README says about Small is true of that one brain, not of the size. This is what
  issue 002 suspected.
- A grown brain can learn doors and end as good as one trained from nothing (seed 1: ouch 0.706,
  1.0 slips). Growing is not what makes doors unreliable: from nothing does no better.
- Bigger brains have learned doors every time they were tried, but each only once: three floors at
  width 32 (31,840 numbers), 48 (Pixel, 65,616) and 64 (111,680), per issue 006 and the README.
- Nothing here says **why** it varies. It may be the starting numbers, luck in the batches, the rate,
  or simply too little room at this size.

### 8. The platform

- **Workers on the live site.** The page's `Content-Security-Policy` is `default-src 'self'` with a
  `script-src` that has no `blob:`, and there is no `worker-src`. So a worker from a Blob is refused
  and a worker from a same-origin file is allowed. Opened from disk in Chromium it is the reverse, and
  `fetch` of a local file is refused. Both tested with `workers.py` in Chromium; Firefox and Safari
  were not. (The policy was read from the response headers of pixelisdreaming.zyt.app.)
- **The pile.** 2,850 dreams of 400 slices is 1,140,000 bytes at one byte a slice; 1.52 MB as base64;
  about 440 KB compressed. The site already serves `learning.js` at 1.42 MB (1.06 MB compressed).
- **One Holm request** has 5 seconds, a fresh engine, synchronous storage, no timers and no outbound
  `fetch`. `ds.find` sorts by creation time only. (From `app-spec.txt` and the best-practice notes.)
- **Not measured:** how long the model takes inside a Holm request. SERVER.md section 7 depends on it.

## What was not finished

- Timing on a quiet machine, on the owner's Mac, and on a phone (issue 005).
- Any attempt to speed up `trainer.js`.
- The model's speed inside a Holm request.

## Recommendation

Build plan 001 as written, with these consequences already in it:

1. Teach counting first (lessons 2 and 3), then train a real network in the browser, starting from
   `trainer.js`.
2. Grow the brain rather than replace it: sees 1 slice, then 96, then a second floor.
3. Do not give lesson 8 a fixed number of rounds. Practise until the door check passes, show the door
   meter, cap it, and keep saved numbers ready for slow devices and unlucky runs.
4. **Do not assume the last stage is Small.** Before lesson 8 is built, find a last stage that learns
   doors on at least 4 seeds of 5, and that a laptop can practise in a few minutes. Try, in this
   order, five seeds each, in PyTorch:
   - Three floors at width 24 (19,560 numbers): the cheapest step up, and it still grows from stage 5.
   - Two floors at width 32 (23,264), then three (31,840, which learned doors on its one seed).
   - At width 24 with two floors, only if the above fail: 64 strips a round, or a lower held rate.
   Changing the rate alone is not promising: three schedules gave 1 of 3, 1 of 2 and 1 of 3.
   If nothing small enough is reliable, the owner chooses between a longer wait, a lesson 8 that says
   honestly that doors are a matter of luck at this size, and saved numbers for everyone.
5. Start workers from a file on the live site and from a Blob on disk.

## Follow-ups

- [ ] The search for a reliable last stage, above (plan 001, "Settle the last stage").
- [ ] The five-seed sweep for issue 002 (plan 001, ENGINE section 9).
- [ ] Time `trainer.js` in a browser on a quiet laptop, the owner's Mac and a phone.
- [ ] Time the model inside a Holm request on a scratch host (plan 001, layer 6).
