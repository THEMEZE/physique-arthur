"""Séance 9 — énergie de liaison par nucléon : pourquoi la fusion des noyaux légers
et la fission des noyaux lourds libèrent de l'énergie."""
import numpy as np
from common import *

aV, aS, aC, aA = 15.75, 17.8, 0.711, 23.7


def B_par_A(A):
    Z = A / (1.98 + 0.0155 * A ** (2 / 3))
    return (aV * A - aS * A ** (2 / 3) - aC * Z * (Z - 1) / A ** (1 / 3) - aA * (A - 2 * Z) ** 2 / A) / A


reel = {"²H": (2, 1.112), "³He": (3, 2.573), "⁴He": (4, 7.074), "⁶Li": (6, 5.332), "¹²C": (12, 7.680),
        "¹⁶O": (16, 7.976), "⁵⁶Fe": (56, 8.790), "¹²⁰Sn": (120, 8.505), "²⁰⁸Pb": (208, 7.867), "²³⁵U": (235, 7.591)}
A = np.linspace(20, 250, 300)
fig, ax = plt.subplots(figsize=(8, 3.9), constrained_layout=True)
ax.plot(A, B_par_A(A), c=GRIS, ls="--", lw=1.4, label="formule approchée (modèle de la goutte liquide)")
for nom, (a_, b_) in reel.items():
    ax.plot(a_, b_, "o", c=ORANGE if nom in ("⁵⁶Fe",) else BLEU, ms=6)
    dec = {"¹²C": (-22, 6), "¹⁶O": (4, -14), "⁴He": (6, -3), "²H": (6, 0), "³He": (6, -3), "⁶Li": (6, -3),
           "⁵⁶Fe": (-6, 8), "¹²⁰Sn": (-8, 8), "²⁰⁸Pb": (-8, 8), "²³⁵U": (-8, 8)}[nom]
    ax.annotate(nom, (a_, b_), textcoords="offset points", xytext=dec, fontsize=9)
ax.axvspan(0, 56, color="#dbeafe", alpha=.5, lw=0)
ax.axvspan(56, 250, color="#fee2e2", alpha=.5, lw=0)
ax.text(28, 1.0, "FUSION\n(noyaux légers)", ha="center", color=BLEU, fontweight="bold")
ax.text(150, 1.0, "FISSION (noyaux lourds)", ha="center", color=ROUGE, fontweight="bold")
ax.set_xlim(0, 250); ax.set_ylim(0, 10)
ax.set_xlabel("nombre de nucléons A (protons + neutrons)"); ax.set_ylabel("énergie de liaison par nucléon (MeV)")
ax.legend(frameon=False, loc="lower right", fontsize=8)
save_static("energie_liaison", fig)
