#!/usr/bin/env python3
"""Génère à partir de pedagogie/*.yaml :
   - web/index.html (accueil) et web/seances/sNN.html
   - web/data/programme.json (utilisé par les pages)
   - cours/sections/sNN.tex (une section LaTeX par séance) + cours/main*.tex
Usage : python3 tools/build.py [--pdf]"""
import json, re, sys, html, pathlib, yaml
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from yamlsafe import load_file
ROOT = pathlib.Path(__file__).resolve().parent.parent
PED, WEB, COURS = ROOT / 'pedagogie', ROOT / 'web', ROOT / 'cours'
LABELS = {'question': 'La question', 'experience': 'L’expérience', 'classique': 'Ce que prédit la physique classique',
          'observation': 'Ce qu’on observe', 'probleme': 'Pourquoi c’est un problème', 'idee': 'La nouvelle idée',
          'app': 'À toi de jouer', 'comparaison': 'Classique et quantique', 'attention': 'Attention aux raccourcis',
          'histoire': 'Un peu d’histoire', 'texte': ''}
NIVEAUX = {'decouverte': 'Découverte', 'comprehension': 'Compréhension', 'approfondissement': 'Approfondissement'}
TYPES = {'qcm': 'QCM', 'prediction': 'Prédiction', 'ouverte': 'Question ouverte', 'piege': 'Question piège'}

def _s(x):
    # un item de liste « a : b » est lu par YAML comme un dictionnaire : on le restitue en texte
    return f'{list(x)[0]} : {list(x.values())[0]}' if isinstance(x, dict) and len(x) == 1 else x
def fix_lists(d):
    for k in ('objectifs', 'synthese'):
        if k in d: d[k] = [_s(i) for i in d[k]]
    for st in d.get('etapes', []):
        if 'points' in st: st['points'] = [_s(i) for i in st['points']]
    return d

def load():
    prog = yaml.safe_load((PED / 'programme.yaml').read_text(encoding='utf-8'))
    videos = yaml.safe_load((PED / 'videos.yaml').read_text(encoding='utf-8')) if (PED / 'videos.yaml').exists() else {}
    S = {}
    for p in sorted((PED / 'seances').glob('s*.yaml')):
        d = load_file(p); S[d['id']] = fix_lists(d)
    order_all = [x for part in prog['parties'] for x in part['seances'] if x in S]
    for i, sid in enumerate(order_all, 1): S[sid]['numero'] = i          # le numéro affiché suit l'ordre du programme
    # renvois « séance N » : N désigne l'identifiant sNN ; on affiche son numéro courant (ordre réel du programme)
    numof = {sid: S[sid]['numero'] for sid in order_all}
    def _ref(m):
        nums = re.sub(r'\d+', lambda q: str(numof.get('s%02d' % int(q.group(0)), q.group(0))), m.group(2))
        return m.group(1) + ' ' + nums
    def _walk(x):
        if isinstance(x, str): return re.sub(r'\b([Ss]éances?)\s+(\d+(?:\s*(?:,|et|à|–)\s*\d+)*)', _ref, x)
        if isinstance(x, list): return [_walk(i) for i in x]
        if isinstance(x, dict): return {k: (v if k in ('id', 'numero') else _walk(v)) for k, v in x.items()}
        return x
    for sid in order_all: S[sid] = _walk(S[sid])
    # tolérance : on ignore les séances annoncées mais pas encore écrites
    for part in prog['parties']: part['seances'] = [x for x in part['seances'] if x in S]
    prog['parties'] = [part for part in prog['parties'] if part['seances']]
    for lab in prog['laboratoire']: lab['seances'] = [x for x in lab['seances'] if x in S]
    return prog, videos, S

# ---------- texte → HTML / LaTeX ----------
MATH = re.compile(r'(\$\$.+?\$\$|\$.+?\$)', re.S)
def split_math(s): return MATH.split(s)
def _protect_math(s):
    """Remplace les formules par des jetons pour que gras/italique puissent les entourer."""
    store = []
    def rep(m): store.append(m.group(0)); return f'\x00{len(store) - 1}\x00'
    return MATH.sub(rep, s), store
def _restore(t, store, esc):
    return re.sub(r'\x00(\d+)\x00', lambda m: esc(store[int(m.group(1))]), t)
def inline_html(s):
    t, store = _protect_math(s)
    t = html.escape(t, quote=False)
    t = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', t); t = re.sub(r'(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])', r'<em>\1</em>', t)
    t = re.sub(r'`(.+?)`', r'<code>\1</code>', t)
    return _restore(t, store, lambda m: html.escape(m, quote=False))
def paras_html(s):
    s = (s or '').strip(); blocks = [b.strip() for b in re.split(r'\n\s*\n', s) if b.strip()]
    def one(b):
        ls = b.split('\n')
        if all(l.lstrip().startswith('- ') for l in ls): return '<ul>' + ''.join(f'<li>{inline_html(l.lstrip()[2:])}</li>' for l in ls) + '</ul>'
        return f'<p>{inline_html(b)}</p>'
    return ''.join(one(b) for b in blocks)
TEXMAP = {'&': r'\&', '%': r'\%', '#': r'\#', '_': r'\_', '$': r'\$', '{': r'\{', '}': r'\}', '~': r'\textasciitilde{}', '^': r'\textasciicircum{}', '\\': r'\textbackslash{}'}
TEXMAP.update({'ᵉ': r'\textsuperscript{e}', '✓': r'$\checkmark$', '≈': r'$\approx$', '″': r'$^{\prime\prime}$', 'ψ': r'$\psi$', '≤': r'$\leq$', '≥': r'$\geq$', '↔': r'$\leftrightarrow$', '→': r'$\to$', '₄': r'\textsubscript{4}', '₂': r'\textsubscript{2}', '⁻': r'$^{-}$', '¹': r'\textsuperscript{1}', '²': r'\textsuperscript{2}', '³': r'\textsuperscript{3}', 'ħ': r'$\hbar$'})

_G = {'α': 'alpha', 'β': 'beta', 'γ': 'gamma', 'δ': 'delta', 'ε': 'varepsilon', 'ζ': 'zeta', 'η': 'eta', 'θ': 'theta', 'ι': 'iota', 'κ': 'kappa', 'λ': 'lambda', 'μ': 'mu', 'ν': 'nu', 'ξ': 'xi', 'π': 'pi', 'ρ': 'rho', 'σ': 'sigma', 'τ': 'tau', 'φ': 'varphi', 'χ': 'chi', 'ω': 'omega', 'Δ': 'Delta', 'Σ': 'Sigma', 'Ω': 'Omega', 'Φ': 'Phi', 'Λ': 'Lambda', 'Γ': 'Gamma', 'Π': 'Pi', 'Θ': 'Theta', 'Ψ': 'Psi'}
TEXMAP.update({k: '$\\' + v + '$' for k, v in _G.items()})
TEXMAP.update({'⁺': '$^{+}$', '⁰': '\\textsuperscript{0}', '⁴': '\\textsuperscript{4}', '⁵': '\\textsuperscript{5}', '⁶': '\\textsuperscript{6}', '⁷': '\\textsuperscript{7}', '⁸': '\\textsuperscript{8}', '⁹': '\\textsuperscript{9}', 'ₑ': '\\textsubscript{e}', '₀': '\\textsubscript{0}', '₁': '\\textsubscript{1}', '₃': '\\textsubscript{3}', '⟹': '$\\Longrightarrow$', '⇒': '$\\Rightarrow$', '∼': '$\\sim$', '≠': '$\\neq$', '≪': '$\\ll$', '∞': '$\\infty$', '∝': '$\\propto$', '±': '$\\pm$', '×': '$\\times$', '−': '$-$', '·': '$\\cdot$', '…': '\\ldots{}'})
def tex_esc(t): return ''.join(TEXMAP.get(c, c) for c in t)
def inline_tex(s):
    t, store = _protect_math(s)
    t = tex_esc(t)
    t = re.sub(r'\*\*(.+?)\*\*', r'\\textbf{\1}', t); t = re.sub(r'(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])', r'\\emph{\1}', t)
    t = re.sub(r'`(.+?)`', r'\\texttt{\1}', t)
    return _restore(t, store, lambda m: m)
def paras_tex(s):
    s = (s or '').strip()
    def one(b):
        ls = b.strip().split('\n')
        if all(l.lstrip().startswith('- ') for l in ls): return '\\begin{itemize}\n' + '\n'.join('\\item ' + inline_tex(l.lstrip()[2:]) for l in ls) + '\n\\end{itemize}'
        return inline_tex(b.strip())
    return '\n\n'.join(one(b) for b in re.split(r'\n\s*\n', s) if b.strip())

def app_url(a, rel='../'):
    return f"{rel}apps/{a['id']}.html" + (('#' + a['hash']) if a.get('hash') else '')

# ---------- HTML d'une séance ----------
def render_step(st, S, vid, rel='../'):
    if not any(st.get(k) for k in ('texte', 'points', 'tableau', 'math', 'app', 'animation')) and not (st.get('figure') or {}).get('png'): return ''   # figure TikZ seule : réservée au PDF
    k = st.get('type', 'texte'); lab = st.get('label') or LABELS.get(k, '')
    h = [f'<section class="step {k}"><div class="label">{html.escape(lab)}</div>']
    if st.get('titre'): h.append(f'<h2>{inline_html(st["titre"])}</h2>')
    h.append('<div class="body">')
    if st.get('texte'): h.append(paras_html(st['texte']))
    if st.get('points'): h.append('<ul>' + ''.join(f'<li>{inline_html(p)}</li>' for p in st['points']) + '</ul>')
    if st.get('tableau'):
        t = st['tableau']; h.append('<table class="table-cmp"><thead><tr>' + ''.join(f'<th>{inline_html(x)}</th>' for x in t['entetes']) + '</tr></thead><tbody>' + ''.join('<tr>' + ''.join(f'<td>{inline_html(c)}</td>' for c in row) + '</tr>' for row in t['lignes']) + '</tbody></table>')
    if st.get('figure') and st['figure'].get('png'):
        f = st['figure']; h.append(f'<figure style="margin:1rem 0"><img src="{rel}img/{f["png"]}" alt="{html.escape(f.get("legende", ""))}" style="max-width:100%;border:1px solid var(--rule);background:#fff"><figcaption class="small muted">{inline_html(f.get("legende", ""))}</figcaption></figure>')
    h.append('</div>')
    if st.get('animation'):
        an = st['animation']; h.append(f'<figure style="margin:1rem 0"><img src="{rel}img/anim/{an["dossier"]}.gif" alt="{html.escape(an.get("legende", ""))}" style="max-width:100%;border:1px solid var(--rule);background:#fff"><figcaption class="small muted">Animation — {inline_html(an.get("legende", ""))} <i>(dans le PDF : lecture avec Acrobat Reader ou Okular)</i></figcaption></figure>')
    for m in st.get('math', []): h.append(render_math(m))
    if st.get('app'):
        a = st['app']; url = app_url(a, rel)
        if a.get('consigne'): h.append(f'<div class="consigne"><b>Consigne.</b> {inline_html(a["consigne"])}</div>')
        h.append(f'<div class="appframe"><iframe loading="lazy" src="{url}{"&" if "#" in url else "?"}embed=1" title="{html.escape(a.get("titre", a["id"]))}" allowfullscreen></iframe>' if False else f'<div class="appframe"><iframe loading="lazy" src="{url.split("#")[0]}?embed=1{("#" + url.split("#")[1]) if "#" in url else ""}" title="{html.escape(a.get("titre", a["id"]))}"></iframe>')
        h.append(f'<div class="bar"><span>{html.escape(a.get("titre", ""))}</span><a href="{url}" target="_blank" rel="noopener">Ouvrir en plein écran ↗</a></div></div>')
    for q in st.get('qcm_inline', []): pass
    h.append('</section>'); return ''.join(h)
def render_math(m):
    n = m.get('niveau', 3)
    return (f'<aside class="math" data-niveau="{n}"><div class="mh"><span class="lvl">Niveau {n}</span><span>{inline_html(m.get("titre", "Pour les mathématiques"))}</span></div>'
            f'{paras_html(m.get("texte", ""))}</aside>')

PAGE = '''<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title} — Voyage au cœur de la physique moderne</title>
<link rel="stylesheet" href="{rel}css/arthur.css"><link rel="stylesheet" href="{rel}vendor/katex/katex.min.css">
<script defer src="{rel}vendor/katex/katex.min.js"></script><script defer src="{rel}vendor/katex/auto-render.min.js"></script>
</head><body>
<header class="topbar"><a class="brand" href="{rel}index.html">Voyage au cœur de la <b>physique moderne</b></a><nav>{nav}</nav></header>
{body}
<script type="module" src="{rel}js/seance.js"></script>
</body></html>'''

def render_seance(sid, d, prog, videos, S):
    order = [s for p in prog['parties'] for s in p['seances']]; i = order.index(sid)
    part = next(p for p in prog['parties'] if sid in p['seances'])
    prev, nxt = (order[i - 1] if i > 0 else None), (order[i + 1] if i + 1 < len(order) else None)
    head = (f'<div class="seance-head"><div class="eyebrow">Partie {part["numero"]} · {html.escape(part["titre"])} · Séance {d["numero"]}</div><h1>{inline_html(d["titre"])}</h1>'
            f'<p class="question">{inline_html(d["question"])}</p><div class="meta"><span>⏱ environ {d.get("duree", 60)} min</span>'
            + (f'<span>Prérequis : {inline_html(d["prerequis"])}</span>' if d.get('prerequis') else '') + f'<span><a href="{ "../pdf/seance_" + sid + ".pdf" }">Cours en PDF ↓</a></span></div></div>')
    tool = ('<div class="toolbar"><span>Niveau mathématique :</span><div class="seg" id="mathseg"><button data-n="1">1 · Intuition</button><button data-n="2">2 · Quantifier</button><button data-n="3">3 · Formalisme</button><button data-n="4">4 · Approfondir</button></div></div>')
    steps = ''.join(render_step(s, S, videos) for s in d['etapes'])
    obj = ''
    if d.get('objectifs'): obj = '<section class="step texte"><div class="label">Ce que tu sauras à la fin</div><div class="body"><ul>' + ''.join(f'<li>{inline_html(o)}</li>' for o in d['objectifs']) + '</ul></div></section>'
    atel = ''
    if d.get('atelier'):
        at = d['atelier']; fp = ROOT / 'python' / 'ateliers' / f'{at["fichier"]}.py'; code = fp.read_text(encoding='utf-8') if fp.exists() else ''
        atel = f'<section class="step texte"><div class="label">Atelier Python</div><div class="body"><p>{inline_html(at.get("consigne", ""))}</p><pre style="background:var(--card);border:1px solid var(--rule);padding:.8rem;overflow:auto;font-size:.82rem">{html.escape(code)}</pre><p class="small"><a href="../ateliers/{at["fichier"]}.py" download>Télécharger {at["fichier"]}.py</a> — à lancer avec <code>python3</code> (NumPy/Matplotlib).</p></div></section>'
    qcm = ''
    if d.get('qcm'):
        qcm = (f'<section class="step qcm-sec" data-seance="{sid}"><div class="label">Pour vérifier ta compréhension</div>'
               '<div class="seg" id="lvlseg" style="margin-bottom:.7rem"><button data-l="">Tous niveaux</button>' + ''.join(f'<button data-l="{k}">{v}</button>' for k, v in NIVEAUX.items()) + '</div>'
               '<div id="qcm-root"></div><div class="small muted" id="qcm-score"></div></section>')
    mais = ''
    if d.get('maison'): mais = '<section class="step texte"><div class="label">À faire à la maison</div><div class="body">' + ''.join(f'<div class="maison" style="margin-bottom:.7rem"><strong>{inline_html(m["titre"])}</strong>{paras_html(m["texte"])}</div>' for m in d['maison']) + '</div></section>'
    syn = ''
    if d.get('synthese'): syn = '<div class="synthese"><h2>Synthèse</h2><ul>' + ''.join(f'<li>{inline_html(x)}</li>' for x in d['synthese']) + '</ul></div>'
    vids = ''
    vs = [videos['items'][v] | {'id': v} for v in d.get('videos', []) if v in videos.get('items', {})]
    if vs:
        vids = '<section class="step texte videos"><div class="label">Pour aller plus loin (facultatif)</div>' + ''.join(render_video(v) for v in vs) + '<p class="small muted">Les vidéos sont facultatives et complètent les animations : regarde-les après avoir manipulé l’application.</p></section>'
    ens = ''
    if d.get('notes_enseignant'): ens = '<details class="aside"><summary><b>Notes pour l’enseignant</b></summary>' + paras_html(d['notes_enseignant']) + '</details>'
    nav = ('<div class="navseance">' + (f'<a href="{prev}.html">← {html.escape(S[prev]["titre"])}</a>' if prev else '<span></span>') + (f'<a href="{nxt}.html">{html.escape(S[nxt]["titre"])} →</a>' if nxt else '<span></span>') + '</div>')
    body = head + tool + '<article class="seance">' + obj + steps + atel + qcm + mais + syn + vids + ens + nav + '</article>'
    body += f'<script id="qcm-data" type="application/json">{json.dumps(d.get("qcm", []), ensure_ascii=False)}</script>'
    topnav = '<a href="../index.html#parcours">Parcours</a><a href="../index.html#laboratoire">Laboratoire</a>'
    return PAGE.format(title=html.escape(d['titre']), rel='../', nav=topnav, body=body)
def render_video(v):
    st = v.get('statut', 'lien_verifie')
    url = v.get('url') or ('https://www.youtube.com/results?search_query=' + re.sub(r'\s+', '+', v.get('recherche', v['titre'])))
    note = '' if st == 'lien_verifie' else '<p class="small" style="color:var(--bad)">Lien de recherche : le titre a été relevé sur la chaîne, mais l’adresse directe de la vidéo n’a pas pu être vérifiée.</p>'
    if v.get('titre_a_confirmer'): note += '<p class="small" style="color:var(--bad)">Titre exact à confirmer à l’ouverture de la vidéo.</p>'
    return (f'<div class="v"><div class="ch">{html.escape(v["chaine"])}</div><div><h4><a href="{url}" target="_blank" rel="noopener">{inline_html(v["titre"])}</a></h4>'
            f'<p><b>Quand la regarder :</b> {inline_html(v.get("moment", ""))}</p><p>{inline_html(v.get("pourquoi", ""))}</p>{note}</div></div>')

# ---------- accueil ----------
def render_home(prog, S):
    parts = ''
    for p in prog['parties']:
        cards = ''.join(f'<a class="card" href="seances/{s}.html" data-sid="{s}"><span class="done">✓ terminé</span><span class="n">{S[s]["numero"]:02d}</span><h3>{inline_html(S[s]["titre"])}</h3><p>{inline_html(S[s]["question"])}</p>'
                        f'<div class="tags"><span>{S[s].get("duree", 60)} min</span>' + ''.join(f'<span>{html.escape(next((l["titre"] for l in prog["laboratoire"] if l["id"] == a), a))}</span>' for a in S[s].get('apps', [])) + '</div></a>' for s in p['seances'])
        parts += f'<section class="part" id="{p["id"]}"><header><span class="num">{p["numero"]}</span><h2>{html.escape(p["titre"])}</h2><p>{html.escape(p["resume"])}</p></header><div class="grid">{cards}</div></section>'
    lab = ''.join(f'<a class="card" href="apps/{l["id"]}.html"><h3>{html.escape(l["titre"])}</h3><p>{html.escape(l["resume"])}</p><div class="tags">' + ''.join(f'<span>séance {S[s]["numero"]}</span>' for s in l['seances']) + '</div></a>' for l in prog['laboratoire'])
    n = len(S)
    body = (f'<header class="topbar"><a class="brand" href="index.html">Voyage au cœur de la <b>physique moderne</b></a><nav><a href="#parcours">Parcours</a><a href="#laboratoire">Laboratoire</a><a href="pdf/livret_complet.pdf">Livret PDF</a></nav></header>'
            f'<section class="hero"><div class="eyebrow">{html.escape(prog["dedicace"])}</div><h1>{html.escape(prog["titre"]).replace("physique moderne", "<em>physique moderne</em>")}</h1>'
            f'<p class="lede">Tu connais déjà les ondes, les atomes, l’expérience de Young et l’intrication. Ici, on remonte à la source : <strong>une expérience, ce que prédisait la physique classique, ce qu’on a réellement observé</strong>, puis l’idée nouvelle qu’il a fallu inventer. Tu manipules, tu prédis, tu te trompes parfois, et tu comprends pourquoi.</p>'
            f'<div class="meta"><div><b>{n}</b>séances</div><div><b>{len(prog["laboratoire"])}</b>laboratoires interactifs</div><div><b>4</b>niveaux de mathématiques, à ton rythme</div></div></section>'
            f'<div id="parcours">{parts}</div><section class="part lab" id="laboratoire" style="max-width:none;padding-left:0;padding-right:0"><div style="max-width:1100px;margin:0 auto;padding:2rem clamp(1.2rem,6vw,5rem)"><header style="display:flex;gap:1.2rem;align-items:baseline;border-bottom:1px solid var(--ink);padding-bottom:.6rem;margin-bottom:1.2rem"><span class="num" style="font-size:2.6rem;color:var(--goldl)">✦</span><h2 style="margin:0;font-size:1.65rem">Laboratoire</h2><p style="margin:0 0 0 auto;font-size:.9rem;color:var(--ink2)">Chaque application s’ouvre seule, sans connexion.</p></header><div class="grid">{lab}</div></div></section>'
            f'<footer><p>Annexe : <a href="pdf/annexe_livret_de_base.pdf">livret de base (12 séances)</a> pour revoir les notions déjà vues. Les simulations sont étiquetées : <em>simulation statistique</em> (tirages aléatoires conformes à la théorie), <em>animation illustrative</em> ou <em>représentation conceptuelle</em>.</p></footer>')
    page = PAGE.replace('<script type="module" src="{rel}js/seance.js"></script>', '<script type="module" src="js/home.js"></script>').format(title='Accueil', rel='', nav='', body=body)
    return re.sub(r'<header class="topbar">.*?</header>\n', '', page, count=1, flags=re.S)   # le gabarit ajoute déjà un en-tête

# ---------- LaTeX ----------
def render_tex(sid, d, videos, avec_corriges=False):
    T = [f'\\seance{{{d["numero"]}}}{{{inline_tex(d["titre"])}}}{{{inline_tex(d["question"])}}}']
    if d.get('objectifs'): T.append('\\begin{objectifs}\n' + '\n'.join(f'\\item {inline_tex(o)}' for o in d['objectifs']) + '\n\\end{objectifs}')
    for st in d['etapes']:
        k = st.get('type', 'texte'); lab = st.get('label') or LABELS.get(k, '')
        if lab or st.get('titre'): T.append((f'\\etape{{{inline_tex(lab)}}}{{{k}}}' if lab else '') + (f'\n\\textbf{{{inline_tex(st["titre"])}}}\\par' if st.get('titre') else ''))
        if st.get('texte'): T.append(paras_tex(st['texte']))
        if st.get('points'): T.append('\\begin{itemize}\n' + '\n'.join(f'\\item {inline_tex(p)}' for p in st['points']) + '\n\\end{itemize}')
        if st.get('tableau'):
            t = st['tableau']; n = len(t['entetes'])
            T.append('\\begin{center}\\small\\renewcommand{\\arraystretch}{1.35}\\begin{tabularx}{\\textwidth}{' + 'X' * n + '}\\toprule\n' + ' & '.join(f'\\textbf{{{inline_tex(x)}}}' for x in t['entetes']) + '\\\\\\midrule\n' + '\\\\\n'.join(' & '.join(inline_tex(c) for c in row) for row in t['lignes']) + '\\\\\\bottomrule\\end{tabularx}\\end{center}')
        f = st.get('figure')
        if f:
            if f.get('tex'): T.append('\\begin{center}\\input{' + f['tex'] + '}\\end{center}')
            elif f.get('png'): T.append('\\begin{center}\\includegraphics[width=' + f.get('largeur', '0.85') + '\\textwidth]{python/exports/' + f['png'] + '}\\end{center}')
            if f.get('legende'): T.append('\\begin{center}\\small\\emph{' + inline_tex(f['legende']) + '}\\end{center}')
        an = st.get('animation')
        if an: T.append('\\begin{center}\\animategraphics[loop,autoplay,controls,poster=last,width=' + an.get('largeur', '0.95') + '\\textwidth]{' + str(an.get('fps', 8)) + '}{python/exports/' + an['dossier'] + '/frame_}{0}{' + str(an['n'] - 1) + '}\\\\[1mm]{\\footnotesize\\color{grey}Animation (Acrobat Reader ou Okular) : ' + inline_tex(an.get('legende', '')) + '}\\end{center}')
        for m in st.get('math', []): T.append(f'\\begin{{maths}}{{{m.get("niveau", 3)}}}{{{inline_tex(m.get("titre", "Pour les mathématiques"))}}}\n{paras_tex(m.get("texte", ""))}\n\\end{{maths}}')
        if st.get('app'):
            a = st['app']; url = f"apps/{a['id']}.html" + (('#' + a['hash']) if a.get('hash') else '')
            T.append(f'\\begin{{labo}}{{{inline_tex(a.get("titre", a["id"]))}}}{{{tex_esc(url)}}}\n' + inline_tex(a.get('consigne', '')) + '\n\\end{labo}')
    if d.get('qcm'):
        T.append('\\etape{Pour vérifier ta compréhension}{texte}')
        for i, q in enumerate(d['qcm'], 1):
            T.append(f'\\begin{{qpdf}}{{{i}}}{{{NIVEAUX[q["niveau"]]}}}{{{TYPES.get(q.get("type", "qcm"))}}}\n{inline_tex(q["enonce"])}\n' + ('\\begin{enumerate}[label=\\Alph*.,nosep,leftmargin=*]\n' + '\n'.join(f'\\item {inline_tex(c)}' for c in q.get('choix', [])) + '\n\\end{enumerate}' if q.get('choix') else '\\vspace{2.2em}') + '\n\\end{qpdf}')
            if avec_corriges:
                if q.get('choix'): T.append('\\corrige{Réponse ' + 'ABCDEF'[q['bonne']] + ' — ' + inline_tex(q['explications'][q['bonne']]) + '}')
                elif q.get('corrige'): T.append('\\corrige{' + inline_tex(q['corrige']) + '}')
    if d.get('atelier'):
        at = d['atelier']; T.append('\\etape{Atelier Python}{texte}\n' + inline_tex(at.get('consigne', '')) + '\n\\lstinputlisting{python/ateliers/' + at['fichier'] + '.py}')
    if d.get('maison'):
        T.append('\\etape{À faire à la maison}{texte}')
        for m in d['maison']: T.append(f'\\textbf{{{inline_tex(m["titre"])}}}\\par\n{paras_tex(m["texte"])}')
    if d.get('synthese'): T.append('\\begin{synthese}\n' + '\n'.join(f'\\item {inline_tex(x)}' for x in d['synthese']) + '\n\\end{synthese}')
    vs = [videos['items'][v] for v in d.get('videos', []) if v in videos.get('items', {})]
    if vs:
        T.append('\\etape{Pour aller plus loin (facultatif)}{texte}\n\\begin{itemize}\n' + '\n'.join(f'\\item \\textbf{{{inline_tex(v["titre"])}}} — {inline_tex(v["chaine"])}. ' + (f'\\url{{{v["url"]}}}' if v.get('url') else '\\emph{à rechercher sur la chaîne}') for v in vs) + '\n\\end{itemize}')
    if avec_corriges and d.get('notes_enseignant'): T.append('\\begin{notprof}\n' + paras_tex(d['notes_enseignant']) + '\n\\end{notprof}')
    return '\n\n'.join(T) + '\n'

def main():
    prog, videos, S = load()
    (WEB / 'seances').mkdir(exist_ok=True); (WEB / 'data').mkdir(exist_ok=True); (COURS / 'sections').mkdir(parents=True, exist_ok=True)
    for sid, d in S.items():
        (WEB / 'seances' / f'{sid}.html').write_text(render_seance(sid, d, prog, videos, S), encoding='utf-8')
        (COURS / 'sections' / f'{sid}.tex').write_text(render_tex(sid, d, videos), encoding='utf-8')
        (COURS / 'sections' / f'{sid}_prof.tex').write_text(render_tex(sid, d, videos, True), encoding='utf-8')
    (WEB / 'index.html').write_text(render_home(prog, S), encoding='utf-8')
    (WEB / 'data' / 'programme.json').write_text(json.dumps({'parties': prog['parties'], 'seances': {k: {'titre': v['titre'], 'numero': v['numero'], 'nqcm': len(v.get('qcm', []))} for k, v in S.items()}}, ensure_ascii=False, indent=1), encoding='utf-8')
    order = [s for p in prog['parties'] for s in p['seances'] if s in S]
    for name, suff, title in [('main', '', 'Livret de l’élève'), ('main_prof', '_prof', 'Guide de l’enseignant')]:
        tex = ('\\documentclass[11pt,a4paper]{article}\n\\input{cours/preambule}\n\\begin{document}\n\\input{cours/titre}\n\\tableofcontents\n' + ''.join(f'\\input{{cours/sections/{s}{suff}}}\n' for s in order) + '\\end{document}\n')
        (COURS / f'{name}.tex').write_text(tex, encoding='utf-8')
    for s in order:
        for suff in ('', '_prof'):
            (COURS / f'seance_{s}{suff}.tex').write_text(f'\\documentclass[11pt,a4paper]{{article}}\n\\input{{cours/preambule}}\n\\begin{{document}}\n\\input{{cours/sections/{s}{suff}}}\n\\end{{document}}\n', encoding='utf-8')
    import shutil
    (WEB / 'ateliers').mkdir(exist_ok=True); (WEB / 'img' / 'anim').mkdir(parents=True, exist_ok=True)
    for f in (ROOT / 'python' / 'ateliers').glob('atelier_*.py'): shutil.copy(f, WEB / 'ateliers' / f.name)
    for f in (ROOT / 'python' / 'exports').glob('*.gif'): shutil.copy(f, WEB / 'img' / 'anim' / f.name)
    for f in (ROOT / 'python' / 'exports').glob('*.png'): shutil.copy(f, WEB / 'img' / f.name)
    print(f'{len(S)} séances générées')
if __name__ == '__main__': main()
