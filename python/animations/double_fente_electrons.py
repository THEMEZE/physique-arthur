"""Séance 3 — électrons envoyés un par un : chaque impact est un point, mais
la figure d'interférences apparaît peu à peu. 20 images (de 1 à 12 000 impacts)."""
import numpy as np
from common import *


def intensite(y):
    return np.cos(2 * np.pi * 5 * y) ** 2 * np.sinc(1.6 * y) ** 2


rng = np.random.default_rng(3)
cand = rng.uniform(-1, 1, 300000)
Y = cand[rng.random(cand.size) < intensite(cand)][:12000]
Xr = rng.uniform(0, 1, Y.size)
COUNTS = [1, 2, 3, 5, 8, 12, 20, 35, 60, 100, 170, 300, 500, 800, 1300, 2000, 3000, 5000, 8000, 12000]
yy = np.linspace(-1, 1, 800)
norm = intensite(yy).sum() * (yy[1] - yy[0])


def frame(i):
    n = COUNTS[i]
    fig, (a, b) = plt.subplots(2, 1, figsize=(8, 4.2), constrained_layout=True,
                               gridspec_kw={"height_ratios": [1, 1.1]}, sharex=True)
    a.set_facecolor("#111827")
    a.scatter(Y[:n], Xr[:n], s=max(3, 60 / n ** 0.5), c="#fbbf24", linewidths=0)
    a.set_ylim(0, 1); a.set_yticks([]); a.spines[:].set_visible(False)
    a.set_title(f"Écran de détection : {n} électron{'s' if n > 1 else ''} arrivé{'s' if n > 1 else ''}")
    b.hist(Y[:n], bins=100, range=(-1, 1), density=True, color=BLEU, alpha=.85)
    b.plot(yy, intensite(yy) / norm, c=ORANGE, lw=1.5, label="prévision de la physique quantique")
    b.set_xlim(-1, 1); b.set_ylim(0, 3.2)
    b.set_xlabel("position sur l'écran"); b.set_ylabel("proportion")
    b.legend(frameon=False, loc="upper right", fontsize=8)
    return fig


if __name__ == "__main__":
    export_animation("double_fente", frame, len(COUNTS), fps=3, hold_last=2500)
