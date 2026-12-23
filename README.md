# Dreamed side-scroller

An endless NES-style level, invented live in the browser by a GPT with 12,792 parameters.

One **token is one column** of the level. The model reads the last 48 columns and predicts the next, exactly as an LLM predicts text. The game runs the model in plain JavaScript, with no server.

- Status: working. Built and tested on Linux with 2 CPU cores. **Not yet run on the owner's Mac (M4 Air, 32 GB).**

## Why it exists

The owner wants to understand how a language model is trained, from scratch, at the smallest size that still does something fun. So:

- **Keep it small and readable.** One training file, one page, no framework, no build step.
- **Being able to see learning happen matters more than game polish.**
- The question behind each experiment is: *how many parameters does it take to learn this rule?*

## Run it

```
pip install torch
python train.py        # trains 4 sizes, writes weights.json and play.html
open play.html         # macOS
```

About 3.5 minutes for all four on 2 CPU cores. `play.html` works offline, apart from its Google Fonts, which fall back to system fonts.

| Command | Use |
|---|---|
| `python train.py --only big` | Train one size. **Overwrites** `weights.json` and `play.html` with only that size |
| `python train.py --steps 300` | Stop early and see a half-trained mind |
| `python sweep.py --steps 6000` | Compare sizes. Prints scores, writes nothing |
| `python test_game.py` | Browser test (needs `pip install playwright && playwright install chromium`) |

## Files

| File | What it is | Edit it? |
|---|---|---|
| `train.py` | Level rules, rule checker, model, training, export | Yes |
| `game.html` | Game template: model in JS, physics, drawing, page | Yes |
| `sweep.py` | Size experiments | Yes |
| `test_game.py` | Checks the browser model matches PyTorch, then self-plays | Yes |
| `weights.json` | Trained weights | Generated |
| `play.html` | `game.html` with the weights inserted | Generated: **never edit** |

After changing only `game.html`, you still need `play.html` rebuilt. Today that means running `train.py` again (see Next steps).

## How it works

**Data.** `level()` writes 3,000 levels of 400 columns from a short rule book: 1.2M columns, 101 distinct kinds. The model never sees the rules, only the columns.

**Tokens** are strings:

| Token | Meaning |
|---|---|
| `3:flat` | Ground 3 tiles high (1 to 5), nothing on it |
| `3:enemy` `3:spike` `3:coin` `3:brick` `3:prize` | Same ground, with that object |
| `3:pipeL2` `3:pipeR2` | Left and right half of a pipe 2 tall |
| `3:step1` to `3:step3` | Staircase blocks |
| `3:key0` `3:door0` | Key or door; colour 0 red, 1 teal, 2 violet |
| `gap` `gapc6` | Pit; pit with a coin (the coin is drawn at row 5, one below the number) |

**The rule that needs memory:** a door must match the colour of the last key, placed several columns earlier. Everything else can mostly be learned from nearby columns.

**Model.** A standard pre-norm GPT: learned positions, causal attention, ReLU MLP at 2x width, tied input and output embeddings, no biases, and RMS norm with no learned parameters. Trained with AdamW and a one-cycle schedule, 6,000 steps.

**Export.** Each tensor becomes int16 plus a scale, in base64. `train.py` inserts the JSON between the `/*WEIGHTS*/` and `/*END*/` markers in `game.html`. Keep those markers.

## Results so far

Rule breaks per 1,000 generated columns (20,000 columns, temperature 0.8):

| Brain | Width / layers / heads | Memory | Parameters | Held-out loss | Rule breaks |
|---|---|---|---|---|---|
| goldfish | 16 / 1 / 2 | 1 | 3,680 | 1.077 | 18.3 |
| tiny | 8 / 1 / 2 | 48 | 1,704 | 0.979 | 27.4 |
| small | 16 / 1 / 2 | 48 | 4,432 | 0.815 | 23.9 |
| **big** | 24 / 2 / 4 | 48 | **12,792** | **0.735** | **1.2** |

**The door rule appears suddenly.** Share of doors that broke the rule:

| Model | Parameters | Bad doors |
|---|---|---|
| width 12, 2 layers | 4,092 | 82% |
| width 16, 2 layers | 6,480 | 80% |
| width 24, 1 layer | 8,184 | 76% |
| width 20, 2 layers | 9,380 | 76% |
| width 24, 2 layers | 12,792 | 3% |

**Treat this as a lead, not a finding.** It is one seed per size, and width, layers and heads change together. The smaller models might get there with more steps.

Goldfish has fewer rule breaks than tiny and small partly because it makes fewer doors (339 against 527 and 576), so it has fewer chances to get one wrong. Compare the share of bad doors, not only the total.

## Traps

1. **The rules live in two places.** `broken()` in `train.py` and `inspect()` in `game.html` must agree.
2. **The model lives in two places.** Change the architecture in `GPT` or `Block` and you must change `think()` in `game.html`. `test_game.py` catches a mismatch; the difference is normally below 0.01.
3. **Adding a token changes every token's id**, because the vocabulary is sorted. Always retrain.
4. **Token names have a shape.** `parse()` in `game.html` expects letters, then at most one digit. `broken()` reads fixed character positions, such as `k[4]` for the door colour.
5. **Physics limits the rules.** A jump covers about 5 columns and 4 tiles of height. The checker flags pits of 5 or more and height changes above 2.
6. **Training runs on the CPU on purpose** (`dev = "cpu"`). At this size the GPU was assumed to be slower; that has not been measured on the M4. For `mps`, also move the batches and the `z` used for `check`, and expect to fix other device mismatches.
7. **Self-play can die on a legal level.** The autopilot only looks 1.5 seconds ahead. A few deaths in 1,100 columns is normal, so judge the model by rule breaks, not deaths.
8. **The pink attention bars** show the strongest attention across all heads and layers, for the newest column only. They hint at what the model uses; they don't prove it.

## Adding a rule (the main loop)

1. `level()` in `train.py`: produce the new columns.
2. `broken()` in `train.py`: detect when the rule is broken.
3. `inspect()` in `game.html`: the same check, with a plain-English message.
4. `column()` in `game.html`: draw it. Add its label in `name()`.
5. `solid()`, `step()` or `tick()` in `game.html`: only if it affects play.
6. Run `train.py`, then `test_game.py`, then `sweep.py` to find the smallest model that learns it.

## Next steps

Suggestions, not decisions. Ask the owner which one.

1. **Baseline:** run `train.py` on the Mac and note the time.
2. **Add `--build`:** rebuild `play.html` from the existing `weights.json` without retraining.
3. **Test the cliff:** 5 seeds per size, changing one thing at a time (width, layers or heads).
4. **Watch it learn:** save weights at several steps and let the player scrub through training.
5. **A harder memory rule:** two keys held at once, or doors that must open in reverse order.
6. **Learn from people:** a small level editor, so the data isn't only from the rule book.

## Taking over

Read `train.py` first; it is short and in order: data, model, training. Then run the baseline and the test before changing anything. Keep the visual style and characters original: no Nintendo sprites, names or level data.
