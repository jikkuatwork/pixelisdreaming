---
status: draft
created: 2026-12-23
updated: 2026-12-23
type: product-proposal
tags: tutorial, game, story, thread, leaderboard, holm
source: []
related_issues:
  - 002_test_the_cliff
  - 004_harder_memory_rule
  - 005_mac_baseline
---

# Proposal 001: Pixel learns to dream

## Thesis

Turn the site into a game that teaches someone with no background to build a small AI model from scratch.
Pixel is a student who falls asleep while learning about AI. The dream is the model Pixel is building, so
**every lesson the player finishes makes the dream work better.** At the end the player owns a model they
trained, can change, and can publish.

## What the owner asked for (2026-12-23)

- A Twitter thread on building a simple AI model from scratch on your own machine. It opens with a very
  beautiful video of the finished thing; each reply has one image that explains one idea.
- The site is the game. The hero is the playable dream; the sections below are a free tutorial that takes
  a complete beginner to the final step.
- A clever story: Pixel is a novice AI/ML student, and the journey happens in its dream. Challenges and
  terms come from the story.
- Winning: score enough points in the hero and finish every lesson. Finishing builds the model.
- The player ends with a model to change, use for other fun examples, and even upload to a site.
- A leaderboard, using Holm.
- Think it through with a fresh mind before building.

## The idea that ties it together (Claude's suggestion, not agreed)

The dream at the top is always run by the model the player has built so far. It starts as noise, because an
untrained model is noise. We already have real saves that show this: 874 broken rules per 1,000 columns at
step 0, and 0.4 at step 6,000. The story and the lesson are then the same thing, and progress is visible.

| Lesson | In the dream | Idea taught |
| --- | --- | --- |
| 1 | The world is noise; Pixel names its pieces | Tokens |
| 2 | Pixel collects other people's dreams | Training data |
| 3 | "What comes next?" | Prediction and probability |
| 4 | Every wrong guess hurts a bit less | Loss |
| 5 | Walking downhill in fog | Gradient descent and training |
| 6 | Pixel can only see one step back | Why memory matters (Goldfish) |
| 7 | The sword that lets Pixel look back | Attention |
| 8 | A second floor in Pixel's head | Layers and size (Tiny against Small) |
| 9 | The dragon is the exam: levels never seen before | Testing on held-out data |
| 10 | Pixel wakes up and builds it for real | Run `train.py`, change a rule, publish |

## Current Decisions

- Settled: name, character, free tutorial, hero is the game.
- Needs the owner: everything in the section above, and the open questions.
- **2026-12-23: a full plan now exists**, `koder/plans/001_pixel_learns_to_dream/`. It proposes an answer
  to every open question below (its decisions D1 to D11) and waits for the owner's yes. This proposal
  stays a draft until then.
- **Measured the same day**, in `koder/research/001_train_in_the_browser/`: plain JavaScript can train
  the model, and matches PyTorch exactly. It is roughly 3 to 5 times slower than one PyTorch thread; no
  quiet-machine, Mac or phone timing yet. **Small does not learn doors reliably**: 3 runs of 10, and 1
  seed of 3 with `train.py`'s own schedule. The plan settles the size of the last stage first.

## Things to Find Out First

- **Can a model train in the browser?** Small has only 14,568 numbers and follows nearly every story, so it
  is the natural one to try. Not measured. If it is too slow, lessons can train a smaller rule book or play
  back real saves, and must say which they are doing.
- **Does the lesson order work on a real beginner?** Try lessons 1 to 3 on one before building the rest.

## Child Issues to Extract

- Probe: train in the browser; record time on a laptop and a phone.
- Story and lesson script, in words only, for the owner to read.
- One lesson built end to end, tested on a beginner.
- Accounts, progress and leaderboard on Holm. Scores need replaying on the server to stop cheating.
- "Change it and publish it": export a model, and let people share their own dreams. Uploads need limits.
- The thread: opening film and one image per lesson.

## Open Questions

- Does the present tweet go out now, or wait and become the start of this thread?
- Is code shown and edited in the page, or is it all play until lesson 10?
- Must people sign in, or only to save progress and enter the leaderboard?
- What does the leaderboard rank: distance, lessons, or the best small brain (fewest numbers, fewest slips)?
- Do uploaded models run inside our page, or on the player's own site?

## Proposal Convergence Criteria

- The owner approves the story, the lesson list and what "winning" means.
- The browser-training probe has a measured answer.
