"""Make the Twitter video from the real page.  Needs ffmpeg, numpy and playwright.

  python video/render.py            writes video/scrollbrain.mp4
  python video/render.py --stills   writes a few still frames, to check the look
"""
import asyncio, pathlib, subprocess, sys, tempfile
import numpy as np
from playwright.async_api import async_playwright

HERE = pathlib.Path(__file__).parent; PAGE = (HERE.parent / "web/index.html").resolve().as_uri(); WORKERS = 3
SETUP = """{ let s = 1; window.reseed = v => s = v; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  window.AudioContext = class { get currentTime() { return window.now || 0; } close() {} createGain() { const g = { gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: x => x }; return g; }
    createOscillator() { let f; return { frequency: { setValueAtTime: v => f = v, exponentialRampToValueAtTime: (to, t) => window.SOUNDS.push([window.now, f, to, t - window.now]) }, connect: x => x, start() {}, stop() {} }; } }; }"""

async def worker(b, k, out, stills):
    g = await b.new_page(viewport=dict(width=1080, height=1080)); g.on("pageerror", lambda e: print("page error:", e))
    await g.add_init_script(SETUP); await g.goto(PAGE); await g.evaluate("Game.manual = true")
    await g.add_script_tag(path=HERE / "scenes.js"); await g.evaluate("document.fonts.ready"); await g.wait_for_timeout(300)
    total = await g.evaluate("FRAMES"); want = stills or range(total * k // WORKERS, total * (k + 1) // WORKERS); n = 0
    for f in want:
        await g.evaluate("([a, b]) => { for (let i = a; i <= b; i++) frame(i); }", [n, f]); n = f + 1
        await g.screenshot(path=out / f"{f:05d}.jpg", type="jpeg", quality=93)
    await g.evaluate("([a, b]) => { for (let i = a; i < b; i++) frame(i); }", [n, total if k == WORKERS - 1 else n])
    return await g.evaluate("[SOUNDS, FRAMES, INFO]")

def music(sounds, secs, path, rate=44100):
    """Square-wave effects from the game over a quiet original tune."""
    x = np.zeros(int(secs * rate) + rate)
    def note(at, f, to, dur, vol, duty=.5):
        n = int(dur * rate); i = int(at * rate); ph = np.cumsum(np.geomspace(f, to, n)) / rate
        wave = np.where(ph % 1 < duty, 1., -1.) * np.linspace(1, 0, n); m = min(n, len(x) - i); x[i:i + m] += vol * wave[:m]
    for at, f, to, dur in sounds: note(at, f, to, dur, .10)
    beat, chords = 60 / 132 / 2, [(57, 60, 64, 67), (53, 57, 60, 64), (48, 52, 55, 60), (55, 59, 62, 65)]
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    for i in range(int(secs / beat)):
        c = chords[i // 16 % 4]; note(i * beat, hz(c[(0, 2, 1, 3, 2, 1, 3, 2)[i % 8]] + 12), hz(c[(0, 2, 1, 3, 2, 1, 3, 2)[i % 8]] + 12), beat * .9, .035, .25)
        if i % 4 == 0: note(i * beat, hz(c[0] - 12), hz(c[0] - 12), beat * 3, .075)
    x = x[:int(secs * rate)]; fade = int(1.2 * rate); x[-fade:] *= np.linspace(1, 0, fade); x *= .8 / np.abs(x).max()
    import wave
    with wave.open(str(path), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes((x * 32767).astype("<i2").tobytes())

async def main():
    stills = [40, 160, 420, 455, 640, 730, 860, 990, 1120, 1300] if "--stills" in sys.argv else None
    with tempfile.TemporaryDirectory() as d:
        out = HERE / "stills" if stills else pathlib.Path(d); out.mkdir(exist_ok=True)
        async with async_playwright() as p:
            b = await p.chromium.launch()
            got = await asyncio.gather(*(worker(b, k, out, stills) for k in ([WORKERS - 1] if stills else range(WORKERS))))
        sounds, total, info = got[-1]; print(total, "frames,", len(sounds), "sounds,", info)
        if stills: return
        music(sounds, total / 30, out / "a.wav")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", "30", "-i", out / "%05d.jpg", "-i", out / "a.wav", "-c:v", "libx264", "-crf", "17",
            "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "-shortest", HERE / "scrollbrain.mp4"], check=True)

asyncio.run(main())
