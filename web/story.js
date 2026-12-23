/* The explanation under the game. Everything here is the real model, running live. */
{
  const $ = i => document.getElementById(i), { T, PAL, R } = Pixels;
  const big = Brain.models.big || Object.values(Brain.models)[0];
  const pct = v => v > .995 ? 'over 99%' : v < .005 ? 'under 1%' : Math.round(v * 100) + '%';
  const wide = (cv, tile) => Math.max(10, Math.round(cv.parentElement.clientWidth / tile));   // columns that fit
  const an = w => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;
  const what = c => ({ ground: 'plain ground', spikes: 'spikes' })[Brain.label(c)] || an(Brain.label(c));

  /* ---- 1. A level is a sentence ---- */
  const words = 'The cat sat on the warm step and watched a small bird hop along the garden wall until the sun went down and it was time to go home'.split(' ');
  const written = new Brain.World(); let word = 0;
  const box = $('write');
  function write(fresh) {
    const { col } = written.grow(big), f = document.createElement('figure'), i = written.cols.length;
    f.innerHTML = '<b></b><canvas></canvas><figcaption></figcaption>';
    f.firstChild.textContent = words[word++ % words.length]; f.lastChild.textContent = Brain.label(col);
    for (const o of box.querySelectorAll('.new')) o.classList.remove('new');
    if (fresh) f.className = 'new';
    box.append(f); while (box.children.length > 18) box.firstChild.remove();
    const shown = written.cols.slice(-box.children.length), high = Math.max(...shown.map(c => c.h + (c.k === 'brick' || c.k === 'prize' ? 4 : 3)));
    const sink = Math.max(Pixels.lowest(shown), high - 8);
    shown.forEach((c, j) => Pixels.strip(box.children[j].children[1], [c], { rows: 8, from: i - shown.length + j, sink }));
  }
  for (let i = 0; i < 18; i++) write();
  $('write-next').onclick = () => write(true);

  /* ---- 2. You try it ---- */
  const quiz = new Brain.World(); let round = 0;
  function ask() {
    // Grow the level until the next column is worth guessing. Every third one is a door.
    const wantDoor = round++ % 3 === 1, across = wide($('quiz'), innerWidth < 600 ? 22 : 40); let r, best;
    for (let i = 0; i < 400; i++) {
      quiz.grow(big);
      const seen = quiz.cols.slice(-across - 1);
      r = Brain.next(big, quiz.cols);
      best = Object.entries(r.chance).map(([c, p]) => [Brain.parse(c), p]).sort((a, b) => b[1] - a[1]);
      const door = best[0][0].k === 'door' && best[0][1] > .6 && seen.some(c => c.k === 'key');
      if (wantDoor ? door : best[0][0].k !== 'door' && best[0][1] > .25 && best[0][1] < .9 && best[2][1] > .02) break;
    }
    let four = [];
    if (best[0][0].k === 'door') four = [0, 1, 2].map(n => Brain.parse(best[0][0].h + ':door' + n)).concat(Brain.parse(best[0][0].h + ':flat'));
    else for (const [c] of best) if (four.length < 4 && !four.some(o => Brain.label(o) === Brain.label(c))) four.push(c);
    four.sort((a, b) => a.c < b.c ? -1 : 1);
    Pixels.strip($('quiz'), [...quiz.cols.slice(1 - across), null], { rows: 9 });
    $('verdict').textContent = ''; $('quiz-next').hidden = true; $('options').replaceChildren();
    const top = four.reduce((a, b) => r.chance[b.c] > r.chance[a.c] ? b : a);
    for (const c of four) {
      const b = document.createElement('button'); b.innerHTML = '<canvas></canvas><span></span>'; b.children[1].textContent = Brain.label(c);
      Pixels.strip(b.firstChild, [c], { rows: 7 });
      b.onclick = () => {
        [...$('options').children].forEach((o, i) => { const p = r.chance[four[i].c]; o.disabled = true; o.insertAdjacentHTML('beforeend', `<i><b style="width:${Math.max(1, p * 100)}%"></b></i><span>${pct(p)}</span>`); });
        b.classList.add('mine');
        const p = r.chance[c.c];
        $('verdict').textContent = c === top ? `Same as the model: ${what(c)} was its best guess, at ${pct(p)}.` + (c.k === 'door' ? ' It remembered the key.' : '')
          : p < .02 ? `The model disagrees. It gave that ${pct(p)} and expected ${what(top)}.` + (top.k === 'door' ? ' Look back for the key.' : '')
            : `Possible: the model gave that ${pct(p)}. Its best guess was ${what(top)}. It rolls dice between them, so no two levels are the same.`;
        $('quiz-next').hidden = false;
      };
      $('options').append(b);
    }
  }
  $('quiz-next').onclick = () => { ask(); $('options').firstChild.focus({ preventScroll: true }); };
  ask();

  /* ---- 3. Learning ---- */
  const saves = LEARNING.map(s => ({ ...s, open: null })), slider = $('step'); slider.max = saves.length - 1;
  const mindAt = i => saves[i].open ||= Brain.open(saves[i]);
  for (const s of saves) Object.assign(s, { d: big.d, heads: big.heads, ctx: big.ctx });
  function curve(at) {
    const cv = $('curve'), g = cv.getContext('2d'), w = cv.width = Math.round(cv.clientWidth / 2), h = cv.height = Math.round(cv.clientHeight / 2), pad = 5;
    const x = i => pad + (w - 2 * pad) * i / (saves.length - 1), max = Math.max(...saves.map(s => s.breaks)), y = v => h - 2 - (h - 12) * Math.sqrt(v / max);
    for (let q = 0; q < w; q++) {
      const f = (q - pad) / (w - 2 * pad) * (saves.length - 1), i = Math.min(saves.length - 2, Math.max(0, Math.floor(f))), k = Math.min(1, Math.max(0, f - i));
      const v = y(saves[i].breaks) * (1 - k) + y(saves[i + 1].breaks) * k; R(g, f <= at ? '#ff7f9c' : '#7a3f66', q, v, 1, h - v);
    }
    R(g, '#ffcf5a', x(at) - 1, 0, 2, h);
  }
  function learn() {
    const i = +slider.value, s = saves[i], m = mindAt(i), w = new Brain.World(), rnd = Brain.dice(11), n = wide($('learn'), innerWidth < 600 ? 22 : 27);
    for (let k = 0; k < 24 + n; k++) w.grow(m, .8, rnd);
    Pixels.strip($('learn'), w.cols.slice(-n), { rows: 9, sky: 18, flags: true }); curve(i);
    slider.setAttribute('aria-valuetext', s.step + ' lessons');
    const doors = s.wrong_doors === null || s.doors < 20 ? '' : ` It gets ${Math.round(s.wrong_doors)} in 100 doors wrong.`;
    $('learn-note').innerHTML = `<strong>After ${s.step.toLocaleString('en')} rounds of practice</strong><br>` + (s.step === 0 ? 'Pure noise. Every number in the brain is random. ' : '')
      + `It breaks ${s.breaks < 10 ? s.breaks : Math.round(s.breaks)} rules in every 1,000 columns, marked with a pink sign.` + doors;
  }
  slider.oninput = learn; slider.value = 0; learn();
  $('learn-play').onclick = () => {
    const s = saves[+slider.value]; Game.use(mindAt(+slider.value), `Now running the brain from round ${s.step.toLocaleString('en')}.`);
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  /* ---- 4. Memory ---- */
  const INFO = { goldfish: ['Goldfish', 'sees 1 column'], tiny: ['Tiny', 'sees 48 columns'], small: ['Small', 'sees 48 columns'], big: ['Big', 'sees 48 columns'] };
  let who = big === Brain.models.big ? 'big' : Object.keys(Brain.models)[0], tally = {};
  function door() {
    const m = Brain.models[who], w = new Brain.World(), n = wide($('door'), innerWidth < 600 ? 17 : 27); let r, key = -1;
    for (let i = 0; i < 600; i++) {                                  // write until a key has been followed by a door
      r = w.grow(m); const last = w.cols.length - 1;
      if (r.col.k === 'key') key = last;
      if (r.col.k === 'door') { if (key > 0 && last - key < n - 3) break; key = -1; }
    }
    const cols = w.cols.slice(-n), up = 34, g = Pixels.strip($('door'), cols, { rows: 9, sky: up });
    const past = r.att, best = Math.max(...past);
    R(g, '#3b1a3e', 0, 0, n * T, up);
    past.forEach((a, j) => { const x = n - 1 - past.length + j; if (x >= 0) R(g, '#ff7f9c', x * T + 2, 0, T - 4, Math.max(1, a / best * (up - 4))); });
    if (r.col.k !== 'door' || key < 0) { $('door-note').textContent = 'This time it wrote 600 columns without a key and a door. Try again.'; return; }
    const k = Brain.KEYS[r.col.n], real = w.cols[key], back = w.cols.length - 1 - key;
    const t = tally[who] ||= [0, 0], ok = r.col.n === real.n; t[1]++; if (ok) t[0]++;
    $('door-note').innerHTML = (ok ? `<strong>Right.</strong> The ${Brain.KEYS[real.n]} key was ${back} columns back, and it made a ${k} door.` : `<strong>Wrong.</strong> The key was ${Brain.KEYS[real.n]}, but it made a ${k} door.`)
      + ` ${t[0]} of ${t[1]} right so far. Over a long test, ${INFO[who][0]} gets ${Math.round(m.wrong_doors)} in 100 wrong; picking a colour at random would get 67 wrong.`;
  }
  for (const [k, [name, sees]] of Object.entries(INFO)) if (Brain.models[k]) {
    const b = document.createElement('button'); b.innerHTML = `<strong>${name}</strong><span>${Brain.models[k].params.toLocaleString('en')} numbers</span><span>${sees}</span>`;
    b.setAttribute('aria-pressed', k === who); b.onclick = () => { who = k; for (const o of $('brains').children) o.setAttribute('aria-pressed', o === b); door(); }; $('brains').append(b);
  }
  $('door-next').onclick = door; door();

  /* ---- 5. Every number in the brain ---- */
  {
    const tables = [big.tok, big.pos, ...big.blocks.flatMap(b => [b.qkv, b.out, b.up, b.down])], all = tables.flatMap(t => { const s = Math.sqrt(t.reduce((a, v) => a + v * v, 0) / t.length); return [...t].map(v => v / s); });
    const paint = () => {
      const cv = $('dots'), g = cv.getContext('2d'), per = innerWidth < 600 ? 82 : 164, rows = Math.ceil(all.length / per);
      cv.width = per * 3; cv.height = rows * 3;
      all.forEach((v, i) => { const a = Math.min(1, .12 + Math.abs(v) * .42); R(g, v > 0 ? `rgba(255,207,90,${a})` : `rgba(95,217,200,${a})`, i % per * 3, Math.floor(i / per) * 3, 2, 2); });
    };
    paint(); let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; paint(); learn(); } });
  }
}
