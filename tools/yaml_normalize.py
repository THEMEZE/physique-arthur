#!/usr/bin/env python3
"""Met les listes « choix » et « explications » des QCM sous forme de listes en bloc, entre apostrophes :
évite que « : » ou une virgule dans une phrase soient lus comme de la syntaxe YAML. Idempotent."""
import re, sys, glob, pathlib
def q(s):
    s = s.strip()
    if len(s) >= 2 and s[0] == s[-1] == "'": return s
    if len(s) >= 2 and s[0] == s[-1] == '"': s = s[1:-1]
    return "'" + s.replace("'", "''") + "'"
def normalize(text):
    out, lines, i = [], text.split('\n'), 0
    block_indent = None
    while i < len(lines):
        l = lines[i]
        m = re.match(r'^(\s*)choix:\s*\[(.*)\]\s*$', l)
        if m:
            ind = m.group(1); out.append(f'{ind}choix:')
            for it in re.split(r',\s+', m.group(2)): out.append(f'{ind}  - {q(it)}')
            i += 1; continue
        m = re.match(r'^(\s*)explications:\s*$', l)
        if m:
            ind = m.group(1); out.append(l); i += 1
            while i < len(lines) and re.match(rf'^{ind}\s*- ', lines[i]):
                it = re.sub(rf'^{ind}\s*- ', '', lines[i]); out.append(f'{ind}  - {q(it)}'); i += 1
            continue
        m = re.match(r'^(\s*)choix:\s*$', l)
        if m:
            ind = m.group(1); out.append(l); i += 1
            while i < len(lines) and re.match(rf'^{ind}\s*- ', lines[i]):
                it = re.sub(rf'^{ind}\s*- ', '', lines[i]); out.append(f'{ind}  - {q(it)}'); i += 1
            continue
        out.append(l); i += 1
    return '\n'.join(out)
if __name__ == '__main__':
    for f in sys.argv[1:] or glob.glob('pedagogie/seances/*.yaml'):
        p = pathlib.Path(f); p.write_text(normalize(p.read_text(encoding='utf-8')), encoding='utf-8')
