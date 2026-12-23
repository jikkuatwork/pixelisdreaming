"""Find the smallest model that learns a rule.

  python sweep.py                         every size below, one seed
  python sweep.py --seeds 5 --out r.jsonl five runs of each, one line saved per run

It never touches the weights the game uses.
"""
import argparse, json, os, train

SIZES = {  # name: width, layers, heads, columns of memory
    "w12_L2": (12, 2, 2, 48), "w16_L2": (16, 2, 2, 48), "w16_L1_h4": (16, 1, 4, 48),
    "w24_L1": (24, 1, 4, 48), "w20_L2": (20, 2, 4, 48), "w24_L2": (24, 2, 4, 48),
}

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--steps", type=int, default=6000); ap.add_argument("--seeds", type=int, default=1)
    ap.add_argument("--jobs", type=int, default=max(1, (os.cpu_count() or 2) - 1)); ap.add_argument("--out")
    a = ap.parse_args()
    jobs = [(n, c, a.steps, s, []) for s in range(1, a.seeds + 1) for n, c in SIZES.items()]
    for job, (name, m, _) in zip(jobs, train.run(jobs, a.jobs)):
        row = dict(name=name, seed=job[3], steps=a.steps, **{k: m[k] for k in ("params", "loss", "breaks", "doors", "wrong_doors")})
        if a.out: open(a.out, "a").write(json.dumps(row) + "\n")
