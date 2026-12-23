/* The film, 1080 x 1080: Pixel is asleep, we dive into the dream, and come back to the bed.
   render.py loads the real page, runs this, picks a good dream, then calls frame(n). */
const Film = (() => {
  const { T, PAL, KC, INK } = Pixels, FPS = 30, LEAD = 4.6, SIZE = 1080, CLEAR = { d: '#0000', dd: '#0000', top: '#0000', tl: '#0000' };
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d'); cv.width = cv.height = SIZE;
  const room = document.createElement('canvas'); [room.width, room.height] = Pixels.BED;
  let run;

  /* Play one game and write down everything. Returns null if Pixel falls or gets stuck. */
  function record(seed) {
    reseed(seed); document.getElementById('fresh').click();
    Game.state.hero.friend = false;                                  // the last dream's princess has gone home: Pixel starts alone
    const path = [], used = {}, hits = {}, x0 = Game.state.hero.x, n0 = Game.state.world.slips.length;
    let still = 0;
    for (let i = 0; i < 1320; i++) {
      const { hero: h, cols } = Game.state;
      path.push({ x: h.x, y: h.y, g: h.g, vy: h.vy, key: h.key, sword: h.sword, friend: h.friend, warp: !!h.warp });
      Game.tick(1 / 60);
      still = h.x - path[i].x < .01 ? still + 1 : 0;
      if (h.hurt > 0 || still > 8) { const f = finish(); return i / 60 > f.at.princess + 6 ? f : null; }
      for (let j = Math.floor(h.x) - 1; j <= h.x + 3; j++) { if (cols[j].used && !(j in used)) used[j] = i / 60; if (cols[j].k === 'bolt' && cols[j].hit !== undefined && !(j in hits)) hits[j] = i / 60; }
    }
    return finish();
    function finish() {
      const { cols, world } = Game.state, first = k => { const e = Object.entries(used).filter(([j]) => cols[j].k === k).map(([, t]) => t); return e.length ? Math.min(...e) : 99; };
      const doors = Object.keys(used).map(Number).filter(j => cols[j].k === 'door').map(j => ({ i: j, n: cols[j].n, at: used[j] }));
      return { seed, x0, path, used, hits, doors, slips: world.slips.length - n0, at: { sword: first('sword'), dragon: first('drag'), princess: first('princess'), portal: first('in') }, cols: cols.map((c, i) => ({ ...c, used: i < x0 - 1 || i < x0 && !(i in used) ? 1 : 0, hit: undefined })), rain: Object.keys(hits).length };
    }
  }
  // A good dream: sword, dragon and princess in order and not too long, with a portal, thunder and a change of colour.
  function rate(r) {
    if (!r || r.slips) return -1; const { sword, dragon, princess, portal } = r.at;
    if (r.path[0].friend || r.path[0].sword || sword < .8 || !(sword < dragon && dragon < princess) || princess > 17) return -1;
    const turns = r.doors.filter((d, i) => d.at < princess && d.n !== (i ? r.doors[i - 1].n : 0)).length, bolts = Object.values(r.hits).filter(t => t < princess).length;
    return 20 - princess + (r.cols[Math.floor(r.x0)].wet ? 0 : 7) + (portal < princess ? 8 : 0) + Math.min(2, bolts) * 5 + Math.min(2, turns) * 4 + Math.min(4, Object.keys(r.used).length * .2);
  }

  const DIVE = 3.1, GO = 4.3, RAMP = 1.6;                            // film time: into the bubble, then start running
  const SLOW = .36;                                                  // time stretches when the dragon appears
  const gameTime = t => {
    const u = Math.max(0, t - GO), r = Math.min(u, RAMP), g = .35 * r + .325 * r * r / RAMP + (u - r), a = run.at.dragon - .74, len = .7, slow = len / SLOW;
    return g < a ? g : g < a + slow ? a + (g - a) * SLOW : g - slow + len;
  };
  const filmTime = g => { let t = GO; while (gameTime(t) < g) t += .004; return t; };
  const at = g => { const f = Math.min(run.path.length - 2, g * 60), i = Math.floor(f), k = f - i, a = run.path[i], b = run.path[i + 1]; return { ...a, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; };
  const edge = x => x + Math.min(LEAD, 1.6 + (x - run.x0) * .6);     // how far the dream has got
  const ease = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u), mix = (a, b, k) => a + (b - a) * k;
  const spring = u => u >= 1 ? 1 : u <= 0 ? 0 : 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;

  function use(seed) {
    run = record(seed); run.born = {}; run.sounds = []; let cam = null, j = Math.floor(run.x0) - 1; run.camY = [];
    run.end = filmTime(run.at.princess) + 1.3; run.secs = run.end + 4.4;
    for (let n = 0; n < run.secs * FPS * 4; n++) {                    // quarter frames, for tight timing
      const t = n / FPS / 4, h = at(gameTime(t));
      while (j <= edge(h.x)) { const c = run.cols[j]; run.born[j] = t < GO ? -9 : t; if (t >= GO) run.sounds.push([t, 'col', j, c.h, c.k]); if (c.k === 'drag' && c.n === 1 && t >= GO && !run.uhoh) { run.uhoh = t; run.sounds.push([t, 'growl']); } j++; }
      const floor = h.g || cam === null ? h.y : Math.min(h.y, cam + 1); cam = cam === null ? h.y : cam + (floor - cam) * .025; if (n % 4 === 0) run.camY.push(cam);
    }
    run.first = Math.min(...Object.entries(run.born).filter(([, t]) => t > 0).map(([i]) => +i));
    for (const [i, g] of Object.entries(run.used)) { const t = filmTime(g), c = run.cols[i]; if (t < run.secs && !(c.k === 'drag' && c.n > 1)) run.sounds.push([t, c.k, +i]); if (c.k === 'door') run.doors.find(d => d.i === +i).t = t; }
    for (const g of Object.values(run.hits)) if (filmTime(g) < run.secs) run.sounds.push([filmTime(g), 'thunder']);
    run.sounds.push([1.9, 'bubble'], [DIVE, 'dive'], [run.end, 'wake']);
    return { seed, secs: run.secs, first: run.first, end: run.end, at: run.at, sounds: run.sounds.filter(s => s[1] !== 'col' || s[0] < run.end + 2.5).sort((a, b) => a[0] - b[0]), doors: run.doors.filter(d => d.t < run.end).length, frames: Math.round(run.secs * FPS) };
  }

  /* The dream itself. k = 0 seen in a small bubble, 1 filling the screen. */
  function dream(n, t, k, bx, by) {
    const g = gameTime(t), h = at(g), s = mix(3.6, 7.5, k), hx = mix(bx, SIZE * .33, k), hy = mix(by + 46, SIZE * .74, k);
    const ox = hx - h.x * T * s, oy = hy + run.camY[Math.min(n, run.camY.length - 1)] * T * s;    // world to screen
    const doors = run.doors.filter(d => d.t <= t), now = doors[doors.length - 1], before = doors.length > 1 ? doors[doors.length - 2].n : 0;
    // A pen that snaps to whole screen pixels at any zoom, so nothing shimmers.
    const pen = (dx = 0, dy = 0) => ({ set fillStyle(c) { ctx.fillStyle = c; }, fillRect(x, y, w, k) { const a = Math.round((x + dx) * s + ox), b = Math.round((y + dy) * s + oy); ctx.fillRect(a, b, Math.round((x + dx + w) * s + ox) - a, Math.round((y + dy + k) * s + oy) - b); } });
    const wet = i => run.cols[i] && run.cols[i].wet ? 1 : 0, f = h.x - Math.floor(h.x), gloom = mix(wet(Math.floor(h.x)), wet(Math.floor(h.x) + 1), f);

    function world(p) {
      ctx.fillStyle = p.sky; ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = p.sun; const q = 12; for (let y = -132; y < 132; y += q) { const w = Math.round(Math.sqrt(132 * 132 - (y + q / 2) ** 2) / q) * q; ctx.fillRect(820 - w, 470 + y, 2 * w, q); }
      ctx.fillStyle = `rgba(52,64,140,${.72 * gloom})`; ctx.fillRect(0, 0, SIZE, SIZE);
      const lo = Math.max(Math.floor(run.x0) - 1, Math.floor(-ox / T / s) - 3), hi = Math.ceil((SIZE - ox) / T / s) + 1;
      for (let i = lo; i <= hi; i++) {
        const c = run.cols[i], b = run.born[i]; if (!c || b === undefined || b > t) continue;
        const up = (1 - spring((t - b) / .42)) * (c.h + 3) * T, u = run.used[i], there = k => run.cols[k] && run.born[k] <= t ? run.cols[k] : { h: 0 };
        const pn = pen(0, up); if (c.h) { pn.fillStyle = p.d; pn.fillRect(i * T, 0, T, 700); }          // soil goes all the way down
        const live = { ...c, used: u <= g ? 1 : c.used, hit: u <= g ? u : run.hits[i] <= g ? run.hits[i] : c.k === 'bolt' ? -9 : undefined }, more = { time: g, prev: there(i - 1), next: there(i + 1), rain: false };
        if (['brick', 'prize', 'gapc', 'rain', 'sun', 'cloud'].includes(c.k)) {                         // things in the air drop in from the sky
          if (c.h) Pixels.column(pn, { ...c, k: 'flat' }, i * T, 0, p, i, more);
          Pixels.column(pen(0, -(1 - spring((t - b) / .42)) * 9 * T), live, i * T, 0, CLEAR, i, { time: g, rain: false });
        } else Pixels.column(pn, live, i * T, 0, p, i, more);
        if (c.wet) for (let q = 0; q < 3; q++) { const v = (g * 300 + q * 87 + i * 37) % 260, z = -260 + v; if (z < -c.h * T - 6) { const r = pen(); r.fillStyle = '#dbeaff90'; r.fillRect(i * T + (q * 7 + i * 5) % 16, z, 1, 8); } }
      }
      for (const [i, u] of Object.entries(run.used)) {                // a burst for everything collected
        const c = run.cols[i], big = ['door', 'drag', 'princess', 'in'].includes(c.k), a = (g - u) * (big ? 1.2 : 1.6); if (a < 0 || a > 1) continue;
        const pn = pen(), y0 = c.k === 'prize' ? c.h + 4.5 : c.k === 'gapc' ? c.n - .5 : c.h + (big ? 1.2 : .6);
        pn.fillStyle = ['door', 'key', 'in'].includes(c.k) ? KC[c.n] : { enemy: '#c23a6b', drag: '#37b36b', princess: '#f07ab0', sword: '#ffffff' }[c.k] || '#ffd84d';
        for (let k = 0; k < (big ? 16 : 7); k++) { const w = k * 2.4 + +i, r = (big ? 3 : 1.5) * T * (.35 + .65 * (1 - (1 - a) ** 2)), z = (big ? 5 : 4) * (1 - a); pn.fillRect((+i + .5) * T + Math.cos(w) * r - z / 2, -y0 * T + Math.sin(w) * r + a * a * 14 - z / 2, z, z); }
      }
      const feet = t < GO || !h.g ? 0 : Math.floor(g * 11) % 2, x = h.x * T - 8, y = -h.y * T - T - (h.g ? feet : 0);
      if (h.friend) { const q = at(Math.max(0, g - .26)); Pixels.sprite(pen(), 'princess', q.x * T - 8, -q.y * T - T - (q.g ? 1 - feet : 0)); }
      Pixels.sprite(pen(), h.g && !feet ? 'hero' : 'run', x, y);
      if (h.key !== null) Pixels.sprite(pen(), 'key', x - 4, y - 15 + Math.sin(g * 5), { c: KC[h.key] });
      if (h.sword) Pixels.sprite(pen(), 'sword', x + 9, y - 1);
      if (k > .98) captions();
    }
    const flood = now ? (t - now.t) / .7 : 1;
    world(PAL[!now ? 0 : flood < 1 ? before : now.n]);
    if (flood < 1) {                                                  // the new colour floods out from the door
      ctx.save(); ctx.beginPath(); ctx.arc((now.i + .5) * T * s + ox, oy - (run.cols[now.i].h + 1.5) * T * s, ease(flood) * SIZE * 1.6, 0, 7); ctx.clip(); world(PAL[now.n]); ctx.restore();
    }
    for (const u of Object.values(run.hits)) if (g >= u && g < u + .1) { ctx.fillStyle = '#ffffff50'; ctx.fillRect(0, 0, SIZE, SIZE); }
    function captions() {
      words(["It's making this up", 'as it runs'], GO + 1, GO + 4, 165, 128, '#fdf1da', t, INK);
      if (run.uhoh) words(['Uh oh. Dragon.'], Math.max(GO + 4.2, run.uhoh), filmTime(run.at.dragon) + .3, 200, 168, '#fdf1da', t, INK);
    }
  }
  function words(lines, from, to, y, size, colour, t, edge) {
    if (t < from || t > to) return; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = colour;
    const a = spring((t - from) / .35); ctx.globalAlpha = Math.min(1, ease((to - t) / .2)) * Math.min(1, (t - from) / .12); ctx.font = `${size}px "Jersey 10"`;
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 26; ctx.lineJoin = 'miter'; ctx.miterLimit = 3; lines.forEach((l, i) => ctx.strokeText(l, SIZE / 2, y + i * size * .9 + (1 - a) * 40)); }
    lines.forEach((l, i) => ctx.fillText(l, SIZE / 2, y + i * size * .9 + (1 - a) * 40)); ctx.globalAlpha = 1;
  }

  function frame(n) {
    const t = n / FPS, bx = 520, by = 520, r0 = 118;
    const small = r0 * spring((t - 1.9) / .5), out = ease((t - DIVE) / .9), back = ease((t - run.end) / .9), k = out * (1 - back);
    const radius = k > 0 ? r0 * Math.pow(1500 / r0, k) : small;
    if (k < 1) {
      const g = room.getContext('2d'); g.clearRect(0, 0, 176, 118); Pixels.bed(g, t, false);
      ctx.fillStyle = '#241a52'; ctx.fillRect(0, 0, SIZE, SIZE); ctx.fillStyle = '#1a1240'; ctx.fillRect(0, 1036, SIZE, 44); ctx.imageSmoothingEnabled = false; ctx.drawImage(room, 12, 360, 1056, 708);
      for (const [x, y, z, from] of [[330, 660, 12, 1.2], [376, 612, 20, 1.5]]) { const a = spring((t - from) / .3); if (a) { ctx.fillStyle = '#fdf1da'; const w = Math.round(z * a / 6) * 6; ctx.fillRect(x - w, y - w + 6, 2 * w, 2 * w - 12); ctx.fillRect(x - w + 6, y - w, 2 * w - 12, 2 * w); } }
      words(['Shh. This tiny AI', 'is asleep'], -1, DIVE + .1, 150, 142, '#ffe27a', t);
    }
    if (radius > 1) {
      if (k < 1) { ctx.fillStyle = '#fdf1da'; ctx.beginPath(); ctx.arc(bx, by, radius + 12, 0, 7); ctx.fill(); }
      ctx.save(); ctx.beginPath(); ctx.arc(bx, by, radius, 0, 7); ctx.clip(); dream(n, t, k, bx, by); ctx.restore();
    }
    const e = run.end + .7; words(['Come dream with Pixel'], e, 99, 150, 120, '#ffe27a', t);
    if (t > e + .5) { const a = spring((t - e - .5) / .35), y = 205 + (1 - a) * 50; ctx.fillStyle = '#fdf1da'; ctx.fillRect(130, y, 820, 112); words(['pixelisdreaming.zyt.app'], e + .5, 99, y + 80, 88, INK, t); }
  }
  return { cv, record, rate, use, frame };
})();
