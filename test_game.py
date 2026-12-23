"""Browser smoke test for play.html.  pip install playwright && playwright install chromium"""
import pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport=dict(width=375, height=780)); errors = []
    g.on("pageerror", lambda e: errors.append(str(e)))
    g.goto(pathlib.Path(__file__).with_name("play.html").resolve().as_uri()); g.wait_for_timeout(1500)
    diff = g.evaluate("__check()"); print("largest logit difference, browser vs PyTorch:", round(diff, 4))
    for k in g.evaluate("Object.keys(DATA.models)"):
        print(k, g.evaluate("k => __sim(k, 12000)", k))      # 200 seconds of self-play
    assert not errors, errors
    assert diff < .05, "browser model no longer matches train.py"
    assert g.evaluate("document.documentElement.scrollWidth") <= 375, "page is wider than a phone"
    print("ok")
