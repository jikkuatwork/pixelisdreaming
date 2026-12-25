/* Planning probe: train.py's GPT, forward and backward, in plain JavaScript (no libraries).
   Works in Node and in a browser. Mirrors Block and GPT in train.py:
   pre-norm, RMS norm without parameters, causal attention over the last ctx columns with a learned
   bias per head and distance (far), ReLU MLP at 2x width, tied embeddings, no biases. */
(function (root) {
  'use strict';
  const EPS = 1e-5;

  function gauss(rnd) { let u = 0; while (u === 0) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); }
  const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  function create(V, d, L, H, ctx, rnd) {
    const n = (k, std) => { const a = new Float32Array(k); if (std) for (let i = 0; i < k; i++) a[i] = gauss(rnd) * std; return a; };
    return { V, d, L, H, ctx, tok: n(V * d, .08),
      blocks: Array.from({ length: L }, () => ({ qkv: n(3 * d * d, .08), out: n(d * d, .08), up: n(2 * d * d, .08), down: n(2 * d * d, .08), far: n(H * ctx, 0) })) };
  }
  const tensors = m => [m.tok, ...m.blocks.flatMap(b => [b.qkv, b.out, b.up, b.down, b.far])];
  const like = m => ({ ...m, tok: new Float32Array(m.tok.length), blocks: m.blocks.map(b => ({ qkv: new Float32Array(b.qkv.length), out: new Float32Array(b.out.length), up: new Float32Array(b.up.length), down: new Float32Array(b.down.length), far: new Float32Array(b.far.length) })) });
  const count = m => tensors(m).reduce((a, t) => a + t.length, 0);

  function workspace(m, T) {
    const { d, L, H, ctx, V } = m, f = n => new Float32Array(n), per = n => Array.from({ length: L }, () => f(n));
    return { T, x: Array.from({ length: L + 1 }, () => f(T * d)), n1: per(T * d), r1: per(T), qkv: per(T * 3 * d), att: per(T * H * ctx), mix: per(T * d),
      y: per(T * d), n2: per(T * d), r2: per(T), u: per(T * 2 * d), nf: f(T * d), rf: f(T), p: f(V),
      gx: f(T * d), gy: f(T * d), gmix: f(T * d), gqkv: f(T * 3 * d), gu: f(2 * d), gn: f(d), ga: f(ctx) };
  }

  // out[o..o+rows) = W (rows x cols) * x[i..i+cols)
  function mul(W, rows, cols, x, i, out, o) {
    for (let r = 0, w = 0; r < rows; r++) { let s = 0; for (let c = 0; c < cols; c++) s += W[w++] * x[i + c]; out[o + r] = s; }
  }
  // out[o..o+cols) = W^T * g[i..i+rows)   and   G += g (outer) x
  function back(W, G, rows, cols, g, gi, x, xi, out, o) {
    for (let c = 0; c < cols; c++) out[o + c] = 0;
    for (let r = 0, w = 0; r < rows; r++) {
      const v = g[gi + r]; if (v === 0) { w += cols; continue; }
      for (let c = 0; c < cols; c++, w++) { out[o + c] += W[w] * v; G[w] += v * x[xi + c]; }
    }
  }
  function norm(x, i, d, out, o) { let s = 0; for (let k = 0; k < d; k++) s += x[i + k] * x[i + k]; const r = Math.sqrt(s / d + EPS); for (let k = 0; k < d; k++) out[o + k] = x[i + k] / r; return r; }
  // gradient through y = x / rms(x): adds to out
  function normBack(g, gi, y, yi, r, d, out, o) { let s = 0; for (let k = 0; k < d; k++) s += g[gi + k] * y[yi + k]; s /= d; for (let k = 0; k < d; k++) out[o + k] += (g[gi + k] - y[yi + k] * s) / r; }

  /* One sequence: ids[0..T) are the columns, tgt[0..T) the columns that follow them.
     Adds the gradient of (sum of losses * weight) to G and returns the summed loss. */
  function sequence(m, G, ws, ids, tgt, weight) {
    const { d, L, H, ctx, V } = m, T = ws.T, hd = d / H, sc = 1 / Math.sqrt(hd), tok = m.tok;
    let X = ws.x[0];
    for (let t = 0; t < T; t++) { const a = ids[t] * d; for (let k = 0; k < d; k++) X[t * d + k] = tok[a + k]; }
    for (let l = 0; l < L; l++) {
      const b = m.blocks[l], n1 = ws.n1[l], r1 = ws.r1[l], Q = ws.qkv[l], A = ws.att[l], mix = ws.mix[l], y = ws.y[l], n2 = ws.n2[l], r2 = ws.r2[l], u = ws.u[l], out = ws.x[l + 1];
      for (let t = 0; t < T; t++) { r1[t] = norm(X, t * d, d, n1, t * d); mul(b.qkv, 3 * d, d, n1, t * d, Q, t * 3 * d); }
      mix.fill(0);
      for (let t = 0; t < T; t++) {
        const lo = Math.max(0, t - ctx + 1), qt = t * 3 * d;
        for (let h = 0; h < H; h++) {
          const ho = h * hd, ao = (t * H + h) * ctx; let top = -Infinity, sum = 0;
          for (let s = lo; s <= t; s++) {
            const ks = s * 3 * d + d + ho; let z = 0;
            for (let k = 0; k < hd; k++) z += Q[qt + ho + k] * Q[ks + k];
            z = z * sc + b.far[h * ctx + t - s]; A[ao + t - s] = z; if (z > top) top = z;
          }
          for (let s = lo; s <= t; s++) sum += A[ao + t - s] = Math.exp(A[ao + t - s] - top);
          for (let s = lo; s <= t; s++) {
            const w = A[ao + t - s] /= sum, vs = s * 3 * d + 2 * d + ho;
            for (let k = 0; k < hd; k++) mix[t * d + ho + k] += w * Q[vs + k];
          }
        }
      }
      for (let t = 0; t < T; t++) {
        const o = t * d; mul(b.out, d, d, mix, o, y, o); for (let k = 0; k < d; k++) y[o + k] += X[o + k];
        r2[t] = norm(y, o, d, n2, o); mul(b.up, 2 * d, d, n2, o, u, t * 2 * d);
        for (let k = 0; k < 2 * d; k++) if (u[t * 2 * d + k] < 0) u[t * 2 * d + k] = 0;
        mul(b.down, d, 2 * d, u, t * 2 * d, out, o); for (let k = 0; k < d; k++) out[o + k] += y[o + k];
      }
      X = out;
    }
    // score every column, compare with what really came next
    const nf = ws.nf, p = ws.p, gx = ws.gx, gn = ws.gn; let loss = 0; gx.fill(0);
    for (let t = 0; t < T; t++) {
      const o = t * d; ws.rf[t] = norm(X, o, d, nf, o); let top = -Infinity, sum = 0;
      for (let v = 0, w = 0; v < V; v++) { let s = 0; for (let k = 0; k < d; k++) s += tok[w++] * nf[o + k]; p[v] = s; if (s > top) top = s; }
      for (let v = 0; v < V; v++) sum += p[v] = Math.exp(p[v] - top);
      loss -= Math.log(p[tgt[t]] / sum);
      for (let k = 0; k < d; k++) gn[k] = 0;
      for (let v = 0, w = 0; v < V; v++) {
        const g = (p[v] / sum - (v === tgt[t] ? 1 : 0)) * weight;
        for (let k = 0; k < d; k++, w++) { gn[k] += g * tok[w]; G.tok[w] += g * nf[o + k]; }
      }
      normBack(gn, 0, nf, o, ws.rf[t], d, gx, o);
    }
    for (let l = L - 1; l >= 0; l--) {
      const b = m.blocks[l], g = G.blocks[l], n1 = ws.n1[l], r1 = ws.r1[l], Q = ws.qkv[l], A = ws.att[l], mix = ws.mix[l], y = ws.y[l], n2 = ws.n2[l], r2 = ws.r2[l], u = ws.u[l];
      const gy = ws.gy, gmix = ws.gmix, gq = ws.gqkv, gu = ws.gu, ga = ws.ga;
      for (let t = 0; t < T; t++) {
        const o = t * d, uo = t * 2 * d;
        back(b.down, g.down, d, 2 * d, gx, o, u, uo, gu, 0);
        for (let k = 0; k < 2 * d; k++) if (u[uo + k] <= 0) gu[k] = 0;
        back(b.up, g.up, 2 * d, d, gu, 0, n2, o, gn, 0);
        for (let k = 0; k < d; k++) gy[o + k] = gx[o + k];
        normBack(gn, 0, n2, o, r2[t], d, gy, o);
        back(b.out, g.out, d, d, gy, o, mix, o, gmix, o);
      }
      gq.fill(0);
      for (let t = 0; t < T; t++) {
        const lo = Math.max(0, t - ctx + 1), qt = t * 3 * d;
        for (let h = 0; h < H; h++) {
          const ho = h * hd, ao = (t * H + h) * ctx; let acc = 0;
          for (let s = lo; s <= t; s++) {
            const vs = s * 3 * d + 2 * d + ho; let a = 0;
            for (let k = 0; k < hd; k++) a += gmix[t * d + ho + k] * Q[vs + k];
            ga[t - s] = a; acc += A[ao + t - s] * a;
          }
          for (let s = lo; s <= t; s++) {
            const w = A[ao + t - s], gz = w * (ga[t - s] - acc), ks = s * 3 * d + d + ho, vs = s * 3 * d + 2 * d + ho, z = gz * sc;
            g.far[h * ctx + t - s] += gz;
            for (let k = 0; k < hd; k++) { gq[qt + ho + k] += z * Q[ks + k]; gq[ks + k] += z * Q[qt + ho + k]; gq[vs + k] += w * gmix[t * d + ho + k]; }
          }
        }
      }
      for (let t = 0; t < T; t++) {
        const o = t * d; back(b.qkv, g.qkv, 3 * d, d, gq, t * 3 * d, n1, o, gn, 0);
        for (let k = 0; k < d; k++) gx[o + k] = gy[o + k];
        normBack(gn, 0, n1, o, r1[t], d, gx, o);
      }
    }
    for (let t = 0; t < T; t++) { const a = ids[t] * d; for (let k = 0; k < d; k++) G.tok[a + k] += gx[t * d + k]; }
    return loss;
  }

  /* AdamW with gradient clipping, as in train.py. state = { t, m: like(model), v: like(model) } */
  function adamw(m, G, st, lr, b1 = .9, b2 = .98, wd = .01, clip = 1) {
    const P = tensors(m), Gs = tensors(G), M = tensors(st.m), Vs = tensors(st.v); st.t++;
    let n = 0; for (const g of Gs) for (let i = 0; i < g.length; i++) n += g[i] * g[i];
    const c = Math.min(1, clip / (Math.sqrt(n) + 1e-6)), c1 = 1 - Math.pow(b1, st.t), c2 = 1 - Math.pow(b2, st.t);
    for (let k = 0; k < P.length; k++) {
      const p = P[k], g = Gs[k], mm = M[k], vv = Vs[k];
      for (let i = 0; i < p.length; i++) {
        const gi = g[i] * c; mm[i] = b1 * mm[i] + (1 - b1) * gi; vv[i] = b2 * vv[i] + (1 - b2) * gi * gi;
        p[i] -= lr * (wd * p[i] + (mm[i] / c1) / (Math.sqrt(vv[i] / c2) + 1e-8)); g[i] = 0;
      }
    }
    return Math.sqrt(n);
  }

  /* PyTorch's OneCycleLR with its defaults: cosine, start at lr/25, end at lr/250000, and beta1 moving the other way (.95 to .85 to .95). */
  function oneCycle(step, total, max, warm = .1) {
    const up = warm * total - 1, cos = (a, b, f) => b + (a - b) / 2 * (1 + Math.cos(Math.PI * f));
    if (step <= up) { const f = step / up; return { lr: cos(max / 25, max, f), b1: cos(.95, .85, f) }; }
    const f = (step - up) / (total - 1 - up); return { lr: cos(max, max / 25 / 1e4, f), b1: cos(.85, .95, f) };
  }

  root.Trainer = { create, like, count, tensors, workspace, sequence, adamw, oneCycle, dice };
  if (typeof module !== 'undefined') module.exports = root.Trainer;
})(typeof globalThis !== 'undefined' ? globalThis : this);
