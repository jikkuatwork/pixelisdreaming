/* The Twitter video, 1080 x 1080: a character runs and the world appears under its feet.
   render.py loads the real page, runs this, picks a good run of the game, then calls frame(n). */
const Film = (() => {
  const { T, PAL, KC, INK } = Pixels, FPS = 30, SECS = 17.5, LEAD = 4.6, SIZE = 1080, CLEAR = { d: '#0000', dd: '#0000', top: '#0000', tl: '#0000' };
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d'); cv.width = cv.height = SIZE;
  let run;

  /* Play one game and write down everything. Returns null if the character falls or gets stuck. */
  function record(seed) {
    reseed(seed); document.getElementById('fresh').click();
    const path = [], used = {}, x0 = Game.state.hero.x;
    for (let i = 0; i < 960; i++) {
      const { hero: h, cols } = Game.state;
      path.push({ x: h.x, y: h.y, g: h.g, vy: h.vy, key: h.key });
      Game.tick(1 / 60);
      if (h.hurt > 0 || i > 10 && h.x - path[i].x < .01) return null;
      for (let j = Math.floor(h.x) - 1; j <= h.x + 1; j++) if (cols[j].used && !(j in used)) used[j] = i / 60;
    }
    const { cols } = Game.state, x1 = path[path.length - 1].x, seen = cols.slice(Math.floor(x0), Math.floor(x1) + 6);
    const doors = Object.keys(used).map(Number).filter(j => cols[j].k === 'door').map(j => ({ i: j, n: cols[j].n, at: used[j] }));
    return { seed, x0, path, used, doors, cols: cols.map(c => ({ ...c, used: 0, hit: 0 })), bad: seen.some(c => c.bad) };
  }
  // Best run: doors that change the colour early and often, a stomp, coins and variety.
  function rate(r) {
    if (!r || r.bad || r.doors.length < 2) return -1;
    const d = r.doors, kinds = new Set(Object.keys(r.used).map(j => r.cols[j].k)); let turns = 0, was = 0;
    for (const q of d) { if (q.n !== was) turns++; was = q.n; }
    if (d[0].n === 0 || d[1].n === d[0].n || d[0].at < 2.5 || d[1].at > 10) return -1;
    return turns * 3 + kinds.size * 2 + (kinds.has('enemy') ? 5 : 0) + Math.min(8, Object.keys(r.used).length * .5) - Math.abs(d[0].at - 4);
  }

  // Film time to game time: stand still, start slowly, then full speed.
  const HOLD = 1.5, RAMP = 2.2, gameTime = t => { const u = Math.max(0, t - HOLD), a = Math.min(u, RAMP); return .3 * a + .35 * a * a / RAMP + (u - a); };
  const at = g => { const f = Math.min(run.path.length - 2, g * 60), i = Math.floor(f), k = f - i, a = run.path[i], b = run.path[i + 1]; return { ...a, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; };
  const edge = x => x + Math.min(LEAD, 1.6 + (x - run.x0) * .6);     // how far the world has been dreamed
  const ease = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
  const spring = u => u >= 1 ? 1 : u <= 0 ? 0 : 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;

  function use(seed) {
    run = record(seed); run.born = {}; run.sounds = []; let cam = null, j = Math.floor(run.x0) - 1; run.camY = [];
    for (let n = 0; n < SECS * FPS * 4; n++) {                        // quarter frames, for tight timing
      const t = n / FPS / 4, h = at(gameTime(t));
      while (j <= edge(h.x)) { const c = run.cols[j]; run.born[j] = t < .02 ? -9 : t; if (t >= .02) run.sounds.push([t, 'col', j, c.h, c.k]); j++; }
      const floor = h.g || cam === null ? h.y : Math.min(h.y, cam + 1); cam = cam === null ? h.y : cam + (floor - cam) * .025; if (n % 4 === 0) run.camY.push(cam);
      if (n) { const p = at(gameTime((n - 1) / FPS / 4)); if (p.g && !h.g && h.vy > 5) run.sounds.push([t, 'jump']); }
    }
    for (const [i, g] of Object.entries(run.used)) { let t = 0; while (gameTime(t) < g && t < SECS) t += .004; if (t < SECS) run.sounds.push([t, run.cols[i].k, +i]); if (run.cols[i].k === 'door') run.doors.find(d => d.i === +i).t = t; }
    return { seed, secs: SECS, sounds: run.sounds.sort((a, b) => a[0] - b[0]), doors: run.doors };
  }

  function frame(n) {
    const t = n / FPS, g = gameTime(t), h = at(g), wide = ease((t - 11.6) / 1.7);
    const s = 7.5 * Math.pow(2.4 / 7.5, wide), hx = SIZE * (.33 + .33 * wide), hy = SIZE * (.74 + .07 * wide);
    const ox = hx - h.x * T * s, oy = hy + run.camY[Math.min(n, run.camY.length - 1)] * T * s;    // world to screen
    const doors = run.doors.filter(d => d.t <= t), now = doors.length ? doors[doors.length - 1] : null, before = doors.length > 1 ? doors[doors.length - 2].n : 0;
    // A pen that snaps to whole screen pixels at any zoom, so nothing shimmers.
    const pen = (dx = 0, dy = 0) => ({ set fillStyle(c) { ctx.fillStyle = c; }, fillRect(x, y, w, k) { const a = Math.round((x + dx) * s + ox), b = Math.round((y + dy) * s + oy); ctx.fillRect(a, b, Math.round((x + dx + w) * s + ox) - a, Math.round((y + dy + k) * s + oy) - b); } });

    function words(lines, from, to, y, size, colour) {
      if (t < from || t > to) return; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = colour;
      const a = spring((t - from) / .35), out = ease((to - t) / .2); ctx.globalAlpha = Math.min(1, out) * Math.min(1, (t - from) / .12); ctx.font = `600 ${size}px "Pixelify Sans"`;
      lines.forEach((l, i) => ctx.fillText(l, SIZE / 2, y + i * size * 1.02 + (1 - a) * 40)); ctx.globalAlpha = 1;
    }
    function captions(ink) {
      words(["This level", "doesn't exist yet"], -1, 3.3, 150, 106, ink);
      words(['A tiny AI is', 'dreaming it up'], 4.1, 7.4, 150, 106, ink);
      words(['Play inside', 'its dream'], 13.2, 99, 210, 150, ink);
      if (t > 13.9) { const a = spring((t - 13.9) / .35), y = 440 + (1 - a) * 50; ctx.fillStyle = INK; ctx.fillRect(170, y, 740, 112); words(['scrollbrain.zyt.app'], 13.9, 99, y + 77, 70, '#ffcf5a'); }
    }
    function world(p) {
      ctx.fillStyle = p.sky; ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = p.sun; const sx = 820, sy = Math.round(464 + 236 * wide), q = 12; for (let y = -132; y < 132; y += q) { const w = Math.round(Math.sqrt(132 * 132 - (y + q / 2) ** 2) / q) * q; ctx.fillRect(sx - w, sy + y, 2 * w, q); }
      const lo = Math.max(Math.floor(run.x0) - 1, Math.floor(-ox / T / s) - 1), hi = Math.ceil((SIZE - ox) / T / s) + 1;
      for (let i = lo; i <= hi; i++) {
        const c = run.cols[i], b = run.born[i]; if (!c || b === undefined || b > t) continue;
        const up = (1 - spring((t - b) / .42)) * (c.h + 3) * T, u = run.used[i], there = k => run.cols[k] && run.born[k] <= t ? run.cols[k] : { h: 0 };
        const pn = pen(0, up); if (c.h) { pn.fillStyle = p.d; pn.fillRect(i * T, 0, T, 700); }          // soil goes all the way down
        const live = u <= g ? { ...c, used: 1, hit: u } : c, more = { time: g, prev: there(i - 1), next: there(i + 1) };
        if (['brick', 'prize', 'gapc'].includes(c.k)) {               // things in the air drop in from the sky
          if (c.h) Pixels.column(pn, { ...c, k: 'flat' }, i * T, 0, p, i, more);
          Pixels.column(pen(0, -(1 - spring((t - b) / .42)) * 9 * T), live, i * T, 0, CLEAR, i, { time: g });
        } else Pixels.column(pn, live, i * T, 0, p, i, more);
      }
      for (const [i, u] of Object.entries(run.used)) {                // a burst for everything collected
        const a = (g - u) * 1.6, c = run.cols[i]; if (a < 0 || a > 1) continue; const door = c.k === 'door', pn = pen(), y0 = c.k === 'prize' ? c.h + 4.5 : c.k === 'gapc' ? c.n - .5 : c.h + .6;
        pn.fillStyle = door || c.k === 'key' ? KC[c.n] : c.k === 'enemy' ? '#c23a6b' : '#ffd84d';
        for (let k = 0; k < (door ? 14 : 7); k++) { const w = k * 2.4 + +i, r = (door ? 3 : 1.5) * T * (.35 + .65 * (1 - (1 - a) ** 2)), z = 4 * (1 - a); pn.fillRect((+i + .5) * T + Math.cos(w) * r - z / 2, -y0 * T + Math.sin(w) * r + a * a * 14 - z / 2, z, z); }
      }
      const feet = t < HOLD || !h.g ? 0 : Math.floor(g * 11) % 2, tall = h.g ? 0 : Math.max(-1, Math.min(2, Math.round(Math.abs(h.vy) / 8)));
      Pixels.sprite(pen(), h.g && !feet ? 'hero' : 'run', h.x * T - 8, -h.y * T - T - (h.g ? feet : tall));
      if (t < HOLD && t > .75 && t < .87) { const e = pen(); e.fillStyle = '#fdfdf5'; e.fillRect(h.x * T - 3, -h.y * T - 7, 7, 2); }     // a blink
      if (h.key !== null) Pixels.sprite(pen(), 'key', h.x * T - 21, -h.y * T - T - 4 + Math.sin(g * 5), { c: KC[h.key] });
      captions(p.text);
    }
    const flood = now ? (t - now.t) / .7 : 1;
    world(PAL[!now ? 0 : flood < 1 ? before : now.n]);
    if (flood < 1) {                                                        // the new colour floods out from the door
      const r = ease(flood) * SIZE * 1.6; ctx.save(); ctx.beginPath(); ctx.arc((now.i + .5) * T * s + ox, oy - (run.cols[now.i].h + 1.5) * T * s, r, 0, 7); ctx.clip(); world(PAL[now.n]); ctx.restore();
    }
  }
  return { cv, record, rate, use, frame, frames: Math.round(SECS * FPS) };
})();
