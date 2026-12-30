# RAPPORT FINAL — « Voyage au cœur de la physique moderne » (état du 22 décembre 2026)

## 0. En une page

| | Avant (dernière livraison, 5 déc.) | Maintenant |
|---|---|---|
| Séances | 15 | **27** (6 parties) |
| Laboratoires interactifs | 12 | **21** |
| Tests de physique (Node) | 14 | **22** (tous réussis) |
| Pages vérifiées dans Chromium (0 erreur JS, 0 lien cassé) | 28 | **49** |
| QCM (3 niveaux, explications par choix) | non comptés | **127** |
| Animations dans les PDF | 0 | **13** (7 capturées depuis les applications, 6 du livret de base) |
| Ateliers Python intégrés | 0 | **11** (sur 12 du livret de base ; `atelier_01` non utilisé) |
| PDF dans `web/pdf/` | 33 | **58** (27 séances élève + 27 séances enseignant + livret élève + livret enseignant + 2 annexes) |

**Incident à connaître.** En cours de session, l’environnement de travail a été **réinitialisé** (le répertoire `/home/claude/physique_arthur` a disparu). Le travail non exporté — environ la moitié de la session — a été perdu et a dû être **refait** (section 2). Rien de ce qui avait été livré le 5 décembre n’a été perdu.

## 1. Éléments restaurés

- **Version retenue** : `voyage_physique_moderne_projet.zip` (5 déc. 06:28, 506 fichiers : 15 séances, 12 applications, 14 tests, générateur YAML→HTML/LaTeX). Les deux autres archives de projet sont plus anciennes et moins complètes : `physique_arthur_projet.zip` (livret de base, 12 séances, 1ᵉʳ déc., déjà intégré comme annexe) et les deux archives de référence (`collisions`, `tsiolkovski`, architecture seulement).
- **AUDIT.md** lu : décisions conservées (moteur JavaScript pur testé avec Node, YAML pédagogique, site statique sans CDN, ancien livret en annexe).
- **Contrôle de l’état restauré avant toute modification** : 14/14 tests, lint OK, 15 séances générées — identique à la dernière livraison.
- **Sauvegardes** : l’état initial est préservé tel quel dans `archives_precedentes/` (les 6 fichiers livrés précédemment, intacts) et, dans l’espace de travail, `backup_initial/` (copie en lecture seule des dossiers `outputs` et `uploads`, empreintes SHA-256, et archive des sources restaurées juste avant la première modification).

## 2. Ce qui était irrécupérable, et comment c’est reconstruit

Perdu avec la réinitialisation (jamais exporté) puis **refait à partir du code et des textes enregistrés dans la conversation** :

1. Extensions du générateur `tools/build.py` : numérotation automatique, **résolution des renvois entre séances**, animations, ateliers, figures, caractères grecs/exposants en LaTeX, `tools/export_frames.py`, protection du champ `consigne`.
2. Moteurs physiques (`web/js/phys/`) : Schrödinger (tir et paquet d’onde), entropie, FDTD de Maxwell, Kerr/Kruskal/Penrose, Compton/Davisson/Franck–Hertz, appareil de Mermin, particules — et leurs **8 nouveaux tests**.
3. **9 nouvelles applications** : `mermin`, `schrodinger`, `compton`, `davisson`, `franck_hertz`, `feynman`, `maxwell`, `entropie`, `trous_noirs` ; extension de `gr` (billes liées, marée, géodésiques) et de `stern_gerlach` (atome neutre dévié).
4. **12 nouvelles séances** (Compton, Franck–Hertz, Davisson–Germer, tunnel, carte d’identité, CHSH, Schwarzschild, Kerr, Maxwell, entropie, interactions, masse) et la réécriture des séances 4, 7, 9 et 12.
5. Programme à 6 parties, aperçu des 7 animations, README/AUDIT.

**Différences possibles avec la version perdue** : la reconstruction est fidèle dans le contenu et la structure, mais le code a été légèrement condensé ; je n’ai pas pu comparer octet par octet. Chaque élément refait a été **retesté** (section 5).

## 3. Modifications terminées (celles qui étaient interrompues)

- **Résolution automatique des renvois** (`tools/build.py`) : « séance N » (identifiant `sNN`) est remplacé par le numéro réel dans l’ordre du programme, dans tous les textes, QCM, notes et PDF. Limite connue et documentée (README § 9) : une liste « séances 14 (…), 21 (…) » avec parenthèses intercalées n’est pas reconnue (le mot « séance » doit être répété).
- **Nouveau contrôle `tools/check_refs.py`** (intégré à `run_all.sh`). Il a trouvé **4 incohérences réelles** que j’ai corrigées : Davisson–Germer exigeait une séance placée après lui ; la « carte d’identité » exigeait la mesure placée après elle ; les séances Interactions et Masse exigeaient les noyaux placés après elles (parties réordonnées : noyaux avant particules) ; et un prérequis erroné de la séance « fusion » hérité de l’ancienne numérotation.
- **Séance 9 (Bell I)** : réécrite autour de l’appareil de Mermin (instructions cachées ≥ 1/3 contre 1/4 quantique) ; renvoi vers la séance CHSH corrigé (l’ancien pointait vers la téléportation) ; rendu des formules corrigé.
- **Séance 28 (masse)** : prérequis corrigé (l’énergie de liaison est dans la séance Fission, pas Bell).
- **Applications** : intitulé « Laboratoire » harmonisé dans les 21 applications (les anciens « Séance N » en en-tête devenaient faux avec la renumérotation).
- **Correctifs trouvés pendant les tests** : doubles barres obliques dans des blocs YAML, matrices de Pauli, en-tête LaTeX qui se chevauchait, listes Markdown affichées « à plat » (HTML et LaTeX), glyphes manquants (γ, μ, ν, φ, exposants), étape d’animation sans cadre.

## 4. Ressources générées (toutes dans le dossier de livraison)

- **Site web** : accueil + 27 séances + 21 laboratoires, hors ligne (`python3 -m http.server 8000`, ou `./lancer.sh`).
- **Livret élève** (119 p.) et **livret enseignant** avec corrigés et notes (125 p.) ; **PDF par séance** (27 + 27) dans `web/pdf/`.
- **Animations** dans les PDF (paquet `animate`, à lire avec Acrobat Reader ou Okular) : appareil de Mermin, effet tunnel, chute dans un trou noir (Kruskal + Penrose), détente d’un gaz, marée, billes liées, induction de Faraday + 6 animations du livret de base.
- **Ateliers Python** (11) affichés dans les séances (listing dans le PDF, téléchargement sur le site).
- **Figures** : TikZ du livret de base (rayonnements, fission, niveaux de Bohr, horloge à lumière, double fente) et PNG.
- **Annexes** : livret de base (12 séances) et le document **Kerr_biblio** du père (lié depuis la séance « Kerr »).
- **Documentation** : `README.md`, `docs/FORMAT_SEANCE.md`, `docs/AUDIT.md` (mis à jour), ce rapport.

## 5. Tests réalisés et résultats

`./tests/run_all.sh` (dernière exécution, sortie complète) :

```
== Physique (Node) ==            tests 22 · pass 22 · fail 0
== Séances (lint) ==             OK
   check_refs                    27 séances, 21 laboratoires, 27 dans le programme : OK
== Génération ==                 27 séances générées
== Navigateur ==                 49 pages vérifiées ; OK   (0 erreur JavaScript, 0 lien cassé, 0 ressource externe)
== Fraîcheur ==                  ressources générées à jour
```

Tests de physique ajoutés (tous vérifiés contre des valeurs exactes ou des références) : valeurs propres du puits infini, de l’oscillateur et de l’hydrogène par la méthode du tir (précision 10⁻⁴) ; transmission tunnel exacte et paquet d’onde (norme conservée, T mesuré ≈ T exact) ; entropie (équipartition, urne d’Ehrenfest, température de Hawking, entropie de Bekenstein–Hawking de 10⁷⁷ k pour un Soleil) ; Maxwell 1D (vitesse = 1/√(μ₀ε₀) à 6 % près, c/n dans un milieu) ; Kerr (horizons, ergosphère, anneau, région à g_φφ < 0 uniquement pour r < 0, relation de Kruskal, temps propre de chute) ; Compton (2,426 pm), Davisson–Germer (50,9° à 54 V), Franck–Hertz (creux espacés de ≈ 4,9 V) ; appareil de Mermin (1/4 contre ≥ 1/3) ; lois de conservation des particules.

**Compilation LaTeX** : 54 documents de séances + 2 livrets (119 et 125 pages), 0 erreur, 0 caractère manquant (vérifié dans les 56 journaux de compilation). **Vérification visuelle** par captures : accueil, séances 14 et 19, applications (toutes les nouvelles, tous les onglets) et pages PDF (Kerr, Schwarzschild, billes/marée, Bell).

## 6. Problèmes restants et limites (à lire)

1. **Vidéos : non vérifiées.** Les liens de `pedagogie/videos.yaml` n’ont pas pu être ouverts depuis cet environnement ; plusieurs sont des liens de recherche YouTube. Aucune vidéo n’a été inventée. **À faire par vous** : ouvrir chaque lien et mettre l’adresse définitive. Les nouvelles séances réutilisent les entrées existantes (Scientia Egregia : intrication, trous noirs, gravité quantique, Yang–Mills).
2. **Relecture par un physicien nécessaire** (en plus des points du README § 8). Faits énoncés de mémoire, à vérifier avant usage : Clauser–Freedman 1972, Aspect 1981–82, tests de 2015, test cosmique 2017, Big Bell Test 2016 ; LAGEOS (≈ 10 %) et Gravity Probe B (≈ 20 %) ; Bérut et al. 2012 ; LIGO GW150914 (36 + 29 masses solaires) ; décomposition de la masse du proton (1 % à ≈ 10 % selon le schéma) et masses des quarks légers ; Hawking 1992 (protection de la chronologie) ; « environ 10 000 fois » pour le moment magnétique du noyau d’argent (en réalité ≈ 1,6×10⁴).
3. **Modèles simplifiés** (signalés dans les applications) : Franck–Hertz (Monte-Carlo d’électrons indépendants), Davisson–Germer (positions exactes, intensités schématiques), Compton (schéma de la collision), Mermin/CHSH (singulet idéal), marée (gravitation newtonienne), diagramme de Penrose de Kerr (schéma simplifié ; la figure complète est dans Kerr_biblio).
4. **Points relevés dans Kerr_biblio.pdf** (à corriger si vous le republiez) : p. 4, « en supposant que ∂ᵣf = 0 » doit être ≠ 0 ; légendes des figures 1.4 et E.1–E.3 : « z = e^{r/m} sin θ » doit être cos θ ; p. 10, « rotation des 900 » (90°) ; l’affirmation « Kerr ne fait pas de distinction entre trou noir et trou blanc » est à nuancer (l’extension maximale contient aussi des trous blancs).
5. **Animations dans les PDF** : lisibles uniquement avec Acrobat Reader ou Okular (les lecteurs des navigateurs affichent la dernière image). Les PDF font 64 Mo en tout à cause des images embarquées.
6. **Durée de compilation** : la compilation des PDF dépasse 5 minutes sur une seule machine ; le script est découpé en étapes (`seances`, `livrets`).
7. Les identifiants de séance ne sont pas contigus (`s20` n’existe pas) : choix volontaire, le numéro affiché suit le programme.
8. `atelier_01` (puissances de dix) n’est rattaché à aucune séance ; la séance sur l’entropie n’a pas d’illustration TikZ.
9. Aucune validation par Arthur lui-même : c’est la dernière étape logique (lui faire passer les QCM de prédiction).

## 7. Contenu de la livraison

| Fichier | Contenu |
|---|---|
| `physique_moderne_v2_livret_eleve.pdf` | livret élève complet, 27 séances, animations |
| `physique_moderne_v2_livret_professeur.pdf` | livret enseignant : corrigés, notes, calculs |
| `physique_moderne_v2_site_web_et_applications.zip` | site statique autonome : 27 séances, 21 applications, tous les PDF (à décompresser puis `python3 -m http.server 8000` dans `web/`) |
| `physique_moderne_v2_projet_complet.zip` | toutes les sources : YAML, générateur, moteurs, tests, LaTeX, ateliers, exports |
| `AUDIT.md` | audit initial + mise à jour |
| `RAPPORT_FINAL.md` | ce rapport |
| `archives_precedentes/` | les 6 fichiers livrés avant cette session, intacts |

---

## Addendum du 22/12/2026 — partie VII « Quand la théorie prédit : symétries et au-delà » (ajoutée après la livraison v2)

**Ajouts** (numéros affichés) : **28** Dirac et l’antimatière · **29** Les symétries prédisent des particules (Noether, Gell-Mann et l’Ω⁻, jauge, Higgs) · **30** Poincaré, spin, bosons et fermions · **31** Gravité quantique, supersymétrie, cordes et théorie M. **3 laboratoires** : `dirac`, `symetries`, `unification` (+ onglets réutilisés de `feynman`). **1 animation** PDF (cercle vitesse–temps propre) ; **16 QCM**, 4 ateliers/figures réutilisés (`atelier_11`).

**Totaux** : 31 séances, 24 laboratoires, 25 tests de physique (tous réussis), 56 pages vérifiées sans erreur, livret élève 136 pages, livret enseignant 144 pages ; 0 erreur LaTeX, 0 glyphe manquant ; renvois et prérequis contrôlés (`check_refs.py` : OK).

**Choix pédagogiques à connaître** :
- *Le cercle de rayon c* : avec v la vitesse dans l’espace et c·dτ/dt le rythme du temps propre, **v² + (c dτ/dt)² = c²** est exact. La quadrivitesse vit sur une **hyperbole** (ct² − x² = c²) ; l’application montre les deux images côte à côte. Le « temps négatif = antiparticule » est la lecture de Feynman–Stückelberg ; la séance précise que le positron n’a rien d’un voyageur du passé et que la « mer de Dirac » est une image historique.
- *Prédictions* : tableau chronologique vérifiable par un test (la date de découverte suit toujours celle de la prédiction) ; l’Ω⁻ est « prédit » par le calcul que l’élève refait (espacement moyen ≈ 149 MeV → 1679 MeV, mesuré 1672,45 MeV).
- *Supersymétrie, cordes, théorie M* : traitées **comme des hypothèses non testées**. Seul résultat calculé : les trois couplages à une boucle, qui se rejoignent presque exactement vers 2×10¹⁶ GeV **avec** supersymétrie et pas **sans** (test Node), sous réserve qu’il s’agit d’un calcul à une boucle sans aucun partenaire observé.

**Points à faire relire** (en plus de la section 6) : Haag–Łopuszański–Sohnius (1975) ; Witten (1995) ; Maldacena (1997) ; Strominger–Vafa (1996) ; théorème de Weinberg sur le spin 2 sans masse (1964–65) ; valeurs 1/α(M_Z) = 59,0 ; 29,6 ; 8,47 ; limites actuelles du LHC sur la supersymétrie (formulées ici de façon générale, sans chiffre).

**Fichiers de cette livraison** : `physique_moderne_v3_*` (la v2 est rangée dans `archives_precedentes/`).
