"""Where can a background worker start?  Needs playwright with Chromium.

  uv run --no-project --with playwright==1.58.0 python koder/research/001_train_in_the_browser/workers.py

Opens one tiny page twice: from disk, and from http://127.0.0.1:7813 with the parts of the live site's
Content-Security-Policy that matter. Each time it tries a worker from a file, a worker from a Blob, and
a fetch of a local file.
"""
import asyncio, functools, http.server, pathlib, tempfile, threading
from playwright.async_api import async_playwright

CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net; connect-src 'self'; object-src 'none'"
WORKER = "self.onmessage = e => self.postMessage('file worker says ' + e.data);\n"
PAGE = """<!DOCTYPE html><meta charset="utf-8"><title>workers</title><script>
function attempt(make) { return new Promise(done => { let w; const t = setTimeout(() => done('no answer'), 4000);
  try { w = make(); } catch (e) { clearTimeout(t); return done('threw ' + e.name); }
  w.onmessage = e => { clearTimeout(t); done('ok'); }; w.onerror = () => { clearTimeout(t); done('refused'); }; w.postMessage('hi'); }); }
function inside() { self.onmessage = e => self.postMessage('blob worker says ' + e.data); }
window.run = async () => ({ from: location.protocol, file: await attempt(() => new Worker('w.js')),
  blob: await attempt(() => new Worker(URL.createObjectURL(new Blob(['(' + inside + ')()'], { type: 'text/javascript' })))),
  fetch: await fetch('w.js').then(() => 'ok', () => 'refused') });
</script>"""

class Policy(http.server.SimpleHTTPRequestHandler):
    def end_headers(self): self.send_header("Content-Security-Policy", CSP); super().end_headers()
    def log_message(self, *a): pass

async def main():
    with tempfile.TemporaryDirectory() as d:
        site = pathlib.Path(d); (site / "w.js").write_text(WORKER); (site / "index.html").write_text(PAGE)
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", 7813), functools.partial(Policy, directory=d))
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        async with async_playwright() as p:
            b = await p.chromium.launch()
            for url in ((site / "index.html").as_uri(), "http://127.0.0.1:7813/"):
                g = await b.new_page(); await g.goto(url); print(await g.evaluate("run()")); await g.close()
            await b.close()
        srv.shutdown()

asyncio.run(main())
