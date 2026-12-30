#!/usr/bin/env python3
"""Vérifie que les ressources générées (HTML, PDF) sont plus récentes que les sources dont elles dérivent."""
import pathlib, sys
R = pathlib.Path(__file__).resolve().parent.parent; bad = 0
newest = lambda paths: max(p.stat().st_mtime for p in paths)
common = [R / 'pedagogie/programme.yaml', R / 'tools/build.py', R / 'cours/preambule.tex']
for y in sorted((R / 'pedagogie/seances').glob('s*.yaml')):
    sid = y.stem; src = newest([y] + common)
    for out in [R / f'web/seances/{sid}.html', R / f'web/pdf/seance_{sid}.pdf', R / f'web/pdf/enseignant_{sid}_prof.pdf']:
        if not out.exists() or out.stat().st_mtime < src - 1: print('PÉRIMÉ :', out.relative_to(R)); bad += 1
srcs = newest(list((R / 'pedagogie/seances').glob('s*.yaml')) + common)
for out in [R / 'web/index.html', R / 'web/pdf/livret_complet.pdf', R / 'web/pdf/livret_enseignant.pdf']:
    if out.stat().st_mtime < srcs - 1: print('PÉRIMÉ :', out.relative_to(R)); bad += 1
print('ressources générées à jour' if not bad else f'{bad} ressource(s) périmée(s)'); sys.exit(1 if bad else 0)
