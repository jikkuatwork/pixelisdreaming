"""Tiny world model: a GPT whose words are columns of a side-scrolling level.

  pip install torch numpy
  python train.py              train all four sizes, then open web/index.html
  python train.py --only big   retrain one size and keep the others
  python train.py --steps 500  stop early and see how rough it is

Writes web/weights.js (the finished models) and web/learning.js (the big model,
saved as it learned). Editing the page never needs a retrain.
"""
import argparse, base64, json, os, pathlib, random, time
from concurrent.futures import ProcessPoolExecutor
from multiprocessing import get_context
import torch, torch.nn as nn, torch.nn.functional as F

# ---------- 1. The training data: dreams from a simple rule book ----------
# One token = one column. "3:enemy" = ground 3 tiles high with an enemy on it.
# The model never sees these rules, only the columns they produce.
# Four stories run at once, each at its own pace, so the model has to keep track of all of them:
#   key, then a door of the same colour            rain, then puddles and thunder, then sun
#   a portal in, then out by the same colour       sword, then dragon, then princess

def level(rng, n):
    out, h = [], rng.randint(1, 5)
    put = lambda *k: out.extend(f"{h}:{x}" for x in k)
    key, rain, quest = None, False, "sword"
    key_at, rain_at, quest_at = rng.randint(8, 16), rng.randint(14, 40), rng.randint(10, 30)
    def flat(a, b):                              # plain ground, dressed for the weather
        for _ in range(rng.randint(a, b)):
            r = rng.random(); put("puddle" if rain and r < .3 else "flower" if not rain and r < .15 else "flat")
    while len(out) < n:
        if len(out) >= key_at:
            if key is None:
                key = rng.randint(0, 2); put("flat", f"key{key}", "flat"); key_at = len(out) + rng.randint(5, 18)
            else:                                # the door must match the key
                put("flat", f"door{key}", "flat"); key = None; key_at = len(out) + rng.randint(8, 16)
        if len(out) >= rain_at:
            put("sun" if rain else "rain"); rain = not rain; rain_at = len(out) + rng.randint(18, 40)
        if len(out) >= quest_at:                 # sword, then dragon, then princess, then a new dream
            if quest == "sword": put("flat", "sword", "flat"); quest = "dragon"; quest_at = len(out) + rng.randint(8, 24)
            elif quest == "dragon": put("flat", "flat", "drag1", "drag2", "drag3", "flat", "flat"); quest = "princess"; quest_at = len(out) + rng.randint(4, 12)
            else: put("flat", "princess", "flat", "flat"); quest = "sword"; quest_at = len(out) + rng.randint(12, 30)
        r = rng.random()
        if r < .13:                              # hill
            h = max(1, min(5, h + rng.choice([-2, -1, 1, 2]))); flat(2, 4)
        elif r < .24:                            # pit, 2 to 4 wide, sometimes with coins
            w = rng.randint(2, 4); put("flat")
            out += [f"gapc{h+3}" if rng.random() < .5 else "gap"] * w
            h = max(1, min(5, h + rng.choice([-1, 0, 0, 1]))); flat(2, 3)
        elif r < .33:                            # pipe: left half, then right half
            s = rng.choice([2, 3]); put("flat", f"pipeL{s}", f"pipeR{s}", "flat")
        elif r < .42:                            # bricks alternate with prize blocks
            put("flat", "brick", *["prize", "brick"] * rng.randint(1, 2), "flat")
        elif r < .50:                            # staircase up, then a drop
            put("flat", "step1", "step2", "step3", "flat", "flat")
        elif r < .59: put("flat", "flat", "enemy", "flat", "flat")
        elif r < .65: put("flat", *["spike"] * rng.randint(1, 2), "flat")
        elif r < .73: put("flat", "flat", "fire", "flat", "flat")
        elif r < .81:                            # a pit too wide to jump, crossed by portal
            c = rng.randint(0, 2); put("flat", f"in{c}"); out += ["gap"] * rng.randint(5, 9)
            h = max(1, min(5, h + rng.choice([-2, -1, 0, 1, 2]))); put(f"out{c}", "flat", "flat")
        elif r < .91 and rain: put("flat", "cloud", "flat", "flat", "bolt", "flat", "flat")   # lightning, 3 after its cloud
        else: put(*["coin"] * rng.randint(3, 5))
        flat(0, 2)
    return out[:n]

RULES = ["shape", "door", "portal", "weather", "thunder", "dragon", "princess"]

def broken(cols):
    """Read a whole dream from its first column. For each rule: [times broken, times it came up]."""
    tally = {r: [0, 0] for r in RULES}; key, rain, quest, portal, run, last_h = None, False, "sword", None, 0, None
    def check(rule, ok): tally[rule][0] += not ok; tally[rule][1] += 1
    for i, c in enumerate(cols):
        h, _, k = c.partition(":"); prev = cols[i-1] if i else ""; was = prev.partition(":")[2]
        if not k:                                # a pit: at most 4 wide, or 12 between portals
            run += 1
            if run == (13 if portal else 5): check("shape", False)
        else:
            run = 0
            if last_h and abs(int(h) - last_h) > 2: check("shape", False)
            last_h = int(h)
        if was[:5] == "pipeL" or k[:5] == "pipeR": check("shape", prev.replace("pipeL", "pipeR") == c and was[:5] == "pipeL")
        if k in ("step2", "step3"): check("shape", prev == f"{h}:step{int(k[4])-1}")
        if k[:3] == "key": key = k[3]
        if k[:4] == "door": check("door", k[4] == key); key = None
        if portal and k: check("portal", k == "out" + portal); portal = None
        elif k[:3] == "out": check("portal", False)
        if k[:2] == "in": portal = k[2]
        if k in ("rain", "flower"): check("weather", not rain)
        if k in ("sun", "puddle", "cloud"): check("weather", rain)
        if k in ("rain", "sun"): rain = k == "rain"
        struck = i > 2 and cols[i-3][2:] == "cloud"
        if struck or k == "bolt": check("thunder", struck and k == "bolt")
        if was in ("drag1", "drag2") or k in ("drag2", "drag3"): check("dragon", was[:4] == k[:4] == "drag" and int(k[4]) == int(was[4]) + 1)
        if k == "sword": check("dragon", quest == "sword"); quest = "dragon"
        if k == "drag1": check("dragon", quest == "dragon"); quest = "princess"
        if k == "princess": check("princess", quest == "princess"); quest = "sword"
    return tally

# ---------- 2. The model: an ordinary GPT, only very small ----------
norm = lambda x: x / (x.pow(2).mean(-1, keepdim=True) + 1e-5).sqrt()

class Block(nn.Module):
    def __init__(s, d, heads, ctx):
        super().__init__(); s.heads, s.ctx = heads, ctx
        s.qkv = nn.Linear(d, 3*d, bias=False); s.out = nn.Linear(d, d, bias=False)
        s.up = nn.Linear(d, 2*d, bias=False);  s.down = nn.Linear(2*d, d, bias=False)
        s.far = nn.Parameter(torch.zeros(heads, ctx))                 # how much each head cares about distance
    def forward(s, x, past=None):
        """Every column looks back at most ctx columns. `past` holds notes from earlier columns,
        so a dream can grow one column at a time without rereading everything."""
        B, T, D = x.shape
        q, k, v = (t.view(B, T, s.heads, -1).transpose(1, 2) for t in s.qkv(norm(x)).chunk(3, -1))
        if past is not None: k, v = torch.cat([past[0], k], 2)[:, :, -s.ctx-T+1:], torch.cat([past[1], v], 2)[:, :, -s.ctx-T+1:]
        S = k.shape[2]; back = torch.arange(S-T, S)[:, None] - torch.arange(S)     # how many columns ago
        bias = s.far[:, back.clamp(0, s.ctx-1)].masked_fill((back < 0) | (back >= s.ctx), -torch.inf)
        a = F.scaled_dot_product_attention(q, k, v, attn_mask=bias[None])          # look back
        x = x + s.out(a.transpose(1, 2).reshape(B, T, D))
        return x + s.down(F.relu(s.up(norm(x)))), (k, v)                           # think

class GPT(nn.Module):
    def __init__(s, vocab, d, layers, heads, ctx):
        super().__init__(); s.tok = nn.Embedding(vocab, d)
        s.blocks = nn.ModuleList(Block(d, heads, ctx) for _ in range(layers))
        for n, p in s.named_parameters():
            if "far" not in n: nn.init.normal_(p, std=.08)
    def forward(s, i, past=None):
        x, notes = s.tok(i), []
        for n, b in enumerate(s.blocks): x, keep = b(x, past and past[n]); notes.append(keep)
        return norm(x) @ s.tok.weight.T, notes                        # score every column

SIZES = {  # name: width, layers, heads, columns of memory
    "goldfish": (24, 1, 2, 1),
    "tiny":     (16, 1, 2, 96),
    "small":    (24, 2, 4, 96),
    "big":      (48, 3, 4, 96),
}

# ---------- 3. Train, imagine, export ----------
OPENING = 48                                           # every dream begins with the same real columns
WEB = pathlib.Path(__file__).with_name("web")
SAVE_AT = [0, 100, 400, 1000, 1500, 2000, 3000, 6000]

def dataset():
    rng = random.Random(1); worlds = [level(rng, 400) for _ in range(3000)]
    vocab = sorted({c for w in worlds for c in w}); ix = {c: i for i, c in enumerate(vocab)}
    data = torch.tensor([[ix[c] for c in w] for w in worlds])
    return vocab, data[:-150], data[-150:]            # the last 150 worlds are never trained on

@torch.no_grad()
def imagine(m, start, n, worlds, temp=.8):
    """Dream `worlds` levels at once, n columns each."""
    x = torch.tensor(start).repeat(worlds, 1); out, past = [x], None
    for _ in range(n):
        z, past = m(x, past); x = torch.multinomial(F.softmax(z[:, -1] / temp, -1), 1); out.append(x)
    return torch.cat(out, 1).tolist()

def score(m, vocab, start, each=500):
    """Let the model write 40 dreams, then count the rules it broke."""
    tot = {r: [0, 0] for r in RULES}
    for w in imagine(m, start, each, 40):
        for r, (bad, all) in broken([vocab[i] for i in w]).items(): tot[r][0] += bad; tot[r][1] += all
    given = broken([vocab[i] for i in start])         # the opening is not the model's own work
    for r in RULES: tot[r][1] -= 40 * given[r][1]
    return dict(breaks=round(sum(b for b, _ in tot.values()) / (40 * each) * 1000, 1), rules=tot)

def pack(t):
    t = t.detach().float(); s = t.abs().max().item() / 32767
    return dict(shape=list(t.shape), scale=s,
        data=base64.b64encode((t / s).round().short().numpy().astype("<i2").tobytes()).decode())

@torch.no_grad()
def export(m, start):
    """Weights, plus one set of scores so the browser copy can be checked."""
    return dict(tok=pack(m.tok.weight),
        blocks=[dict(far=pack(b.far), **{k: pack(getattr(b, k).weight) for k in ("qkv", "out", "up", "down")}) for b in m.blocks],
        check=[round(q, 4) for q in m(torch.tensor([start]))[0][0, -1].tolist()])

def train_one(job):
    """Train one model from nothing. Each runs in its own process, on one CPU core."""
    name, (d, L, H, ctx), steps, seed, save_at = job
    torch.set_num_threads(1)                          # models this small gain nothing from more
    vocab, train, val = dataset(); start = val[0][:OPENING].tolist(); torch.manual_seed(seed)
    m = GPT(len(vocab), d, L, H, ctx); n = sum(p.numel() for p in m.parameters())
    lr = 1e-2 if d < 40 else 6e-3
    opt = torch.optim.AdamW(m.parameters(), lr, weight_decay=.01, betas=(.9, .98))
    sch = torch.optim.lr_scheduler.OneCycleLR(opt, lr, total_steps=steps, pct_start=.1)
    B, T = 32, 144                                    # longer than the memory, so it learns to let go
    def batch(src):
        r = torch.randint(len(src), (B, 1)); c = torch.randint(400 - T, (B, 1)) + torch.arange(T + 1)
        z = src[r, c]; return z[:, :-1], z[:, 1:]
    def loss(z): return F.cross_entropy(m(z[0])[0].flatten(0, 1), z[1].flatten())
    def report(each=500):
        with torch.no_grad(): v = sum(loss(batch(val)).item() for _ in range(30)) / 30
        return dict(loss=round(v, 3), **score(m, vocab, start, each))
    saved, t = [], time.time()
    for s in range(steps + 1):
        if s in save_at:
            with torch.random.fork_rng(): saved.append(dict(step=s, **report(250), **export(m, start)))
        if s == steps: break
        l = loss(batch(train)); opt.zero_grad(); l.backward()
        nn.utils.clip_grad_norm_(m.parameters(), 1.); opt.step(); sch.step()
        if s % 1000 == 0: print(f"  {name:9s} step {s:5d}  loss {l.item():.3f}", flush=True)
    t = time.time() - t; r = report()
    print(f"{name}: {n:,} parameters, {t:.0f}s, held-out loss {r['loss']}, rule breaks per 1,000 columns: {r['breaks']}\n   ",
          ", ".join(f"{k} {b}/{a}" for k, (b, a) in r["rules"].items()), flush=True)
    return name, dict(d=d, heads=H, ctx=ctx, params=n, **r, **export(m, start)), saved

def run(jobs, workers):
    with ProcessPoolExecutor(min(workers, len(jobs)), get_context("spawn")) as pool:
        yield from pool.map(train_one, jobs)

def write(file, name, value): (WEB / file).write_text(f"const {name}={json.dumps(value)};\n")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--steps", type=int, default=6000); ap.add_argument("--only", choices=SIZES)
    ap.add_argument("--jobs", type=int, default=max(1, (os.cpu_count() or 2) - 1), help="models to train at once")
    a = ap.parse_args(); t = time.time(); vocab, train, val = dataset(); models = {}
    print(f"{train.numel() + val.numel():,} columns of data, {len(vocab)} kinds of column\n")
    if a.only and (WEB / "weights.js").exists():      # keep the other sizes, unless the rules changed
        old = json.loads((WEB / "weights.js").read_text()[len("const DATA="):-2])
        if old["vocab"] == vocab: models = old["models"]
        else: print("The kinds of column have changed, so the other sizes were dropped. Retrain them all.\n")
    names = [a.only] if a.only else sorted(SIZES, key=lambda n: n != "big")   # slowest first
    jobs = [(n, SIZES[n], a.steps, 1, SAVE_AT if n == "big" else []) for n in names]
    for name, model, saved in run(jobs, a.jobs):
        models[name] = model
        if saved: write("learning.js", "LEARNING", saved)
    write("weights.js", "DATA", dict(vocab=vocab, start=val[0][:OPENING].tolist(),
        models={n: models[n] for n in SIZES if n in models}))
    print(f"\nDone in {time.time() - t:.0f}s. Open web/index.html in a browser.")

if __name__ == "__main__": main()
