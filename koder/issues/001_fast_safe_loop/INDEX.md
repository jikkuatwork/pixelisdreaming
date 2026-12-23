---
status: resolved
priority: P1
created: 2026-12-23
updated: 2026-12-23
tags: training, tooling
type: feature
issue_kind: slice
context: Every other experiment pays for a slow loop that can overwrite good weights.
---

# Issue 001: Fast, safe experiment loop

## Problem

- Changing only `game.html` needs a full retrain to rebuild `play.html`.
- `train.py --only X` overwrites `weights.json` and `play.html` with just that size.
- The four sizes train one after another with PyTorch's default thread count, which is slow for models this small.

## Context

Measured 2026-12-23 on the 6-core Linux VM, with other load on the machine (treat as approximate):

- Full `train.py`: 8 min 48 s.
- Goldfish: about 10 steps/s with 6 threads, 170 with 1 thread.
- The other sizes: 1 thread was equal or slightly faster.
- All four at once, 1 thread each: slowest projects to about 170 s for 6,000 steps.

## Acceptance Criteria

- [x] `train.py --build` rebuilds `play.html` from the existing `weights.json` without training.
- [x] `--only` keeps the other sizes already in `weights.json`.
- [x] One thread per model, sizes trained in parallel; full run time recorded before and after.
- [x] `test_game.py` passes; scores stay close to the README table.
- [x] `train.py` stays short and readable.

## Non-Goals

- GPU support, a build system, or splitting `train.py` into a package.

## Resolution

2026-12-23. No `--build` was needed: the page is now plain files in `web/` that load the weights
from their own generated file, so editing the game never touches training. `--only` keeps the other
sizes. Sizes train side by side, one thread each. Full run: 602 s including 14 scored snapshots, on a
VM at load 20 to 40, against 528 s before without snapshots on a quieter machine. The gain has not
been measured on an idle machine.
