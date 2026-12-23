"""Browser test for web/.  pip install playwright && playwright install chromium

Checks that the browser runs the same model as train.py, then lets every brain play."""
import asyncio, pathlib
from playwright.async_api import async_playwright

PAGE = (pathlib.Path(__file__).with_name("web") / "index.html").resolve().as_uri()
errors = []

async def open_page(b):
    g = await b.new_page(viewport=dict(width=375, height=780)); g.on("pageerror", lambda e: errors.append(str(e)))
    await g.goto(PAGE); return g

async def play(b, k):                                   # 200 seconds of self-play
    g = await open_page(b); r = await g.evaluate("k => Game.simulate(Brain.models[k], 12000)", k)
    print(k, r); assert r["cols"] > 900, "self-play got stuck"

async def model(b):
    g = await open_page(b); diff = await g.evaluate("""() => Math.max(...Object.values(Brain.models).map(Brain.drift),
        ...LEARNING.map(s => Brain.drift({...Brain.open(s), d: Brain.models.big.d, heads: Brain.models.big.heads, ctx: 48})))""")
    print("largest score difference, browser vs PyTorch:", round(diff, 4))
    assert diff < .05, "browser model no longer matches train.py"

async def page(b):
    g = await open_page(b); text = lambda s: g.locator(s).inner_text()
    await g.locator("#write-next").click(); await g.locator("#options button").first.click(); assert await text("#verdict")
    await g.locator("#step").fill("1"); assert "rounds of practice" in await text("#learn-note")
    for button in await g.locator("#brains button").all(): await button.click(); assert await text("#door-note")
    for w in (320, 375, 768, 1440):
        await g.set_viewport_size(dict(width=w, height=780)); await g.wait_for_timeout(150)
        assert await g.evaluate("document.documentElement.scrollWidth") <= w, f"page is wider than {w}px"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await asyncio.gather(model(b), page(b), *(play(b, k) for k in ("goldfish", "tiny", "small", "big")))
    assert not errors, errors
    print("ok")

asyncio.run(main())
