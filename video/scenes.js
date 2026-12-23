/* The Twitter video, 1080 x 1080. render.py loads the real page, runs this, and calls frame(n) for every frame. */
{
  const FPS = 30, { T, PAL, R } = Pixels, big = Brain.models.big, sounds = window.SOUNDS = [];
  window.now = 0;
  const blip = (f, t = .08, to = f, at = now) => sounds.push([at, f, to, t]);
  const game = document.getElementById('game');
  document.body.insertAdjacentHTML('beforeend', `<style>
    #stage{position:fixed;inset:0;z-index:99;background:#4b1c41;overflow:hidden;color:#fdf1da}
    #stage>div{position:absolute;inset:0;display:none}
    #stage #game{position:absolute;inset:0;width:1080px;height:1080px}
    #stage h1{position:absolute;left:64px;right:64px;top:64px;font-size:92px;line-height:1.02;margin:0;max-width:none}
    #stage .sub{position:absolute;left:64px;right:64px;font:400 40px/1.35 "Atkinson Hyperlegible";max-width:none;margin:0}
    #stage canvas{position:absolute}
    .w{position:absolute;font:600 32px/1 "Pixelify Sans";text-align:center;width:106px;z-index:2}
    .tag{position:absolute;right:20px;top:470px;background:#2a1636;color:#ffcf5a;font:600 34px/1.1 "Pixelify Sans";padding:12px 16px}
  </style><div id="stage">
    <div id="v1"><h1 style="color:#2a1636"></h1><p class="tag">The AI writes here ▸</p></div>
    <div id="v2" style="background:#6d2a41"><h1 style="font-size:80px">It works like a chatbot</h1><p class="sub" style="top:172px">Read what's there. Guess what comes next. Repeat.</p></div>
    <div id="v3" style="background:#4b1c41"><h1></h1><canvas id="c3" style="left:0;top:330px;width:1080px"></canvas><p class="sub" id="n3" style="top:850px;font-size:46px"></p></div>
    <div id="v4" style="background:#3b1a3e"><h1></h1><canvas id="c4" style="left:0;top:290px;width:1080px"></canvas><p class="sub" id="n4" style="top:940px;font-size:46px"></p></div>
    <div id="v5" style="background:#2a1636"><h1></h1><canvas id="c5" style="left:64px;top:310px;width:952px"></canvas><p class="sub" id="n5" style="top:930px"></p></div>
  </div>`);
  const $ = i => document.getElementById(i), head = (id, t) => $(id).querySelector('h1').textContent = t;
  $('v1').prepend(game); Game.manual = true;
  document.getElementById('sound').click();                          // render.py swaps in a recorder for AudioContext

  // Scene 2: sentence above, columns below, written together.
  const words = 'The cat sat on the warm step and watched a bird hop by'.split(' '), w2 = new Brain.World(); let r2 = Brain.dice(5);
  for (let i = 0; i < 40; i++) w2.grow(big, .8, r2);
  const cells = words.map((w, i) => {
    const el = document.createElement('span'), cv = document.createElement('canvas'), nm = document.createElement('span'), c = w2.grow(big, .8, r2).col;
    el.className = nm.className = 'w'; el.textContent = w; nm.textContent = Brain.label(c); nm.style.color = '#ffcf5a'; nm.style.fontSize = '27px'; cv.style.width = '106px';
    $('v2').append(el, cv, nm); return { el, cv, nm, c };
  });
  const sink2 = Pixels.lowest(cells.map(c => c.c)); cells.forEach((c, i) => Pixels.strip(c.cv, [c.c], { rows: 6, from: i, sink: sink2 }));

  // Scene 3: the same dice, a better and better brain.
  const mind = n => { const s = LEARNING.find(l => l.step === n); return { s, m: { ...Brain.open(s), d: big.d, heads: big.heads, ctx: big.ctx } }; };
  const run = (m, seed) => { const w = new Brain.World(), d = Brain.dice(seed); for (let i = 0; i < 70; i++) w.grow(m, .8, d); return w.cols.slice(-32); };
  const saves = [0, 100, 400, 3000, 4000].map(mind), at3 = [0, 1.7, 3.4, 5.1, 7.8];
  // For the last two, find dice that show a key and a door on screen: one before it learned the rule, one after.
  const pair = (c, bad) => { const k = c.findIndex((q, i) => q.k === 'key' && i > 0 && i < 8), d = c.findIndex((q, i) => i > k && q.k === 'door'); return k > 0 && d > 0 && d < 19 && !!c[d].bad === bad; };
  const pick = saves.map(({ s, m }, i) => { let cols = run(m, 11); if (i > 2) for (let q = 1; q < 300 && !pair(cols, i === 3); q++) cols = run(m, q); return { s, cols }; });

  // Scene 4: a key, a wait, and a door the model got right.
  let w4, key, r4, seed = 1;
  search: for (; seed < 400; seed++) {
    w4 = new Brain.World(); const d = Brain.dice(seed); key = -1;
    for (let i = 0; i < 110; i++) {
      r4 = w4.grow(big, .8, d); const at = w4.cols.length - 1; if (r4.col.k === 'key') key = at;
      if (r4.col.k === 'door') { const best = r4.att.indexOf(Math.max(...r4.att)), looked = at - r4.att.length + best; if (!r4.col.bad && key > 0 && at - key >= 13 && at - key <= 15 && Math.abs(looked - key) < 1) break search; key = -1; }
    }
  }
  window.INFO = { seed, back: w4.cols.length - 1 - key };

  // Scene 5: every number.
  const nums = [big.tok, big.pos, ...big.blocks.flatMap(b => [b.qkv, b.out, b.up, b.down])].flatMap(t => { const s = Math.sqrt(t.reduce((a, v) => a + v * v, 0) / t.length); return [...t].map(v => v / s); });

  // Pick a run of the game with no falls and a few coins. Falls make a 200 Hz beep.
  const fresh = q => { reseed(q); document.getElementById('fresh').click(); sounds.length = 0; };
  for (let q = 1; q < 200; q++) { fresh(q); for (let i = 0; i < 800; i++) Game.tick(1 / 60); INFO.game = q; const n = f => sounds.filter(s => s[1] === f).length; if (!n(200) && n(880) > 2) { INFO.clean = true; break; } }
  fresh(INFO.game);

  const show = id => { for (const d of $('stage').children) d.style.display = d.id === id ? 'block' : 'none'; };
  const play = () => { Game.tick(1 / 60); Game.tick(1 / 60); Game.draw(); $('v1').querySelector('h1').style.color = getComputedStyle(document.documentElement).getPropertyValue('--sky-text'); };
  let was = -1;
  const SCENES = [
    [7, t => { show('v1'); play(); head('v1', t < 3.2 ? "This level doesn't exist yet" : 'A tiny AI is inventing it as you run'); $('v1').querySelector('.tag').style.display = t > 3.2 ? 'block' : 'none'; }],
    [8, t => {
      show('v2'); const f = Math.min(words.length, 3 + Math.max(0, t - .8) / .62), n = Math.floor(f); if (n !== was) { was = n; blip(520 + n * 25, .06); }
      const shift = Math.max(0, n - 9), fresh = Math.min(1, (f - n) * 5);
      cells.forEach((c, i) => { const x = 63 + (i - shift) * 106, on = i < n && x > 0, y = i === n - 1 && t > .8 ? (1 - fresh) * -40 : 0; for (const [e, top] of [[c.el, 280], [c.cv, 330], [c.nm, 984]]) { e.style.display = on ? 'block' : 'none'; e.style.left = x + 'px'; e.style.top = top + (e === c.cv ? y : 0) + 'px'; } });
    }],
    [10.5, t => {
      show('v3'); const i = at3.findLastIndex(a => t >= a), { s, cols } = pick[i], off = i > 2 ? 0 : Math.floor((t - at3[i]) * 4);
      if (i !== was - 100) { was = i + 100; blip(200 + i * 90, .18, 260 + i * 130); }
      head('v3', ['It starts out knowing nothing', 'It learns by guessing', 'It learns by guessing', "It still can't match doors to keys", 'Then, suddenly, it can'][i]);
      Pixels.strip($('c3'), cols.slice(off, off + 20), { rows: 8, sky: 18, flags: true, from: off, sink: Pixels.lowest(cols) });
      $('n3').innerHTML = `<b style="color:#ffcf5a">${s.step.toLocaleString('en')} rounds of practice</b><br>` + (i > 2 ? `${Math.round(s.wrong_doors)} in 100 doors are the wrong colour` : `${Math.round(s.breaks)} broken rules per 1,000 columns`);
    }],
    [8, t => {
      show('v4'); const n = 19, end = w4.cols.length, cols = w4.cols.slice(end - n), open = t > 2.6, look = Math.min(1, Math.max(0, t - 3.2) * 1.6);
      head('v4', t < 2.6 ? 'Which colour is the next door?' : 'It looks back and finds the key'); if (open && was !== 500) { was = 500; blip(440, .3, 1200); }
      const g = Pixels.strip($('c4'), open ? cols : [...cols.slice(0, -1), null], { rows: 7, sky: 60, sink: Pixels.lowest(cols) }), best = Math.max(...r4.att);
      R(g, '#3b1a3e', 0, 0, n * T, 60); r4.att.forEach((a, j) => { const x = n - 1 - r4.att.length + j; if (x >= 0 && look) R(g, '#ff7f9c', x * T + 2, 0, T - 4, Math.round(a / best * 54 * look)); });
      $('n4').textContent = t < 3.2 ? 'It must match the last key.' : 'Pink shows where the model looked.';
    }],
    [6, t => {
      show('v5'); head('v5', t < 3.2 ? 'This is its whole brain' : 'Every dot is one number'); const per = 159, rows = Math.ceil(nums.length / per), cv = $('c5'), g = cv.getContext('2d'), upto = Math.min(1, t / 1.8) * nums.length;
      cv.width = per * 6; cv.height = rows * 6; if (t < 1.8 && Math.floor(t * 15) !== was) { was = Math.floor(t * 15); blip(300 + was * 20, .03); }
      for (let i = 0; i < upto; i++) { const v = nums[i], a = Math.min(1, .15 + Math.abs(v) * .45); R(g, v > 0 ? `rgba(255,207,90,${a})` : `rgba(95,217,200,${a})`, i % per * 6, Math.floor(i / per) * 6, 5, 5); }
      $('n5').innerHTML = `<b style="color:#ffcf5a">${Math.round(upto).toLocaleString('en')} numbers.</b> GPT-3 has 175,000,000,000.`;
    }],
    [6, () => { show('v1'); play(); head('v1', 'Play it and see how it works'); const g = $('v1').querySelector('.tag'); g.style.cssText = 'display:block;right:auto;left:64px;top:290px;font-size:56px;padding:20px 26px'; g.textContent = 'scrollbrain.zyt.app'; }],
  ];
  window.FRAMES = SCENES.reduce((a, s) => a + s[0], 0) * FPS;
  // Frames can be skipped cheaply: the game still advances, so several workers can share the job.
  window.frame = n => { let t = n / FPS; now = t; for (const [len, f] of SCENES) { if (t < len) return f(t); t -= len; } };
}
