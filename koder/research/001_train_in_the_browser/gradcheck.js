/* Compare trainer.js with PyTorch on the batches gradcheck.py wrote.  node gradcheck.js <folder> */
const T = require('./trainer.js'), fs = require('fs');
const all = JSON.parse(fs.readFileSync(process.argv[2] + '/gradcheck.json'));
for (const [name, c] of Object.entries(all)) {
  const m = T.create(c.V, c.d, c.L, c.H, c.ctx, T.dice(1));
  m.tok.set(c.w.tok); m.blocks.forEach((b, i) => { for (const k of Object.keys(b)) b[k].set(c.w.blocks[i][k]); });
  const G = T.like(m), B = c.x.length, n = c.x[0].length, ws = T.workspace(m, n); let loss = 0, worst = 0, big = 0;
  for (let i = 0; i < B; i++) loss += T.sequence(m, G, ws, c.x[i], c.y[i], 1 / (B * n));
  const cmp = (a, b) => { for (let i = 0; i < a.length; i++) { worst = Math.max(worst, Math.abs(a[i] - b[i])); big = Math.max(big, Math.abs(b[i])); } };
  cmp(G.tok, c.g.tok); G.blocks.forEach((b, i) => { for (const k of Object.keys(b)) cmp(b[k], c.g.blocks[i][k]); });
  console.log(`${name.padEnd(9)} ${String(T.count(m)).padStart(6)} numbers  loss ${(loss / (B * n)).toFixed(6)} (PyTorch ${c.loss.toFixed(6)})  largest gradient difference ${worst.toExponential(1)} of ${big.toExponential(1)}`);
  if (worst > 1e-4) process.exitCode = 1;
}
