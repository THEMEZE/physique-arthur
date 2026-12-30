# Format d'un fichier de séance (`pedagogie/seances/sNN.yaml`)

Chaque séance est **autonome** : la modifier ne touche pas aux autres. Le générateur (`tools/build.py`) en tire la page web, la section LaTeX (élève et enseignant) et les données des QCM.

## Champs principaux

| Champ | Rôle |
|---|---|
| `id`, `numero` | identifiant (`s07`) et numéro affiché |
| `titre`, `question` | titre et « question du jour » (les « : » sont acceptés sans guillemets) |
| `duree`, `prerequis` | durée indicative, prérequis |
| `apps` | applications utilisées (étiquettes de la carte d’accueil) : ids du dossier `web/apps/` |
| `objectifs` | liste « ce que tu sauras à la fin » |
| `etapes` | liste d’étapes (ci-dessous) |
| `qcm` | liste de questions (ci-dessous) |
| `maison` | activités à la maison (`titre`, `texte`) |
| `synthese` | liste de points |
| `videos` | identifiants de `pedagogie/videos.yaml` |
| `notes_enseignant` | notes (visibles dans le guide enseignant et dans la page, repliées) |

## Étapes (`etapes`)

`type` ∈ `question`, `experience`, `classique`, `observation`, `probleme`, `idee`, `histoire`, `attention`, `app`, `comparaison`, `texte`. Ordre conseillé :

1. `question` → 2. `experience` → 3. `classique` → 4. `observation` → 5. `probleme` → 6. `idee` → 7. `app` → 8. `comparaison`.

Une étape peut contenir : `titre`, `texte` (paragraphes séparés par une ligne vide ; `**gras**`, `*italique*`, formules `$...$` et `$$...$$`), `points` (liste), `tableau` (`entetes`, `lignes`), `figure` (`png` du dossier `web/img/` ou `tex` d’une figure TikZ, `legende`), `math` (encadrés mathématiques), `app`.

### Encadré mathématique

```yaml
math:
  - niveau: 3        # 2 = quantifier, 3 = formalisme, 4 = approfondissement (afficher/masquer sur la page)
    titre: Équation de Schrödinger stationnaire
    texte: |
      $$\hat H\psi = E\psi$$ explication de chaque grandeur…
```

### Application intégrée

```yaml
- type: app
  app:
    id: young                     # web/apps/young.html
    hash: s=electrons_detecteur   # état de départ (voir l’aide de chaque application)
    titre: Fentes de Young
    consigne: |
      1) Prédis… 2) Vérifie…
```

## QCM (`qcm`)

```yaml
- niveau: decouverte        # decouverte | comprehension | approfondissement
  type: prediction          # qcm | prediction (justification demandée) | piege | ouverte
  justification: true       # facultatif
  enonce: …
  choix:                    # écrire chaque choix entre apostrophes
    - 'Première réponse'
    - 'Deuxième réponse'
  bonne: 1                  # indice (à partir de 0) de la bonne réponse
  explications:             # une explication par choix, dans le même ordre
    - 'Pourquoi A est faux'
    - 'Pourquoi B est juste'
  # pour une question ouverte : pas de choix, mais  corrige: …
```

`python3 tools/lint.py` vérifie les indices, le nombre d’explications, les références d’applications et de vidéos.

## Vidéos (`pedagogie/videos.yaml`)

Chaque entrée : `titre`, `chaine`, `url` (si l’adresse est vérifiée) **ou** `recherche` (texte de recherche YouTube), `statut` (`lien_verifie` ou `titre_verifie_lien_recherche`), `moment`, `pourquoi`. **N’inventez jamais d’adresse.**

## Champs ajoutés

- `atelier: {fichier: atelier_NN, consigne: …}` : affiche le code `python/ateliers/atelier_NN.py` (page web avec téléchargement, PDF avec listing).
- Étape `animation` : `animation: {dossier, n, fps, legende}` ; images `python/exports/<dossier>/frame_0 … frame_{n-1}` (PDF : `animate`) et `web/img/anim/<dossier>.gif` (page web).
- Étape avec `figure: {tex: tex/figures/nom, png: nom.png, legende}` : la figure TikZ est réservée au PDF, le PNG sert aux deux.
- `numero` est **recalculé** à partir de `programme.yaml` (la valeur du fichier est ignorée).
