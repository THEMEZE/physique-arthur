# Voyage au cœur de la physique moderne — parcours pour Arthur

Un parcours de **trente et une séances** (quantique, relativité et trous noirs, électromagnétisme et entropie, noyaux, particules et masse) construit sur la démarche *expérience → prédiction classique → observation → problème → idée nouvelle*, avec **vingt-quatre laboratoires interactifs**, des animations dans les PDF, des ateliers Python, des QCM à trois niveaux, un cours PDF imprimable par séance et un guide enseignant.

## 1. Lancer le site (sans Internet)

```bash
./lancer.sh              # puis ouvrir http://localhost:8000
# ou, à la main :
cd web && python3 -m http.server 8000
```

Aucune dépendance externe : KaTeX (formules) est fourni dans `web/vendor/`, les simulations sont en JavaScript pur. Seuls les liens vers les vidéos ouvrent des sites externes. Navigateurs récents (Chrome, Firefox, Safari, Edge) ; ordinateur et tablette.

## 2. Parcourir

- **Accueil** (`http://localhost:8000`) : quatre parties, les séances et le laboratoire.
- **Séance** : `http://localhost:8000/seances/s01.html` … `s28.html` (les identifiants ne sont pas contigus : `s20` n’existe pas ; le **numéro affiché** suit l’ordre du programme, pas l’identifiant). Le **niveau mathématique** (1 à 4) se règle en haut de page : les encadrés « formalisme » apparaissent ou disparaissent.
- **Laboratoire** : `http://localhost:8000/apps/<application>.html` — `young`, `corps_noir`, `photoelectrique`, `compton`, `schrodinger`, `hydrogene`, `franck_hertz`, `davisson`, `stern_gerlach`, `mermin`, `bell`, `teleportation`, `relativite`, `gr`, `trous_noirs`, `maxwell`, `entropie`, `feynman`, `radioactivite`, `fission`, `tokamak`, `dirac`, `symetries`, `unification`. Un état de départ se donne par l’adresse, par exemple `apps/young.html#s=electrons_detecteur`.
- **PDF** : `web/pdf/` (`seance_s01.pdf`…, `livret_complet.pdf`, `enseignant_*` et `livret_enseignant.pdf` avec corrigés et notes). Le livret de 12 séances de la première version est conservé en annexe (`annexe_livret_de_base.pdf`).

| Partie | Séances (numéro affiché) | Applications |
|---|---|---|
| I. Pourquoi la physique classique ne suffit plus | 1 Lumière · 2 Corps noir · 3 Photoélectrique · 4 Compton · 5 Niveaux de l’atome · 6 Franck–Hertz · 7 Orbitales | `young`, `corps_noir`, `photoelectrique`, `compton`, `schrodinger`, `hydrogene`, `franck_hertz` |
| II. Construire la mécanique quantique | 8 Davisson–Germer · 9 Deux fentes · 10 Effet tunnel · 11 Spin · 12 Mesure · 13 Carte d’identité des particules · 14 Intrication I (Mermin) · 15 Intrication II (CHSH) · 16 Téléportation | `davisson`, `young`, `schrodinger`, `stern_gerlach`, `feynman`, `mermin`, `bell`, `teleportation` |
| III. Relativité, gravitation et trous noirs | 17 Relativité restreinte · 18 Relativité générale (géodésiques, marée) · 19 Schwarzschild et Penrose · 20 Kerr et machine de Carter | `relativite`, `gr`, `trous_noirs` |
| IV. Électromagnétisme et entropie | 21 Genèse des équations de Maxwell · 22 Entropie et flèche du temps | `maxwell`, `entropie` |
| V. Noyaux et énergie | 23 Radioactivité · 24 Fission · 25 Fusion et tokamak | `radioactivite`, `fission`, `tokamak` |
| VI. Particules, interactions et masse | 26 Interactions et diagrammes de Feynman · 27 D’où vient la masse ? | `feynman` |
| VII. Quand la théorie prédit : symétries et au-delà | 28 Dirac et l’antimatière (la vitesse c dans l’espace-temps) · 29 Les symétries prédisent des particules (Gell-Mann, jauge, Higgs) · 30 Poincaré, spin, bosons et fermions · 31 Gravité quantique, supersymétrie, cordes, théorie M | `dirac`, `symetries`, `unification`, `feynman` |

## 4. Générer les PDF

Prérequis : TeX Live avec **XeLaTeX**, `latexmk`, les paquets `tikz`, `pgfplots`, `tcolorbox`, `polyglossia`, `fontspec`, `booktabs`, `tabularx`.

```bash
./cours/build_pdf.sh seances   # génère les pages web et les PDF de chaque séance (élève et enseignant)
./cours/build_pdf.sh livrets   # livret complet et livret enseignant (≈ 1 à 2 minutes)
./cours/build_pdf.sh           # les deux étapes (à découper si l’environnement limite la durée d’une commande)
```

Le script exécute d’abord `tools/build.py` (YAML → HTML, LaTeX, JSON). **Animations** : les PDF contiennent des animations (paquet `animate`, à lire avec Acrobat Reader ou Okular). Les suites d’images sont **capturées depuis les vraies applications** : `python3 tools/export_frames.py` (8 animations : mermin, tunnel, infall, gaz, maree, billes, faraday, cercle) ; les animations du livret de base (`double_fente`, `interferences`, `orbitale_2p`, `radioactivite`, `fusion`, `deux_niveaux`) viennent de `python/animations/`.

## 5. Modifier, ajouter, enrichir

**Ajouter une séance** — 1. copier `pedagogie/seances/s15.yaml` en `s16.yaml` et le remplir (voir `docs/FORMAT_SEANCE.md`) ; 2. ajouter `s16` à la liste d’une partie dans `pedagogie/programme.yaml` ; 3. `python3 tools/lint.py && python3 tools/build.py` (et `./cours/build_pdf.sh` pour les PDF). Une séance est indépendante : on peut en supprimer ou réordonner sans toucher aux autres.

**Modifier le niveau mathématique** — dans une séance, chaque encadré `math` a un `niveau` (2, 3 ou 4). Changer ce nombre suffit.

**Enrichir les questionnaires** — ajouter une entrée dans `qcm:` (voir le format). Les questions des discussions avec Arthur se saisissent ainsi. `tools/lint.py` vérifie la cohérence.

**Ajouter une vidéo** — ajouter une entrée dans `pedagogie/videos.yaml` (titre, chaîne, `url` **vérifiée** ou `recherche`, `moment`, `pourquoi`), puis la citer dans `videos:` de la séance. **À faire avant le cadeau** : ouvrir chaque lien et remplacer les liens de recherche (`statut: titre_verifie_lien_recherche`) par l’adresse définitive.

**Modifier ou ajouter une animation** — chaque application = `web/apps/<id>.html` (une ligne qui charge le script) + `web/js/apps/<id>.js` (interface) + `web/js/phys/*.js` (physique pure, testable). Pour une nouvelle application : copier une application proche, utiliser `appShell`, `Controls` et `Plot` de `web/js/lib/ui.js`, écrire les fonctions physiques dans `web/js/phys/`, les tester dans `tests/physics.test.mjs`, l’ajouter dans `laboratoire:` de `programme.yaml` et dans une séance (`type: app`). Les animations du livret de base (matplotlib/GIF) restent dans `python/animations/`.

**Style** — `web/css/arthur.css` (palette ivoire/encre/or, empattements) ; `cours/preambule.tex` pour le PDF.

## 6. Contrôles

```bash
./tests/run_all.sh   # physique (Node, 25 tests), cohérence YAML, renvois et prérequis (tools/check_refs.py), génération, navigateur sur 56 pages, fraîcheur des PDF (tests/fresh.py)
```

Le test navigateur nécessite Playwright (`pip install playwright`) et Chromium.

## 7. Organisation

```
web/            site statique (index, seances/, apps/, css/, js/lib, js/phys, js/apps, vendor/katex, pdf/)
pedagogie/      contenu : programme.yaml, videos.yaml, seances/sNN.yaml
tools/          build.py (YAML → web + LaTeX), lint.py, yamlsafe.py, yaml_normalize.py
cours/          preambule.tex, titre.tex, build_pdf.sh, sections/ (générées), build/ (temporaire)
tests/          physics.test.mjs, smoke.py, browser_check.py, run_all.sh
docs/           AUDIT.md, FORMAT_SEANCE.md
tex/, python/, main.tex, build.sh, pdf/    livret de base (12 séances) conservé, voir docs/AUDIT.md
```

## 8. Points à valider par un physicien (le père d’Arthur)

- Valeurs numériques d’actualité à vérifier avant usage : calendrier d’ITER (révisé), records de JET (59 MJ en 2021, 69 MJ en 2023), NIF (décembre 2022).
- Travaux d’extraction des métaux (approximatifs), rendement quantique de l’animation photoélectrique (exagéré), conventions d’angles de Bell (spin 1/2 ; pour des photons, polariseurs à moitié de ces angles).
- Formulations pédagogiques sensibles : mesure (interprétations), « l’électron passe par les deux fentes », orbitales (signe de ψ), analogies de de Broglie et de la boîte (présentées comme des analogies).
- Vidéos : voir « Ajouter une vidéo ».

## 9. Renvois entre séances et numérotation

Dans les textes, on écrit « séance 9 » en pensant à l’**identifiant** `s09` ; `tools/build.py` remplace chaque numéro par le **numéro courant** (ordre du programme) et vérifie qu’il existe. Écrire une liste avec parenthèses intercalées (« séances 14 (…), 21 (…) ») n’est pas reconnu : répéter le mot « séance » devant chaque numéro. `tools/check_refs.py` contrôle : séances non listées, prérequis placés **après** la séance, applications non déclarées, vidéos inconnues, animations/figures/ateliers manquants.
