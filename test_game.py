"""Browser test for web/.  pip install playwright && playwright install chromium

Checks that the browser runs the same model and the same rules as train.py, then lets every brain play."""
import asyncio, json, os, pathlib, subprocess, sys
from playwright.async_api import async_playwright

PAGE = (pathlib.Path(__file__).with_name("web") / "index.html").resolve().as_uri()
PYTHON = os.environ.get("TORCH_PYTHON", sys.executable); errors = []

async def open_page(b):
    g = await b.new_page(viewport=dict(width=375, height=780)); g.on("pageerror", lambda e: errors.append(str(e)))
    await g.goto(PAGE); return g

async def play(b, k):                                   # 200 seconds of self-play
    g = await open_page(b); r = await g.evaluate("k => Game.simulate(Brain.models[k], 12000)", k)
    print(k, r); assert r["cols"] > 800, "self-play got stuck"

async def model(b):
    g = await open_page(b); diff = await g.evaluate("""() => Math.max(...Object.values(Brain.models).map(Brain.drift),
        ...LEARNING.map(s => Brain.drift({...Brain.open(s), d: Brain.models.big.d, heads: Brain.models.big.heads, ctx: Brain.models.big.ctx})))""")
    print("largest score difference, browser vs PyTorch:", round(diff, 4))
    assert diff < .05, "browser model no longer matches train.py"

async def rules(b):                                     # a half-trained mind breaks every rule: do both checkers agree?
    g = await open_page(b); dreams = await g.evaluate("""() => [1, 3, 7].flatMap(i => [1, 2, 3].map(seed => {
        const s = LEARNING[Math.min(i, LEARNING.length - 1)], b = Brain.models.big, m = {...Brain.open(s), d: b.d, heads: b.heads, ctx: b.ctx}, w = new Brain.World(), r = Brain.dice(seed), n = {};
        for (let k = 0; k < 500; k++) w.grow(m, .8, r); for (const [rule] of w.slips) n[rule] = (n[rule] || 0) + 1; return [w.cols.map(c => c.c), n]; }))""")
    code = "import json,sys,train; print(json.dumps([{r: b for r, (b, _) in train.broken(d).items() if b} for d, _ in json.load(sys.stdin)]))"
    run = subprocess.run([PYTHON, "-c", code], input=json.dumps(dreams), capture_output=True, text=True, cwd=pathlib.Path(__file__).parent)
    if run.returncode: print("rule check skipped: set TORCH_PYTHON to a Python that has torch"); return
    theirs = json.loads(run.stdout); print("slips counted by both checkers:", sum(sum(d.values()) for d in theirs))
    for (_, ours), py in zip(dreams, theirs): assert ours == py, f"the rule checkers disagree: browser {ours}, train.py {py}"

async def page(b):
    g = await open_page(b); text = lambda s: g.locator(s).inner_text()
    await g.locator("#write-next").click(); await g.locator("#options button").first.click(); assert await text("#verdict")
    await g.locator("#step").fill("1"); assert "rounds of practice" in await text("#learn-note")
    for button in await g.locator("#brains button").all(): await button.click(); assert "%" in await text("#rules")
    for button in await g.locator("#moments button").all(): await button.click(); assert await text("#moment-note")
    for w in (320, 375, 768, 1440):
        await g.set_viewport_size(dict(width=w, height=780)); await g.wait_for_timeout(150)
        assert await g.evaluate("document.documentElement.scrollWidth") <= w, f"page is wider than {w}px"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await asyncio.gather(model(b), rules(b), page(b), *(play(b, k) for k in ("goldfish", "tiny", "small", "big")))
    assert not errors, errors
    print("ok")

asyncio.run(main())
