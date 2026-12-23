"""Tiny world model: a GPT whose words are columns of a side-scrolling level.

  pip install torch
  python train.py              train all four sizes, write weights.json
  python train.py --only small train one size
  python train.py --steps 500  stop early and see how rough it is

If game.html is in the same folder, it also writes play.html with your weights inside.
"""
import argparse, base64, json, math, os, random, time
import torch, torch.nn as nn, torch.nn.functional as F

# ---------- 1. The training data: levels from a simple rule book ----------
# One token = one column. "3:enemy" = ground 3 tiles high with an enemy on it.
# The model never sees these rules, only the columns they produce.

def level(rng, n):
    out, h = [], rng.randint(1, 5)
    put = lambda *k: out.extend(f"{h}:{x}" for x in k)
    flat = lambda a, b: put(*["flat"] * rng.randint(a, b))
    key, due = None, rng.randint(8, 16)          # keys and doors take turns
    while len(out) < n:
        if len(out) >= due:
            if key is None:
                key = rng.randint(0, 2); put("flat", f"key{key}", "flat")
                due = len(out) + rng.randint(5, 18)
            else:                                # the door must match the key
                put("flat", f"door{key}", "flat"); key = None
                due = len(out) + rng.randint(8, 16)
        r = rng.random()
        if r < .16:                              # hill
            h = max(1, min(5, h + rng.choice([-2, -1, 1, 2]))); flat(2, 4)
        elif r < .30:                            # pit, 2 to 4 wide, sometimes with coins
            w = rng.randint(2, 4); put("flat")
            out += [f"gapc{h+3}" if rng.random() < .5 else "gap"] * w
            h = max(1, min(5, h + rng.choice([-1, 0, 0, 1]))); flat(2, 3)
        elif r < .43:                            # pipe: left half, then right half
            s = rng.choice([2, 3]); put("flat", f"pipeL{s}", f"pipeR{s}", "flat")
        elif r < .57:                            # bricks alternate with prize blocks
            put("flat", "brick", *["prize", "brick"] * rng.randint(1, 2), "flat")
        elif r < .69:                            # staircase up, then a drop
            put("flat", "step1", "step2", "step3", "flat", "flat")
        elif r < .81: put("flat", "flat", "enemy", "flat", "flat")
        elif r < .89: put("flat", *["spike"] * rng.randint(1, 2), "flat")
        else: put(*["coin"] * rng.randint(3, 5))
        flat(0, 2)
    return out[:n]

def broken(cols):
    """Count rule breaks in a finished level."""
    bad = dict(pipe=0, stairs=0, pit=0, cliff=0, door=0); doors = 0
    key, run, last_h = None, 0, None
    for i, c in enumerate(cols):
        if c.startswith("gap"):
            run += 1; bad["pit"] += run == 5
        else: run = 0
        h, _, k = c.partition(":"); prev = cols[i-1] if i else ""
        if k:
            if last_h and abs(int(h) - last_h) > 2: bad["cliff"] += 1
            last_h = int(h)
        if i and prev[1:7] == ":pipeL" and c != prev.replace("pipeL", "pipeR"): bad["pipe"] += 1
        if i and k.startswith("pipeR") and prev != c.replace("pipeR", "pipeL"): bad["pipe"] += 1
        if i and k in ("step2", "step3") and prev != f"{h}:step{int(k[4])-1}": bad["stairs"] += 1
        if k.startswith("key"): key = k[3]
        if k.startswith("door"):
            if doors or key: bad["door"] += k[4] != key
            doors += 1; key = None
    return bad, doors

# ---------- 2. The model: an ordinary GPT, only very small ----------
norm = lambda x: x / (x.pow(2).mean(-1, keepdim=True) + 1e-5).sqrt()

class Block(nn.Module):
    def __init__(s, d, heads):
        super().__init__(); s.heads = heads
        s.qkv = nn.Linear(d, 3*d, bias=False); s.out = nn.Linear(d, d, bias=False)
        s.up = nn.Linear(d, 2*d, bias=False);  s.down = nn.Linear(2*d, d, bias=False)
    def forward(s, x):
        B, T, D = x.shape
        q, k, v = (t.view(B, T, s.heads, -1).transpose(1, 2) for t in s.qkv(norm(x)).chunk(3, -1))
        a = F.scaled_dot_product_attention(q, k, v, is_causal=True)   # look back
        x = x + s.out(a.transpose(1, 2).reshape(B, T, D))
        return x + s.down(F.relu(s.up(norm(x))))                      # think

class GPT(nn.Module):
    def __init__(s, vocab, d, layers, heads, ctx):
        super().__init__(); s.ctx = ctx
        s.tok = nn.Embedding(vocab, d); s.pos = nn.Embedding(ctx, d)
        s.blocks = nn.ModuleList(Block(d, heads) for _ in range(layers))
        for p in s.parameters(): nn.init.normal_(p, std=.08)
    def forward(s, i):
        x = s.tok(i) + s.pos.weight[:i.shape[1]]
        for b in s.blocks: x = b(x)
        return norm(x) @ s.tok.weight.T                               # score every column

SIZES = {  # name: width, layers, heads, columns of memory
    "goldfish": (16, 1, 2, 1),
    "tiny":     (8, 1, 2, 48),
    "small":    (16, 1, 2, 48),
    "big":      (24, 2, 4, 48),
}

# ---------- 3. Train, imagine, export ----------
@torch.no_grad()
def imagine(m, start, n, worlds, dev, temp=.8):
    x = torch.tensor(start, device=dev).repeat(worlds, 1)
    for _ in range(n):
        p = F.softmax(m(x[:, -m.ctx:])[:, -1] / temp, -1)
        x = torch.cat([x, torch.multinomial(p, 1)], 1)
    return x.tolist()

def pack(t):
    t = t.detach().cpu().float(); s = t.abs().max().item() / 32767
    return dict(shape=list(t.shape), scale=s,
        data=base64.b64encode((t / s).round().short().numpy().astype("<i2").tobytes()).decode())

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--steps", type=int, default=6000); ap.add_argument("--only")
    a = ap.parse_args(); rng = random.Random(1); torch.manual_seed(1)
    # For models this small the CPU usually beats the GPU: there is too little work to ship over.
    dev = "cpu"
    worlds = [level(rng, 400) for _ in range(3000)]
    vocab = sorted({c for w in worlds for c in w}); ix = {c: i for i, c in enumerate(vocab)}
    data = torch.tensor([[ix[c] for c in w] for w in worlds]); train, val = data[:-150], data[-150:]
    print(f"{data.numel():,} columns of training data, {len(vocab)} kinds of column\n")
    result = dict(vocab=vocab, models={})
    for name, (d, L, H, ctx) in SIZES.items():
        if a.only and name != a.only: continue
        m = GPT(len(vocab), d, L, H, ctx).to(dev); n = sum(p.numel() for p in m.parameters())
        opt = torch.optim.AdamW(m.parameters(), 1e-2, weight_decay=.01, betas=(.9, .98))
        sch = torch.optim.lr_scheduler.OneCycleLR(opt, 1e-2, total_steps=a.steps, pct_start=.1)
        B = 64 if ctx > 1 else 3072
        def batch(src):
            r = torch.randint(len(src), (B, 1)); c = torch.randint(400 - ctx, (B, 1)) + torch.arange(ctx + 1)
            z = src[r, c].to(dev); return z[:, :-1], z[:, 1:]
        def loss(z): return F.cross_entropy(m(z[0]).flatten(0, 1), z[1].flatten())
        print(f"{name}: {n:,} parameters"); t = time.time()
        for s in range(a.steps):
            l = loss(batch(train)); opt.zero_grad(); l.backward()
            nn.utils.clip_grad_norm_(m.parameters(), 1.); opt.step(); sch.step()
            if s % 1000 == 0: print(f"  step {s:5d}  loss {l.item():.3f}")
        t = time.time() - t
        with torch.no_grad(): v = sum(loss(batch(val)).item() for _ in range(30)) / 30
        tot, doors, cols = {}, 0, 0
        for w in imagine(m, val[0][:ctx].tolist(), 500, 40, dev):
            w = [vocab[i] for i in w[ctx:]]; b, dn = broken(w); doors += dn; cols += len(w)
            for k in b: tot[k] = tot.get(k, 0) + b[k]
        per = sum(tot.values()) / cols * 1000
        print(f"  {t:.0f}s, held-out loss {v:.3f}, rule breaks per 1,000 columns: {per:.1f}  {tot}, {doors} doors\n")
        result["models"][name] = dict(d=d, heads=H, ctx=ctx, params=n, loss=round(v, 3), breaks=round(per, 1),
            wrong_doors=round(100 * tot["door"] / max(doors, 1)), tok=pack(m.tok.weight), pos=pack(m.pos.weight),
            blocks=[{k: pack(getattr(b, k).weight) for k in ("qkv", "out", "up", "down")} for b in m.blocks])
        # Opening columns for the game, plus reference numbers so the browser copy can be checked
        z = val[0][:48][None]; result["check"] = dict(model=name, ids=z[0].tolist(),
            logits=[round(q, 4) for q in m(z[:, -ctx:])[0, -1].tolist()])
    json.dump(result, open("weights.json", "w"))
    if os.path.exists("game.html"):
        page = open("game.html", encoding="utf8").read()
        A, Z = "/*WEIGHTS*/", "/*END*/"; i, j = page.index(A) + len(A), page.index(Z)
        open("play.html", "w", encoding="utf8").write(page[:i] + json.dumps(result) + page[j:])
        print("Wrote play.html. Open it in a browser.")

if __name__ == "__main__": main()
