/* Pixel tells its own story under the game. Everything here is the real model, dreaming live. */
{
  const $ = i => document.getElementById(i), { T, PAL, R, KC, INK } = Pixels, { models, label, KEYS } = Brain;
  const big = models.big || Object.values(models)[0], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pct = v => v > .995 ? 'over 99%' : v < .005 ? 'under 1%' : Math.round(v * 100) + '%', small = () => innerWidth < 700;
  const wide = (cv, tile) => Math.max(10, Math.round(cv.parentElement.clientWidth / tile));   // slices that fit
  const what = c => { const w = label(c); return ['ground', 'spikes', 'lightning', 'rain'].includes(w) ? w : w === 'sun' ? 'the sun' : (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w; };
  const visit = (m, words) => { Game.use(m, words); Game.setPlay(true); scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); };

  /* ---- Pixel in bed ---- */
  {
    const cv = $('bed'), g = cv.getContext('2d'); [cv.width, cv.height] = Pixels.BED; let on = true, last = 0;
    Pixels.bed(g, 1); if (!still) { new IntersectionObserver(e => on = e[0].isIntersecting).observe(cv); setInterval(() => on && Pixels.bed(g, last += .1), 100); }
  }

  /* ---- 1. One slice at a time ---- */
  const words = 'The cat sat on the warm step and watched a small bird hop along the garden wall until the sun went down and it was time to go home'.split(' ');
  const written = new Brain.World(), box = $('write'); let word = 0;
  function write(fresh) {
    const { col } = written.grow(big), f = document.createElement('figure'), i = written.cols.length;
    f.innerHTML = '<b></b><canvas></canvas><figcaption></figcaption>'; f.firstChild.textContent = words[word++ % words.length]; f.lastChild.textContent = label(col);
    for (const o of box.querySelectorAll('.new')) o.classList.remove('new');
    if (fresh) f.className = 'new'; box.append(f); while (box.children.length > 18) box.firstChild.remove();
    const shown = written.cols.slice(-box.children.length), high = Math.max(...shown.map(c => c.h + ({ brick: 4, prize: 4, fire: 4, rain: 6, sun: 6, cloud: 6 }[c.k] || 3))), sink = Math.max(Pixels.lowest(shown), high - 8);
    const whole = document.createElement('canvas'); Pixels.strip(whole, shown, { rows: 8, from: i - shown.length, sink, time: 1 });
    shown.forEach((_, j) => { const c = box.children[j].children[1]; c.width = T; c.height = whole.height; c.getContext('2d').drawImage(whole, -j * T, 0); });
  }
  for (let i = 0; i < 18; i++) write();
  $('write-next').onclick = () => write(true);

  /* ---- 2. You try it ---- */
  const quiz = new Brain.World(); let round = 0;
  function ask() {
    // Dream until the next slice is worth guessing. Every other one needs memory.
    const story = round++ % 2 === 1, across = wide($('quiz'), small() ? 24 : 40), CAUSE = { door: 'key', out: 'in', drag: 'sword', princess: 'drag' }; let g, best;
    for (let i = 0; i < 900; i++) {
      quiz.grow(big); g = quiz.guess(big); best = g.P.map((p, k) => [Brain.parse(Brain.V[k]), p]).sort((a, b) => b[1] - a[1]);
      const [c, p] = best[0], seen = quiz.cols.slice(1 - across);
      if (story ? CAUSE[c.k] && c.n !== 2 + (c.k === 'drag') && (c.k !== 'drag' || c.n === 1) && p > .5 && seen.some(q => q.k === CAUSE[c.k]) : !CAUSE[c.k] && p > .2 && p < .9 && best[2][1] > .03) break;
    }
    const top = best[0][0], four = [top], add = c => { if (four.length < 4 && !four.some(o => label(o) === label(c))) four.push(c); };
    if (top.k === 'door' || top.k === 'out') for (const n of [0, 1, 2]) add(Brain.parse(`${top.h}:${top.k}${n}`));
    if (CAUSE[top.k]) for (const k of ['drag1', 'princess', 'sword', 'flat']) add(Brain.parse(`${top.h}:${k}`));
    for (const [c] of best) add(c);
    four.sort((a, b) => a.c < b.c ? -1 : 1);
    Pixels.strip($('quiz'), [...quiz.cols.slice(1 - across), null], { rows: 9, time: 1 });
    $('verdict').textContent = ''; $('quiz-next').hidden = true; $('options').replaceChildren();
    for (const c of four) {
      const b = document.createElement('button'), show = c.k === 'drag' ? [1, 2, 3].map(n => Brain.parse(`${c.h}:drag${n}`)) : [c]; b.innerHTML = '<canvas></canvas><span></span>'; b.children[1].textContent = label(c);
      Pixels.strip(b.firstChild, show, { rows: show.length > 1 ? 21 : 7, time: 1 }); if (show.length > 1) b.firstChild.style.width = '';
      b.onclick = () => {
        [...$('options').children].forEach((o, i) => { const p = g.chance(four[i].c); o.disabled = true; o.insertAdjacentHTML('beforeend', `<i><b style="width:${Math.max(1, p * 100)}%"></b></i><span>${pct(p)}</span>`); });
        b.classList.add('mine'); const p = g.chance(c.c), hint = { door: 'the key', out: 'the way in', drag: 'the sword', princess: 'the dragon' }[top.k];
        $('verdict').textContent = c === top ? `That's my best guess too: ${what(c)}, at ${pct(p)}.` + (hint ? ` You remembered ${hint}. So did I.` : '')
          : p < .02 ? `I don't think so. I gave that ${pct(p)}. I was expecting ${what(top)}.` + (hint ? ` Look back for ${hint}.` : '')
            : `Could be! I gave that ${pct(p)}. My best guess was ${what(top)}. I roll dice between my guesses, so my dreams can surprise even me.`;
        $('quiz-next').hidden = false;
      };
      $('options').append(b);
    }
  }
  $('quiz-next').onclick = () => { ask(); $('options').firstChild.focus({ preventScroll: true }); };
  ask();

  /* ---- 3. Old dreams ---- */
  const saves = LEARNING.map(s => ({ ...s, d: big.d, heads: big.heads, ctx: big.ctx })), slider = $('step'), opened = []; slider.max = saves.length - 1;
  const mindAt = i => opened[i] ||= Brain.open(saves[i]), good = ([bad, all]) => all ? Math.round(100 * (1 - bad / all)) : 0;
  { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 20; for (let y = -9; y < 9; y++) { const w = Math.round(Math.sqrt(81 - y * y)); R(g, '#ffe27a', 10 - w, 10 + y, 2 * w, 1); } for (const [x, y, z] of [[5, 6, 3], [12, 11, 4], [7, 14, 2]]) R(g, '#e8bf4d', x, y, z, z); slider.style.setProperty('--thumb', `url(${c.toDataURL()})`); }
  function learn() {
    const i = +slider.value, s = saves[i], w = new Brain.World(), rnd = Brain.dice(4), n = wide($('learn'), small() ? 22 : 27);
    for (let k = 0; k < 40 + n; k++) w.grow(mindAt(i), .8, rnd);
    Pixels.strip($('learn'), w.cols.slice(-n), { rows: 9, sky: 18, flags: true, time: 1 });
    const per = s.breaks < 10 ? s.breaks : Math.round(s.breaks), story = good(['door', 'portal', 'dragon', 'princess'].reduce((a, k) => [a[0] + s.rules[k][0], a[1] + s.rules[k][1]], [0, 0]));
    slider.setAttribute('aria-valuetext', s.step + ' rounds of practice');
    $('learn-note').innerHTML = `<strong>${s.step ? `After ${s.step.toLocaleString('en')} rounds of practice` : 'Before any practice'}</strong><br>` + (s.step ? '' : 'I was only guessing. ')
      + `I slipped up ${per} times in every 1,000 slices (look for the pink signs).` + (s.step ? ` My stories made sense ${story}% of the time.` : '');
  }
  slider.oninput = learn; learn();
  $('learn-play').onclick = () => { const s = saves[+slider.value]; visit(mindAt(+slider.value), s.step ? `This is me after ${s.step.toLocaleString('en')} rounds.` : 'This is me before any practice.'); };

  /* ---- 4. Remembering ---- */
  const MOMENTS = [['A door', c => c.k === 'door', c => c.k === 'key'], ['A dragon', c => c.k === 'drag' && c.n === 1, c => c.k === 'sword'], ['A princess', c => c.k === 'princess', c => c.k === 'drag' && c.n === 3], ['Lightning', c => c.k === 'bolt', c => c.k === 'cloud'], ['A way out', c => c.k === 'out', c => c.k === 'in']];
  function moment([, isIt, isCause], b) {
    for (const o of $('moments').children) o.setAttribute('aria-pressed', o === b);
    const n = wide($('moment'), small() ? 15 : 27), w = new Brain.World(); let r, cause = -1, spare = null;
    for (let i = 0; i < 2500; i++) {
      r = w.grow(big); const at = w.cols.length - 1; if (isCause(r.col)) cause = at;
      if (isIt(r.col) && i > 20) { if (cause >= 0 && at - cause < n - 3) break; spare = r; cause = -1; }
    }
    const at = w.cols.length - 1, extra = r.col.k === 'drag' ? 2 : 0; for (let i = 0; i < extra; i++) w.grow(big);
    const cols = w.cols.slice(-n), up = 38, g = Pixels.strip($('moment'), cols, { rows: 9, sky: up, time: 1 }), best = Math.max(...r.att), back = r.att.indexOf(best) + 1, seen = w.cols[at - back];
    R(g, '#1f164a', 0, 0, n * T, up); r.att.forEach((a, k) => { const x = n - 2 - extra - k; if (x >= 0 && a) R(g, '#ff9ac1', x * T + 2, 0, T - 4, Math.max(1, a / best * (up - 4))); });
    const beside = cause >= 0 && Math.abs(at - back - cause) === 1;
    $('moment-note').textContent = !isIt(r.col) ? "I didn't dream one this time. Try again." : (r.col.bad ? `Oops. That was ${r.col.bad}. ` : '')
      + `Before I dreamed ${what(r.col)}, I looked hardest ${beside ? `right beside the ${label(w.cols[cause])}` : 'at ' + what(seen)}, ${back === 1 ? 'the slice just before it' : back + ' slices back'}.` + (cause >= 0 && !isCause(seen) && !beside ? ` The ${label(w.cols[cause])} was ${at - cause} back.` : '');
  }
  MOMENTS.forEach(m => { const b = document.createElement('button'); b.textContent = m[0]; b.onclick = () => moment(m, b); $('moments').append(b); });
  moment(MOMENTS[1], $('moments').children[1]);

  /* ---- 5. Cousins ---- */
  const INFO = { goldfish: 'Goldfish', tiny: 'Tiny', small: 'Small', big: 'Pixel' }, RULES = { door: 'Doors match keys', portal: 'Portals match', weather: 'Weather makes sense', thunder: 'Lightning on time', dragon: 'Sword, then dragon', princess: 'Dragon, then princess' };
  let who = models.big ? 'big' : Object.keys(models)[0];
  function brain(k) {
    who = k; for (const o of $('brains').children) o.setAttribute('aria-pressed', o.dataset.k === k);
    const old = $('rules').children.length; Object.entries(RULES).forEach(([rule, words], i) => {
      const [bad, all] = models[k].rules[rule], v = good([bad, all]), text = all < 10 ? 'too few' : `${v}% right`;
      if (!old) $('rules').insertAdjacentHTML('beforeend', `<dt>${words}</dt><dd class="bar"><i></i></dd><dd class="num"></dd>`);
      $('rules').children[i * 3 + 1].firstChild.style.width = (all < 10 ? 0 : v) + '%'; $('rules').children[i * 3 + 2].textContent = text;
    });
  }
  for (const [k, name] of Object.entries(INFO)) if (models[k]) {
    const b = document.createElement('button'); b.dataset.k = k; b.innerHTML = `${name}<span>${models[k].params.toLocaleString('en')} numbers</span><span>remembers ${models[k].ctx === 1 ? '1 slice' : models[k].ctx + ' slices'}</span>`;
    b.onclick = () => brain(k); $('brains').append(b);
  }
  brain(who); $('brain-play').onclick = () => visit(models[who], who === 'big' ? "It's me again." : `This is ${INFO[who]}'s dream.`);

  /* ---- 6. Every number in the brain ---- */
  {
    const all = [big.tok, ...big.blocks.flatMap(b => [b.far, b.qkv, b.out, b.up, b.down])].flatMap(t => { const s = Math.sqrt(t.reduce((a, v) => a + v * v, 0) / t.length); return Array.from(t, v => v / s); });
    $('count').textContent = all.length.toLocaleString('en');
    $('size-note').textContent = `Printed at one millimetre a dot, I'd ${all.length < 58000 ? 'fit on' : all.length < 70000 ? 'just about fill' : 'spill over'} one sheet of A4 paper. GPT-3, with 175 billion numbers, would cover around 24 football pitches. We dream the same way. It just has more room.`;
    const paint = () => {
      const cv = $('dots'), g = cv.getContext('2d'), per = small() ? 164 : 324, z = 3; cv.width = per * z; cv.height = Math.ceil(all.length / per) * z;
      all.forEach((v, i) => R(g, `rgba(${v > 0 ? '255,207,90' : '95,217,200'},${Math.min(1, .1 + Math.abs(v) * .42)})`, i % per * z, Math.floor(i / per) * z, z - 1, z - 1));
    };
    paint(); let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; paint(); learn(); } });
  }
}
