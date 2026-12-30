"""Séance 6 — corrélations entre deux particules intriquées : la physique quantique
dépasse ce que n'importe quelle « explication locale » permet (inégalités de Bell)."""
import numpy as np
from common import *

th = np.linspace(0, np.pi, 300)
fig, ax = plt.subplots(figsize=(7, 3.6), constrained_layout=True)
ax.plot(th, -np.cos(th), c=ORANGE, lw=2.5, label="physique quantique : $-\\cos\\theta$")
ax.plot(th, -1 + 2 * th / np.pi, c=BLEU, lw=2, ls="--", label="meilleure règle « cachée » locale")
ax.set_xticks([0, np.pi / 2, np.pi]); ax.set_xticklabels(["0°", "90°", "180°"])
ax.set_xlabel("angle entre les deux détecteurs"); ax.set_ylabel("corrélation")
ax.legend(frameon=False, fontsize=9); ax.set_title("Deux détecteurs, deux angles")
save_static("correlations_bell", fig)
