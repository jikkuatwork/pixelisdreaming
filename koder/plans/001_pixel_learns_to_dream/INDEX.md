---
plan: 001
title: Pixel learns to dream
proposal: 001_pixel_learns_to_dream
type: implementation
status: draft
created: 2026-12-23
updated: 2026-12-23
related_issues:
  - 002_test_the_cliff
  - 005_mac_baseline
---

# Plan 001: Pixel learns to dream

The site becomes a game that teaches a complete beginner to build a small AI from scratch. The plan is
written to be built by another model, one layer at a time. It has four companion files:

| File | Holds |
| --- | --- |
| [STORY.md](STORY.md) | The story, the words, and all ten lessons |
| [ENGINE.md](ENGINE.md) | The brain, practice in the browser, the exams, the tests |
| [SERVER.md](SERVER.md) | Publishing a dream and the Hall of Dreamers, on Holm |
| [THREAD.md](THREAD.md) | The film, the ten pictures and the thread's text |

Evidence is in `koder/research/001_train_in_the_browser/`.

## Capability Statement

A visitor with no background can teach their own small Pixel in the browser across ten short lessons,
watch its dream at the top of the page heal as they go, pass an exam on dreams it has never seen, and
publish that dream for others to play in.

"Small" is drawn as 14,568 numbers throughout this plan. That size is **not settled**: see "Settle the
last stage".

## User Decisions Captured

**From the owner (proposal 001, 2026-12-23).** These are fixed.

- The name, the character, and that the tutorial is free.
- The site is the game. The hero is the playable dream. The sections below it are the tutorial, and
  they take a complete beginner to the final step.
- Pixel is a beginner at AI. The journey happens in its dream. Challenges and terms come from the story.
- Winning means scoring enough points in the hero and finishing every lesson. Finishing builds the model.
- The player ends with a model they can change, use elsewhere, and upload to a site.
- There is a leaderboard, on Holm.
- There is a Twitter thread: a beautiful film first, then one picture per idea.
- 2026-12-23, this session: write a proper plan with great attention to detail; another model builds it.

**Decided in this plan.** The owner has not yet said yes to these. Each is confined to the section
named, so overturning one does not unravel the rest.

| # | Decision | Where | Answers the proposal's question |
| --- | --- | --- | --- |
| D1 | New visitors see today's page: the book's dream. Pressing **Start the night** switches the hero to the player's own dream, which begins as static | STORY 5 | "The dream at the top is always run by the model the player has built" |
| D2 | Ten lessons, in the order and with the titles in STORY 4. Lessons 2 and 3 teach by counting before any network appears | STORY 4, 7 | The lesson table |
| D3 | The player's browser really trains the model. A network of 9,196 numbers grows in three stages; the size of the last stage is open. A slow device may copy saved numbers, and the dream is then marked "borrowed" | ENGINE 1, 6 | "Can a model train in the browser?" |
| D4 | Nobody signs in to learn. Sign-in is only for publishing. Progress and the brain stay in the browser | SERVER 1 | "Must people sign in?" |
| D5 | The exam is a 400-slice run in the hero with a pass mark in points. Ten book pages is a win | STORY 8, ENGINE 7.2 | What "winning" means |
| D6 | The Hall ranks brains, not reflexes: fewest slips, and fewest numbers. The server re-runs every exam before a dream is listed. At most 40,000 numbers | SERVER 7, 8 | "What does the leaderboard rank?" |
| D7 | Dreamers choose a name from generated pairs. No typed text is stored or shown | SERVER 4 | (new) |
| D8 | A published dream runs on this site at its own link. The brain can also be downloaded and used with the open code | SERVER 9, STORY lesson 10 | "Do uploaded models run inside our page?" |
| D9 | Code is shown on the book pages, not edited in the page. Real code is run in lesson 10 | STORY 6, 10 | "Is code shown and edited in the page?" |
| D10 | The princess is called Dawn. Reaching her is morning | STORY 1 | (new) |
| D11 | The thread's ten pictures are the ten book pages, drawn by the same code. The tweet already written goes out now; the thread follows as a new post | THREAD 1, 5 | "Does the present tweet go out now?" |

**The one the owner is most likely to want to weigh: D6.** The owner's words were "score enough points in
the hero". This plan keeps points as the way to win (D5) and ranks the Hall by the brain's exam grade
instead, because every player has a different brain: a points board would mostly rank luck and the
autopilot, and it could not be checked. A brain's grade can be re-run by the server and by anyone. If
the owner wants a points board as well, it is listed under Deferred with what it would take.

## What was measured for this plan

All on 2026-12-23, on a busy 6-core Linux VM. One to three seeds each: leads, not findings.

| Question | Answer |
| --- | --- |
| Can plain JavaScript train this model? | Yes. A hand-written forward and backward pass matches PyTorch's loss and gradients to six decimal places on three shapes |
| How fast? | Roughly 3 to 5 times slower than one PyTorch thread, per round. Not measured on a quiet machine, a Mac or a phone |
| Does counting get anywhere? | Yes. Counting pairs reaches an ouch of 1.36, the same as a trained network that sees one slice (1.37) |
| Can a trained brain grow? | Yes for memory (1 slice to 96). For a second floor: yes, but see the next row |
| When do doors arrive? | Last, suddenly, and at this size often not at all. Of 10 two-floor runs of 14,568 numbers with a full budget, 3 learned doors. `train.py`'s own schedule managed 1 seed of 3: the "Small" on the site is the lucky one |
| Does one floor ever learn doors? | Not in 6,000 rounds at width 24 (21%) or at width 32 (29%), one seed each. Every other rule: 95% or more |
| Will a worker start on the live site? | From a same-origin file, yes. From a Blob, no: the live policy forbids it. From a file on disk it is the other way round |
| How big is the pile? | 1.5 MB as text, about 440 KB compressed |
| What can one Holm request do? | 5 seconds, fresh engine, no timers. Whether it can re-run an exam dream in that time is **not measured** |

## Triage

- **Tier:** large. One piece of research and eight layers, each small enough to build and review on
  its own.
- **Risk:** red for one thing, yellow for another. Red: no brain small enough for a browser has yet
  been shown to learn doors reliably. That is settled first, before layer 2 ("Settle the last stage").
  Yellow: whether the server can re-run an exam (layer 6), which has a measure-first step and a
  fallback.
- **Posture:** tests first for the engine. The owner reviews words and looks at three gates (layers 1,
  5 and 7). One review per layer before the next starts.

## Layers

Each layer leaves the site working and shippable. Build them in order. Do not start a layer until the
one before it has passed its "Prove".

### Settle the last stage (PyTorch only; run beside layers 0 and 1)

Nothing in layers 0 and 1 depends on this, so it can run while they are built. Layers 2 and later wait
for it. It is CPU-heavy: about 30 training runs of a few minutes each.

**Do**

- With `koder/research/001_train_in_the_browser/recipes.py`, five seeds each, find the smallest last
  stage that learns doors reliably: three floors at width 24, then two and three floors at width 32
  (ENGINE 6.1 and the research INDEX give the order and the reasons).
- Run issue 002's sweep at the same time (ENGINE 9): it is mostly the same runs.
- Time one round of the winner with the research folder's `bench.js` on a quiet machine.

**Prove**

- [ ] A table of every run: seed, shape, numbers, rounds until doors held 90%, slips at the end.
- [ ] One shape meets the target: doors within 4,000 rounds on 4 seeds of 5, and 5 slips or fewer.
- [ ] Its cost: rounds a second on one thread, and the minutes that makes for a laptop.
- [ ] Issue 002 and the README say what the seeds showed about "Small".

**Owner gate.** The owner sees the table and picks the last stage. If no shape meets the target, the
owner chooses among the three ways out in ENGINE 6.1. Lesson 8's words follow from this choice.

### Layer 0: Ground work (nothing visible changes)

**Build**

- `web/brain.js` becomes `function makeBrain(DATA)`, with minds, `saw` in `inspect`, `dexp`, the written
  exam and `EXAM_VERSION` (ENGINE 2, 7.1, 7.3, 11).
- `train.py` writes `web/dreams.js` (ENGINE 10). `learning.js` loads late (ENGINE 12).
- `test_game.py`: the checker test also compares "came up" counts; the exam repeats; the page is also
  served over http with the live policy header (ENGINE 13).

**Prove**

- [ ] The page looks and plays exactly as it does today, at 375 and 1440 wide.
- [ ] `test_game.py` passes, old checks and new.
- [ ] Browser against PyTorch drift is still under 0.05 with `dexp` in place.
- [ ] First load is under 600 KB over the wire.
- [ ] `python video/render.py --stills 4` still works.

**Not in this layer:** anything a visitor can see.

### Layer 1: The night begins (lessons 1 to 4, no network yet)

**Build**

- `web/mine.js` with stages 0 to 3 (ENGINE 1, 3). The lesson frame and `web/pages.js` (STORY 6).
- The invitation, **Start the night**, the dream switch, the page count, the night in the bedroom
  window (STORY 5). Fog, points, the ouch gauge (ENGINE 7.2, 11).
- Lessons 1, 2, 3 and 4 (STORY 7). Lessons 5 to 10 appear with their story text and a waiting toy.

**Prove**

- [ ] A new visitor sees today's hero. After **Start the night**, the hero is static.
- [ ] Finishing lessons 1, 2 and 3 changes the hero each time, and the slip counts fall in the order
      static, pieces, singles, pairs. Record the four numbers.
- [ ] A reload in the middle of a lesson loses nothing that was finished.
- [ ] With `?dev`, the test walks lessons 1 to 4 by clicks and reaches 4 of 10 pages.
- [ ] Every tappable slice is a labelled button; the four lessons work by keyboard alone.
- [ ] Opened from disk with no network: everything in this layer works.

**Owner gate.** One real beginner does lessons 1 to 3 while the owner watches (the proposal asks for
this). Fix what confused them before lessons 5 to 10 are built on the same frame.

### Layer 2: Practice (lessons 5 and 6)

**Build**

- `web/learn.js` from the probe, and `web/coach.js` (ENGINE 4, 5). Stage 4 (ENGINE 6).
- Lesson 5 with the foggy hill and the practice panel; lesson 6 with the keyhole and "Where I look".

**Prove**

- [ ] The gradient test passes (difference under 1e-4 against PyTorch).
- [ ] Practice runs from `file://` and from http under the live policy, with one worker and with four.
- [ ] 300 rounds of stage 4 reach an ouch under 1.45 on five different dice.
- [ ] The hero holds 55 frames a second while practising, on a laptop.
- [ ] Practice goes on in a background tab, and resumes after a reload within 100 rounds of where it was.
- [ ] Rounds a second for stage 4 are written down for: this VM when quiet, the owner's Mac, one phone.

**Not in this layer:** attention, floors, the book's notes.

### Layer 3: The sword and the second floor (lessons 7 and 8)

**Build, in this order**

1. **The last stage is already chosen** ("Settle the last stage"). Write its recipe into ENGINE 6 and
   `lessons.py`, and confirm it once more on five seeds as `lessons.py` runs it.
2. **The sweep's file**, `web/cliff.js` (ENGINE 9), from the runs already made.
3. `lessons.py` and `web/student.js` (ENGINE 6.2, 10).
4. `see`, `floor`, stages 5 and 6, the quick check and its ticks (ENGINE 4, 6, 7.1).
5. Lessons 7 and 8, with **Copy the book's notes**.

**Prove**

- [ ] `lessons.py` meets the target with the chosen last stage: doors within 4,000 rounds on 4 seeds
      of 5; 5 slips or fewer in every 1,000.
- [ ] The same recipe in the browser reaches doors on 2 of 3 runs within 6,000 rounds, and the brain it
      makes scores within the PyTorch runs' range. Adding a floor does not change the ouch at all
      before practice.
- [ ] Issue 002 has its five-seed table, and lesson 8's words match it.
- [ ] Minutes to doors are written down for a laptop with four workers, with one worker, and a phone.
- [ ] A borrowed brain is marked as borrowed everywhere it is shown.

**Stop here and ask** if the browser's runs do not match PyTorch's.

### Layer 4: The dragon and the morning (lessons 9 and 10)

**Build**

- `Game.exam` and the pass mark, measured (ENGINE 7.2). The written exam in the worker (ENGINE 7.3).
- Lesson 9. Lesson 10: the certificate, the map of pages to code, download, `lessons.py --adopt`, the
  workshop (ENGINE 8). Publishing shows "The Hall opens soon" until layer 6.

**Prove**

- [ ] The pass mark separates the stage 5 and stage 6 saves as ENGINE 7.2 requires; both sets of 20
      scores are written down.
- [ ] A player who has done every lesson reaches ten pages and the morning.
- [ ] The written exam gives the same 40 hashes twice, and its grade for the stage 6 save is 5 or under.
- [ ] A downloaded brain, loaded by `python lessons.py --adopt`, scores in PyTorch within 1 slip in
      every 1,000 of its browser grade.
- [ ] The workshop trains a brain of another shape, examines it, and can load a brain from a file.

### Layer 5: A whole night, checked and shipped

**Build**

- Fix what a full run shows up. README (file table, the traps, "Adding a rule" now has more steps),
  CHANGELOG, issue 005's numbers.

**Prove**

- [ ] Two full nights, start to morning: one on a laptop, one on a real phone. Minutes for each written
      down, and the invitation's "about 40 minutes" corrected to match.
- [ ] With a screen reader and with reduced motion, a night can still be finished.
- [ ] The whole test file passes in about three minutes.
- [ ] After changing one rule and retraining, the lessons still run with no hand edits (STORY 6, rule 6).

**Owner gate.** The owner plays a night and reads every word. Then, with the owner's go-ahead, deploy.
The game is complete at this point without a server.

### Layer 6: The Hall of Dreamers

[SERVER.md](SERVER.md), all of it. Its first step is the measurement in its section 7, on a scratch
host, and its section 12 is the proof. Every deploy needs the owner's go-ahead.

### Layer 7: The thread and the film

[THREAD.md](THREAD.md), all of it. Accepted only by the owner watching and reading.

## Diff Budget

| Layer | Expected size | Split if |
| --- | --- | --- |
| 0 | About 150 changed lines | It changes how the page looks |
| 1 | About 600 new lines | Lessons 1 to 4 pass 450 lines: split by lesson |
| 2 | About 450 new lines | The trainer passes 250 lines |
| 3 | About 450 new lines, plus generated files | The recipe needs a different stage 6 |
| 4 | About 400 new lines | The workshop passes 150 lines: move it to its own layer |
| 5 | Small | It becomes new features |
| 6 | About 500 new lines | The exam re-run needs the two-request form |
| 7 | About 350 new lines | The film needs new art beyond the bedroom |

`train.py` grows by under 10 lines. No file in `web/` passes about 400 lines without being split.

## Acceptance Criteria

- [ ] A beginner the owner chooses finishes a night without help and can say in their own words what a
      token, a loss and attention are.
- [ ] Every number the page states about a brain is computed from that brain, or is labelled as saved.
- [ ] The brain a player ends with was trained on their device, unless it is marked borrowed.
- [ ] A listed grade in the Hall has been re-run by the server and agreed.
- [ ] Everything except the Hall works with no network, from `web/index.html` on disk.
- [ ] Today's first impression is unchanged for a visitor who never presses **Start the night**.
- [ ] `train.py` is still one short, readable file, and every code line the lessons quote is in it.

## Verification

```bash
# the browser tests (set TORCH_PYTHON so the PyTorch comparisons run)
TORCH_PYTHON=$(python3 -c 'import sys;print(sys.executable)') \
  uv run --no-project --with playwright==1.58.0 python test_game.py

python train.py --only small          # retrain one size; also rewrites web/dreams.js
python lessons.py                     # the lessons' recipe in PyTorch; writes web/student.js
python lessons.py --sync              # api/brain.js and api/rules.json
python sweep.py --seeds 5 --web       # lesson 8's evidence; writes web/cliff.js
python video/render.py --stills 4     # the present film still draws

holm app validate . --spec-v1         # layer 6; reads files only
```

## Deferred / Non-Goals

- A points leaderboard for runs in the hero. It would need every run replayed on the server from a log
  of jumps against a dream the server can reproduce: a daily fixed dream per published brain, and the
  physics run server-side. Possible later; not small.
- Saving a night to an account, or carrying it between devices.
- Skipping lessons, a placement test, or a "just show me the trainer" door other than `?dev`.
- Typing or editing code in the page.
- WebAssembly or WebGPU for practice. A build step of any kind.
- Typed-in names, profile pictures, comments, likes, or counting plays.
- A picture of its own for each published dream's link preview.
- Embedding a published dream in someone else's page.
- A level editor, or learning from levels people draw.
- New rules for the dream (issue 004). The rule book does not change in this plan.
- Languages other than English. Sound for the lessons.
- A phone app, or installing the page as one.
- Training Pixel itself (65,616 numbers) in the browser.
- Posting anything to Twitter. The owner posts.

## Stop Rules

Stop, write down what was found, and ask the owner when:

- No last stage meets the target in "Settle the last stage", or the one that does takes a laptop more
  than about six minutes to reach doors after the speed-ups in ENGINE 12.
- The sweep shows that two floors do not learn doors more reliably than one wide floor. Lesson 8's
  story changes (STORY has the alternatives), and the owner chooses.
- The pass mark cannot separate a brain with one floor from a brain with two.
- The server's exam hash differs from the browser's, or one exam dream takes more than 4 seconds.
- A layer needs a change to `level()` or `broken()`, a new dependency, or a build step.
- Anything would be deployed, any node or app setting changed, or anything posted.
- A Holm doc and this plan disagree.

## Risks

| Risk | How the plan meets it |
| --- | --- |
| Doors never come: at 14,568 numbers they came in 3 runs of 10 | The last stage is chosen by a five-seed search before anything is built on it. Practice runs until its own check passes; a cap with three ways out; the book's notes |
| A phone is too slow to finish a night | The speed is measured in the first 10 rounds and the book's notes are offered at once |
| A lesson claims more than the data shows | Numbers are computed, not typed. Lesson 8 waits for the five-seed sweep and has words for each outcome |
| The model now lives in three places and can drift | The gradient test, the exam's exactness test, and a generated server copy with a sync check |
| The new page loses what the owner loved | New visitors get today's page. Today's toys are reused inside the lessons. Layer 0 changes nothing visible |
| A fake grade reaches the Hall | Nothing is listed until the server has re-run all 40 exam dreams |
| Rude names on a public board | Names are chosen from generated pairs |
| The live site breaks on deploy | Scratch host first; the owner sees it; then live. Workers are tested under the live policy locally |

## Owner Actions

1. Say yes or no to D1 to D11. D6 first.
2. Pick the last stage from the table that "Settle the last stage" produces.
3. Watch a beginner do lessons 1 to 3 (end of layer 1).
4. Run a night on the Mac and on a phone, and note the minutes (layers 2, 3 and 5; closes issue 005).
5. Read every word and play a whole night (end of layer 5).
6. Say yes to each deploy. Allow public sign-up for the app and confirm sign-in e-mail works (layer 6).
7. Watch the film with sound, read the cards on a phone, and post (layer 7).

## How to hand a layer to another model

One layer per worker, one worker at a time. The worker has not seen any conversation: the brief is all
it has. Give it:

1. "Build layer N of `koder/plans/001_pixel_learns_to_dream/INDEX.md`."
2. What to read first: this file; the sections of the companion files that the layer names; `README.md`
   (all of it, the traps especially); the files it will change.
3. The rules, in the brief itself:
   - Build only this layer. Its "Not in this layer" and the plan's Deferred list are out of bounds.
   - No framework, no build step, no new dependency. Match the style of the code that is there.
   - Do not deploy, change settings, or post. Do not touch anything outside this repository.
   - Use ports 7000 to 9000 for any local server.
   - Never type a token id or a measured number into the page: compute it.
   - If a Stop Rule is met, stop and report. Do not work round it.
4. What to hand back: the layer's "Prove" list with evidence for each box (the command and its output,
   or the number measured); what was not done; anything the plan got wrong.
5. Run the worker in its own worktree and review the diff before it lands. Review a layer against its
   "Prove" list, not against taste.

A plan review by a second model before layer 0 starts is worth its cost here: ask it to attack
ENGINE 6.1 and SERVER 7 first.

## File Change List

| File | Layer | Change |
| --- | --- | --- |
| `web/brain.js` | 0 | Factory function; minds; `saw`; `dexp`; written exam |
| `train.py` | 0 | Also writes `web/dreams.js` |
| `test_game.py` | 0 to 6 | New checks each layer (ENGINE 13, SERVER 12) |
| `web/index.html`, `web/style.css` | 0 to 6 | Late loading; lesson sections; the Hall |
| `web/mine.js` | 1, grows in 2 to 4 | New: the player's Pixel |
| `web/pages.js` | 1 | New: the book pages and their cards |
| `web/story.js` | 1 to 4 | Becomes the ten lessons |
| `web/game.js`, `web/pixels.js` | 1, 2, 4 | Minds, fog, points, gauges, the exam, night and morning |
| `web/learn.js`, `web/coach.js` | 2, 3 | New: the trainer and background practice |
| `lessons.py` | 3, 4 | New: the recipe in PyTorch, sync, adopt |
| `sweep.py` | 3 | The one-thing-at-a-time set; `--web` |
| `web/dreams.js`, `web/student.js`, `web/cliff.js` | 0, 3 | Generated |
| `api/main.js`, `api/hall.js`, `api/check.js`, `api/names.js` | 6 | New: the server |
| `api/brain.js`, `api/rules.json` | 6 | Generated |
| `web/hall.js`, `holm.json` | 6 | New: browser side of the Hall; the index |
| `video/cards.py`, `video/scenes.js`, `video/render.py` | 7 | The cards; the film "One night" |
| `README.md`, `CHANGELOG.md`, `.gitignore` | 5, 7 | Files, traps, "Adding a rule"; history; `video/cards/` |
| `koder/issues/002`, `005` | 3, 5 | Results |
