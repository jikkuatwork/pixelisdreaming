---
status: open
priority: P1
created: 2026-12-23
updated: 2026-12-23
tags: experiment, door-rule
type: analysis
issue_kind: track
context: The project's most interesting claim rests on one seed per size.
---

# Issue 002: Is the door-rule cliff real?

## Problem

Bad doors fall from about 76% at 9,380 parameters to 3% at 12,792. That is one seed per size, with width, layers and heads changing together.

## Context

A retrain on 2026-12-23 gave big 8 bad doors of 584 (1.4%) and small 441 of 556 (79%). Same seed, so this shows the result repeats, not that it holds across seeds. Random guessing among 3 colours would be wrong about 67% of the time.

The jump also shows in training time: 60% bad doors at step 3,000, 4% at step 4,000 (big, one seed). So
smaller models may simply need more steps, which makes the longer-training control the key test.

**2026-12-23:** the rules and model changed with issue 006. The question is now what separates Tiny (one
layer, loses doors, weather and quests) from Small (two layers, keeps them). `sweep.py` has new sizes.

## Acceptance Criteria

- [x] `sweep.py` takes seeds and reports each run, not only an average (`--seeds`, `--out`).
- [ ] 5 seeds per setting, changing one thing at a time.
- [ ] A longer-training control for the models just below the cliff.
- [ ] README finding rewritten to say what the data supports.

## Slice Ledger

| Slice | Status | Ref | Closure gate |
| --- | --- | --- | --- |
| Seeds at existing sizes | candidate | needs 001 | 5 runs per size |
| Width only, layers only, heads only | candidate | - | one table each |
| More steps below the cliff | candidate | - | bad-door share vs steps |

## Non-Goals

- New level rules.
