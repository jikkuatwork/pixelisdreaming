"""Make the Twitter video from the real page.  Needs ffmpeg, numpy and playwright.

  python video/render.py             writes video/pixel.mp4
  python video/render.py --stills 8  writes 8 still frames to video/stills, to check the look
  python video/render.py --seed 12   use one particular run of the game
"""
import argparse, asyncio, base64, pathlib, subprocess, tempfile, wave
import numpy as np
from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).parent; PAGE = (HERE.parent / "web/index.html").resolve().as_uri(); PAGES = 3; RATE = 44100
SETUP = """{ let s = 1; window.reseed = v => s = v; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }"""

async def open_page(b):
    g = await b.new_page(viewport=dict(width=1080, height=1080)); g.on("pageerror", lambda e: print("page error:", e))
    await g.add_init_script(SETUP); await g.goto(PAGE); await g.evaluate('''Game.manual = true; document.fonts.load('100px "Jersey 10"').then(() => 1)''')
    await g.add_script_tag(path=HERE / "scenes.js"); return g

async def search(g, k):
    """Try games for a while; keep the best run."""
    return await g.evaluate("""k => { let best = [-1, 0]; const end = performance.now() + 25000;
        for (let q = k; performance.now() < end; q += 3) { const r = Film.rate(Film.record(q)); if (r > best[0]) best = [r, q]; } return best; }""", k + 1)

async def draw(g, frames, out):
    for f in frames:
        d = await g.evaluate("f => { Film.frame(f); return Film.cv.toDataURL('image/jpeg', .95).split(',')[1]; }", f)
        (out / f"{f:05d}.jpg").write_bytes(base64.b64decode(d))

def music(info, path):
    """The level plays itself: every new column is a note, every pit is a rest."""
    sounds, secs, first = info["sounds"], info["secs"], info["first"]; x = np.zeros(int((secs + 3) * RATE)); hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    def add(at, y): i = int(at * RATE); x[i:i + len(y)] += y[:len(x) - i]
    def pluck(at, m, vol, dur=.5, bright=.3):
        t = np.arange(int(dur * RATE)) / RATE; f = hz(m)
        add(at, vol * np.exp(-t * 7 / dur) * np.minimum(1, t * 400) * (np.sin(2 * np.pi * f * t) + bright * np.exp(-t * 12) * np.sin(2 * np.pi * 4 * f * t) + .25 * np.sin(4 * np.pi * f * t)))
    def drum(at, vol): t = np.arange(int(.16 * RATE)) / RATE; add(at, vol * np.exp(-t * 26) * np.sin(2 * np.pi * (46 * t + 5.5 * (1 - np.exp(-t * 38)))))
    def hat(at, vol): t = np.arange(int(.04 * RATE)) / RATE; add(at, vol * np.exp(-t * 110) * np.diff(np.random.default_rng(int(at * 1e4)).normal(size=len(t) + 1)))
    def rumble(at, dur, vol):
        n = int(dur * RATE); y = np.cumsum(np.random.default_rng(1).normal(size=n)); y -= np.convolve(y, np.ones(900) / 900, "same"); add(at, vol * y / np.abs(y).max() * np.exp(-np.arange(n) / RATE * 4 / dur))
    chords = [(0, 4, 7, 11), (9, 12, 16, 19), (5, 9, 12, 16), (7, 11, 14, 17)]
    for s in sounds:
        at, kind = s[:2]
        if kind == "col":
            _, _, j, h, k = s; n = j - first; c = chords[n // 16 % 4]
            if k != "gap": pluck(at, 60 + c[(0, 2, 1, 3, 2, 3, 1, 2)[n % 8]] + (12 if h >= 4 or k in ("step2", "step3") else 0), .20)
            if n % 8 == 0 and n >= 8: pluck(at, 36 + c[0], .42, 1.2, 0)
            if n >= 16: drum(at, .5) if n % 4 == 0 else hat(at, .05)
        elif kind in ("coin", "gapc", "prize"): pluck(at, 84, .13, .3); pluck(at + .06, 91, .13, .5)
        elif kind == "enemy": drum(at, .7); pluck(at, 55, .2, .2)
        elif kind == "key": [pluck(at + i * .06, m, .15, .5) for i, m in enumerate((79, 84, 88))]
        elif kind == "sword": [pluck(at + i * .05, m, .17, .7) for i, m in enumerate((72, 79, 84, 91, 96))]
        elif kind == "in": [pluck(at + i * .03, 60 + i * 2, .09, .4) for i in range(16)]
        elif kind == "growl": t = np.arange(int(.9 * RATE)) / RATE; add(at, .4 * np.sin(np.pi * t / .9) * np.tanh(3 * np.sin(2 * np.pi * (58 * t - 12 * t * t)) * (1 + .6 * np.sin(2 * np.pi * 23 * t))))
        elif kind == "thunder": rumble(at, 1.3, .7)
        elif kind == "drag": rumble(at, .5, .5); [pluck(at + i * .05, m, .2, .9) for i, m in enumerate((55, 62, 67, 74, 79))]; drum(at, 1)
        elif kind == "princess": [pluck(at + i * .08, m, .18, 1.5) for i, m in enumerate((72, 76, 79, 84, 88, 91, 96))]
        elif kind == "bubble": pluck(at, 79, .2, .5); pluck(at + .1, 84, .2, .8)
        elif kind == "dive": [pluck(at + i * .045, 55 + i * 2.2, .1, .5) for i in range(18)]
        elif kind == "wake": [pluck(at + i * .06, 91 - i * 2.2, .09, .6) for i in range(12)]
        elif kind == "door": [pluck(at + i * .045, m, .17, 1.4) for i, m in enumerate((60, 67, 72, 76, 79, 84, 88, 91))]; drum(at, .9)
    for i, m in enumerate((72, 67, 64, 60)): pluck(.15 + i * .45, m, .2, 1.3)                    # a small lullaby
    for i, m in enumerate((60, 64, 67, 72, 76, 84)): pluck(info["end"] + 1.1 + i * .14, m, .19, 1.8)
    x = x[:int(secs * RATE)]; f = int(.9 * RATE); x[-f:] *= np.linspace(1, 0, f); x = np.tanh(1.3 * x / np.abs(x).max()) * .85
    with wave.open(str(path), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes((x * 32767).astype("<i2").tobytes())

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--stills", type=int); ap.add_argument("--seed", type=int); a = ap.parse_args()
    with tempfile.TemporaryDirectory() as d:
        out = HERE / "stills" if a.stills else pathlib.Path(d); out.mkdir(exist_ok=True)
        async with async_playwright() as p:
            b = await p.chromium.launch(); pages = await asyncio.gather(*(open_page(b) for _ in range(PAGES)))
            if not a.seed:
                found = await asyncio.gather(*(search(g, k) for k, g in enumerate(pages))); print("runs found:", found); a.seed = max(found)[1]
            info = (await asyncio.gather(*(g.evaluate("s => Film.use(s)", a.seed) for g in pages)))[0]; n = info["frames"]
            want = [round((i + .5) * n / a.stills) for i in range(a.stills)] if a.stills else range(n)
            await asyncio.gather(*(draw(g, want[k::PAGES], out) for k, g in enumerate(pages)))
        print(f"seed {a.seed}, {n} frames, {len(info['sounds'])} sounds, {info['doors']} doors, story", info["at"])
        if a.stills: return
        music(info, out / "a.wav")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", out / "%05d.jpg", "-i", out / "a.wav", "-c:v", "libx264", "-crf", "16",
            "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", HERE / "pixel.mp4"], check=True)

asyncio.run(main())
