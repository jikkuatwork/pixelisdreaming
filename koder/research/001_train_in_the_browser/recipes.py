"""Research probe for plan 001: how much practice does a Small-sized Pixel need, and can a brain grow?

  python koder/research/001_train_in_the_browser/recipes.py out.jsonl round1

Uses train.py's data, model and rule checker unchanged. One process and one thread per run, five at a
time. Prints and appends one JSON line per checkpoint. Add a job set at the bottom to try a new recipe.
"""
import json, math, pathlib, sys, time
from concurrent.futures import ProcessPoolExecutor
from multiprocessing import get_context

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[3]))   # the repository root, for train.py

def see(m, ctx, fill=-3.):
    """Grow memory: every head gets a number for each new distance, starting low."""
    import torch, torch.nn as nn
    for b in m.blocks:
        old = b.far.data; new = torch.full((b.heads, ctx), float(fill)); new[:, :old.shape[1]] = old
        b.far = nn.Parameter(new); b.ctx = ctx

def floor(m, d, heads, ctx):
    """Add a floor on top that starts by doing nothing."""
    import torch.nn as nn, train
    b = train.Block(d, heads, ctx)
    nn.init.normal_(b.qkv.weight, std=.08); nn.init.normal_(b.up.weight, std=.08)
    nn.init.zeros_(b.out.weight); nn.init.zeros_(b.down.weight)
    m.blocks.append(b)

def job(spec):
    import torch, torch.nn as nn, torch.nn.functional as F, train
    torch.set_num_threads(1)
    name, seed, stages = spec["name"], spec.get("seed", 1), spec["stages"]
    vocab, tr, val = train.dataset(); start = val[0][:train.OPENING].tolist(); torch.manual_seed(seed)
    first = stages[0]; d, heads = first["d"], first["heads"]
    m = train.GPT(len(vocab), d, first["layers"], heads, first["ctx"])
    rows, done, slices, spent = [], 0, 0, 0.
    def batch(src, B, T):
        r = torch.randint(len(src), (B, 1)); c = torch.randint(400 - T, (B, 1)) + torch.arange(T + 1)
        z = src[r, c]; return z[:, :-1], z[:, 1:]
    def loss(z): return F.cross_entropy(m(z[0])[0].flatten(0, 1), z[1].flatten())
    def report(stage):
        with torch.random.fork_rng():
            with torch.no_grad(): v = sum(loss(batch(val, 32, 144)).item() for _ in range(30)) / 30
            sc = train.score(m, vocab, start, 250)
        ok = {r: (round(100 * (1 - b / a)) if a else None) for r, (b, a) in sc["rules"].items()}
        row = dict(name=name, seed=seed, stage=stage, step=done, tokens=slices, train_s=round(spent, 1),
                   params=sum(p.numel() for p in m.parameters()), loss=round(v, 3), breaks=sc["breaks"], ok=ok)
        rows.append(row); print(json.dumps(row), flush=True)
    for si, st in enumerate(stages):
        if si:                                              # grow before this stage
            if st["ctx"] != m.blocks[0].ctx: see(m, st["ctx"])
            while len(m.blocks) < st["layers"]: floor(m, d, heads, st["ctx"])
        B, T, steps, lr = st.get("B", 32), st.get("T", 144), st["steps"], st.get("lr", 1e-2)
        opt = torch.optim.AdamW(m.parameters(), lr, weight_decay=.01, betas=(.9, .98))
        if st.get("sched") == "hold":                       # warm up, hold the top rate, cool at the end
            W, C = st.get("warmup", 100), st.get("cool", 400)
            f = lambda s: (1/25 + (1 - 1/25) * s / W) if s < W else 1. if s < steps - C else .01 + .99 * (1 + math.cos(math.pi * (s - (steps - C)) / C)) / 2
            sch = torch.optim.lr_scheduler.LambdaLR(opt, f)
        else:                                               # what train.py does; it also moves beta1 from .95 to .85 and back
            sch = torch.optim.lr_scheduler.OneCycleLR(opt, lr, total_steps=steps, pct_start=.1)
        marks = set(st.get("save", [])) | {steps}
        if si == 0 and st.get("save0"): report(f"s{si}")
        for s in range(1, steps + 1):
            t = time.time()
            l = loss(batch(tr, B, T)); opt.zero_grad(); l.backward()
            nn.utils.clip_grad_norm_(m.parameters(), 1.); opt.step(); sch.step()
            spent += time.time() - t; done += 1; slices += B * T
            if s in marks: report(f"s{si}")
    return rows

S = dict(d=24, heads=4)                                     # the lessons' family: width 24, 4 heads
H = dict(S, sched="hold")
small = lambda **k: dict(S, layers=2, ctx=96, **k)
EVERY = [500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 5000]

def grown(name, seed, a, b, c):                             # no memory, then memory, then a second floor
    return dict(name=name, seed=seed, stages=[dict(a, layers=1, ctx=1), dict(b, layers=1, ctx=96), dict(c, layers=2, ctx=96)])

SETS = {
    # how little practice is enough, and does growing work with train.py's fading schedule?
    "round1": [
        dict(name="small_6000", stages=[small(steps=6000, save=[100, 200, 400, 700, 1000, 1500, 2000, 3000, 4000], save0=True)]),
        dict(name="small_3000", stages=[small(steps=3000, save=[1000, 2000])]),
        dict(name="small_1500", stages=[small(steps=1500, save=[500, 1000])]),
        dict(name="small_B8_6000", stages=[small(steps=6000, B=8, save=[1500, 3000])]),
        dict(name="small_B16_T96_3000", stages=[small(steps=3000, B=16, T=96, save=[1000, 2000])]),
        dict(name="small_ctx48_3000", stages=[dict(S, layers=2, ctx=48, steps=3000, save=[1000, 2000])]),
        dict(name="one_layer_6000", stages=[dict(S, layers=1, ctx=96, steps=6000, save=[1000, 2000, 3000])]),
        grown("grow_600_1200_2200", 1, dict(S, steps=600, save=[200]), dict(S, steps=1200, save=[400, 800]), dict(S, steps=2200, save=[500, 1000, 1500])),
        grown("grow_600_1200_2200", 2, dict(S, steps=600, save=[200]), dict(S, steps=1200, save=[400, 800]), dict(S, steps=2200, save=[500, 1000, 1500])),
        grown("grow_300_700_1500", 1, dict(S, steps=300), dict(S, steps=700, save=[350]), dict(S, steps=1500, save=[500, 1000])),
    ],
    # hold the top rate instead of fading it
    "round2": [grown("grow_hold_300_1000_3900", seed, dict(H, steps=300, warmup=30, cool=100), dict(H, steps=1000, cool=200, save=[500]),
                     dict(H, steps=3900, save=EVERY[:7])) for seed in (1, 2, 3)]
            + [dict(name="scratch_hold_3900", seed=seed, stages=[dict(H, layers=2, ctx=96, steps=3900, save=EVERY[:7])]) for seed in (1, 2)],
    # train.py's schedule on other seeds; a grown brain finished with it; one wide floor
    "round3": [dict(name="scratch_cycle_6000", seed=seed, stages=[small(steps=6000, save=EVERY)]) for seed in (2, 3)]
            + [grown("grow_hold_then_cycle_4500", seed, dict(H, steps=300, warmup=30, cool=100), dict(H, steps=1000, cool=200),
                     dict(S, steps=4500, save=EVERY[:8])) for seed in (1, 2)]
            + [dict(name="wide_one_floor_w32", stages=[dict(d=32, heads=4, layers=1, ctx=96, steps=6000, save=[2000, 3000, 4000])])],
}

if __name__ == "__main__":
    out, which = pathlib.Path(sys.argv[1]), sys.argv[2]
    with ProcessPoolExecutor(5, get_context("spawn")) as pool:
        for rows in pool.map(job, SETS[which]):
            with out.open("a") as f:
                for r in rows: f.write(json.dumps(r) + "\n")
