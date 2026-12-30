#!/usr/bin/env python3
"""Vérifie la cohérence des séances YAML : choix/explications, indices, types, références (apps, vidéos)."""
import yaml, glob, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from yamlsafe import load_file
ROOT = pathlib.Path(__file__).resolve().parent.parent
vid = yaml.safe_load((ROOT / 'pedagogie/videos.yaml').read_text(encoding='utf-8'))['items']
apps = {p.stem for p in (ROOT / 'web/apps').glob('*.html')}
bad = 0
def err(f, msg):
    global bad; bad += 1; print(f'{pathlib.Path(f).name}: {msg}')
for f in sorted(glob.glob(str(ROOT / 'pedagogie/seances/*.yaml'))):
    d = load_file(f)
    for k in ('id', 'numero', 'titre', 'question', 'etapes'):
        if k not in d: err(f, f'champ manquant {k}')
    for i, q in enumerate(d.get('qcm', []), 1):
        ch = q.get('choix')
        if ch is not None:
            if not all(isinstance(c, str) for c in ch): err(f, f'qcm {i}: choix non textuel (un « : » ou une virgule dans une liste ?) {ch}')
            ex = q.get('explications', [])
            if len(ex) != len(ch): err(f, f'qcm {i}: {len(ch)} choix mais {len(ex)} explications')
            if not isinstance(q.get('bonne'), int) or not 0 <= q['bonne'] < len(ch): err(f, f'qcm {i}: indice « bonne » invalide')
            if not all(isinstance(e, str) for e in ex): err(f, f'qcm {i}: explication non textuelle')
        elif 'corrige' not in q: err(f, f'qcm {i}: ni choix ni corrigé')
        if q.get('niveau') not in ('decouverte', 'comprehension', 'approfondissement'): err(f, f'qcm {i}: niveau invalide')
    for st in d['etapes']:
        a = st.get('app')
        if a and a['id'] not in apps: err(f, f'application inconnue {a["id"]}')
    for a in d.get('apps', []):
        if a not in apps: err(f, f'apps: {a} inconnue')
    for v in d.get('videos', []):
        if v not in vid: err(f, f'vidéo inconnue {v}')
print('OK' if not bad else f'{bad} problème(s)')
sys.exit(1 if bad else 0)
