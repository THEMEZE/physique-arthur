# Audit de l'existant (Étape A)

Périmètre examiné : (1) les deux archives de référence `collisions_projet.zip` et `tsiolkovski_projet.zip` (architecture à respecter pour les applications locales) ; (2) le projet « Physique avec Arthur » déjà construit (12 séances LaTeX/TikZ, 10 scripts Python, 12 ateliers Python, 12 + 2 PDF).

## 1. Archives de référence (collisions, tsiolkovski)

**Ce qu'elles contiennent.** Même squelette dans les deux projets :

| Dossier | Rôle | Remarque |
|---|---|---|
| `engine/` | moteur physique Python pur, testé (`pytest` : 86 et 47 tests) | la physique est séparée de l'interface |
| `web/` | site statique : `index.html`, `css/`, `js/` (canvas), `py/engine/`, `pyodide/` auto-hébergé | exécute le moteur Python dans le navigateur |
| `pedagogie/*.yaml` | **source unique** du contenu (modules, questions, exercices, corrigés) | `validate_yaml.py` recalcule les valeurs numériques avec le moteur ; `render.py` génère Markdown |
| `cours/` | LaTeX (XeLaTeX), figures TikZ, fiche de synthèse avec QR code | |
| `deployment/` | Caddy, Raspberry Pi, QR code | |
| `build_web.py` | assemble le site | |

**Points forts à conserver (conventions reprises).**
- Séparation moteur / interface / contenu ; contenu pédagogique en YAML ; validation automatique des valeurs numériques.
- Site statique, lancé par `python3 -m http.server`, **sans CDN** (fonctionne hors-ligne).
- Liens directs vers une configuration (`#s=scenario`), partage par URL.
- Panneau de contrôles + canvas + graphiques ; barre de lecture.

**Limites par rapport au cahier des charges actuel.**
- Pyodide pèse 13 à 20 Mo par application (33 Mo dupliqués dans les deux archives) et impose un temps de chargement : disproportionné pour des simulations de physique quantique qui tiennent en quelques centaines de lignes de JavaScript. → **Décision : moteur en JavaScript pur, validé par des tests Node** (pas de Pyodide ; on ne duplique pas les 33 Mo).
- Interface « outil technique » (bleu standard, boutons génériques) : ne répond pas à la direction artistique (édition scientifique, sobre, raffinée).
- Pas de portail, pas de progression, pas de QCM interactif (les questions du YAML ne servent qu'aux supports imprimés), pas de vidéos.
- Le YAML sert au papier seulement : pas de génération de pages web.

## 2. Projet « Physique avec Arthur » (v1, 12 séances)

**Existant fonctionnel.** Livret élève (38 p.) et professeur (40 p.), 12 PDF de séance, 13 figures TikZ, animations matplotlib exportées en GIF et images (`animate`), 12 ateliers Python testés, compilation XeLaTeX reproductible (`build.sh`).

**Problèmes identifiés.**

| Domaine | Constat | Gravité |
|---|---|---|
| Pédagogie | Contenu **trop élémentaire** pour le profil d'Arthur : séance 1 (qu'est-ce qu'un atome), séance 2 (la lumière est une onde) et séance 4 (niveaux de Bohr) répètent ce qu'il sait déjà | haute |
| Pédagogie | Approche « exposé puis exercices » ; peu de démarche **expérience → prédiction classique → échec → nouvelle idée** ; pas de physique classique présentée honnêtement | haute |
| Contenu manquant | corps noir et catastrophe ultraviolette ; effet photoélectrique ; Stern-Gerlach et spin ; mesure ; téléportation ; relativité générale (principe d'équivalence, Mercure) ; fission détaillée ; tokamak | haute |
| Formalisme | aucune progression mathématique (ψ, \|ψ\|², Schrödinger, Dirac, matrices) | haute |
| Interactivité | animations non interactives, lisibles seulement dans Acrobat/Okular ; aucun QCM auto-corrigé | haute |
| Orbitales | présentées en coupe 2D seulement ; question d'Arthur (« pourquoi des orbites circulaires alors qu'on parle de nuages ? ») traitée trop brièvement | haute |
| Science | « l'électron passe par les deux fentes à la fois » nuancé mais encore présent ; fonction d'onde non introduite | moyenne |
| Science | modèle de Bohr présenté sans en dire clairement les échecs (spin, atomes à plusieurs électrons, moments cinétiques) | moyenne |
| Direction artistique | livret « scolaire » (bandeau dégradé, cadres colorés) ; pas d'édition sobre | moyenne |
| Technique | PDF animés dépendants du lecteur ; pas de page d'accueil ; contenu écrit en dur en LaTeX (non réutilisable pour le web) | moyenne |

**Éléments scientifiquement corrects à réutiliser :** radioactivité et demi-vie, courbe d'énergie de liaison, fission/fusion D–T (valeurs vérifiées), horloge à lumière, frise de l'Univers, particules élémentaires (électron élémentaire ✔), corrélations de Bell, spectre de l'hydrogène (série de Balmer calculée).

## 3. Décisions (conserver / corriger / enrichir / ajouter)

| Élément | Décision | Justification |
|---|---|---|
| Livret v1 (12 séances) | **Conservé** dans `tex/` comme « livret de base » (révisions, notes), non supprimé | aucune fonctionnalité retirée ; sert de fiches pour les notions déjà vues |
| Scripts/ateliers Python | **Conservés** ; certaines figures réutilisées dans les nouveaux PDF | valeur pédagogique réelle |
| Préambule LaTeX, macros, figures TikZ | **Réutilisés** dans le nouveau cours | cohérence, aucun doublon |
| Programme 12 séances | **Remplacé** par un programme de 15 séances (cahier des charges) | niveau et approche inadaptés |
| Contenu en dur LaTeX | **Remplacé** par un YAML source unique → pages web + sections LaTeX + JSON | modularité demandée (§10) |
| Pyodide | **Non repris** | poids, latence, inutile ici |
| Applications | **Ajoutées** (13 applications JS pures + moteur testé) | exigence centrale |
| QCM | **Ajoutés** (3 niveaux, prédiction avec justification, explications par choix) | §6 |
| Vidéos | **Ajoutées** après vérification des URL | §7 |

## 4. Plan hiérarchisé

1. Socle : design system éditorial, bibliothèque JS (graphiques, PRNG, QCM, mathématiques), page d'accueil.
2. Générateur YAML → HTML / LaTeX / JSON.
3. Applications dans l'ordre : Young, corps noir, photoélectrique, hydrogène/orbitales, Stern-Gerlach, Bell, téléportation, radioactivité, fission, tokamak, relativité, relativité générale.
4. Séances (YAML) et QCM, par parties.
5. PDF, vidéos, README, tests, vérification finale (liens, console, lancement).

## 5. Mise à jour du 22/12/2026 — extension à 27 séances

**Demandes** : animations dans les PDF ; contenus du compte rendu du 05/12 (Compton, Franck–Hertz, Davisson–Germer, tunnel) ; Bell étoffé (séance 14 et 15) ; trous noirs (Schwarzschild, Kerr, Penrose, machine de Carter, document Kerr_biblio du père) ; carte d’identité des particules (spin et masse intrinsèques) ; interactions faible et forte, diagrammes de Feynman, origine de la masse et du Higgs ; énergies discrètes (corde de guitare) ; spin (atome neutre, qui porte le spin) ; genèse des équations de Maxwell et entropie par l’expérience ; relativité générale (billes liées, le poids n’est pas une force, marée, géodésiques).

**Décisions** : (1) numéros affichés calculés d’après le programme, renvois résolus automatiquement ; (2) animations des PDF capturées depuis les vraies applications (cohérence web/PDF) ; (3) tout le contenu du livret de base est intégré (ateliers Python, animations, figures) ; (4) une séance par expérience clé, et rien n’est supprimé des 15 séances précédentes (quatre sont réécrites ou étendues : 4, 7, 9, 12) ; (5) chaque idéalisation (trou blanc, autre univers, région de Carter) est signalée comme telle.

**Incident** : l’environnement de travail a été réinitialisé pendant cette mise à jour ; le projet a été restauré depuis `voyage_physique_moderne_projet.zip` (état du 5 décembre), puis le travail de la session a été refait. Détail dans `RAPPORT_FINAL.md`.

## 6. Ajout du 22/12/2026 — partie VII « Quand la théorie prédit »

**Demande** : montrer, à côté des expériences expliquées par la théorie, des cas où la théorie **prédit** : Dirac et l’antimatière (lien relativité/quantique, vitesse c dans l’espace-temps, cercle de rayon c, antiparticules), l’équation de Dirac, le Higgs et les autres particules découvertes par les symétries, le groupe de Poincaré (spin, bosons, fermions, matière et interactions), la gravitation quantique, la supersymétrie, la théorie M.

**Décisions** : (1) quatre séances (Dirac ; symétries et prédictions ; Poincaré et spin ; au-delà du modèle standard), trois laboratoires (`dirac`, `symetries`, `unification`) et 3 tests de physique ; (2) le « cercle de rayon c » est présenté comme **v² + (c dτ/dt)² = c²** (exact) en précisant que la géométrie de Minkowski est une **hyperbole** ; (3) « temps négatif = antiparticule » est présenté comme la **lecture de Feynman–Stückelberg** (aide au calcul), sans voyage dans le temps ; (4) pour la supersymétrie, les cordes et la théorie M, chaque affirmation est classée **établi / prédit non observé / spéculatif**.
