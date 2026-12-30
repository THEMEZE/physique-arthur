"""Séance 5 — un système à deux états : probabilités qui oscillent (animation)
et mesures répétées qui révèlent la probabilité (figure statique)."""
import numpy as np
from common import *

NF = 30
T = np.linspace(0, 2 * np.pi, NF)
tt = np.linspace(0, 2 * np.pi, 300)


def frame(i):
    p1 = np.sin(T[i] / 2) ** 2
    fig, (a, b) = plt.subplots(1, 2, figsize=(8, 3.6), constrained_layout=True,
                               gridspec_kw={"width_ratios": [1, 1.6]})
    a.bar(["état |0⟩", "état |1⟩"], [1 - p1, p1], color=[BLEU, ORANGE])
    a.set_ylim(0, 1.05); a.set_ylabel("probabilité de mesurer…")
    a.set_title("Avant la mesure")
    b.plot(tt, np.sin(tt / 2) ** 2, c=GRIS, lw=1.2)
    b.plot(T[i], p1, "o", c=ORANGE, ms=9)
    b.set_xticks([0, np.pi, 2 * np.pi]); b.set_xticklabels(["0", "T/2", "T"])
    b.set_xlabel("temps"); b.set_ylabel("probabilité de |1⟩")
    b.set_title("La probabilité oscille")
    return fig


def mesures():
    rng = np.random.default_rng(8)
    p = 0.3
    fig, axs = plt.subplots(1, 4, figsize=(11, 2.9), constrained_layout=True, sharey=True)
    for ax, n in zip(axs, (10, 100, 1000, 10000)):
        f1 = rng.binomial(n, p) / n
        ax.bar(["|0⟩", "|1⟩"], [1 - f1, f1], color=[BLEU, ORANGE])
        ax.axhline(p, c=GRIS, ls="--", lw=1); ax.axhline(1 - p, c=GRIS, ls="--", lw=1)
        ax.set_title(f"{n} mesures"); ax.set_ylim(0, 1)
    axs[0].set_ylabel("fréquence observée")
    save_static("mesures_qubit", fig)


if __name__ == "__main__":
    mesures()
    export_animation("deux_niveaux", frame, NF, fps=8, hold_last=0)
