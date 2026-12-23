---
status: open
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

- [ ] Moving the slider changes the brain without restarting the world.
- [ ] The step at which doors start matching keys is visible.
- [ ] `play.html` size recorded; it still works offline.
- [ ] `test_game.py` passes, including the 375 px width check.

## Open Decision

Owner: should the slider cover only the big model, or every size?
