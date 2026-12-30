#!/usr/bin/env python3
"""Exporte des suites d'images (python/exports/<nom>/frame_i.jpg + <nom>.gif) en capturant les VRAIES applications web dans Chromium.
Ces images servent aux animations des PDF (package LaTeX animate) : le PDF montre donc exactement ce que fait le laboratoire.
Usage : python3 tools/export_frames.py [nom ...]"""
import sys, pathlib, io
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'tests'))
from browser_check import serve
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / 'python' / 'exports'
# nom : (url, nb d'images, attente entre images en ms, actions avant la 1re image, action par image)
SPECS = {
  'mermin': ('apps/mermin.html', 26, 120, [], 'button:has-text("+100")'),
  'tunnel': ('apps/schrodinger.html#tab=tunnel', 30, 260, ['button:has-text("Lancer le paquet")'], None),
  'infall': ('apps/trous_noirs.html', 28, 450, [], None),
  'gaz': ('apps/entropie.html', 26, 330, ['button:has-text("Tout à gauche")'], None),
  'maree': ('apps/gr.html#tab=mar', 24, 270, [], None),
  'billes': ('apps/gr.html#tab=gal', 22, 120, [], None),
  'cercle': ('apps/dirac.html', 26, 150, ['text=Balayer automatiquement'], None),
  'faraday': ('apps/maxwell.html#tab=faraday', 24, 250, [], None),
}
def run(names):
    srv = serve(); port = srv.server_address[1]
    with sync_playwright() as p:
        b = p.chromium.launch()
        for nm in names:
            url, n, wait, pre, per = SPECS[nm]; pg = b.new_page(viewport={'width': 1280, 'height': 860}); pg.goto(f'http://127.0.0.1:{port}/{url}'); pg.wait_for_timeout(900)
            for a in pre: pg.click(a); pg.wait_for_timeout(300)
            d = OUT / nm; d.mkdir(parents=True, exist_ok=True)
            for old in d.glob('frame_*'): old.unlink()
            stage = pg.locator('.stage'); frames = []
            for i in range(n):
                if per: pg.click(per)
                pg.wait_for_timeout(wait); im = Image.open(io.BytesIO(stage.screenshot())).convert('RGB')
                if frames: im = im.resize(frames[0].size)
                frames.append(im); im.save(d / f'frame_{i}.jpg', quality=82)
            small = [f.convert('P', palette=Image.ADAPTIVE).resize((f.width * 2 // 3, f.height * 2 // 3)) for f in frames]
            small[0].save(OUT / f'{nm}.gif', save_all=True, append_images=small[1:], duration=int(max(wait, 120)), loop=0, optimize=True)
            print(nm, n, 'images', frames[0].size); pg.close()
        b.close()
    srv.shutdown()
if __name__ == '__main__': run(sys.argv[1:] or list(SPECS))
