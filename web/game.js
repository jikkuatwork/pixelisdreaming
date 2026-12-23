/* The game at the top of the page: physics, the autopilot and drawing. */
const Game = (() => {
  const $ = i => document.getElementById(i), { PAL, KC, T, R, INK } = Pixels;
  const cv = $('game'), g = cv.getContext('2d');
  const SP = 5.6, GRAV = 40, JV = 18.5, W = .32, HT = .85;          // speed, gravity, jump, body size
  let mind = Brain.models.big || Object.values(Brain.models)[0], temp = .8, world, cols, hero, cam, pal = 0, coins, breaks, dragons, start, trail = [], gloom = 0, time = 0, parts = [];
  let auto = true, seen = true, want = 0, held = false, audio = null, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rows = 16, view = 24, hx = 6, cw = 384, last = null;

  const top = i => { const c = cols[i]; return !c ? 0 : c.h + (c.k === 'step' || c.k.startsWith('pipe') ? c.n : 0); };
  const solid = (i, y) => { const c = cols[i]; if (!c || y < 0) return false; return y < top(i) || (c.k === 'brick' || c.k === 'prize') && y === c.h + 3; };
  const SAFE = ['flat', 'coin', 'flower', 'puddle'], safe = i => cols[i] && SAFE.includes(cols[i].k);
  const dream = () => { last = world.grow(mind, temp); last.col.born = time; return last.col; };

  function reset() {
    world = new Brain.World(); cols = world.cols; time = 0; parts = []; coins = breaks = 0;
    for (let i = 0; i < 60 + Math.random() * 40; i++) dream();
    for (const c of cols) c.born = -9;
    start = cols.length - 14; while (!safe(start)) { start++; while (cols.length < start + 14) dream(); }
    hero = { x: start + .5, y: top(start), vy: 0, g: true, key: null, sword: false, friend: false, warp: null, now: 0, hold: 0, stuck: 0, hurt: 0 };
    let k = true, q = true;                                          // what Pixel is already carrying here
    for (let i = start - 1; i >= 0 && (k || q); i--) {
      const c = cols[i]; if (k && (c.k === 'key' || c.k === 'door')) { k = false; if (c.k === 'key') hero.key = c.n; }
      if (q && ['sword', 'drag', 'princess'].includes(c.k)) { q = false; hero.sword = c.k === 'sword'; hero.friend = c.k === 'princess'; }
    }
    cam = hero.x; trail = []; gloom = cols[start].wet ? 1 : 0; dragons = 0; ink();
  }

  /* One physics step. Returns flags: 1 blocked, 2 bumped a block, 4 hurt, 8 stomped an enemy. */
  function step(s, dt, hold) {
    let ev = 0; s.now += dt; s.vy = Math.max(s.vy - GRAV * dt * (s.vy > 0 && !hold ? 2.2 : 1), -22);
    const nx = s.x + SP * dt, f = Math.floor(nx + W), y0 = Math.floor(s.y + .02); let hit = false;
    for (let y = y0; y <= Math.floor(s.y + HT); y++) if (solid(f, y)) hit = true;
    if (hit && s.g && solid(f, y0) && !solid(f, y0 + 1) && !solid(Math.floor(s.x), y0 + 1)) { s.y = y0 + 1; s.vy = 0; hit = false; }
    if (hit) ev |= 1; else s.x = nx;
    let ny = s.y + s.vy * dt; s.g = false; const a = Math.floor(s.x - W), b = Math.floor(s.x + W);
    if (s.vy <= 0) { const y = Math.floor(ny); if (y < Math.floor(s.y + .001) || ny < y + .001) for (const i of [a, b]) if (solid(i, y) && s.y >= y + 1 - .01) { ny = y + 1; s.vy = 0; s.g = true; break; } }
    else { const y = Math.floor(ny + HT); for (const i of [Math.floor(s.x), a, b]) if (solid(i, y) && s.y + HT <= y + .05) { ny = y - HT; s.vy = -1; s.bump = i; ev |= 2; break; } }
    s.y = ny; if (s.y < -1) ev |= 4;
    for (const i of new Set([Math.floor(s.x - .2), Math.floor(s.x + .2)])) {
      const c = cols[i]; if (!c) continue;
      if (c.k === 'spike' && s.y < c.h + .45 || c.k === 'bolt' && s.y < c.h + .4) ev |= 4;
      if (c.k === 'drag' && !c.used && !s.sword && s.y < c.h + 2.2) ev |= 4;
      if (c.k === 'enemy' && !c.used && s.y < c.h + .75) { if (s.vy < -1) { ev |= 8; s.st = i; } else ev |= 4; }
    }
    for (let i = Math.floor(s.x) - 2; i <= s.x + 2; i++) if (cols[i] && cols[i].k === 'fire') {
      const o = Pixels.orbit(i, s.now); if (Math.hypot(i + .5 + o.x - s.x, cols[i].h + Pixels.HUB + o.y - s.y - .4) < .62) ev |= 4;
    }
    return ev;
  }

  /* Self-play: try a jump in the imagination first, take it only if it ends well. */
  function trial(jump, hold) {
    const s = { ...hero }, D = 1 / 60; let t = 0; if (jump) { s.vy = JV; s.g = false; }
    while (t < 1.5) {
      const e = step(s, D, t < hold); t += D; if (cols[Math.floor(s.x)]?.k === 'in') return { t, ok: true };
      if (e & 5) return { t, ok: false }; if (e & 8) s.vy = 12;
      if (jump && s.g && t > .1) { for (let u = 0; u < .12; u += D) if (step(s, D, 0) & 4) return { t, ok: false }; return { t, ok: true }; }
    }
    return { t, ok: true };
  }
  function pilot() {
    if (!hero.g) return;
    const c = cols[Math.floor(hero.x + .75)], n = trial(false, 0);
    if (c && c.k === 'prize' && !c.used && trial(true, .4).ok) return leap(.4);
    if (n.ok || n.t > .42) return;
    if (trial(true, .6).ok) return leap(.6);
    for (const h of [.12, .3]) if (trial(true, h).ok) return leap(h);
    if (n.t < .06) leap(.6);
  }
  const leap = h => { hero.vy = JV; hero.g = false; hero.hold = h; beep(330, .09, 620); };
  const pop = (x, y, c, n = 8) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: Math.random() * 6 - 3, vy: Math.random() * 8, c, t: .6 }); };
  const coin = (x, y) => { coins++; pop(x, y, '#ffd84d', 5); beep(880, .08, 1320); };
  function hurt() {                                                  // Pixel drifts to the next safe spot
    pop(hero.x, Math.max(hero.y, 0) + .5, '#fff', 14); beep(200, .25, 60); let i = Math.floor(hero.x) + 1;
    for (;; i++) {
      while (cols.length < i + 4) dream();
      if (cols[i].k === 'sword') hero.sword = true; if (cols[i].k === 'drag') hero.sword = false;
      if (safe(i) && safe(i + 1)) break;
    }
    Object.assign(hero, { x: i + .5, y: top(i) + 3, vy: 0, hurt: 1, stuck: 0, warp: null });
  }
  function enter(i, c) {                                             // a portal: fly to the next ground, if the dream made a way out
    let j = i + 1; while (j < i + 15) { while (cols.length <= j + 3) dream(); if (cols[j].h) break; j++; }
    c.used = 1; pop(i + .5, c.h + 1.5, KC[c.n], 12); beep(300, .35, 1400);
    if (cols[j].k === 'out') hero.warp = { x: hero.x, y: hero.y, to: j, t: 0, len: (j - i) / 12 };
  }
  function fly(dt) {
    const w = hero.warp, u = Math.min(1, (w.t += dt) / w.len), y = cols[w.to].h;
    hero.now += dt; hero.x = w.x + (w.to + .5 - w.x) * u; hero.y = w.y + (y - w.y) * u + Math.sin(u * Math.PI) * 2.2;
    if (Math.random() < .5) parts.push({ x: hero.x, y: hero.y + .5, vx: -2, vy: 3, c: KC[cols[w.to].n], t: .4 });
    if (u === 1) { Object.assign(hero, { warp: null, vy: 0, g: true, y }); pop(hero.x, y + 1.5, KC[cols[w.to].n], 12); }
  }

  function tick(dt) {
    time += dt;
    const ahead = Math.floor(cam) + view - hx - 2;
    while (cols.length < ahead) if (dream().bad) { breaks++; say('My dream slipped: ' + last.col.bad + '.'); }
    trail.push([hero.x, hero.y]); if (trail.length > 15) trail.shift();
    const here = Math.floor(hero.x), storm = cols[here + 3]; const dark = gloom > .5; gloom += ((cols[here].wet ? 1 : 0) - gloom) * Math.min(1, dt * 3); if (dark !== gloom > .5) ink();
    if (storm && storm.k === 'bolt' && storm.hit === undefined) { storm.hit = time; beep(90, .5, 40); }
    if (hero.warp) { fly(dt); after(dt); return; }
    if (auto) pilot(); else if (want > 0 && hero.g) { leap(.6); want = 0; }
    want -= dt; hero.hold -= dt;
    hero.now = time; const e = step(hero, dt, auto ? hero.hold > 0 : held && hero.hold > 0);
    if (e & 2) { const c = cols[hero.bump]; c.hit = time; if (c.k === 'prize' && !c.used) { c.used = 1; coin(hero.bump + .5, c.h + 4.5); } else beep(140, .05, 100); }
    if (e & 8) { cols[hero.st].used = 1; hero.vy = 12; pop(hero.st + .5, hero.y, '#c23a6b'); beep(260, .1, 120); }
    if (e & 4) hurt();
    if (e & 1) { if ((hero.stuck += dt) > 1.6) hurt(); } else hero.stuck = 0;
    hero.hurt -= dt;
    for (const i of [Math.floor(hero.x - .2), Math.floor(hero.x + .2)]) {
      const c = cols[i]; if (!c || c.used) continue;
      const cy = c.k === 'coin' ? c.h : c.k === 'gapc' ? c.n - 1 : -9;
      if (cy >= 0 && hero.y < cy + 1 && hero.y + HT > cy) { c.used = 1; coin(i + .5, cy + .5); }
      if (c.k === 'key') { c.used = 1; hero.key = c.n; pop(i + .5, c.h + .5, KC[c.n]); beep(520, .2, 1040); }
      if (c.k === 'door') { c.used = 1; const ok = hero.key === c.n; setPal(c.n); pop(i + .5, c.h + 1.5, ok ? KC[c.n] : '#fff', 18); beep(ok ? 440 : 150, .3, ok ? 1200 : 70); hero.key = null; }
      if (c.k === 'sword') { c.used = 1; if (hero.friend) pop(trail[0][0], trail[0][1] + .5, '#f07ab0', 16); hero.friend = false; hero.sword = true; pop(i + .5, c.h + .6, '#ffffff', 12); beep(700, .3, 1500); }
      if (c.k === 'drag' && hero.sword) { for (let q = i; q < i + 3; q++) if (cols[q].k === 'drag') { cols[q].used = 1; pop(q + .5, c.h + 1, '#37b36b', 14); pop(q + .5, c.h + 1.6, '#ffd84d', 8); } hero.sword = false; dragons++; beep(500, .5, 60); }
      if (c.k === 'princess') { c.used = 1; hero.friend = true; pop(i + .5, c.h + .8, '#f07ab0', 22); beep(520, .5, 1560); }
      if (c.k === 'in' && !hero.warp) enter(i, c);
    }
    after(dt);
  }
  function after(dt) {
    for (const p of parts) { p.t -= dt; p.vy -= 25 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    parts = parts.filter(p => p.t > 0); cam += (hero.x - cam) * Math.min(1, dt * 9);
    const many = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
    $('dist').textContent = many(Math.floor(hero.x) - start, 'step'); $('coins').textContent = many(coins, 'coin');
    $('dragons').textContent = many(dragons, 'dragon'); $('breaks').textContent = many(breaks, 'slip');
  }
  const ink = () => document.documentElement.style.setProperty('--sky-text', gloom > .5 ? '#fbeed3' : PAL[pal].text), setPal = n => { pal = n; ink(); };
  const say = t => { $('say').textContent = t; clearTimeout(say.t); say.t = setTimeout(() => $('say').textContent = '', 3500); };

  /* The canvas is 16-pixel tiles. Pick a tile size that leaves sky for the title and shows at least 12 columns. */
  function size() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    const tile = Math.min(h / 16, w / 12);
    rows = h / tile; cw = Math.round(w / tile * T); cv.width = cw; cv.height = Math.round(rows * T);
    view = Math.ceil(cw / T) + 1; hx = Math.max(3, Math.floor(view * .27));
  }
  function draw() {
    const p = PAL[pal], H = cv.height, ox = (cam - hx) * T, r = (...a) => R(g, ...a);
    r(p.sky, 0, 0, cw, H); r(p.lo, 0, H - 96, cw, 96);
    const sx = cw * .74, sy = H - 128; for (let q = -21; q <= 21; q += 3) { const w = Math.round(Math.sqrt(441 - q * q) / 2) * 4; r(p.sun, sx - w / 2, sy + q, w, 3); }
    if (pal === 2) for (let i = 0; i < 60; i++) r('#ffffff', (i * 97 - ox * .03 % cw + cw * 9) % cw, (i * 53) % (H - 90), i % 5 ? 1 : 2, i % 5 ? 1 : 2);
    for (const [f, c, b, a, l] of [[.12, p.f1, 84, 24, 61], [.3, p.f2, 54, 20, 37]]) for (let x = 0; x < cw; x += 4) { const w = x + Math.floor(ox * f / 4) * 4, h = b + a * Math.sin(w / l) + a * .5 * Math.sin(w / l * 2.3 + 1); r(c, x, H - Math.round(h / 4) * 4, 4, H); }
    for (let i = 0; i < 9; i++) { const x = ((i * 83 - ox * .2) % (cw + 90) + cw + 90) % (cw + 90) - 50, y = H - 146 + i * 31 % 40; r(pal === 2 ? '#8a6cc4' : '#ffffff', x, y + 4, 36, 6); r(pal === 2 ? '#a48ad8' : '#ffffff', x + 8, y, 18, 5); }
    if (gloom > .01) r(`rgba(52,64,140,${(.72 * gloom).toFixed(3)})`, 0, 0, cw, H);
    const a = Math.floor(cam - hx);
    for (let i = a; i <= a + view + 1; i++) {
      const c = cols[i]; if (!c) continue;
      const x = Math.round(i * T - ox), q = Math.max(0, 1 - (time - c.born) * 4);
      Pixels.column(g, c, x, H, p, i, { drop: q * q, prev: cols[i - 1], next: cols[i + 1], time }); if (c.bad) Pixels.flag(g, x, H - 184);
    }
    const fx = cols.length * T - ox; for (let y = H - 150; y < H; y += 6) r('#ffffff', fx + 2 + Math.sin(y + time * 9) * 1.5, y, 2, 3);
    for (const q of parts) r(q.c, q.x * T - ox, H - q.y * T, 3, 3);
    if (!(hero.hurt > 0 && Math.floor(time * 14) % 2)) {
      const x = hero.x * T - ox - 8, y = H - hero.y * T - T; Pixels.sprite(g, hero.g && Math.floor(time * 10) % 2 ? 'hero' : 'run', x, y);
      if (hero.friend && trail.length) Pixels.sprite(g, 'princess', trail[0][0] * T - ox - 8, H - trail[0][1] * T - T);
      if (hero.key !== null) Pixels.sprite(g, 'key', x - 4, y - 15 + Math.sin(time * 5), { c: KC[hero.key] });
      if (hero.sword) Pixels.sprite(g, 'sword', x + 9, y - 1);
    }
  }
  function beep(f, t, to) {
    if (!audio) return; const o = audio.createOscillator(), v = audio.createGain(), n = audio.currentTime;
    o.type = 'square'; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + t);
    v.gain.setValueAtTime(.04, n); v.gain.linearRampToValueAtTime(0, n + t); o.connect(v).connect(audio.destination); o.start(); o.stop(n + t);
  }

  /* ---- controls ---- */
  const setAuto = v => { auto = v; $('auto').setAttribute('aria-pressed', v); }, setPlay = v => { playing = v; $('play').textContent = v ? 'Pause' : 'Play'; };
  const press = () => { setAuto(false); if (!playing) setPlay(true); want = .13; held = true; }, lift = () => held = false;
  $('jump').addEventListener('pointerdown', e => { e.preventDefault(); press(); });
  let touch = false;                                                 // a tap jumps, a swipe still scrolls the page
  cv.addEventListener('pointerdown', e => { touch = e.pointerType !== 'mouse'; if (!touch && e.button === 0) press(); });
  cv.addEventListener('click', () => { if (touch) { press(); setTimeout(lift, 250); } });
  addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  $('jump').onclick = e => { if (!e.detail) { press(); setTimeout(lift, 200); } };
  addEventListener('keydown', e => { if ((e.code === 'Space' || e.code === 'ArrowUp') && seen && !/BUTTON|INPUT|A/.test(e.target.tagName)) { e.preventDefault(); if (!e.repeat) press(); } });
  addEventListener('keyup', lift);
  $('auto').onclick = () => { setAuto(!auto); $('auto').blur(); }; $('play').onclick = () => { setPlay(!playing); $('play').blur(); };
  $('fresh').onclick = () => { reset(); draw(); $('fresh').blur(); };
  $('sound').onclick = () => { if (audio) { audio.close(); audio = null; } else try { audio = new AudioContext(); } catch (e) { } $('sound').setAttribute('aria-pressed', !!audio); $('sound').blur(); };

  let lt = 0, acc = 0;
  function loop(t) { const dt = Math.min(.05, (t - lt) / 1000); lt = t; if (playing && seen && !Game.manual) { acc += dt; while (acc >= 1 / 60) { tick(1 / 60); acc -= 1 / 60; } draw(); } requestAnimationFrame(loop); }
  setPal(0); setPlay(playing); size(); reset(); draw();
  new ResizeObserver(() => { size(); draw(); }).observe(cv);
  new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(cv);  // rest while out of sight
  requestAnimationFrame(loop);

  function use(m, words) { mind = m; breaks = 0; reset(); draw(); if (words) say(words); }
  function simulate(m, n) {                                          // for test_game.py
    const was = mind; mind = m; reset(); let deaths = 0;
    for (let i = 0; i < n; i++) { const x = hero.hurt; tick(1 / 60); if (hero.hurt > x && hero.hurt > .9) deaths++; }
    const r = { cols: Math.floor(hero.x) - start, deaths, breaks, coins, dragons }; mind = was; reset(); draw(); return r;
  }
  return { use, simulate, tick, draw, manual: false, setPlay, get state() { return { hero, cols, start, world }; } };
})();
