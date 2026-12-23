---
status: open
priority: P2
created: 2026-12-23
updated: 2026-12-23
tags: baseline, owner
type: analysis
issue_kind: live-proof
context: The README says it has not been run on the owner's M4 Air.
---

# Issue 005: Baseline on the Mac

## Problem

Never run on the target machine, and "CPU beats GPU" is an assumption there.

## Acceptance Criteria

- [ ] Owner runs `python train.py` on the Mac; time and scores recorded here.
- [ ] `web/index.html` played on the Mac and a phone; feel issues noted.
- [ ] Optional: `mps` timed against CPU.
