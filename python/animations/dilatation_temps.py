"""Séance 11 — facteur de dilatation du temps γ = 1/√(1 - v²/c²)."""
import numpy as np
from common import *

b = np.linspace(0, 0.999, 600)
g = 1 / np.sqrt(1 - b ** 2)
fig, ax = plt.subplots(figsize=(7, 3.6), constrained_layout=True)
ax.plot(b, g, c=BLEU, lw=2)
for v, nom in [(0.5, "0,5 c"), (0.9, "0,9 c"), (0.99, "0,99 c")]:
    gv = 1 / np.sqrt(1 - v ** 2)
    ax.plot(v, gv, "o", c=ORANGE); ax.annotate(f"{nom} → ×{gv:.2f}".replace(".", ","), (v, gv),
                                               textcoords="offset points", xytext=(-80, 6), fontsize=9)
ax.set_ylim(0, 12); ax.set_xlim(0, 1)
ax.set_xlabel("vitesse (en fraction de la vitesse de la lumière c)")
ax.set_ylabel("facteur γ (le temps est étiré ×γ)")
ax.set_title("Plus on va vite, plus le temps s'écoule lentement")
save_static("dilatation_temps", fig)
