#!/usr/bin/env python3
"""Test de fumée : ouvre chaque page (accueil, séances, applications) dans Chromium, vérifie l'absence d'erreur JavaScript,
l'existence des fichiers liés (liens relatifs) et l'absence de dépendance externe (CDN)."""
import sys, re, pathlib, itertools
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from browser_check import check, ROOT
WEB = pathlib.Path(ROOT).resolve()
pages = ['index.html'] + sorted(f'seances/{p.name}' for p in (WEB / 'seances').glob('s*.html')) + sorted(f'apps/{p.name}' for p in (WEB / 'apps').glob('*.html'))
bad = 0
for pg in pages:
    r = check(pg, [], wait=700)
    if r['errors']: bad += 1; print('ERREUR', pg, r['errors'][:2])
# liens relatifs et dépendances externes
for f in [WEB / p for p in pages]:
    txt = f.read_text(encoding='utf-8')
    for m in re.finditer(r'(?:href|src)="([^"#?]+)', txt):
        u = m.group(1)
        if u.startswith(('http', 'mailto')): 
            if not any(k in u for k in ('youtube.com', 'cea.fr', 'u-paris.fr', 'futura-sciences', 'euro-fusion', 'iter.org')): bad += 1; print('DÉPENDANCE EXTERNE', f.name, u)
            continue
        if not (f.parent / u).resolve().exists(): bad += 1; print('LIEN CASSÉ', f.name, u)
for f in (WEB / 'js').rglob('*.js'):
    t = f.read_text(encoding='utf-8')
    if re.search(r'(?:import|fetch)\s*\(?\s*[\'"]https?://', t) or re.search(r'<script[^>]+src="https?://', t): bad += 1; print('IMPORT EXTERNE', f)
print(f'{len(pages)} pages vérifiées ; {"OK" if not bad else str(bad) + " problème(s)"}')
sys.exit(1 if bad else 0)
