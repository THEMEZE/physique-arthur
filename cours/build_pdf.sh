```bash
#!/usr/bin/env bash

# Génère les PDF du cours :
# - Séances (élève et enseignant)
# - Livret complet
# - Livret enseignant
# Copie les résultats dans web/pdf/.
#
# Usage : ./cours/build_pdf.sh [tout|seances|livrets]
# Par défaut : tout

set -Eeuo pipefail

cd "$(dirname "$0")/.."

etape="${1:-tout}"

mkdir -p cours/build web/pdf

# --------------------------------------------------
# Détection du nombre de processeurs
# --------------------------------------------------

get_cpu_count() {
    if command -v nproc >/dev/null 2>&1; then
        nproc
    elif command -v sysctl >/dev/null 2>&1; then
        sysctl -n hw.logicalcpu
    else
        echo 1
    fi
}

NCPU=$(get_cpu_count)
echo "Compilation avec $NCPU processus."

# --------------------------------------------------
# Compilation LaTeX
# --------------------------------------------------

compile() {
    local fichier="$1"
    local base
    base=$(basename "$fichier" .tex)
    local log="cours/build/${base}.log"

    if ! latexmk -xelatex \
        -interaction=nonstopmode \
        -halt-on-error \
        -outdir=cours/build \
        "$fichier" > /dev/null 2>&1; then

        echo ""
        echo "ERREUR LaTeX : $fichier"
        echo "Consulter : $log"
        tail -n 35 "$log" 2>/dev/null || true
        return 1
    fi

    if [[ ! -f "cours/build/${base}.pdf" ]]; then
        echo "ERREUR : PDF absent pour $fichier"
        return 1
    fi
}

export -f compile

# --------------------------------------------------
# Génération des séances
# --------------------------------------------------

if [[ "$etape" == "tout" || "$etape" == "seances" ]]; then

    echo "Génération des séances..."
    python3 tools/build.py

    echo "Compilation des séances..."

    find cours -maxdepth 1 -name 'seance_s*.tex' -print0 |
        xargs -0 -P "$NCPU" -I{} bash -c 'compile "$@"' _ {}

    echo "Copie des séances..."

    for f in cours/seance_s*.tex; do
        [[ -f "$f" ]] || continue

        b=$(basename "$f" .tex)

        case "$b" in
            *_prof)
                cp "cours/build/$b.pdf" \
                   "web/pdf/${b/seance_/enseignant_}.pdf"
                ;;
            *)
                cp "cours/build/$b.pdf" "web/pdf/$b.pdf"
                ;;
        esac
    done
fi

# --------------------------------------------------
# Génération des livrets
# --------------------------------------------------

if [[ "$etape" == "tout" || "$etape" == "livrets" ]]; then

    echo "Compilation des livrets..."

    compile cours/main.tex &
    pid_eleve=$!

    compile cours/main_prof.tex &
    pid_prof=$!

    erreur=0

    wait "$pid_eleve" || erreur=1
    wait "$pid_prof" || erreur=1

    if [[ "$erreur" -ne 0 ]]; then
        echo "ERREUR : compilation des livrets interrompue."
        exit 1
    fi

    cp cours/build/main.pdf web/pdf/livret_complet.pdf
    cp cours/build/main_prof.pdf web/pdf/livret_enseignant.pdf

    if [[ -f pdf/livret_eleve.pdf ]]; then
        cp pdf/livret_eleve.pdf web/pdf/annexe_livret_de_base.pdf
    fi
fi

# --------------------------------------------------
# Résultat
# --------------------------------------------------

echo ""
echo "Génération terminée."
echo "PDF dans web/pdf/ : $(find web/pdf -maxdepth 1 -name '*.pdf' | wc -l | tr -d ' ') fichiers"
```
