/* The game at the top of the page: physics, the autopilot and drawing. */
const Game = (() => {
  const $ = i => document.getElementById(i), { PAL, KC, T, R, INK } = Pixels;
  const cv = $('game'), g = cv.getContext('2d');
  const SP = 5.6, GRAV = 40, JV = 18.5, W = .32, HT = .85;          // speed, gravity, jump, body size
  let mind = Brain.models.big || Object.values(Brain.models)[0], temp = .8, world, cols, hero, cam, pal = 0, coins, breaks, start, time = 0, parts = [];
  let auto = true, seen = true, want = 0, held = false, audio = null, playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rows = 16, view = 24, hx = 6, cw = 384, last = null;

  const top = i => { const c = cols[i]; return !c ? 0 : c.h + (c.k === 'step' || c.k.startsWith('pipe') ? c.n : 0); };
  const solid = (i, y) => { const c = cols[i]; if (!c || y < 0) return false; return y < top(i) || (c.k === 'brick' || c.k === 'prize') && y === c.h + 3; };
  const dream = () => { last = world.grow(mind, temp); last.col.born = time; return last.col; };

  function reset() {
    world = new Brain.World(); cols = world.cols; time = 0; parts = []; coins = breaks = 0;
    for (let i = 0; i < 60 + Math.random() * 40; i++) dream();
    for (const c of cols) c.born = -9;
    start = cols.length - 14; hero = { x: start + .5, y: 0, vy: 0, g: true, key: null, hold: 0, stuck: 0, hurt: 0 };
    for (let i = start - 1; i >= 0; i--) { if (cols[i].k === 'key') { hero.key = cols[i].n; break; } if (cols[i].k === 'door') break; }
    while (cols[Math.floor(hero.x)].h === 0) hero.x++;
    hero.y = top(Math.floor(hero.x)); cam = hero.x;
  }

  /* One physics step. Returns flags: 1 blocked, 2 bumped a block, 4 hurt, 8 stomped an enemy. */
  function step(s, dt, hold) {
    let ev = 0; s.vy = Math.max(s.vy - GRAV * dt * (s.vy > 0 && !hold ? 2.2 : 1), -22);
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
      if (c.k === 'spike' && s.y < c.h + .45) ev |= 4;
      if (c.k === 'enemy' && !c.used && s.y < c.h + .75) { if (s.vy < -1) { ev |= 8; s.st = i; } else ev |= 4; }
    }
    return ev;
  }

  /* Self-play: try a jump in the imagination first, take it only if it ends well. */
  function trial(jump, hold) {
    const s = { ...hero }, D = 1 / 60; let t = 0; if (jump) { s.vy = JV; s.g = false; }
    while (t < 1.5) {
      const e = step(s, D, t < hold); t += D;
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
    if (trial(true, .12).ok) return leap(.12);
    if (n.t < .06) leap(.6);
  }
  const leap = h => { hero.vy = JV; hero.g = false; hero.hold = h; beep(330, .09, 620); };
  const pop = (x, y, c, n = 8) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: Math.random() * 6 - 3, vy: Math.random() * 8, c, t: .6 }); };
  const coin = (x, y) => { coins++; pop(x, y, '#ffd84d', 5); beep(880, .08, 1320); };
  function hurt() {                                                  // back to the next safe column
    pop(hero.x, Math.max(hero.y, 0) + .5, '#fff', 14); beep(200, .25, 60); let i = Math.floor(hero.x) + 1;
    while (true) { while (cols.length < i + 4) dream(); if (cols[i].h && ['flat', 'coin'].includes(cols[i].k) && cols[i + 1].h && cols[i + 1].k !== 'enemy' && cols[i + 1].k !== 'spike') break; i++; }
    Object.assign(hero, { x: i + .5, y: top(i) + 3, vy: 0, hurt: 1, stuck: 0 });
  }

  function tick(dt) {
    time += dt;
    const ahead = Math.floor(cam) + view - hx - 2;
    while (cols.length < ahead) if (dream().bad) { breaks++; say('Rule break: ' + last.col.bad + '.'); }
    if (auto) pilot(); else if (want > 0 && hero.g) { leap(.6); want = 0; }
    want -= dt; hero.hold -= dt;
    const e = step(hero, dt, auto ? hero.hold > 0 : held && hero.hold > 0);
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
    }
    for (const p of parts) { p.t -= dt; p.vy -= 25 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    parts = parts.filter(p => p.t > 0); cam += (hero.x - cam) * Math.min(1, dt * 9);
    $('dist').textContent = (Math.floor(hero.x) - start) + ' columns'; $('coins').textContent = coins + (coins === 1 ? ' coin' : ' coins');
    $('breaks').textContent = breaks + (breaks === 1 ? ' rule break' : ' rule breaks');
  }
  function setPal(n) { pal = n; const s = document.documentElement.style; s.setProperty('--soil', PAL[n].d); s.setProperty('--soil2', PAL[n].dd); s.setProperty('--sky-text', PAL[n].text); }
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
      if (hero.key !== null) Pixels.sprite(g, 'key', x - 13, y - 4 + Math.sin(time * 5), { c: KC[hero.key] });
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
    const r = { cols: Math.floor(hero.x) - start, deaths, breaks, coins }; mind = was; reset(); draw(); return r;
  }
  return { use, simulate, tick, draw, manual: false, setPlay, get state() { return { hero, cols, start }; } };
})();
