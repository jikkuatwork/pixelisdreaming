/* Everything drawn, one 16-pixel tile at a time. All art is original and made of rectangles. */
const Pixels = (() => {
  const T = 16, INK = '#2a1636';
  const PAL = [
    { sky: '#ffb070', lo: '#ffd59a', sun: '#fff0c2', f1: '#f08a68', f2: '#c95a5e', top: '#ffcf5a', tl: '#fff0a8', d: '#8c3b4a', dd: '#6d2a41', text: INK },
    { sky: '#6fd0e8', lo: '#b5ecee', sun: '#fff6cf', f1: '#4fb4c9', f2: '#2f8fa6', top: '#7ed957', tl: '#c9f58b', d: '#8a4f34', dd: '#6b3929', text: INK },
    { sky: '#3a2a78', lo: '#6a48a8', sun: '#fbe9ff', f1: '#4d3790', f2: '#33246a', top: '#c79bff', tl: '#ecd9ff', d: '#4a3a7e', dd: '#372a63', text: '#fbeed3' }];
  const KC = ['#f0503c', '#1fb5a2', '#a675f0'];
  const SC = { b: '#fdfdf5', k: INK, o: '#f0a03c', m: '#a32e6e', n: '#5a1a4a', w: '#ffffff', c: '#5b6be0', C: '#dfe4ff', p: '#ffd84d', h: '#ffb0b8',
    y: '#ffd84d', r: '#f0503c', q: '#ffc4dc', d: '#f07ab0', s: '#e8f0fa', S: '#9fb2cc', g: '#c77a10' };
  const BODY = ['...bbbbbbbb.', '...bbbbbbbb.'], CAP = ['.....ccc....', '...cccccc...', '.cccccccccc.', 'pp.CCCCCCCC.'];
  const SPR = {
    hero: [...CAP, 'pp.bbkbbkbb.', '...bbkbbkbb.', '...bhbbbbhb.', ...BODY, '....oo.oo...'],
    run: ['.....ccc....', 'pp.cccccc...', 'ppccccccccc.', '...CCCCCCCC.', '...bbkbbkbb.', '...bbkbbkbb.', '...bhbbbbhb.', ...BODY, '..oo.....oo.'],
    asleep: [...CAP, 'pp.bbbbbbbb.', '...bkkbbkkb.', '...bhbbbbhb.', ...BODY, '....oo.oo...'],
    princess: ['...y..y..y..', '...yyyyyyy..', '...yryyyry..', '..qqqqqqqqq.', '..qqkqqqkqq.', '..qqkqqqkqq.', '..qhqqqqqhq.', '..qqqqqqqqq.', '.ddddddddddd', 'ddddddddddddd'],
    foe: ['...mmmmmm...', '..mmmmmmmm..', '.mmmmmmmmmm.', '.mkwmmmmkwm.', '.mkkmmmmkkm.', '.mmmmmmmmmm.', '.mmkwkwkkmm.', '..mmmmmmmm..', '.nn.nnnn.nn.'],
    key: ['....cccc....', '...cc..cc...', '...cc..cc...', '....cccc....', '.....cc.....', '.....cc.....', '.....cccc...', '.....cc.....', '.....cccc...'],
    sword: ['.....ss.....', '.....sS.....', '.....sS.....', '.....sS.....', '.....sS.....', '.....sS.....', '.....sS.....', '...yyyyyy...', '.....gg.....', '.....gg.....', '.....yy.....'],
    flower: ['....dd.dd...', '....ddydd...', '....dd.dd...', '......t.....', '....t.t.....', '.....tt.....'] };

  /* Bigger things are painted from circles once, given an outline, and kept as rows of colour. */
  function paint(w, h, f) {
    const px = Array.from({ length: h }, () => Array(w).fill(null));
    const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) px[y][x] = c; };
    f({ oval: (cx, cy, rx, ry, c) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) put(x, y, c); },
      box: (x, y, a, b, c) => { for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) put(i, j, c); },
      tri: (x1, y1, x2, y2, x3, y3, c) => { const e = (a, b, p, q, x, y) => (p - a) * (y - b) - (q - b) * (x - a); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = [e(x1, y1, x2, y2, x + .5, y + .5), e(x2, y2, x3, y3, x + .5, y + .5), e(x3, y3, x1, y1, x + .5, y + .5)]; if (s.every(v => v >= 0) || s.every(v => v <= 0)) put(x, y, c); } },
      outline: c => { const old = px.map(r => [...r]); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!old[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => old[y + j] && old[y + j][x + i])) px[y][x] = c; } });
    return px;
  }
  const stamp = (g, px, x, y, from = 0, to = px[0].length) => px.forEach((row, j) => { for (let i = from; i < to;) { let e = i + 1; while (e < to && row[e] === row[i]) e++; if (row[i]) R(g, row[i], x + i - from, y + j, e - i, 1); i = e; } });
  const DRAGON = [0, 1].map(f => paint(48, 46, a => {
    const G = '#37b36b', D = '#1f7f52', B = '#ffe08a', w = f ? 6 : 0;
    a.tri(26, 24, 47, 4 + w * 2, 38, 27, '#e8568a'); a.tri(26, 24, 34, 0 + w * 2, 47, 4 + w * 2, '#c23a6b');      // wing
    a.tri(34, 44, 47, 30, 40, 45, G); a.tri(44, 34, 47, 24, 47, 35, '#ffb347');                                    // tail
    a.oval(29, 35, 12, 11, G); a.oval(25, 38, 7, 7, B); for (let y = 33; y < 45; y += 3) a.box(20, y, 10, 1, '#f0b95a');
    a.box(15, 18, 9, 16, G); a.oval(12, 15, 11, 8, G); a.oval(5, 18, 5, 4, G);                                      // neck, head, snout
    a.tri(15, 9, 21, 0, 20, 10, B); a.tri(10, 8, 13, 0, 15, 8, B); for (const [x, y] of [[23, 14], [25, 19], [25, 24]]) a.tri(x, y, x + 5, y + 2, x, y + 5, '#ffb347');
    a.oval(11, 13, 3, 3.4, '#ffffff'); a.box(9, 12, 2, 4, INK); a.box(2, 16, 2, 1, D); a.box(3, 21, 11, 1, D); a.box(5, 22, 1, 2, '#ffffff'); a.box(9, 22, 1, 2, '#ffffff');
    a.box(20, 43, 7, 3, D); a.box(32, 43, 7, 3, D); a.outline(INK);
  }));
  const CLOUD = (c, d) => paint(26, 16, a => { a.oval(8, 9, 7, 5, c); a.oval(14, 7, 7, 6, c); a.oval(19, 10, 6, 4.5, c); a.box(4, 11, 18, 3, d); a.outline(INK); });
  const RAINY = CLOUD('#c9d6f2', '#9db0dc'), STORM = CLOUD('#5a5690', '#3f3a70');
  const SUN = paint(22, 22, a => { a.oval(11, 11, 10, 10, '#ffb347'); a.oval(11, 11, 7.5, 7.5, '#ffe27a'); a.box(8, 9, 1, 3, INK); a.box(13, 9, 1, 3, INK); a.box(8, 13, 1, 1, INK); a.box(13, 13, 1, 1, INK); a.box(9, 14, 4, 1, INK); a.box(6, 13, 1, 1, '#f58a5a'); a.box(15, 13, 1, 1, '#f58a5a'); });
  const BALL = [0, 1].map(f => paint(14, 14, a => { a.oval(7, 7, 6, 6, '#f0503c'); a.oval(7 - f * .6, 7.4, 4.4, 4.4, '#ffa53c'); a.oval(7 + f * .6, 7.6, 2.4, 2.4, '#fff0a0'); a.outline(INK); }));
  const BOLT = [[7, 0, 5], [6, 5, 5], [5, 10, 5], [4, 15, 9], [8, 18, 4], [7, 22, 4], [6, 26, 4], [5, 30, 3]];

  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const sprite = (g, n, x, y, over = {}) => SPR[n].forEach((l, j) => [...l].forEach((q, i) => {
    if (q !== '.') R(g, over[q] || SC[q], x + i + 2, y + j + T - SPR[n].length, 1, 1); }));

  // Where a fireball is, in tiles from its hub. game.js uses this too, so what you see is what hits you.
  const HUB = 2.45, orbit = (i, time) => { const a = time * 4.4 + i * 1.7; return { x: Math.cos(a) * 1.8, y: Math.sin(a) * 1.8 }; };

  /* One column of the level. H = canvas height, i = its place (varies the texture), drop = 1 to 0 as it falls in. */
  function column(g, c, x, H, p, i, { drop = 0, prev, next, time = 0, rain = true } = {}) {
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
    const bob = Math.round(Math.sin(time * 4) * 2);
    if (c.k === 'key' && !c.used) sprite(g, 'key', x, y - 3 + bob, { c: KC[c.n], C: KC[c.n] });
    if (c.k === 'sword' && !c.used) { sprite(g, 'sword', x, y - 4 + bob); if (Math.floor(time * 3) % 3 === 0) { r('#ffffff', x + 11, y - 1 + bob, 1, 5); r('#ffffff', x + 9, y + 1 + bob, 5, 1); } }
    if (c.k === 'flower') sprite(g, 'flower', x, y, { t: p.top === '#7ed957' ? '#2f8f4a' : '#4fae5a', d: ['#f07ab0', '#fdfdf5', '#ff8f5a'][i % 3] });
    if (c.k === 'puddle') { r('#4a90d9', x + 1, y + T, 14, 3); r('#8cc8f5', x + 3, y + T, 6 + Math.floor(time * 4 + i) % 3 * 2, 1); }
    if (c.k === 'princess' && !c.used) sprite(g, 'princess', x, y + Math.min(0, bob));
    if (c.k === 'rain') stamp(g, RAINY, x - 5, Y(c.h + 5) + bob);
    if (c.k === 'sun') stamp(g, SUN, x - 3, Y(c.h + 5) + bob);
    if (c.k === 'cloud') stamp(g, STORM, x - 5, Y(c.h + 5) + bob);
    if (c.k === 'bolt') {                                          // it strikes as Pixel comes close, then a small fire stays
      if (c.hit === undefined || time - c.hit < .35 && Math.floor(time * 24) % 3) for (const [a, b, w] of BOLT) { r('#fff6b0', x + a, y - 18 + b, w, 5); }
      r('#f0503c', x + 4, y + 10 - Math.floor(time * 9 + i) % 2, 8, 6 + Math.floor(time * 9 + i) % 2); r('#ffd84d', x + 6, y + 12, 4, 4);
    }
    if (c.k === 'fire') {
      const o = orbit(i, time), px = y - 23; r('#7a6a9c', x + 6, px, 4, 39); r(INK, x + 4, px - 3, 8, 8); r('#ffd84d', x + 6, px - 1, 4, 4);
      for (let q = 1; q < 4; q++) r('#fbeed3', x + 7 + o.x * T * q / 4, px + 1 - o.y * T * q / 4, 2, 2);
      stamp(g, BALL[Math.floor(time * 10) % 2], x + 1 + o.x * T, px - 6 - o.y * T);
    }
    if (c.k === 'in' || c.k === 'out') {
      const z = Y(c.h + 2), t = KC[c.n], turn = (time * (c.k === 'in' ? 1.6 : -1.6) % 1 + 1) % 1;     // rings fall in, or spill out
      const ring = (k, f) => { for (let q = 0; q < 48; q++) { const v = (q - 23.5) / (24 * k); if (Math.abs(v) < 1) { const w = Math.round(Math.sqrt(1 - v * v) * 10 * k); if (w) r(f, x + 8 - w, z + q, 2 * w, 1); } } };
      ring(1, INK); ring(.92, t); for (let k = 3; k >= 1; k--) { const s = (k - turn) / 3 * .8; if (s > .08) { ring(s, '#ffffffc0'); ring(s * .82, k % 2 ? INK : t); } }
    }
    if (c.k === 'drag' && !c.used) stamp(g, DRAGON[Math.floor(time * 3) % 2], x, y + T - 46 + (Math.floor(time * 3) % 2), (c.n - 1) * T, c.n * T);
    if (c.wet && rain) for (let q = 0; q < 5; q++) { const v = ((time * 330 + q * 53 + i * 37) % 260), z = H - 260 + v; if (z < H - c.h * T - 6) r('#cfe4ffb0', x + (q * 7 + i * 5) % 16 - v * .05, z, 1, 7); }
    if (c.k === 'door') { const z = Y(c.h + 2); r(INK, x - 3, z - 3, 22, 51); r(KC[c.n], x - 1, z - 1, 18, 2); r(c.used ? '#1a0d24' : KC[c.n], x, z + 2, T, 46); if (!c.used) { r('#ffffff55', x + 2, z + 4, 2, 42); r(INK, x + 7, z + 22, 4, 4); r(INK, x + 8, z + 26, 2, 5); } }
  }
  const flag = (g, x, y) => { R(g, INK, x + 3, y, 10, 16); R(g, '#ff5d7d', x + 4, y + 1, 8, 14); R(g, '#fff', x + 7, y + 3, 2, 6); R(g, '#fff', x + 7, y + 11, 2, 2); };

  // Spare rows of soil to hide, so the lowest ground in view is two tiles deep.
  const lowest = cols => Math.max(0, Math.min(...cols.filter(c => c && c.h).map(c => c.h), 9) - 2);

  /* A still picture of some columns. An empty slot is drawn as a question mark. */
  function strip(cv, cols, { pal = 0, rows = 10, sky = 0, time = 0, flags = false, from = 0, sink = lowest(cols) } = {}) {
    const g = cv.getContext('2d'), H = rows * T + sky; cv.width = Math.max(1, cols.length) * T; cv.height = H;
    R(g, PAL[pal].sky, 0, 0, cv.width, H);
    cols.forEach((c, i) => c && column(g, c, i * T, H + sink * T, PAL[pal], i + from, { prev: cols[i - 1], next: cols[i + 1], time }));
    cols.forEach((c, i) => { if (c) return; R(g, INK, i * T, 0, T, H); const x = i * T + 4, y = H / 2 - 8; for (const [a, b, w, h] of [[1, 0, 6, 2], [0, 1, 2, 3], [6, 1, 2, 4], [4, 5, 3, 2], [3, 6, 2, 4], [3, 12, 2, 2]]) R(g, '#ffcf5a', x + a, y + b, w, h); });
    if (flags) cols.forEach((c, i) => c && c.bad && flag(g, i * T, sky + 2));
    return g;
  }
  // Pixel asleep, on a canvas of BED size.
  const BED = [176, 118];
  function bed(g, t, bubbles = true) {
    const [W, H] = BED, r = (...a) => R(g, ...a);
    g.clearRect(0, 0, W, H);
    r('#5b4aa8', 104, 6, 60, 52); r('#120c30', 108, 10, 52, 44); for (const [x, y] of [[114, 16], [126, 40], [117, 31], [151, 46], [139, 18]]) r('#fdf1da', x, y, Math.floor(t * 1.5 + x) % 5 ? 1 : 2, 1);
    for (let y = -9; y < 9; y++) { const w = Math.round(Math.sqrt(81 - y * y)); r('#ffe27a', 143 - w, 32 + y, 2 * w, 1); const v = Math.round(Math.sqrt(Math.max(0, 64 - (y + 2) ** 2))); if (v) r('#120c30', 148 - v, 32 + y, 2 * v, 1); }
    r('#5b4aa8', 133, 10, 2, 44); r('#5b4aa8', 108, 31, 52, 2);
    const b = Math.round(Math.sin(t * 1.8)); r('#0004', 4, 112, 156, 4);
    r('#8a4f34', 6, 58, 7, 56); r('#b87148', 6, 58, 7, 3); r('#8a4f34', 146, 80, 7, 34); r('#b87148', 146, 80, 7, 3); r('#6b3929', 13, 98, 133, 8);                       // frame
    r('#fdf1da', 13, 90, 133, 9); r('#dfe4ff', 15, 78, 34, 13); r('#ffffff', 17, 76, 30, 4);                                                          // mattress, pillow
    g.save(); g.translate(12, 38 - (b > 0 ? 1 : 0)); g.scale(3, 3); sprite(g, 'asleep', 0, 0); g.restore(); r('#dfe4ff', 15, 82, 34, 9); r('#fdf1da', 13, 90, 133, 1);
    r('#c2214f', 40, 82 - b, 106, 24 + b); r('#e0457a', 40, 82 - b, 106, 4); for (let x = 48; x < 142; x += 16) for (let y = 92; y < 104; y += 8) r('#ffd84d', x + (y % 16 ? 0 : 8), y, 3, 3); r('#fdf1da', 36, 80 - b, 12, 26 + b);   // blanket
    if (bubbles) for (let i = 0; i < 4; i++) { const u = (t * .28 + i / 4) % 1, z = 2 + Math.round(u * 5), x = 60 + Math.sin(u * 5 + i) * 5 + u * 26, y = 44 - u * 46; g.globalAlpha = Math.min(1, 3 * (1 - u)); r('#fdf1da', x - z, y - z + 1, 2 * z, 2 * z - 2); r('#fdf1da', x - z + 1, y - z, 2 * z - 2, 2 * z); g.globalAlpha = 1; }
  }

  return { T, PAL, KC, INK, R, sprite, column, flag, strip, lowest, orbit, HUB, stamp, bed, BED };
})();
