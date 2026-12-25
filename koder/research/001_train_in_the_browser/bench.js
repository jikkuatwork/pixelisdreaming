/* Time one round of practice in plain JavaScript.  node bench.js <folder> [rounds] */
const T = require('./trainer.js'), fs = require('fs');
const data = JSON.parse(fs.readFileSync(process.argv[2] + '/data.json')), worlds = data.train.map(w => Int32Array.from(w)), rounds = +process.argv[3] || 10;
const SHAPES = { 'stage 4, sees 1': [24, 1, 4, 1], 'stage 5, one floor': [24, 1, 4, 96], 'stage 6, two floors': [24, 2, 4, 96], 'Pixel itself': [48, 3, 4, 96] };
for (const [name, [d, L, H, ctx]] of Object.entries(SHAPES)) {
  const B = 32, n = 144, rnd = T.dice(7), m = T.create(data.V, d, L, H, ctx, rnd), G = T.like(m), ws = T.workspace(m, n), st = { t: 0, m: T.like(m), v: T.like(m) };
  const run = k => { for (let s = 0; s < k; s++) {
    for (let b = 0; b < B; b++) { const w = worlds[Math.floor(rnd() * worlds.length)], o = Math.floor(rnd() * (400 - n)); T.sequence(m, G, ws, w.subarray(o, o + n), w.subarray(o + 1, o + n + 1), 1 / (B * n)); }
    const { lr, b1 } = T.oneCycle(st.t, 6000, 1e-2); T.adamw(m, G, st, lr, b1); } };
  run(3); const t = performance.now(); run(rounds); const ms = (performance.now() - t) / rounds;
  console.log(`${name.padEnd(20)} ${String(T.count(m)).padStart(6)} numbers  ${ms.toFixed(0).padStart(5)} ms a round  ${(1000 / ms).toFixed(1).padStart(5)} rounds a second on one thread`);
}
