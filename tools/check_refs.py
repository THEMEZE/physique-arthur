#!/usr/bin/env python3
"""Contrôle de cohérence globale : renvois « séance N », prérequis, applications, vidéos, couverture du programme, ressources."""
import re, sys, pathlib, yaml
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from yamlsafe import load_file
ROOT = pathlib.Path(__file__).resolve().parent.parent
prog = yaml.safe_load((ROOT / 'pedagogie/programme.yaml').read_text(encoding='utf-8')); vid = yaml.safe_load((ROOT / 'pedagogie/videos.yaml').read_text(encoding='utf-8'))['items']
files = {p.stem: p for p in (ROOT / 'pedagogie/seances').glob('s*.yaml')}; order = [s for part in prog['parties'] for s in part['seances']]
labs = {l['id'] for l in prog['laboratoire']}; apps = {p.stem for p in (ROOT / 'web/apps').glob('*.html')}; bad = []
def err(m): bad.append(m); print('✗', m)
if len(order) != len(set(order)): err('séance en double dans le programme')
for sid in files:
    if sid not in order: err(f'{sid} : fichier non référencé dans programme.yaml')
for sid in order:
    if sid not in files: err(f'{sid} : listé dans programme.yaml mais fichier absent')
pos = {s: i for i, s in enumerate(order)}
for l in prog['laboratoire']:
    if l['id'] not in apps: err(f'laboratoire {l["id"]} : page web/apps/{l["id"]}.html absente')
    for s in l['seances']:
        if s not in files: err(f'laboratoire {l["id"]} : séance {s} inconnue')
for sid, f in sorted(files.items()):
    txt = f.read_text(encoding='utf-8'); d = load_file(f)
    if d['id'] != sid: err(f'{sid} : champ id = {d["id"]}')
    for m in re.finditer(r'[Ss]éances?\s+(\d+(?:\s*(?:,|et|à|–)\s*\d+)*)', txt):
        for n in re.findall(r'\d+', m.group(1)):
            if f's{int(n):02d}' not in files: err(f'{sid} : renvoi « séance {n} » vers une séance inexistante')
    pre = d.get('prerequis', '') or ''
    for n in re.findall(r'\d+', ' '.join(m.group(1) for m in re.finditer(r'[Ss]éances?\s+(\d+(?:\s*(?:,|et|à|–)\s*\d+)*)', pre))):
        t = f's{int(n):02d}'
        if t in pos and sid in pos and pos[t] > pos[sid]: err(f'{sid} : prérequis {t} placé APRÈS dans le programme')
    for a in d.get('apps', []):
        if a not in labs: err(f'{sid} : app {a} absente de la liste « laboratoire » du programme')
    used = {s['app']['id'] for s in d['etapes'] if s.get('app')}
    for a in used:
        if a not in apps: err(f'{sid} : étape app {a} sans page')
        if a not in d.get('apps', []): err(f'{sid} : app {a} utilisée mais non listée dans « apps »')
    for v in d.get('videos', []):
        if v not in vid: err(f'{sid} : vidéo {v} inconnue')
    for s in d['etapes']:
        an = s.get('animation')
        if an:
            dd = ROOT / 'python/exports' / an['dossier']; ext = {p.suffix for p in dd.glob('frame_*')}
            if not dd.exists() or len(list(dd.glob('frame_*'))) != an['n']: err(f'{sid} : animation {an["dossier"]} : {len(list(dd.glob("frame_*")))} images pour n = {an["n"]}')
        fg = s.get('figure')
        if fg and fg.get('png') and not (ROOT / 'python/exports' / fg['png']).exists(): err(f'{sid} : figure png {fg["png"]} absente')
        if fg and fg.get('tex') and not (ROOT / (fg['tex'] + '.tex')).exists(): err(f'{sid} : figure tex {fg["tex"]} absente')
    at = d.get('atelier')
    if at and not (ROOT / 'python/ateliers' / (at['fichier'] + '.py')).exists(): err(f'{sid} : atelier {at["fichier"]} absent')
print(f'{len(files)} séances, {len(labs)} laboratoires, {len(order)} dans le programme : ' + ('OK' if not bad else f'{len(bad)} anomalie(s)')); sys.exit(1 if bad else 0)
