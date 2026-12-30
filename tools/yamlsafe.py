"""Chargement YAML tolérant : les champs d'une seule ligne (titre, question, enonce…) peuvent contenir « : »
sans guillemets, ce qui est naturel en français. Ils sont protégés avant l'analyse."""
import re, yaml
KEYS = r'(?:consigne|titre|question|prerequis|enonce|corrige|label|moment|pourquoi|chaine|consigne_courte|legende)'
PAT = re.compile(rf'^(\s*(?:- )?{KEYS}): (?![\'"|>\[{{])(.+?)\s*$')
LISTKEYS = re.compile(r'^(\s*)(objectifs|synthese|points):\s*$')
def protect(text):
    out, blk = [], None
    for l in text.split('\n'):
        m = LISTKEYS.match(l)
        if m: blk = len(m.group(1)); out.append(l); continue
        if blk is not None:
            mi = re.match(r'^(\s*)- (.*)$', l)
            ind = len(l) - len(l.lstrip())
            if mi and ind >= blk and not mi.group(2).startswith(("'", '"')):
                out.append(f"{mi.group(1)}- '" + mi.group(2).replace("'", "''") + "'"); continue
            if l.strip() and ind <= blk and not mi: blk = None
        m = PAT.match(l)
        out.append(f"{m.group(1)}: '" + m.group(2).replace("'", "''") + "'" if m else l)
    return '\n'.join(out)
def load_file(path):
    return yaml.safe_load(protect(open(path, encoding='utf-8').read()))
