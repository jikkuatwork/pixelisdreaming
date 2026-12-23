---
status: open
priority: P3
created: 2026-12-23
updated: 2026-12-23
tags: rules, experiment
type: design
issue_kind: slice
context: Extends the question of how many parameters a rule costs.
---

# Issue 004: A harder memory rule

## Problem

The door rule needs one remembered fact. What does a harder one cost?

## Proposed Direction

Two keys held at once, or doors that open in reverse order. Choose after 002, so there is a reliable method for comparing sizes. Follow "Adding a rule" in the README.

## Acceptance Criteria

- [ ] The rule is in `level()`, `broken()` and `inspect()`, and the checkers agree.
- [ ] The smallest size that learns it is reported across several seeds.
- [ ] The level stays playable.

## Note

2026-12-23: portals, thunder, weather and the sword-dragon-princess quest landed with issue 006. Two keys at
once and reverse-order doors are still open.
