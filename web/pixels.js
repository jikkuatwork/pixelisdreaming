/* Everything drawn, one 16-pixel tile at a time. All art is original and made of rectangles. */
const Pixels = (() => {
  const T = 16, INK = '#2a1636';
  const PAL = [
    { sky: '#ffb070', lo: '#ffd59a', sun: '#fff0c2', f1: '#f08a68', f2: '#c95a5e', top: '#ffcf5a', tl: '#fff0a8', d: '#8c3b4a', dd: '#6d2a41', text: INK },
    { sky: '#6fd0e8', lo: '#b5ecee', sun: '#fff6cf', f1: '#4fb4c9', f2: '#2f8fa6', top: '#7ed957', tl: '#c9f58b', d: '#8a4f34', dd: '#6b3929', text: INK },
    { sky: '#3a2a78', lo: '#6a48a8', sun: '#fbe9ff', f1: '#4d3790', f2: '#33246a', top: '#c79bff', tl: '#ecd9ff', d: '#4a3a7e', dd: '#372a63', text: '#fbeed3' }];
  const KC = ['#f0503c', '#1fb5a2', '#a675f0'];
  const SC = { b: '#fdfdf5', w: '#ffffff', k: INK, r: '#e8344e', o: '#e07a1f', m: '#a32e6e', n: '#5a1a4a' };
  const SPR = {
    hero: ['...bbbb.....', '..bbbbbb....', '.bbbbbbbb...', '.bbwwbwwb...', '.bbwkbwkb...', '.bbbbbbbb...', 'rrrrrrrrr...', 'rr.bbbbbb...', '...bbbbbb...', '...oo.oo....'],
    run: ['...bbbb.....', '..bbbbbb....', '.bbbbbbbb...', '.bbwwbwwb...', '.bbwkbwkb...', '.bbbbbbbb...', 'rrrrrrrrr...', 'r..bbbbbb...', '..obbbbbbo..', '..o......o..'],
    foe: ['...mmmmmm...', '..mmmmmmmm..', '.mmmmmmmmmm.', '.mkwmmmmkwm.', '.mkkmmmmkkm.', '.mmmmmmmmmm.', '.mmkwkwkkmm.', '..mmmmmmmm..', '.nn.nnnn.nn.'],
    key: ['....cccc....', '...cc..cc...', '...cc..cc...', '....cccc....', '.....cc.....', '.....cc.....', '.....cccc...', '.....cc.....', '.....cccc...'] };

  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const sprite = (g, n, x, y, over = {}) => SPR[n].forEach((l, j) => [...l].forEach((q, i) => {
    if (q !== '.') R(g, over[q] || SC[q], x + i + 2, y + j + T - SPR[n].length, 1, 1); }));

  /* One column of the level. H = canvas height, i = its place (varies the texture), drop = 1 to 0 as it falls in. */
  function column(g, c, x, H, p, i, { drop = 0, prev, next, time = 0 } = {}) {
    const Y = r => H - (r + 1) * T - drop * (r + 2) * 10, r = (...a) => R(g, ...a);
    for (let q = 0; q < c.h; q++) {
      const y = Y(q), t = q === c.h - 1;
      r(p.d, x, y, T, T); r(p.dd, x + (i * 7 + q * 5) % 12, y + 6 + (i * 3 + q) % 6, 3, 2); r(p.dd, x + (i * 5 + q * 3 + 6) % 13, y + 11, 2, 2);
      if (t) { r(p.top, x, y, T, 5); r(p.tl, x, y, T, 1); for (let s = (i % 2) * 2; s < T; s += 5) r(p.top, x + s, y + 5, 2, 2); }
      if (prev && prev.h <= q) r(p.dd, x, y + (t ? 5 : 0), 1, T - (t ? 5 : 0));
      if (next && next.h <= q) r(p.dd, x + T - 1, y + (t ? 5 : 0), 1, T - (t ? 5 : 0));
    }
    const y = Y(c.h);
    if (c.k === 'step') for (let q = c.h; q < c.h + c.n; q++) { const z = Y(q); r('#d9b48a', x, z, T, T); r('#f7dcb4', x, z, T, 2); r('#a0785a', x, z + 14, T, 2); r('#a0785a', x + 14, z, 2, T); }
    if (c.k === 'brick') { const z = Y(c.h + 3); r('#d8653c', x, z, T, T); r('#f59a66', x, z, T, 1); for (const [a, b, w, h] of [[0, 5, 16, 1], [0, 10, 16, 1], [0, 15, 16, 1], [7, 0, 1, 5], [3, 6, 1, 4], [12, 6, 1, 4], [7, 11, 1, 4]]) r('#7a2f2a', x + a, z + b, w, h); }
    if (c.k === 'prize') { const z = Y(c.h + 3) - (c.hit && time - c.hit < .15 ? 4 : 0), u = c.used; r(u ? '#9a8064' : '#ffc62e', x, z, T, T); r(u ? '#b89c7d' : '#fff0a0', x, z, T, 2); r(u ? '#6b5644' : '#c77a10', x, z + 14, T, 2); if (!u) { r('#a04e10', x + 7, z + 3, 2, 10); r('#a04e10', x + 3, z + 7, 10, 2); r('#fff8d8', x + 6, z + 6, 4, 4); } }
    if (c.k === 'pipeL' || c.k === 'pipeR') for (let q = 0; q < c.n; q++) { const z = Y(c.h + q), L = c.k === 'pipeL', t = q === c.n - 1, e = t ? 0 : 2; r('#1d9a6c', x + (L ? e : 0), z, T - e, T); if (L) { r('#7fe3a8', x + e + 3, z, 3, T); r(INK, x + e, z, 1, T); } else { r('#0f6a52', x + T - e - 6, z, 5, T); r(INK, x + T - e - 1, z, 1, T); } if (t) { r(INK, x, z, T, 1); r(INK, x, z + 8, T, 1); } }
    if (c.k === 'spike') for (const a of [0, 5, 10]) for (let q = 0; q < 7; q++) { r('#eef2f7', x + a + 3 - (q >> 1), y + 9 + q, 1 + (q >> 1), 1); r('#8d9bb0', x + a + 4, y + 9 + q, 1 + (q >> 1), 1); }
    const cy = c.k === 'coin' ? c.h : c.k === 'gapc' ? c.n - 1 : -1;
    if (cy >= 0 && !c.used) { const w = [8, 6, 2, 6][Math.floor(time * 7 + i * .5) % 4], z = Y(cy) + 3; r('#c77a10', x + 8 - w / 2, z, w, 10); r('#ffd84d', x + 8 - w / 2, z + 1, Math.max(1, w - 2), 8); }
    if (c.k === 'enemy' && !c.used) sprite(g, 'foe', x - Math.round(Math.sin(time * 5 + i)), y);
    if (c.k === 'key' && !c.used) sprite(g, 'key', x, y - 3 + Math.round(Math.sin(time * 4) * 2), { c: KC[c.n] });
    if (c.k === 'door') { const z = Y(c.h + 2); r(INK, x - 3, z - 3, 22, 51); r(KC[c.n], x - 1, z - 1, 18, 2); r(c.used ? '#1a0d24' : KC[c.n], x, z + 2, T, 46); if (!c.used) { r('#ffffff55', x + 2, z + 4, 2, 42); r(INK, x + 7, z + 22, 4, 4); r(INK, x + 8, z + 26, 2, 5); } }
  }
  const flag = (g, x, y) => { R(g, INK, x + 3, y, 10, 16); R(g, '#ff5d7d', x + 4, y + 1, 8, 14); R(g, '#fff', x + 7, y + 3, 2, 6); R(g, '#fff', x + 7, y + 11, 2, 2); };

  // Spare rows of soil to hide, so the lowest ground in view is two tiles deep.
  const lowest = cols => Math.max(0, Math.min(...cols.filter(c => c && c.h).map(c => c.h), 9) - 2);

  /* A still picture of some columns. An empty slot is drawn as a question mark. */
  function strip(cv, cols, { pal = 0, rows = 10, sky = 0, flags = false, from = 0, sink = lowest(cols) } = {}) {
    const g = cv.getContext('2d'), H = rows * T + sky; cv.width = Math.max(1, cols.length) * T; cv.height = H;
    R(g, PAL[pal].sky, 0, 0, cv.width, H);
    cols.forEach((c, i) => c && column(g, c, i * T, H + sink * T, PAL[pal], i + from, { prev: cols[i - 1], next: cols[i + 1] }));
    cols.forEach((c, i) => { if (c) return; R(g, INK, i * T, 0, T, H); const x = i * T + 4, y = H / 2 - 8; for (const [a, b, w, h] of [[1, 0, 6, 2], [0, 1, 2, 3], [6, 1, 2, 4], [4, 5, 3, 2], [3, 6, 2, 4], [3, 12, 2, 2]]) R(g, '#ffcf5a', x + a, y + b, w, h); });
    if (flags) cols.forEach((c, i) => c && c.bad && flag(g, i * T, sky + 2));
    return g;
  }
  return { T, PAL, KC, INK, R, sprite, column, flag, strip, lowest };
})();
