/* The model, in plain JavaScript. It mirrors GPT and Block in train.py: change one, change both. */
const Brain = (() => {
  const V = DATA.vocab, ID = Object.fromEntries(V.map((v, i) => [v, i]));
  const KEYS = ['red', 'teal', 'violet'];

  // Weights are stored as whole numbers plus one scale per table.
  function unpack(t) {
    const b = atob(t.data), n = b.length / 2, out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let v = b.charCodeAt(2 * i) | b.charCodeAt(2 * i + 1) << 8;
      if (v > 32767) v -= 65536;
      out[i] = v * t.scale;
    }
    return out;
  }
  const open = m => ({ ...m, tok: unpack(m.tok), pos: unpack(m.pos),
    blocks: m.blocks.map(b => Object.fromEntries(Object.entries(b).map(([k, t]) => [k, unpack(t)]))) });

  const mul = (W, x, rows) => {
    const n = x.length, out = new Float32Array(rows);
    for (let i = 0; i < rows; i++) { let s = 0; for (let j = 0; j < n; j++) s += W[i * n + j] * x[j]; out[i] = s; }
    return out;
  };
  const norm = x => { let s = 0; for (const v of x) s += v * v; s = Math.sqrt(s / x.length + 1e-5); return x.map(v => v / s); };

  /* Read the recent columns and score every possible next one.
     att = how hard the newest column looked at each earlier one. */
  function think(m, ids) {
    ids = ids.slice(-m.ctx);
    const d = m.d, T = ids.length, H = m.heads, hd = d / H, att = new Float32Array(T);
    let X = ids.map((t, p) => Float32Array.from({ length: d }, (_, i) => m.tok[t * d + i] + m.pos[p * d + i]));
    for (const b of m.blocks) {
      const Q = X.map(x => mul(b.qkv, norm(x), 3 * d));          // query, key and value, side by side
      X = X.map((x, t) => {
        const mix = new Float32Array(d);
        for (let h = 0; h < H; h++) {                            // look back
          const a = []; let top = -1e9, sum = 0;
          for (let s = 0; s <= t; s++) {
            let z = 0;
            for (let i = 0; i < hd; i++) z += Q[t][h * hd + i] * Q[s][d + h * hd + i];
            a.push(z /= Math.sqrt(hd)); top = Math.max(top, z);
          }
          for (let s = 0; s <= t; s++) sum += a[s] = Math.exp(a[s] - top);
          for (let s = 0; s <= t; s++) {
            const w = a[s] / sum;
            if (t === T - 1) att[s] = Math.max(att[s], w);
            for (let i = 0; i < hd; i++) mix[h * hd + i] += w * Q[s][2 * d + h * hd + i];
          }
        }
        const y = mul(b.out, mix, d).map((v, i) => v + x[i]);    // think
        const u = mul(b.up, norm(y), 2 * d).map(v => Math.max(0, v));
        return mul(b.down, u, d).map((v, i) => v + y[i]);
      });
    }
    const e = norm(X[T - 1]);
    const scores = V.map((_, k) => { let s = 0; for (let i = 0; i < d; i++) s += m.tok[k * d + i] * e[i]; return s; });
    return { scores, att };
  }

  // "3:pipeL2" becomes { c:'3:pipeL2', h:3, k:'pipeL', n:2 }
  function parse(c) {
    const [a, k] = c.split(':');
    if (!k) return { c, h: 0, k: a === 'gap' ? 'gap' : 'gapc', n: +a.slice(4) || 0 };
    const m = k.match(/^([a-zA-Z]+?)(\d?)$/);
    return { c, h: +a, k: m[1], n: +m[2] };
  }

  /* Rule checker. Must agree with broken() in train.py. Returns what went wrong, in words. */
  const newCheck = () => ({ run: 0, h: 0, key: null });
  function inspect(chk, last, p) {
    const bad = [];
    if (p.k[0] === 'g') { if (++chk.run === 5) bad.push('a pit too wide to jump'); }
    else { chk.run = 0; if (chk.h && Math.abs(p.h - chk.h) > 2) bad.push('a cliff that is too steep'); chk.h = p.h; }
    if (last) {
      if (last.k === 'pipeL' && p.c !== last.c.replace('pipeL', 'pipeR') || p.k === 'pipeR' && last.c !== p.c.replace('pipeR', 'pipeL')) bad.push('half a pipe');
      if (p.k === 'step' && p.n > 1 && last.c !== p.h + ':step' + (p.n - 1)) bad.push('broken stairs');
    }
    if (p.k === 'key') chk.key = p.n;
    if (p.k === 'door') { if (chk.key !== p.n) bad.push('a ' + KEYS[p.n] + ' door without its key'); chk.key = null; }
    return bad[0];
  }

  /* Choose the next column: turn scores into chances, then roll the dice. */
  function next(m, cols, temp = .8, rnd = Math.random) {
    const r = think(m, cols.slice(-48).map(c => ID[c.c])), top = Math.max(...r.scores);
    const P = r.scores.map(v => Math.exp((v - top) / temp)), sum = P.reduce((a, b) => a + b);
    let u = rnd() * sum, i = 0;
    while ((u -= P[i]) > 0 && i < P.length - 1) i++;
    return { col: parse(V[i]), att: r.att, chance: Object.fromEntries(P.map((v, k) => [V[k], v / sum])) };
  }

  // A run of columns that remembers what it needs to check the rules.
  class World {
    constructor() { this.cols = []; this.chk = newCheck(); for (const i of DATA.start) this.add(parse(V[i])); }
    add(p) { p.bad = inspect(this.chk, this.cols[this.cols.length - 1], p); this.cols.push(p); return p; }
    grow(m, temp, rnd) { const r = next(m, this.cols, temp, rnd); this.add(r.col); return r; }
  }

  // Repeatable dice, so two brains can be compared on the same rolls.
  const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const models = Object.fromEntries(Object.entries(DATA.models).map(([k, m]) => [k, open(m)]));
  const label = c => ({ flat: 'ground', gap: 'pit', gapc: 'coin pit', coin: 'coin', enemy: 'enemy', spike: 'spikes', brick: 'brick',
    prize: 'prize', pipeL: 'pipe', pipeR: 'pipe', step: 'stair' })[c.k] || KEYS[c.n] + ' ' + c.k;
  const drift = m => Math.max(...think(m, DATA.start).scores.map((v, i) => Math.abs(v - m.check[i])));
  return { V, KEYS, models, open, think, next, parse, World, dice, label, drift };
})();
