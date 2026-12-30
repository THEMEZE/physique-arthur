#!/usr/bin/env bash
# Compile : livret élève, livret professeur et un PDF par séance (depuis la racine du projet).
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p build pdf
[ -d python/exports/radioactivite ] || (cd python/animations && python3 run_all.py)
compile() { latexmk -xelatex -interaction=nonstopmode -halt-on-error -outdir=build "$1" >/dev/null; }
compile main.tex;       cp build/main.pdf      pdf/livret_eleve.pdf
compile main_prof.tex;  cp build/main_prof.pdf pdf/livret_professeur.pdf
for i in 01 02 03 04 05 06 07 08 09 10 11 12; do
  f=tex/standalone_seance_$i.tex
  printf '\\documentclass[11pt,a4paper]{article}\n\\input{tex/preambule}\n\\begin{document}\n\\input{tex/seances/seance_%s}\n\\end{document}\n' "$i" > "$f"
  compile "$f"; cp "build/standalone_seance_$i.pdf" "pdf/seance_$i.pdf"
done
echo "PDF dans ./pdf"
