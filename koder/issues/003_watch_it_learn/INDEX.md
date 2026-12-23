---
status: resolved
priority: P2
created: 2026-12-23
updated: 2026-12-23
tags: game, learning
type: feature
issue_kind: slice
context: The README says seeing learning happen matters more than polish; the game only shows finished models.
---

# Issue 003: Watch it learn

## Problem

The player can swap model sizes but cannot see one model improve during training.

## Proposed Direction

Save the big model at about 8 points, spaced more closely early on, and add a training slider that swaps weights live. Show loss and bad-door share at each point.

## Acceptance Criteria

- [x] Moving the slider changes the brain without restarting the world.
- [x] The step at which doors start matching keys is visible.
- [x] `play.html` size recorded; it still works offline.
- [x] `test_game.py` passes, including the 375 px width check.

## Open Decision

Owner: should the slider cover only the big model, or every size?

## Resolution

2026-12-23. The page has a training slider over 14 saves of the big model, and any save can be
played in the game. It showed bad doors falling from 60% at step 3,000 to 4% at step 4,000 (one seed).
`web/learning.js` is about 500 KB. Only the big model is covered.
