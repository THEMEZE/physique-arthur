
```shel
lualatex --shell-escape og-image.tex

# Génération de l'image Open Graph
pdftoppm -f 1 -l 1 -png -r 300 -singlefile og-image.pdf og-image

# Génération des favicons
inkscape favicon.svg --export-type=png --export-filename=favicon-300.png --export-width=300

inkscape favicon.svg --export-type=png --export-filename=favicon-32.png --export-width=32

echo "Conversions terminées !"
```


# Conversion de fichiers PDF et SVG en PNG

Ce document présente les méthodes pour convertir des fichiers PDF et SVG en images PNG sous macOS, depuis le Terminal.

## 1. Installation des outils

Les conversions utilisent deux outils principaux :

- **Poppler** : conversion de PDF en images.
- **Inkscape** : conversion de SVG en images.

Installation avec Homebrew :

```bash
brew install poppler
brew install --cask inkscape
```

Vérifier les installations :

```bash
pdftoppm -v
inkscape --version
```

---

## 2. Convertir un PDF en PNG

### 2.1. Convertir toutes les pages

```bash
pdftoppm -png -r 300 document.pdf page
```

Les fichiers générés seront :

```text
page-1.png
page-2.png
page-3.png
...
```

### 2.2. Convertir une seule page

Pour convertir uniquement la première page :

```bash
pdftoppm -png -r 300 -f 1 -l 1 document.pdf page
```

### 2.3. Paramètres importants

| Paramètre | Description |
|---|---|
| `-png` | Format de sortie PNG |
| `-r 300` | Résolution de 300 DPI |
| `-f 1` | Première page à convertir |
| `-l 1` | Dernière page à convertir |

**Conseil :** utiliser 300 DPI pour les documents scientifiques destinés à être intégrés dans des supports pédagogiques ou des publications.

---

## 3. Convertir un SVG en PNG

### 3.1. Conversion simple

```bash
inkscape favicon.svg --export-type=png --export-filename=favicon.png
```

### 3.2. Définir la largeur de sortie

Pour obtenir une image de 1024 pixels de largeur :

```bash
inkscape favicon.svg \
    --export-type=png \
    --export-filename=favicon.png \
    --export-width=1024
```

Inkscape conserve les proportions de l'image.

### 3.3. Conserver la transparence

Pour exporter un SVG avec un fond transparent, ne pas ajouter de couleur de fond à l'export.

Dans le fichier SVG, il faut notamment éviter un rectangle de fond tel que :

```xml
<rect width="64" height="64" fill="#2B0B2F"/>
```

Le fond sera alors transparent.

---

## 4. Alternative : ImageMagick

ImageMagick permet également de réaliser les deux conversions.

### Installation

```bash
brew install imagemagick
```

### PDF vers PNG

```bash
magick -density 300 document.pdf page.png
```

### SVG vers PNG

```bash
magick -background none -density 300 favicon.svg favicon.png
```

L'option `-background none` permet de conserver la transparence.

---

## 5. Comparaison des outils

| Conversion | Outil recommandé | Alternative |
|---|---|---|
| PDF → PNG | Poppler | ImageMagick |
| SVG → PNG | Inkscape | ImageMagick |

### Recommandations

- **PDF → PNG :** privilégier Poppler pour maîtriser la résolution et convertir plusieurs pages.
- **SVG → PNG :** privilégier Inkscape pour préserver le rendu vectoriel lors de la rasterisation.
- **Fond transparent :** vérifier que le SVG ne contient pas de rectangle de fond.
- **Qualité :** choisir la résolution en fonction de l'utilisation finale.

---

## 6. Exemples pratiques

### Convertir un PDF de cours

```bash
pdftoppm -png -r 300 cours.pdf cours
```

### Convertir un logo SVG en PNG

```bash
inkscape logo.svg \
    --export-type=png \
    --export-filename=logo.png \
    --export-width=1024
```

### Convertir un favicon

```bash
inkscape favicon.svg \
    --export-type=png \
    --export-filename=favicon.png \
    --export-width=512
```

---

## 7. Rappel : SVG et PNG

| SVG | PNG |
|---|---|
| Format vectoriel | Format matriciel |
| Redimensionnable sans perte de qualité | Résolution fixe |
| Adapté aux logos et schémas scientifiques | Adapté aux images et aperçus |
| Peut conserver la transparence | Peut conserver la transparence |

**À retenir :** conserver autant que possible les fichiers SVG originaux pour les logos, les schémas TikZ exportés et les illustrations scientifiques. Le PNG est une version dérivée destinée à l'affichage ou à l'intégration dans des outils qui ne prennent pas en charge le SVG.



