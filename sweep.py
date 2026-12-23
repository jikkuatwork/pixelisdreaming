"""Find the smallest model that learns a rule.

  python sweep.py                         every size below, one seed
  python sweep.py --seeds 5 --out r.jsonl five runs of each, one line saved per run

It never touches the weights the game uses.
"""
import argparse, json, os, train

SIZES = {  # name: width, layers, heads, columns of memory
    "w32_L2": (32, 2, 4, 96), "w32_L3": (32, 3, 4, 96), "w40_L3": (40, 3, 4, 96),
    "w48_L2": (48, 2, 4, 96), "w48_L3": (48, 3, 4, 96), "w64_L3": (64, 3, 4, 96),
}

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--steps", type=int, default=6000); ap.add_argument("--seeds", type=int, default=1)
    ap.add_argument("--jobs", type=int, default=max(1, (os.cpu_count() or 2) - 1)); ap.add_argument("--out")
    ap.add_argument("--only", nargs="*", choices=SIZES); a = ap.parse_args()
    jobs = [(n, c, a.steps, s, []) for s in range(1, a.seeds + 1) for n, c in SIZES.items() if not a.only or n in a.only]
    for job, (name, m, _) in zip(jobs, train.run(jobs, a.jobs)):
        row = dict(name=name, seed=job[3], steps=a.steps, **{k: m[k] for k in ("params", "loss", "breaks", "rules")})
        if a.out: open(a.out, "a").write(json.dumps(row) + "\n")
