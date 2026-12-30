"""Ouvre une application dans Chromium (serveur local), capture la console et une image.
   python tests/browser_check.py apps/young.html [#hash] [attente_ms] [--click selecteur ...]"""
import sys, threading, http.server, socketserver, os, functools, json
from playwright.sync_api import sync_playwright
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'web')
def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    h.log_message = lambda *a, **k: None
    s = socketserver.TCPServer(('127.0.0.1', 0), h); threading.Thread(target=s.serve_forever, daemon=True).start(); return s
def check(page_path, actions=None, wait=1500, shot=None, width=1280, height=860):
    srv = serve(); port = srv.server_address[1]; errs = []
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': width, 'height': height})
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') else None)
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        pg.goto(f'http://127.0.0.1:{port}/{page_path}'); pg.wait_for_timeout(600)
        for a in (actions or []): a(pg)
        pg.wait_for_timeout(wait)
        if shot: pg.screenshot(path=shot, full_page=False)
        out = {'title': pg.title(), 'errors': errs}
        b.close()
    srv.shutdown(); return out
if __name__ == '__main__':
    path = sys.argv[1]; shot = '/tmp/shot.png'
    print(json.dumps(check(path, shot=shot), ensure_ascii=False))
