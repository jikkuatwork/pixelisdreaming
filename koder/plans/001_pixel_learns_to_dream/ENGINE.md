# Engine: Pixel's own brain, trained in the browser

Part of [plan 001](INDEX.md). The story and the lessons are in [STORY.md](STORY.md). This file says how
the brain is built, practised, checked and kept. Measurements are in
`koder/research/001_train_in_the_browser/`.

## 1. The brain at each stage

The player's Pixel is always in exactly one stage. The hero and every toy use the brain of that stage.

| Stage | Name | What the brain is | Numbers | Reached by |
| --- | --- | --- | --- | --- |
| 0 | `static` | Nothing. The dream is fog | 0 | Starting the night |
| 1 | `pieces` | Every kind of slice equally likely | 0 | Lesson 1 |
| 2 | `singles` | A count of how common each kind is | 191 counts | Lesson 2 |
| 3 | `pairs` | A count of what follows what | 36,481 counts, 665 not zero | Lesson 3 |
| 4 | `goldfish` | A network: 24 wide, 1 floor, 4 heads, sees 1 slice | 9,196 | Lesson 5 |
| 5 | `sword` | The same network, seeing 96 slices | 9,576 | Lesson 7 |
| 6 | `floors` | The same, with a second floor. This is "Small" | 14,568 | Lesson 8 |

Measured on 2026-12-23 with `train.py`'s data and checker (one or two seeds: leads, not findings):

| Brain | Ouch on unseen dreams | Slips per 1,000 | Doors | Everything else |
| --- | --- | --- | --- | --- |
| Stage 1, pure chance | 5.25 | 871 | 16% | about chance |
| Stage 2, counting slices | 3.65 | 440 | 17% | about chance |
| Stage 3, counting pairs | 1.36 | 106 | 16% | shapes 77% |
| Stage 4, after 300 rounds | 1.37 | 68 | 10 to 17% | shapes 60 to 70% |
| Stage 5, after 1,000 more | 0.83 to 0.87 | 38 to 62 | 12 to 17% | portals 98%, others 52 to 100% |
| One floor, 6,000 rounds | 0.78 | 24 | 21% | all 95% or more |
| Two floors, 4,000 rounds | 0.71 | 1.5 | 99% | all 98% or more |

Stages 4 to 6 are one family on purpose: width 24 and 4 heads throughout, so the brain can **grow**
without being thrown away. Stage 6 as drawn here is the "Small" cousin already on the site.

**Stage 6's shape is not settled.** The last two rows above are one seed each. Over three seeds, two
floors at this width learned doors once (section 6.1). Stages 0 to 5 stand as written. Stage 6 may
need a third floor or more width, and its numbers (14,568 everywhere in this plan) change with it.

## 2. Minds

Today `World.guess(m, temp)` in `web/brain.js` assumes `m` is a network. Make it accept a **mind**:

- A network (it has `blocks`): read by `Reader`, as today.
- A table (it has `row`): `row(lastId)` returns a `Float32Array` of 191 scores: the log of each count
  plus 0.01, so nothing is impossible. Stages 1 to 3 are tables. Stage 1's row is all zeros. Stage 2 returns the
  same row whatever `lastId` is. Stage 3 returns the row for `lastId`.
- Stage 0 is a table that always scores `2:flat` highest by far; the game draws fog over it (section 11).

Scores from either kind go through the same temperature and dice. A table reports attention as one bar
at distance 1 for `pairs` and no bars otherwise, so "Where I look" stays honest.

## 3. `web/mine.js`: the player's Pixel

One object, `Mine`, owns everything about the player's night. Nothing else writes to storage.

```js
Mine.state = {
  v: 1,                  // storage version
  vocab: "…",            // hash of DATA.vocab when this night started
  started: 1798000000000,
  pages: [1, 2, 3],      // lessons done
  toys: { l1: {...} },   // small per-lesson progress, so a reload does not lose half a lesson
  stage: 3,
  brain: null,           // stages 4 to 6: { d, heads, ctx, layers, flat: base64 of Float32 }
  practice: { rounds: 0, slices: 0, seconds: 0, borrowed: false },
  check: null,           // the last quick check: { ouch, per1000, rules }
  exam: null,            // { tries, passed, points, written: { slips, rules, parts } }
  said: ["l1"]           // lines Pixel has already said at the top
}
```

- `Mine.mind()` returns the mind for the current stage. `Mine.on(fn)` tells listeners after any change.
  The hero, the lesson frame and the bed picture all listen; none of them polls.
- Storage is `localStorage`, key `pixel:night:v1`, written at most once a second and when the page
  hides. The whole value stays under 300 KB. If storage is full or blocked, the night still works for
  this visit, and the bedroom says once: "I can't save tonight. If you close this page, I'll forget."
- If `vocab` no longer matches (the rule book changed and the site was retrained), the saved night is
  kept but its brain cannot be used: say "My book has changed since last night. I have to start again."
  and offer **Start a new night**.
- `Mine.export()` gives the brain in the format of one model in `web/weights.js` (`pack`ed 16-bit
  tables), plus `{ rounds, slices, made, vocab }`. `Mine.adopt(json)` loads one, after the same shape
  checks as SERVER.md section 6.
- `Mine.debug` (only when the address has `?dev`): `jump(stage)`, `done(lesson)`, `borrow(stage)`. The
  tests use it. It must not exist without `?dev`.

## 4. `web/learn.js`: the trainer

Plain JavaScript, no library, no DOM. It runs on the page, in a worker and in Node. It mirrors `GPT`
and `Block` in `train.py`: this is now the **third** place the model lives (README trap 2), and the
first place its backward pass is written by hand.

**Start from the probe.** `koder/research/001_train_in_the_browser/trainer.js` is a working forward
and backward pass with AdamW. Its loss and every gradient match PyTorch to six decimal places on three
shapes. Copy it, then make it read as well as the rest of `web/`.

What it must provide:

| Function | Does |
| --- | --- |
| `create(shape, dice)` | A new brain. Every table normal with standard deviation 0.08, except `far`, zero |
| `sequence(brain, grad, work, ids, next, weight)` | Forward and backward over one strip; adds to `grad`; returns the summed loss |
| `adamw(brain, grad, opt, rate)` | Clip the whole gradient to length 1, then AdamW: betas 0.9 and 0.98, weight decay 0.01 |
| `see(brain, ctx)` | Grow memory: `far` goes from `heads x old` to `heads x ctx`; new distances start at -3. The dream wobbles for a few dozen rounds after this: expected |
| `floor(brain, dice)` | Add a floor on top: `qkv` and `up` random as above; `out` and `down` zero, so it starts by doing nothing |
| `flat(brain)` / `shape(flat, shape)` | One `Float32Array` holding every table in a fixed order (`tok`, then per floor `qkv`, `out`, `up`, `down`, `far`), and views into it |

The brain the trainer holds and the brain `Reader` reads are the same object: `tok` and each table are
views into the one flat array. The hero then dreams with the newest numbers and nothing is copied.

Layout facts the port must keep (all from `train.py`):

- A weight table for `nn.Linear(in, out)` is `out` rows by `in` columns: `y[i] = sum_j W[i*in + j] * x[j]`.
- `norm(x) = x / sqrt(mean(x^2) + 1e-5)`, with no learned numbers. Its gradient is
  `(g - y * mean(g * y)) / r`.
- Attention score from slice `t` back to slice `s`: `q_t . k_s / sqrt(d / heads) + far[head][t - s]`,
  for `t - s` from 0 to `ctx - 1`.
- The embedding table is also the output table. Its gradient gets both contributions.
- There are no biases anywhere.

## 5. `web/coach.js`: practice in the background

Practice must not stall the page: the hero keeps running at 60 frames a second while Pixel practises.

**Workers serve gradients. The page keeps the brain.** One round:

1. The page sends every worker the flat brain, the shape, how many strips to do, and a dice seed.
2. Each worker draws that many strips of 144 slices from the pile, runs `sequence` on each, and sends
   back its summed gradient and loss.
3. The page adds the gradients, runs `adamw` (about 0.2 ms for Small), and starts the next round.

The loop is driven by the workers' replies, not by timers, so it keeps going when the tab is in the
background. A round is 32 strips, split evenly over the workers. Summing gradients over workers gives
exactly the gradient of one batch of 32.

- **How many workers:** `clamp(navigator.hardwareConcurrency - 1, 1, 4)`. One must work.
- **Messages:** `init` (vocabulary, opening, the pile, the drawer), `grad`, `check` (section 7.1),
  `exam` (section 7.3), each answered by one message of the same name. Gradients go back as
  transferred buffers.
- **Every 25 rounds** the page tells `Mine` (rounds, loss, speed). **Every 100 rounds** worker 0 runs a
  quick check, practice waits for it, and `Mine` saves. The lesson panels draw from these; they do not
  ask the workers.
- **Pause** stops after the round in flight. Closing the page loses at most 100 rounds.
- **Speed.** After the first 10 rounds, show "{n} rounds a second on this device" and an honest
  estimate: "about {4} minutes". Under 2 rounds a second in stage 6, offer **Copy the book's notes** at
  once instead of after two minutes.

**Starting a worker.** Two facts decide this, both tested in Chromium on 2026-12-23 (`workers.py` in
the research folder; Firefox and Safari not tested):

- The live site's Content-Security-Policy has no `blob:` in `script-src`, and no `worker-src`. A worker
  made from a Blob is refused there. A worker made from a same-origin file is allowed.
- From `file://` (how `test_game.py` and the README open the page), Chromium refuses a worker made from
  a file and allows one made from a Blob. `fetch` of a local file is refused too.

So:

```js
const worker = location.protocol === 'file:'
  ? new Worker(URL.createObjectURL(new Blob([SOURCE], { type: 'text/javascript' })))
  : new Worker('coach.js');
```

- For the Blob, the code must be available as text without `fetch`. Write `brain.js`, `learn.js` and
  the worker's own loop each as one named function (`function makeBrain(DATA) {...}`,
  `function makeLearn() {...}`, `function coach(self) {...}`); `SOURCE` is their `toString()`s plus one
  line that calls `coach(self)`.
- Over http, `coach.js` loaded as a worker calls `importScripts('brain.js', 'learn.js')` and then
  `coach(self)`. `brain.js` must therefore not touch `DATA` when it loads in a worker: end it with
  `const Brain = typeof DATA === 'undefined' ? null : makeBrain(DATA);` and let the worker call
  `makeBrain` with the vocabulary from its `init` message.
- Both ways run the same three functions. `test_game.py` exercises both (section 13).

Do not change `holm.json`'s headers to allow Blob workers. One fewer thing that can break the live
site.

## 6. The recipe

A round is `train.py`'s: 32 strips of 144 slices from the 2,850 dreams, AdamW, gradient clipped to 1.

| Stage | Starts from | Rate | Rounds | Stops when |
| --- | --- | --- | --- | --- |
| 4 `goldfish` | `create` with fresh dice | warm up 30, hold 0.01, cool 100 | 300 | the rounds are done |
| 5 `sword` | stage 4, then `see(brain, 96)` | warm up 100, hold 0.01, cool 200 | 1,000 | the rounds are done |
| 6 `floors` | stage 5, then `floor(brain)` | see below | until doors pass | section 6.1 |

"Warm up" rises in a straight line from rate/25. "Cool" is a cosine down to rate/100. AdamW's memory
starts empty at each stage.

### 6.1 Stage 6 and the door rule

This is the part of the plan with the most uncertainty, and the measurements say why.

- Doors are the **last** rule to arrive, and they arrive suddenly. In one run they matched 31% of the
  time at 2,000 rounds and 96% at 3,000.
- **At this size they often do not arrive at all.** Of 10 two-floor runs with a full budget (3,900
  rounds or more), 3 reached 90%, 3 were part of the way, and 4 showed no sign.
- No schedule was reliable: `train.py`'s own, 1 seed of 3 in 6,000 rounds; a held rate from nothing, 1
  of 2; a held rate on a grown brain, 1 of 3; `train.py`'s on a grown brain, 0 of 2.
- The grown brain that did reach doors ended as good as Small: 1.0 slips in every 1,000. Growing is
  not the problem.
- A rate that fades early, or 8 strips a round instead of 32, stops doors arriving in every run tried.

So stage 6 cannot be "N rounds". It practises **until its own check says doors work**:

1. Warm up 100 rounds to the top rate, then hold it.
2. Every 100 rounds, the quick check (section 7.1). Show "Doors that match: {n}%".
3. When doors pass (90% or more, on at least 30 doors), cool for 400 rounds and stop.
4. If 6,000 rounds pass without doors: pause. Pixel says "I still can't do doors. Some nights the
   numbers start in an unlucky place." Offer **Keep practising**, **Shake the numbers** (a fresh
   two-floor brain from new dice, same rule) and **Copy the book's notes**.

**More practice** (lesson 9, after an exam that was not passed): 500 rounds at half the top rate, then
cool for 200. It never undoes a finished stage.

**Settle the last stage first.** Before any JavaScript is written for stage 6, and before lesson 8's
words are final, find a last stage that works, in PyTorch, with
`koder/research/001_train_in_the_browser/recipes.py`. This is INDEX.md's "Settle the last stage".

**Target:** doors pass within 4,000 rounds of the last stage on at least 4 of 5 seeds, and the
finished brain has 5 slips or fewer in every 1,000. **Two floors at width 24 do not meet this**, with
any schedule tried. The research INDEX lists what to try, in order: three floors at width 24 (19,560
numbers) first, then width 32. Whatever is chosen must still grow from stage 5 (`floor` twice, or a
wider family from stage 4 on), and its cost per round decides whether a laptop can do it in minutes.

If nothing small enough meets the target, stop and bring the table to the owner. The choices then are
a longer wait, saved numbers for everyone at lesson 8, or a lesson 8 that says honestly that at this
size doors are a matter of luck and lets the player shake the numbers.

### 6.2 The book's notes

`python lessons.py` (section 10) runs this same recipe in PyTorch and writes `web/student.js`: saves at
the end of each stage and several along the way through stage 6. They are used for three things:
**Copy the book's notes** on slow devices, the film (THREAD.md), and the tests. `student.js` loads only
when one of those needs it.

A brain that came from the book is marked `borrowed`. It can pass the exam and be published with a
link, and it is never listed in the Hall.

## 7. Checks and exams

There are three, and they must not be confused.

| | Quick check | The walk | The written exam |
| --- | --- | --- | --- |
| When | Every 100 rounds of practice | Lesson 9, when the player asks | Right after the walk is passed |
| What | 8 dreams of 250 slices, rules counted | 400 slices played in the hero | 40 dreams of 250 slices |
| Decides | The ticks, the door meter, when stage 6 stops | Whether the player has won | The grade shown, shared and ranked |
| Where | Worker 0 | The page | Worker 0 |

### 7.1 The quick check

Worker 0 dreams 8 dreams of 250 slices from the opening, dice `Brain.dice(100)` to `Brain.dice(107)`,
temperature 0.8, and counts slips with the rule checker. It also measures the ouch on 16 strips from
the drawer. It answers `{ ouch, per1000, rules: { door: [bad, all], ... } }`.

For this the browser's checker must count how often each rule **came up**, not only how often it broke.
`inspect()` in `web/brain.js` gets one more callback, `saw(rule)`, called wherever `broken()` in
`train.py` calls `check(...)`. `test_game.py` already compares the two checkers' slips on half-trained
dreams; extend it to compare the "came up" counts too.

### 7.2 The walk

`Game.exam(mind, tries)` plays one dream of 400 slices from the player's brain.

- Dice: `Brain.dice(9000 + tries)`, so a second try is a different dream. The world starts from the
  opening and 60 slices of lead-in, and Pixel starts on the first safe slice after that.
- The player may jump or leave **Sleepwalk** on. **New dream** and the dream switch are off until it
  ends. A **Give up** button ends it as not passed.
- It ends when Pixel has covered 400 slices.

**Points**, shown at all times in the hero, exam or not (they replace the coin count):

| What happens | Points |
| --- | --- |
| A coin, or a prize block | 1 |
| A grump stomped | 2 |
| A portal ridden to a matching way out | 5 |
| A door opened with its own key | 10 |
| A dragon beaten with the sword | 25 |
| Dawn reached | 25 |
| The dream slips | -25 |

The total never goes below 0.

**The pass mark is measured, not guessed.** Once the book's notes exist: sleepwalk the walk 20 times
each (tries 0 to 19) with the stage 5 brain and the stage 6 brain. Choose a round number that stage 6
beats at least 19 times in 20 and stage 5 at most once in 20. Write both sets of 20 scores into the
research folder. If no such number exists, raise the cost of a slip to 40 and measure again; if there
is still none, stop and ask.

### 7.3 The written exam

Forty parts. Part `i` (0 to 39): a new world from the opening, dice `Brain.dice(7000 + i)`, temperature
0.8, 250 slices, every slice read from the start of the dream. For each part: the number of slips and a
hash of the 250 slice ids. The grade is the total slips divided by 10: slips in every 1,000.

It runs in worker 0 with a progress count and takes a few seconds for Small.

**It must give the same answer everywhere**: in Chromium, Firefox, Safari, Node, and inside a Holm
request (SERVER.md section 7). JavaScript's `+ - * /` and `Math.sqrt` are exact and identical
everywhere. `Math.exp` is not guaranteed to be. So:

- Add `dexp(x)` to `brain.js`, for `x <= 0`, built only from `+ - * /`: take `k = Math.round(-x / LN2)`
  and `r = x + k * LN2`, sum the series for `e^r` to the twelfth power by Horner's rule, and multiply by
  `2^-k` from a table made by repeated halving. Return 0 below -700.
- Use `dexp` for both soft-max steps in `brain.js` (attention in `Reader.read`, and chances in
  `World.guess`). Use nothing from `Math` in the model's path except `sqrt`, `max`, `floor` and `round`,
  and `imul` in the dice.
- Keep the order of every sum as written. Do not "tidy" a loop in the model without re-running the
  exactness test.
- The hash: two 32-bit FNV-1a hashes with different starting values, over two bytes per slice id,
  written as 16 hex characters.
- `EXAM_VERSION = 1` lives in `brain.js`. Change it whenever the vocabulary, the opening, the checker,
  `dexp`, the dice or these constants change. Published grades carry the version.

`test_game.py` keeps its existing check that the browser's scores match PyTorch's within 0.05; `dexp`
must not disturb that.

## 8. The workshop

Lesson 10's "Change it". A small panel, open once the player has won (or at once with `?dev`).

- Choices: floors 1 to 3; width 16, 24, 32 or 48; heads 2 or 4; memory 1 to 96; and the top rate
  (0.003, 0.006, 0.01, 0.02). The panel shows the number count as the choices change.
- **Practise** makes a fresh brain of that shape and runs stage 6's rule on it (until doors pass, or
  6,000 rounds), with lesson 8's panel.
- **Take the written exam**, **Step inside**, **Download**, **Publish**, and **Load a brain from a
  file** (`Mine.adopt`).
- The workshop's brain is separate from the night's brain. **Make this my Pixel** swaps them.

This is how a player finds a smaller dreamer for the Hall's "Fewest numbers" list.

## 9. The sweep that lesson 8 stands on

Issue 002 asks whether the door cliff is real. Lesson 8 says it is, so the sweep comes first.

Add to `sweep.py` a set that changes one thing at a time, and a `--web` flag that writes
`web/cliff.js` (`const CLIFF = [{ name, d, layers, numbers, seed, steps, door: [bad, all], breaks }]`):

| Name | Width, floors, heads, memory | Numbers | Why |
| --- | --- | --- | --- |
| `w24_L1` | 24, 1, 4, 96 | 9,576 | Stage 5's shape |
| `w32_L1` | 32, 1, 4, 96 | 14,688 | **Wider**: one floor, as many numbers as Small |
| `w40_L1` | 40, 1, 4, 96 | 20,824 | One floor with far more numbers than Small |
| `w24_L2` | 24, 2, 4, 96 | 14,568 | **Taller**: Small |

Five seeds each at 6,000 rounds, then `w24_L1` and `w32_L1` again at 12,000 rounds (two seeds), because
a small brain may only need longer. About 25 runs. Record the results in issue 002 and rewrite the
README's finding to say what they support. STORY.md lesson 8 has the copy for each outcome.

Already in the research folder: `w24_L1`, one seed, doors 21%; `w32_L1`, one seed, 29%; `w24_L2`,
three seeds, 98%, 38% and 13%. So expect this sweep to say that the cliff between one floor and two
is not clean at width 24. Add `w24_L3` (19,560 numbers) and `w32_L2` (23,264) to the set.

## 10. The Python side

`train.py` is what lesson 10 holds up as "one short Python file". Keep it that way: it gains one job.

- **`train.py`** also writes `web/dreams.js`: `const DREAMS = { train: "<base64>", held: "<base64>",
  length: 400 }`, one byte per slice, the 2,850 training dreams and the 150 held back. About 1.5 MB,
  440 KB once the host compresses it. It is written whenever the weights are. If the vocabulary ever
  passes 255 kinds, use two bytes and say so in the file.
- **`lessons.py`** (new) holds everything the lessons need that is not part of training Pixel:
  - `python lessons.py` runs section 6's recipe (its own `see` and `floor`, the same schedule) and
    writes `web/student.js`.
  - `python lessons.py --sync` writes `api/brain.js` (`web/brain.js` plus `export { makeBrain };`) and
    `api/rules.json` (vocabulary, opening, vocabulary hash, exam version, hashes and grades of the
    book's brains). No training.
  - `python lessons.py --adopt my-pixel.json` loads a downloaded brain into `train.GPT` and prints its
    ouch and its slips by rule, in PyTorch. This is the proof that a brain taught in a browser is a
    real model.
- **`sweep.py`**: section 9.
- **`test_game.py`**: section 13.

`web/dreams.js`, `web/student.js`, `web/cliff.js`, `api/brain.js` and `api/rules.json` are generated.
Say "don't edit" in the README's file table, as it does for `weights.js`.

## 11. Changes to the browser files that exist

| File | Change |
| --- | --- |
| `web/brain.js` | Becomes `function makeBrain(DATA)`. Adds minds (section 2), `saw` in `inspect`, `dexp`, the written exam and its hash, `EXAM_VERSION` |
| `web/game.js` | Dreams with `Mine.mind()` or the book's brain, by the switch. Points. `Game.exam`. Fog for stage 0. The ouch gauge and "Where I look" bars, each shown only once earned |
| `web/pixels.js` | `fog` (static), the book on the blanket, the moon's place in the window, morning, the sunrise palette |
| `web/story.js` | Becomes the ten lessons. Today's toys are reused: `write` in lesson 1, the quiz in 3, 4 and 6, the moon slider in 5, `moment` in 7, the cousins in 8, the dots in 5 and 10. Split it by act if it passes about 400 lines |
| `web/index.html` | The lesson sections, the Hall section, the new controls. Scripts that are only needed later load later (section 12) |
| `web/style.css` | The lesson frame, the book page, the practice panel. Same palette, same two fonts |
| new `web/mine.js`, `learn.js`, `coach.js`, `pages.js`, `hall.js` | Sections 3, 4, 5; STORY.md section 6; SERVER.md section 9 |

Rules for all of it:

- No framework, no build step, no package. Plain files that work when `web/index.html` is opened from
  disk, except the Hall.
- The code reads like the code that is there: short, dense, one comment where a reader would stop.
- Do not change what `Game.simulate`, `Game.use`, `Game.state`, `Brain.drift` or `Brain.World` mean:
  `test_game.py` and `video/` use them.
- When practice changes the brain mid-dream, the world keeps going. `World.guess` already re-reads the
  last 200 slices when the mind changes; for a brain being trained, re-read at most once a second.

## 12. Budgets

| What | Budget |
| --- | --- |
| First load, before any lesson | 600 KB over the wire (today: about 1.4 MB, because `learning.js` loads at once) |
| `learning.js` (1.4 MB) | Loads when lesson 5 comes near the screen |
| `dreams.js` (1.5 MB) | Loads when lesson 2 comes near the screen, or when practice needs it |
| `student.js` | Loads only to copy the book's notes |
| The hero while practising | 55 frames a second or better on a laptop |
| Saved night | Under 300 KB of `localStorage` |
| Practice speed, stage 6, laptop, 4 workers | Measure. Estimate from the probe: 10 to 20 rounds a second |
| Practice speed, stage 6, one worker | Measure. Estimate: 3 to 7 rounds a second |

The estimates come from a busy machine and are not good enough to promise. Layers 2 and 3 measure
them on a quiet laptop, on the owner's Mac and on a phone (issue 005), and write the numbers down.
With them the "about 40 minutes" in the invitation is corrected.

If stage 6 on a laptop with four workers takes more than six minutes to reach doors, try in this
order, measuring each: `Float64Array` for the work buffers; unrolling the inner loops over a head's 6
numbers; memory of 64 instead of 96 for the lessons' family (this changes the book's notes and needs
the owner's yes). WebAssembly and WebGPU are out of scope.

## 13. Tests

All in `test_game.py`, which must still finish in about three minutes. Today's checks stay.

| Check | How |
| --- | --- |
| The trainer's gradient is right | In the page: one batch through `Learn`; the same batch and weights through PyTorch; largest difference under 1e-4 |
| Workers start from a file | Practise stage 4 for 60 rounds from `file://`; the ouch falls by at least 1.5 |
| Workers start under the live policy | Serve `web/` on `127.0.0.1` at a port from 7000 to 9000 with the live site's `Content-Security-Policy` header copied in; the same 60 rounds |
| Adding a floor changes nothing at first | After `floor`, before any practice, the scores for the opening are the same to 1e-6 |
| The checkers agree, slips and "came up" | Today's rule test, extended |
| The written exam repeats | The same brain twice: the same 40 hashes |
| The book's notes dream well | Self-play with the stage 6 save covers more than 800 slices; its grade is 5 or under |
| A night can be walked through | With `?dev`: every lesson's toy reaches "done" by clicks; the page count reaches 10 |
| Nothing is too wide | Today's width check at 320, 375, 768 and 1440, with all lessons open |
| The book pages quote real code | Every fragment in `pages.js` is found in `train.py` |
| The server's copy is current | `api/brain.js` equals what `lessons.py --sync` would write |
| No server needed | With `/api/*` failing, no page error, and lessons 1 to 10 still work |
