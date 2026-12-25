# The thread and the film

Part of [plan 001](INDEX.md), layer 7. The owner asked for a Twitter thread on building a simple AI
from scratch on your own machine: it opens with a beautiful film of the finished thing, and each reply
has one picture that explains one idea.

**The builder never posts anything.** This layer produces a film, ten pictures and the text. The owner
posts.

## 1. One source for the page and the thread

The ten pictures are the ten book pages from the lessons ([STORY.md](STORY.md) section 6), drawn by the
same function, `Pages.draw(n, canvas)`, on a 1200 x 675 canvas. What a player earns on the site is what
a reader sees in the thread. Change a page in one place and both change.

## 2. The card

```
+--------------------------------------------------------------+
| PAGE 3 OF 10                                                 |
|                                                              |
| Prediction                          +---------------------+  |
|                                     |                     |  |
| A model turns the story so far      |      picture        |  |
| into a chance for every possible    |     560 x 400       |  |
| next piece.                         |                     |  |
|                                     +---------------------+  |
| train.py  x = torch.multinomial(F.softmax(z[:, -1] / temp... |
|                                        pixelisdreaming.zyt.app|
+--------------------------------------------------------------+
```

- Background: the page's night gradient, `--night` to `--deep`. Text in `--cream`, term in `--moon`.
- "PAGE n OF 10": the display font, 34 px, `--pink`.
- Term: the display font (Jersey 10), 150 px.
- Definition: Atkinson Hyperlegible, 40 px, at most three lines of about 30 characters. On the card,
  only the first sentence of the page's text. The page in the lesson shows all of it.
- Picture: drawn with `Pixels` at a whole-number scale, never blurred.
- Code: one fragment of `train.py`, monospace, 24 px, on a `#0005` band. At most 66 characters.
- Wait for both fonts before drawing (`document.fonts.load`, as `video/render.py` does).
- A phone shows the card about 370 px wide. The term and the picture must make sense at that size
  without the small text.

| # | Term | Code fragment (must appear in `train.py` as written) | Picture |
| --- | --- | --- | --- |
| 1 | Token | `vocab = sorted({c for w in worlds for c in w})` | Seven slices, one lifted out with its name and number |
| 2 | Training data | `worlds = [level(rng, 400) for _ in range(3000)]` | Five dream strips stacked like a pile |
| 3 | Prediction | `x = torch.multinomial(F.softmax(z[:, -1] / temp, -1), 1)` | End of a dream, a question mark, four choices with bars |
| 4 | Loss | `F.cross_entropy(m(z[0])[0].flatten(0, 1), z[1].flatten())` | Two guesses at the same slice: 90% and a small ouch, 2% and a big one |
| 5 | Gradient descent | `l = loss(batch(train)); opt.zero_grad(); l.backward()` | One dream at 0, 100 and 300 rounds, and a falling line |
| 6 | Context | `SIZES = {  # name: width, layers, heads, columns of memory` | A dream covered except its last slice; three doors to choose from |
| 7 | Attention | `a = F.scaled_dot_product_attention(q, k, v, attn_mask=bias[None])` | A dream with pink bars, tallest over the way in to a portal |
| 8 | Layers | `for n, b in enumerate(s.blocks): x, keep = b(x, past and past[n])` | One floor: a red key, a teal door. Two floors: a red key, a red door |
| 9 | Testing | `return vocab, data[:-150], data[-150:]` | The dragon, and two numbers: practised on, never seen |
| 10 | The whole machine | `python train.py` | Every number in the brain as a dot, with the count |

Every picture is made from real slices and real numbers with fixed dice. None is drawn by hand.

`python video/cards.py` opens the page as `video/render.py` does, draws the ten cards and writes
`video/cards/01_token.png` to `10_the_whole_machine.png`. Add `video/cards/` to `.gitignore`.

## 3. The film: "One night"

Square, 1080 x 1080, 30 frames a second, 45 to 60 seconds, under 8 MB. Made by the existing pipeline:
`video/render.py` drives the real page and `video/scenes.js` draws frames. Add the film as a second
scene set, chosen with `python video/render.py --film night`. The present film must still render.

It needs the saved brains of each stage, which layer 3 writes to `web/student.js`.

| Seconds | Shot | Words on screen |
| --- | --- | --- |
| 0 to 3 | The bedroom at night. Pixel asleep, the book open on the blanket | none |
| 3 to 4.5 | Dive into the dream bubble (as the present film does) | none |
| 4.5 to 8 | Static. Pixel stands in it | "Before any practice" |
| 8 to 12 | The same stretch, dreamed by counting pairs. Ground, pipes | "Counting what follows what" |
| 12 to 16 | The first brain, after its practice. Much the same | "{300} rounds of practice" |
| 16 to 21 | With the sword. Pixel rides a portal | "{1,300} rounds" |
| 21 to 25 | Two floors, before doors arrive: a red key, a teal door, a pink flag | "{2,500} rounds" |
| 25 to 44 | The finished brain, one unbroken run: key and door, sword, dragon, Dawn | "{4,300} rounds" at the start only |
| 44 to 50 | The dream's sky turns to sunrise. Pull back to the bedroom. Morning. Pixel's eyes open | none |
| 50 to 54 | End card | "Teach your own. pixelisdreaming.zyt.app" |

- Each early shot uses the **same dice**, so the viewer watches one stretch of dream get better. In each,
  Pixel runs until the first slip, a pink flag drops, and the shot cuts.
- The finished run is found the way the present film finds its run: search seeds, keep the best
  (`Film.rate`), and require no slips.
- **Sound.** Keep the present idea: every new slice is a note. Static is then noise, and the tune comes
  together as the dream does. The viewer hears it learn. Do not add a voice.
- Words on screen: the display font, lower left, never more than five words.

## 4. The text

Draft. The owner edits. Numbers in `{braces}` are filled from the build's own measurements before the
text is handed over. Each is under 280 characters.

**Opening, with the film**

Shh. Pixel is a tiny AI, and tonight it learns to dream.

It starts as static. By morning it dreams dragons. You teach it yourself, in your browser, in about 40
minutes.

How an AI learns, from scratch, in ten pictures:

**1, with card 1**

1. Cut the thing into pieces and name each kind.

For Pixel a piece is one thin slice of a game level. There are {191} kinds. That's its whole alphabet.
Chatbots do the same with bits of words.

**2, with card 2**

2. Collect examples.

Pixel gets {3,000} finished dreams. Nobody tells it the rules. The rules are hiding in the pile: a red
key always meets a red door.

**3, with card 3**

3. Learn one small job: guess the next piece.

Not one answer. A chance for every possible piece, then a roll of the dice. Do it again and again and
you have a dream. Or an essay.

**4, with card 4**

4. Score every guess.

Gave the right piece a big chance? It barely stings. Gave it almost none? Ouch. The sting is called
loss. Learning means making it smaller.

**5, with card 5**

5. A brain is a list of numbers. Pixel's first one has {9,196}, all random.

For each number, find which way to nudge it so the loss shrinks. Nudge them all. Repeat a few hundred
times.

**6, with card 6**

6. Now it dreams ground and pipes. But a red key leads to a teal door.

It can only see the slice it is standing on. It's a goldfish.

**7, with card 7**

7. Give it a way to look back and choose what matters. That's attention.

Portals lead somewhere now. Lightning lands three slices after its cloud.

**8, with card 8**

8. Doors still fail. One look back isn't enough.

Stack a second floor that reads the first floor's notes. {14,568} numbers. Red key, red door.

**9, with card 9**

9. Test it on dreams it has never seen.

If it only learned the examples by heart, it's lost. If it learned the rules, it passes.

**10, with card 10**

10. That's all of it. One short Python file, and you now know every important line.

Teach your own Pixel, then publish its dream for others to play in:
pixelisdreaming.zyt.app

Code: github.com/jikkuatwork/pixelisdreaming

## 5. What about the tweet that is already written?

`~/scrap` holds a finished film, a tweet and a reply for the site as it is today. They are not known to
be posted. Recommendation for the owner: post them now. They are finished and they describe a site that
is live. When this plan ships, the thread goes out as a new post that quotes the first one. Nothing in
this plan depends on the choice.

## 6. Done when

- [ ] `python video/cards.py` writes ten PNGs, 1200 x 675, and each code fragment is found in `train.py`.
- [ ] Each card's picture is drawn from live data: changing the rule book and retraining changes the
      cards with no hand edits.
- [ ] `python video/render.py --film night` writes a film of 45 to 60 seconds under 8 MB, and
      `python video/render.py` still writes the present film.
- [ ] The finished run in the film has no slips.
- [ ] The text above has every `{number}` filled from this build and every part is under 280 characters.
- [ ] The owner has watched the film with sound and read the cards on a phone. This is the only way
      this layer is accepted.
