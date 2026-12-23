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
  const open = m => ({ ...m, tok: unpack(m.tok),
    blocks: m.blocks.map(b => Object.fromEntries(Object.entries(b).map(([k, t]) => [k, unpack(t)]))) });

  const mul = (W, x, rows) => {
    const n = x.length, out = new Float32Array(rows);
    for (let i = 0; i < rows; i++) { let s = 0; for (let j = 0; j < n; j++) s += W[i * n + j] * x[j]; out[i] = s; }
    return out;
  };
  const norm = x => { let s = 0; for (const v of x) s += v * v; s = Math.sqrt(s / x.length + 1e-5); return x.map(v => v / s); };

  /* A reader goes through a dream one column at a time and keeps notes (a key and a value per head)
     on the last ctx columns, so nothing is ever read twice. */
  class Reader {
    constructor(m) { this.m = m; this.notes = m.blocks.map(() => []); }
    read(id) {                                                   // returns scores, and att: how hard it looked n columns back
      const m = this.m, d = m.d, H = m.heads, hd = d / H, att = new Float32Array(m.ctx);
      let x = m.tok.slice(id * d, id * d + d);
      m.blocks.forEach((b, layer) => {
        const q = mul(b.qkv, norm(x), 3 * d), notes = this.notes[layer]; notes.push(q); if (notes.length > m.ctx) notes.shift();
        const n = notes.length, mix = new Float32Array(d), a = new Float32Array(n);
        for (let h = 0; h < H; h++) {                            // look back
          let top = -1e9, sum = 0;
          for (let s = 0; s < n; s++) {
            const p = notes[s]; let z = 0;
            for (let i = h * hd; i < h * hd + hd; i++) z += q[i] * p[d + i];
            a[s] = z = z / Math.sqrt(hd) + b.far[h * m.ctx + n - 1 - s]; if (z > top) top = z;
          }
          for (let s = 0; s < n; s++) sum += a[s] = Math.exp(a[s] - top);
          for (let s = 0; s < n; s++) {
            const w = a[s] / sum, p = notes[s]; if (w > att[n - 1 - s]) att[n - 1 - s] = w;
            for (let i = h * hd; i < h * hd + hd; i++) mix[i] += w * p[2 * d + i];
          }
        }
        const y = mul(b.out, mix, d).map((v, i) => v + x[i]);    // think
        const u = mul(b.up, norm(y), 2 * d).map(v => Math.max(0, v));
        x = mul(b.down, u, d).map((v, i) => v + y[i]);
      });
      const scores = mul(m.tok, norm(x), V.length);
      return { scores, att };
    }
  }

  // "3:pipeL2" becomes { c:'3:pipeL2', h:3, k:'pipeL', n:2 }
  function parse(c) {
    const [a, k] = c.split(':');
    if (!k) return { c, h: 0, k: a === 'gap' ? 'gap' : 'gapc', n: +a.slice(4) || 0 };
    const m = k.match(/^([a-zA-Z]+?)(\d?)$/);
    return { c, h: +a, k: m[1], n: +m[2] };
  }

  /* The dream's rules. Must agree with broken() in train.py. Calls bad(rule, words) for every slip. */
  const newCheck = () => ({ run: 0, h: 0, key: null, rain: false, quest: 'sword', portal: null });
  function inspect(s, cols, p, bad) {
    const last = cols[cols.length - 1], was = last ? last.k : '', third = cols[cols.length - 3];
    if (!p.h) { if (++s.run === (s.portal === null ? 5 : 13)) bad('shape', 'a hole too wide to cross'); }
    else { s.run = 0; if (s.h && Math.abs(p.h - s.h) > 2) bad('shape', 'a cliff that is too steep'); s.h = p.h; }
    if (was === 'pipeL' || p.k === 'pipeR') if (was !== 'pipeL' || last.c.replace('pipeL', 'pipeR') !== p.c) bad('shape', 'half a pipe');
    if (p.k === 'step' && p.n > 1 && last.c !== p.h + ':step' + (p.n - 1)) bad('shape', 'broken stairs');
    if (p.k === 'key') s.key = p.n;
    if (p.k === 'door') { if (s.key !== p.n) bad('door', 'a ' + KEYS[p.n] + ' door without its key'); s.key = null; }
    if (s.portal !== null && p.h) { if (p.k !== 'out' || p.n !== s.portal) bad('portal', 'a portal that leads nowhere'); s.portal = null; }
    else if (p.k === 'out') bad('portal', 'a way out with no way in');
    if (p.k === 'in') s.portal = p.n;
    if ((p.k === 'rain' || p.k === 'flower') && s.rain) bad('weather', p.k === 'rain' ? 'rain on top of rain' : 'a flower open in the rain');
    if (['sun', 'puddle', 'cloud'].includes(p.k) && !s.rain) bad('weather', p.k === 'sun' ? 'a second sun' : 'a ' + p.k + ' with no rain');
    if (p.k === 'rain' || p.k === 'sun') s.rain = p.k === 'rain';
    const struck = !!third && third.k === 'cloud'; if (struck !== (p.k === 'bolt')) bad('thunder', struck ? 'thunder with no lightning' : 'lightning from nowhere');
    if (was === 'drag' && last.n < 3 || p.k === 'drag' && p.n > 1) if (was !== 'drag' || p.k !== 'drag' || p.n !== last.n + 1) bad('dragon', 'a piece of dragon');
    if (p.k === 'sword') { if (s.quest !== 'sword') bad('dragon', 'one sword too many'); s.quest = 'dragon'; }
    if (p.k === 'drag' && p.n === 1) { if (s.quest !== 'dragon') bad('dragon', 'a dragon before the sword'); s.quest = 'princess'; }
    if (p.k === 'princess') { if (s.quest !== 'princess') bad('princess', 'a princess before the dragon'); s.quest = 'sword'; }
  }

  /* A dream: its columns, what the rules need to know, and the reader dreaming it. */
  class World {
    constructor() { this.cols = []; this.chk = newCheck(); this.slips = []; for (const i of DATA.start) this.add(parse(V[i])); }
    add(p) {
      inspect(this.chk, this.cols, p, (rule, words) => { p.bad ||= words; p.rule ||= rule; this.slips.push([rule, words]); });
      p.wet = this.chk.rain; this.cols.push(p); return p;
    }
    guess(m, temp = .8) {                                        // chances for the next column, without choosing one
      if (this.m !== m) { this.m = m; this.reader = new Reader(m); this.at = Math.max(0, this.cols.length - 200); }
      while (this.at < this.cols.length) this.now = this.reader.read(ID[this.cols[this.at++].c]);
      const { scores, att } = this.now, top = Math.max(...scores), P = Array.from(scores, v => Math.exp((v - top) / temp)), sum = P.reduce((a, b) => a + b);
      return { att, P: P.map(v => v / sum), chance: c => P[ID[c]] / sum };
    }
    grow(m, temp, rnd = Math.random) {                           // turn scores into chances, then roll the dice
      const g = this.guess(m, temp); let u = rnd(), i = 0;
      while ((u -= g.P[i]) > 0 && i < g.P.length - 1) i++;
      return { col: this.add(parse(V[i])), att: g.att };
    }
  }

  // Repeatable dice, so two brains can be compared on the same rolls.
  const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const models = Object.fromEntries(Object.entries(DATA.models).map(([k, m]) => [k, open(m)]));
  const NAMES = { flat: 'ground', gap: 'hole', gapc: 'coin', coin: 'coin', enemy: 'grump', spike: 'spikes', brick: 'brick', prize: 'prize',
    pipeL: 'pipe', pipeR: 'pipe', step: 'stair', rain: 'rain', sun: 'sun', puddle: 'puddle', flower: 'flower', cloud: 'storm', bolt: 'lightning',
    fire: 'fireball', sword: 'sword', drag: 'dragon', princess: 'princess' };
  const label = c => NAMES[c.k] || KEYS[c.n] + ' ' + ({ in: 'portal', out: 'portal' }[c.k] || c.k);
  function drift(m) { const r = new Reader(m); let z; for (const i of DATA.start) z = r.read(i); return Math.max(...z.scores.map((v, i) => Math.abs(v - m.check[i]))); }
  return { V, KEYS, models, open, parse, World, dice, label, drift };
})();
