# Story and lesson script

Part of [plan 001](INDEX.md). This file is the script: the story, the words, and what each of the ten
lessons asks the player to do. How the brain is trained is in [ENGINE.md](ENGINE.md).

Ship the copy as written unless the owner edits it. Do not paraphrase it. Anything in `{braces}` is a
number that must come from data at run time, never typed in.

## 1. The story

Pixel is a very small AI, and it is still at school. Tonight's homework is the hard one: **learn to
dream.** Pixel falls asleep on page one of its book.

The dream at the top of the page is Pixel's own. At first it is only static, because Pixel knows nothing
yet. Each lesson is one page of the book. Each page Pixel understands makes the dream work a little
better: static, then real pieces, then ground, then portals that lead somewhere, then doors that match
their keys. The dragon is the exam: it only asks about dreams Pixel has never seen. Past the dragon is
Princess Dawn. When Pixel reaches Dawn, it is morning, the homework is done, and the player owns a
dreaming brain they trained themselves.

**The player** is the hand that makes Pixel jump and the friend who does the homework with it. Pixel
talks to the player as "you".

## 2. Cast and props

| In the dream | What it really is | Art |
| --- | --- | --- |
| Pixel | The model the player is building | Exists (`hero`, `run`, `asleep`) |
| The book | The finished 65,616-number model, and `train.py` | New: a book on the blanket |
| The pile of old dreams | The training data, 3,000 levels | Drawn with `Pixels.strip` |
| Static | A model with no vocabulary | New: `Pixels.fog` (section 6) |
| The moon | Time spent practising | Exists (slider thumb, window) |
| The sword | Attention | Exists |
| A second floor | A second layer | New: small diagram, rectangles |
| The dragon | The exam on unseen dreams | Exists |
| Princess Dawn | Morning; the end of the night | Exists (`princess`) |

All art stays original and made of rectangles, as the README requires.

## 3. Voice

- Pixel speaks, first person, present tense. Pixel is a beginner too, so it discovers things; it does
  not lecture. "My book says..." is how a formal term arrives.
- Short sentences. One idea each. No "simply", "just" or "obviously". No exclamation marks except at the
  three big moments (lessons 3, 8 and 9).
- Every claim about the model is true of the model running on the page. If a toy plays back saved
  results instead of computing them, the page says so.
- Use the story word first, then give the real term once, in the lesson's book page.

| Story word | Real term | First used |
| --- | --- | --- |
| slice | token | 1 |
| kinds of slice | vocabulary | 1 |
| the pile of old dreams | training data | 2 |
| guess, chances | prediction, probability | 3 |
| dice | sampling | 3 |
| ouch | loss | 4 |
| numbers | parameters (weights) | 5 |
| nudge downhill | gradient descent | 5 |
| step size | learning rate | 5 |
| a round of practice | a training step | 5 |
| what I can see | context | 6 |
| looking back | attention | 7 |
| floor | layer | 8 |
| dreams I have never seen | held-out test data | 9 |

Keep the words the site already uses: slice, slip, rounds of practice, numbers, cousins.

## 4. The night at a glance

| # | Hour | Title | Book page | What changes at the top |
| --- | --- | --- | --- | --- |
| 1 | 9 pm | First, I name the pieces | Token | Static becomes real pieces |
| 2 | 10 pm | I borrow three thousand dreams | Training data | Common pieces come up more |
| 3 | 11 pm | I only ever guess the next slice | Prediction | Ground, pipes and stairs appear |
| 4 | Midnight | How wrong was I? | Loss | An ouch gauge joins the score |
| 5 | 1 am | I stop counting and grow a brain | Gradient descent | Noise heals as Pixel practises |
| 6 | 2 am | I'm a goldfish | Context | "Where I look" bars appear |
| 7 | 3 am | The sword lets me look back | Attention | Portals, lightning, weather work |
| 8 | 4 am | One floor isn't enough for doors | Layers | Doors match their keys |
| 9 | 5 am | The dragon only asks about new dreams | Testing | The exam; then sunrise |
| 10 | Sunrise | Good morning | The whole machine | Pixel wakes; the dream is yours |

Measured on 2026-12-23 (see `koder/research/001_train_in_the_browser/`), slips in every 1,000 slices:
static 871, lesson 2 about 440, lesson 3 about 106, lesson 5 about 70, lesson 7 about 40 to 60, lesson 8
about 1.5. Lessons 4, 6 and 9 change what the player can see, not the dream.

## 5. Before the night starts

A new visitor sees the page much as it is today: the book's Pixel dreaming in the hero, sleepwalking.
Nothing about today's first impression is lost.

Hero title and line stay: "Shh. Pixel is dreaming." / "Pixel is a very small AI. It is making up
everything you see, right now, in its sleep."

The bedroom section becomes the invitation:

> **Hi. I'm Pixel.**
>
> I'm a very small AI, and I'm still at school. Tonight's homework is the hard one: learn to dream.
>
> I fell asleep on page one.
>
> That dream up there is the one at the back of my book. It's what I'm meant to manage by morning.
> Right now I can't dream at all.
>
> Will you help me? It takes about 40 minutes. I'll practise on your device while you read.

Button: **Start the night** (class `hot`). After it is pressed:

- The hero switches to "My dream" (static). The line under the title becomes: "This is Pixel's own dream.
  It gets better with every lesson."
- The controls gain a two-way switch, **My dream / The book's dream**, and a page count, `0 of 10 pages`.
- The button becomes **Carry on** and scrolls to the first lesson that is not done.
- A small link under it, **Start a new night**, clears progress after one confirmation.

The bed canvas shows the night passing: the moon moves across the window as pages are earned, the book
lies open on the blanket, and at lesson 10 the window turns to sunrise and Pixel's eyes are open.

## 6. How every lesson is built

```
<section class="lesson" id="lesson-3" data-state="open|waiting|done">
  hour label        "Lesson 3 · 11 pm"
  h2                the title
  story             2 to 4 short paragraphs
  toy               the thing the player does
  note              one line of feedback, role="status"
  now               "Look at my dream now": a strip, a slip count, and "Step inside"
  page              the book page, shown once earned
</section>
```

Rules that hold for all ten:

1. **Everything can be read from the start.** No lesson's text is hidden. A lesson is `waiting` only when
   its toy truly needs an earlier one (lesson 5 needs the pile from lesson 2; 7 needs 5; 8 needs 7; 9
   needs 8; 10 needs 9). A waiting toy shows one line, such as "First, lesson 5", and a link to it.
2. **Done means done.** Each lesson lists a "Done when". Reaching it earns the book page, saves progress,
   and plays the change at the top once.
3. **Toys stay playable** after the lesson is done, and they always use Pixel's brain as it is now.
4. **"Look at my dream now"** draws 27 slices (22 on a phone) with the same dice every time,
   `Brain.dice(4)`, so before and after can be compared fairly. Under it: "{n} slips in every 1,000
   slices", and the button **Step inside**, which is the existing `visit()`.
5. **Every slice the player can tap is a `<button>`** holding a small canvas, with an `aria-label` such
   as "ground 3 high, red key". No hit-testing on a big canvas. Everything works with a keyboard.
6. **No token ids or positions are typed in.** Adding a rule renumbers every token (README trap 3). Toys
   find their examples by searching a dream with fixed dice for a window that fits, as `moment()` in
   today's `story.js` does. If the search fails, the toy says "I didn't dream one this time" and offers
   **Try again**.
7. Nothing is wider than the screen at 320 px. Motion respects `prefers-reduced-motion`.

**The book page.** A card with five parts: the page number, the real term in the display font, one
sentence that defines it, the line of `train.py` that does it, and a small picture. The same card is
drawn on a 1200 x 675 canvas for sharing and for the thread ([THREAD.md](THREAD.md)), so there is one
source for both. The code on a page is a fragment of one line, at most 66 characters, and the same
fragment the thread uses (THREAD.md section 2). `test_game.py` checks that every fragment still appears
in `train.py`.

## 7. The ten lessons

Element ids below are the contract with the tests. Keep them.

### Lesson 1 · 9 pm · First, I name the pieces

**Story**

> My dream is static. I can't even say what it's made of.
>
> My book says to start small. Cut a dream into thin slices, and give every kind of slice a name. This
> one is ground three blocks high with a red key on it. I'll call it `3:key0`.
>
> There are only {191} kinds. That is my whole alphabet.

**Toy A, "Find it"** (`#l1-find`). A row of 16 slices from one of the book's dreams, found by search so
that it holds a red key, a hole, both halves of a pipe, a coin, and ground at 4 high. Tapping a slice
shows its tag under the row: the name, then its parts in plain words ("ground 3 high · a key · red"),
then "kind {92} of {191}". Three prompts, one at a time: "Tap the red key." "Tap a hole." "Tap ground
that is 4 blocks high." A wrong tap still shows what that slice is, and "Try again."

**Toy B, "Spell it"** (`#l1-spell`). A target of 5 slices on top. Below, 5 empty slots and a tray of 8
slice tiles: the 5 right ones and 3 that are close but wrong (wrong height, wrong colour, the other
half of the pipe). Tap a tile to fill the next slot; tap a slot to empty it. Two rounds. The second
target holds a left pipe and then a right pipe, so order matters. When a round is right, the slots show
their numbers: "To me, that dream is {49}, {54}, {49}, {40}, {49}."

**Closing figure.** Today's "words above slices" row (`#write`), still, with the line: "A chatbot does
the same thing with pieces of words."

**Done when** three finds and two spellings are right.

**At the top.** Static becomes random real pieces. Pixel says: "Now my static is made of real pieces. It
still makes no sense."

**Book page 1: Token.** "A token is one piece of what an AI reads and writes. Mine is one slice of a
level. All the kinds together are the vocabulary. I have {191}."
Code: `vocab = sorted({c for w in worlds for c in w})`
Picture: one slice, its name, its number.

### Lesson 2 · 10 pm · I borrow three thousand dreams

**Story**

> I can't learn to dream from nothing. At the back of my book there is a pile of finished dreams:
> {3,000} of them, {400} slices each.
>
> Nobody wrote the rules of dreaming down for me. The rules are hiding in the pile.

The pile (`web/dreams.js`, about 1.5 MB) loads when this lesson first comes into view, with a line
"Fetching the pile..." until it is ready.

**Toy A, "Pull one out"** (`#l2-pull`). A button, **Pull out a dream**, shows 30 slices from a random
dream in the pile, with its number: "Dream {1,204} of {2,850}".

**Toy B, "Spot the fake"** (`#l2-fake`). Three short dreams, one above the other, 24 slices each. Two are
straight from the pile. One has been changed in one place so that it breaks one rule, and the break and
its cause are both inside the 24 slices. Three rounds:

| Round | The change | Pixel says, once it is found |
| --- | --- | --- |
| 1 | A portal's way out gets another colour | "Yes. In every real dream you come out the colour you went in." |
| 2 | A door gets a colour that isn't its key's | "Yes. A red key is always followed by a red door." |
| 3 | A flower is put between the rain cloud and the sun | "Yes. Flowers never open in the rain." |

After round 3: "Nobody told you those rules. You worked them out from examples. That is all I'm going
to do, too." A wrong pick says "That one is real. Look again." The changed dream must make the rule
checker report exactly one slip, inside the window, and the two real ones none: check this in code
before showing a round, and search again if it fails.

**Toy C, "Count the pile"** (`#l2-count`). One button. It counts how often each kind of slice appears,
shows the eight most common as bars with their share, and the total: "{1,140,000} slices counted."
Then: "Plain ground is common. Dragons are rare. If I pick common things more often, I get this."

**Aside.** "I've put {150} of the dreams in a drawer, and I promise not to look. They are for the exam."

**Done when** three fakes are found and the pile is counted.

**At the top.** Pixel now dreams by how common each slice is. Pixel says: "Fewer monsters. Still
nonsense."

**Book page 2: Training data.** "The examples an AI learns from. Mine are {3,000} dreams written by a
short rule book. I never see the rules. I only see the dreams."
Code: `worlds = [level(rng, 400) for _ in range(3000)]`
Picture: a stack of dream strips.

### Lesson 3 · 11 pm · I only ever guess the next slice

**Story**

> Here is the whole trick. I never plan a dream. I look at the story so far and guess one thing: the
> next slice. Then I add it on, and guess again.
>
> I don't pick one answer. I give every kind of slice a chance, and then I roll dice.

**Toy A, "What comes next?"** (`#l3-quiz`). Today's quiz, three rounds. After the player picks, three
rows of bars appear over the four options: **You**, **Me, tonight** (Pixel's brain as it is now) and
**The book**. At this point "Me, tonight" gives the same chances every round. Pixel says: "I say plain
ground every time. I'm not even looking at the story."

**Toy B, "What follows what"** (`#l3-pairs`). Six buttons: left pipe, red key, first stair, hole, storm
cloud, plain ground. Pressing one shows bars for what came right after that slice in the pile (left
pipe: right pipe, always). Then one button, **Count every pair**. When it finishes: "{665} different
pairs turn up. {36,481} were possible. The pile is fussy about what follows what."

**Toy C, the quiz again**, two rounds, chosen by search:

- One where the last slice settles it (after a left pipe). Pixel: "Got it. A right pipe."
- One where the answer is a door. Pixel: "I can't tell which door. I can only see one slice back.
  Remember this. It comes back at 2 am."

**Done when** all five quiz rounds are played and the pairs are counted.

**At the top.** The dream has ground, whole pipes and stairs that climb. This is the first big moment.
Pixel says: "Look. Ground. Pipes. Stairs. It's a level!"

**Book page 3: Prediction.** "A model turns the story so far into a chance for every possible next
piece. Then it rolls dice to choose. Rolling dice is called sampling."
Code: `x = torch.multinomial(F.softmax(z[:, -1] / temp, -1), 1)`
Picture: the end of a dream, a question mark, four bars.

### Lesson 4 · Midnight · How wrong was I?

**Story**

> To get better I need a score. Not for the whole dream. For each guess.
>
> If I gave the right slice a big chance, it barely stings. If I gave it almost none: ouch. My book
> calls the sting *loss*.

**Toy, "Place your bets"** (`#l4-bets`). The end of a dream and four options, as in the quiz. The player
has 10 chips, each worth 10%, and puts them on the options with plus and minus buttons. **Show me**
reveals the real next slice and an ouch meter. Three rounds. Beside the meter, a small table that never
changes: 100% is 0.0, 50% is 0.7, 10% is 2.3, 1% is 4.6. If the player put no chips on the right answer:
"You said it could never happen. That is the worst ouch there is. I always leave a crumb on
everything."

The ouch is `-ln(chance given to what really came next)`. With no chips, show "too big to measure".

**Scoreboard** (`#l4-board`). Four bars, measured on the dreams in the drawer: Static {5.25}, Counting
slices {3.65}, Counting pairs {1.36}, The book {0.70}. Pixel's own row is marked.

> {5.25} is what pure guessing costs. The book's Pixel gets {0.70}. Nobody gets 0, because real dreams
> roll dice too.

**Done when** three bets are shown.

**At the top.** The score line gains an ouch gauge. Pixel says: "I can feel how wrong I am now: {1.36} a
slice."

**Book page 4: Loss.** "One number for how wrong a guess was. Low is good. Learning means making it
smaller."
Code: `F.cross_entropy(m(z[0])[0].flatten(0, 1), z[1].flatten())`
Picture: the ouch meter beside a tall bar and a short bar.

### Lesson 5 · 1 am · I stop counting and grow a brain

**Story**

> Counting pairs was easy. It is one small table.
>
> To use the last two slices I'd need a table {191} times bigger. To use the last 96, the table would
> have more rows than there are atoms in the universe.
>
> So my book says: stop counting. Grow a brain. A brain is only a list of numbers. Mine has {9,196}.
> Tonight they are random, so my dream is static again.
>
> Here is how a brain learns. Guess. Measure the ouch. Find out, for every number, which way to nudge
> it so the ouch gets a little smaller. Nudge them all. Do it again.

**Toy A, "The foggy hill"** (`#l5-hill`). One number, drawn as a hill in fog. The player sees Pixel, the
ground just under its feet (so the slope shows), and the ouch. Controls: a step size of small, medium
or huge, and **Step downhill**. Pixel moves by step size times slope. The valley is reached when the
ouch is under a mark. Huge steps jump across the valley and back; small ones crawl. Pixel says, as
fits: "Too big. I jumped right over it." / "This will take all night." / "There. The bottom."
The curve is fixed: `ouch = 0.6 + (x - 0.7)^2 * 3 + 0.25 * sin(9x)`, x from -1 to 2.5, start at -0.6,
steps 0.02, 0.12 and 0.7 times the slope. Done within 14 steps or the hill resets.

**Toy B, "Practise"** (`#l5-practise`). The real thing: [ENGINE.md](ENGINE.md), stage 4. One button,
**Start practising**, which becomes **Pause**. While it runs the panel shows:

- "This is all of me": the dot picture of every number, repainted twice a second.
- Rounds done, and "{n} rounds a second on this device".
- The ouch, as a line that falls.
- A strip of dream, same dice each time, redrawn every 50 rounds.
- One line that explains a round: "One round: I read {32} strips of old dreams, {144} slices each,
  guess every next slice, and nudge all {9,196} numbers a tiny bit downhill."

A link, **Watch at the top**, scrolls to the hero, which is healing at the same time.

When it finishes:

> {300} rounds. About {1.4 million} guesses. Nobody gave me a table this time, and I ended up where
> counting did: {1.37} a slice.
>
> It worked it out by itself. But it's still looking at one slice.

**Done when** stage 4 has finished practising.

**At the top.** When practice starts: "I've thrown my tally away. Random numbers. Watch." The dream goes
back to noise and heals in front of the player.

**Book page 5: Gradient descent.** "Find which way to nudge each number so the loss gets smaller. Nudge
them all a little. Repeat. The size of the nudge is the learning rate."
Code: `l = loss(batch(train)); opt.zero_grad(); l.backward()`
Picture: Pixel on a slope in fog, a small arrow pointing down.

### Lesson 6 · 2 am · I'm a goldfish

**Story**

> My dream looks right and feels wrong. I dream a red key, and then a teal door. Rain, and then
> flowers.
>
> The trouble is how little I can see. When I guess the next slice, I look at the one I'm standing on.
> Nothing else.

**Toy, "Through the keyhole"** (`#l6-keyhole`). The quiz, but every slice except the last is covered.
Three rounds, found by search:

| Round | Last slice shown | The question | Why it can't be answered |
| --- | --- | --- | --- |
| 1 | The way in to a portal | What comes next? | It can. A hole. One slice is enough here. |
| 2 | Plain ground, one before a door | Which door? | The key is {9} slices back, under the cover |
| 3 | Plain ground, two after a cloud | Lightning, or not? | The cloud is under the cover |

After each pick, the cover lifts and the cause is ringed. Then **Open my eyes** shows the same three
rounds with 96 slices in view.

**Scorecard** (`#l6-card`). Pixel's brain as it is now, from the quick check in ENGINE.md: "Doors match
keys {17}% · Portals match {11}% · Lightning on time {0}%".

> My book calls what I can see my *context*. Mine is 1 slice. I need more.

**Done when** the three covered rounds are played and the eyes are opened.

**At the top.** A new switch, **Where I look**, draws the pink bars over the dream. For now there is
only ever one bar. Pixel says: "This bar is where I look. I only have the one."

**Book page 6: Context.** "How much of the story so far a model can see when it guesses. Mine was 1
slice. A big chatbot sees hundreds of pages."
Code: `SIZES = {  # name: width, layers, heads, columns of memory`
Picture: a dream with all but one slice covered.

### Lesson 7 · 3 am · The sword lets me look back

**Story**

> In my dream it is a sword. In my book it has a longer name: *attention*.
>
> With it I can look back over the last 96 slices. Not at all of them the same. For each one I work out
> a score: how much does this matter for what comes next? Then I look hardest where the score is
> highest.

**Toy A, "You be the sword"** (`#l7-point`). A dream with the newest slice marked and a question. The
player taps the earlier slice that matters. Three rounds: "I'm about to leave this portal's hole. Where
should I look?" (the way in), "Will lightning strike here?" (the cloud, three back), "A door is coming.
Where should I look?" (the key). After each tap, the book's pink bars for that moment are drawn over the
dream, with an honest line: "The book looked there too." or "The book looked right beside it." The
bars are a hint about what a model uses, not proof (README trap 8). Say so once, in small text.

**Toy B, "Take the sword"** (`#l7-practise`). One button. Pixel's brain grows: it can now see 96 slices,
and it gains {380} numbers for how much each distance matters. Then it practises (ENGINE.md, stage 5).
The panel is lesson 5's, plus two things: a "moment" strip with Pixel's own pink bars, redrawn as it
learns, and a list that ticks as each rule passes 90%: portals, lightning, weather, sword then dragon,
dragon then Dawn, doors.

When it finishes, with the numbers as measured:

> Portals lead somewhere now. Lightning lands three slices after its cloud. The sword comes before the
> dragon.
>
> But doors. Doors match their keys {17}% of the time. Guessing would do better.

**Done when** stage 5 has finished practising.

**At the top.** Portals, lightning, weather and the quest work. The pink bars move. Pixel says, the
first time a portal works: "It came out the other side."

**Book page 7: Attention.** "For every earlier piece, a score for how much it matters right now. The
model looks hardest where the score is highest. It learns the scores itself."
Code: `a = F.scaled_dot_product_attention(q, k, v, attn_mask=bias[None])`
Picture: a dream with pink bars, the tallest over a portal.

### Lesson 8 · 4 am · One floor isn't enough for doors

The claims in this lesson rest on issue 002. Its numbers are filled in from `web/cliff.js`, which the
sweep writes. If the sweep does not show what this copy says, the copy changes, not the data: see
"If the data disagrees" below.

**As of 2026-12-23 the data does disagree.** Two floors at width 24 learned doors on 1 seed of 3, and
one wide floor did not learn them either. Treat the copy below as the shape of the lesson, not its
final words. The number of floors added, and every number in it, wait for "Settle the last stage" in
INDEX.md.

**Story**

> A door is harder than it looks. I have to find the last key, make sure I haven't already used it,
> and remember its colour. One look back isn't enough.
>
> My brain has one floor: look back once, think once. My book says to build a second floor on top. The
> second floor doesn't look at the dream. It looks at the first floor's notes.

**Toy A, "Wider or taller?"** (`#l8-choose`). Two cards. **Wider**: one floor, more numbers on it.
**Taller**: two floors. Both cost about the same number of numbers. The player picks which one they
think will fix doors. Then the results appear as dots, one dot per brain trained, five each: how often
doors matched. Pixel reads it out: "One floor, five tries: {17}% at best. Two floors, five tries: {98}%
on {4} of them."

**Toy B, "Add a floor"** (`#l8-practise`). One button. The brain grows from {9,576} numbers to {14,568},
then practises (ENGINE.md, stage 6). This is the long one. The panel adds a door meter: "Doors that
match: {18}%".

> Doors are the last thing I learn. Keep me practising. You can play in my dream while you wait, or
> read ahead.

On a slow device a second button is offered after two minutes, **Copy the book's notes**: it loads the
saved brain for this stage instead. The panel then says "These are the book's numbers, not mine", and
the dream is marked "borrowed" wherever it is shown or published.

The moment the door check passes 90%, Pixel says, at the top as well: "Red key, red door. I've got it!"
Then the practice cools down and stops.

Doors do not always come. If {6,000} rounds pass without them, practice pauses and Pixel says: "I still
can't do doors. Some nights the numbers start in an unlucky place." Three buttons: **Keep practising**,
**Shake the numbers** (a fresh brain with two floors, from new dice) and **Copy the book's notes**.

**Done when** stage 6 has finished practising, or the book's notes were copied.

**At the top.** Doors match keys. The whole dream holds together.

**Book page 8: Layers.** "Floors in a brain. Each floor works on the notes of the floor below, so the
model can do things that take more than one step."
Code: `for n, b in enumerate(s.blocks): x, keep = b(x, past and past[n])`
Picture: two floors, an arrow from a key up through both to a door.

**If the data disagrees.** The sweep in ENGINE.md section 9 decides which of these is true.

| What five seeds show | What lesson 8 says |
| --- | --- |
| Two floors learn doors, one wide floor does not | The copy above |
| Both learn doors | "Both work. Taller got there with fewer numbers / sooner." Toy A becomes "Which is cheaper?" |
| Two floors learn doors only sometimes | Say how often: "It worked {3} times in {5}." Stage 6 practises until its own check passes |
| Neither is reliable | Stop. This is a design change for the owner |

### Lesson 9 · 5 am · The dragon only asks about new dreams

**Story**

> Remember the {150} dreams in the drawer? The dragon has them.
>
> If I had only learned the pile by heart, a new dream would lose me. If I learned the rules, I'll be
> fine.

**Figure** (`#l9-drawer`). Two numbers, measured now: "Ouch on dreams I practised on: {0.71}. Ouch on
dreams I have never seen: {0.72}." And one line, chosen by the numbers: within 0.05, "Almost the same.
I didn't learn the pile by heart."; otherwise, "Worse on new dreams. I have learned some of the pile by
heart."

**The exam** (`#l9-exam`). One button, **Face the dragon**. It scrolls to the top and starts an exam run
(ENGINE.md section 7): a new dream of {400} slices from Pixel's own brain, with fixed dice. The player
may jump or let Pixel sleepwalk. The score line shows "Exam: {212} of {300} points · {3} slips". Points
come from the story working: doors opened with the right key, dragons beaten with the sword, Dawn
reached. Every slip in the dream costs points.

- **Passed.** The sky turns to sunrise. Pixel says: "The dragon is gone. It's getting light." Then the
  written part runs by itself for a few seconds and reports the grade: "{1.3} slips in every 1,000
  slices, over {10,000} slices."
- **Not yet.** "Not yet. {141} points. My dream slipped {6} times." Two buttons: **Practise {500} more
  rounds**, and **Try again**.

**Done when** the exam is passed.

**Book page 9: Testing.** "Keep some examples back and never practise on them. A model that does well on
those has learned the rules, not the examples."
Code: `return vocab, data[:-150], data[-150:]`
Picture: a drawer of dreams, and the dragon.

### Lesson 10 · Sunrise · Good morning

Opens by itself when the exam is passed, and earns its page at once. This is the winning screen.

**Story**

> I'm awake. And the homework is done. I can dream.
>
> Everything we did tonight is real. It is one short Python file, and you have now met every important
> line of it.

**The certificate** (`#l10-card`). A card drawn on a canvas, with **Save picture**:
"{name}'s Pixel · {14,568} numbers · {4,900} rounds of practice · {1.3} slips in every 1,000 · taught in
{38} minutes". If the brain was borrowed, the card says "with the book's notes".

**Four things to do next**, each a small panel:

1. **Read the real thing** (`#l10-map`). The ten book pages in a row, each linked to its line of
   `train.py` on GitHub, then today's install box (`git clone`, `pip install torch numpy`,
   `python train.py`).
2. **Keep your Pixel** (`#l10-keep`). **Download my-pixel.json**, and two lines on using it: the
   workshop's **Load a brain from a file** brings it back on any device, and
   `python lessons.py --adopt my-pixel.json` runs it in real PyTorch and prints its grade.
3. **Change it** (`#l10-shop`). The workshop: ENGINE.md section 8.
4. **Publish your dream** (`#l10-publish`). Sign in, choose a name, publish, get a link. Then the Hall
   of Dreamers. [SERVER.md](SERVER.md).

**Book page 10: The whole machine.** All nine terms on one picture of the model, in order: tokens in,
attention looking back, two floors, chances out, dice, loss, nudge.
Code: `python train.py`

## 8. Winning

The player has won when all ten pages are earned. That needs every lesson finished, a brain that has
been through all three stages of practice, and enough points in the exam. This is the owner's rule:
"score enough points in the hero and finish every lesson".

After winning:

- The hero stays on "My dream" by default. The switch to the book's dream remains.
- The bedroom shows morning. **Start a new night** is still there.
- The Hall of Dreamers and the workshop are open.

## 9. What Pixel says at the top

One line each, through the existing `say()`. Shown once per night, at the moment named.

| When | Line |
| --- | --- |
| The night starts | "I can't dream yet. It's all static." |
| Lesson 1 done | "Now my static is made of real pieces. It still makes no sense." |
| Lesson 2 done | "Fewer monsters. Still nonsense." |
| Lesson 3 done | "Look. Ground. Pipes. Stairs. It's a level!" |
| Lesson 4 done | "I can feel how wrong I am now: {1.36} a slice." |
| Practice starts in lesson 5 | "I've thrown my tally away. Random numbers. Watch." |
| Lesson 6 done | "This bar is where I look. I only have the one." |
| First matched portal after lesson 7 | "It came out the other side." |
| Doors pass 90% in lesson 8 | "Red key, red door. I've got it!" |
| Exam passed | "The dragon is gone. It's getting light." |
| A slip, any time | "My dream slipped: {a red door without its key}." (as today) |

## 10. Things this script leaves out on purpose

- A way to skip lessons, or a placement test.
- Typing or editing code in the page. Code is shown on the book pages and run for real in lesson 10.
- Sound for the lessons. The hero keeps its beeps.
- Other languages.
