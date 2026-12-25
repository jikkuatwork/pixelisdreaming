"""Check trainer.js against PyTorch, then time it.  Needs torch and node.

  python koder/research/001_train_in_the_browser/gradcheck.py

Writes a batch, weights and PyTorch's gradients for three shapes to a temporary folder, then runs
gradcheck.js (largest difference per table) and bench.js (milliseconds per round) on them.
"""
import json, pathlib, subprocess, sys, tempfile
import torch, torch.nn.functional as F
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parents[2])); import train

torch.set_num_threads(1); torch.manual_seed(3); vocab, tr, val = train.dataset(); out = {}
flat = lambda t: t.detach().flatten().tolist(); TABLES = ("qkv", "out", "up", "down", "far")
table = lambda b, k, grad: flat((b.far if k == "far" else getattr(b, k).weight) if not grad else (b.far.grad if k == "far" else getattr(b, k).weight.grad))
for name, (d, L, H, ctx) in dict(small=(24, 2, 4, 96), goldfish=(24, 1, 4, 1), odd=(16, 3, 2, 40)).items():
    m = train.GPT(len(vocab), d, L, H, ctx)
    for b in m.blocks: torch.nn.init.normal_(b.far, std=.5)            # so the distance numbers are tested too
    B, T = 3, 144; r = torch.randint(len(tr), (B, 1)); c = torch.randint(400 - T, (B, 1)) + torch.arange(T + 1)
    z = tr[r, c]; x, y = z[:, :-1], z[:, 1:]; loss = F.cross_entropy(m(x)[0].flatten(0, 1), y.flatten()); loss.backward()
    out[name] = dict(V=len(vocab), d=d, L=L, H=H, ctx=ctx, x=x.tolist(), y=y.tolist(), loss=loss.item(),
        w=dict(tok=flat(m.tok.weight), blocks=[{k: table(b, k, False) for k in TABLES} for b in m.blocks]),
        g=dict(tok=flat(m.tok.weight.grad), blocks=[{k: table(b, k, True) for k in TABLES} for b in m.blocks]))
with tempfile.TemporaryDirectory() as tmp:
    (pathlib.Path(tmp) / "gradcheck.json").write_text(json.dumps(out))
    (pathlib.Path(tmp) / "data.json").write_text(json.dumps(dict(V=len(vocab), train=tr[:600].tolist())))
    subprocess.run(["node", HERE / "gradcheck.js", tmp], check=True)
    subprocess.run(["node", HERE / "bench.js", tmp, *sys.argv[1:]], check=True)
