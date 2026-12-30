"""Séance 9 — fusion deutérium + tritium -> hélium 4 + neutron (+ 17,6 MeV). 32 images."""
import numpy as np
from matplotlib.patches import Circle
from common import *

NF = 32
KEY = [0, 14, 18, 31]
# chaque nucléon : (type, [(x,y) à chaque image-clé])
NUC = [
    ("p", [(-8.45, 0), (-1.25, 0), (-.65, .65), (-2.8, .1)]),     # proton du deutérium
    ("n", [(-7.55, 0), (-.35, 0), (.65, .65), (-2.0, .1)]),       # neutron du deutérium
    ("p", [(8.0, .5), (1.3, .45), (-.65, -.65), (-2.8, -.6)]),    # proton du tritium
    ("n", [(8.9, -.45), (1.3, -.45), (.65, -.65), (-2.0, -.6)]),  # neutron du tritium
    ("n", [(7.5, 0), (.4, 0), (0, 0), (9.5, 1.0)]),             # neutron qui s'échappe
]
rng = np.random.default_rng(2)
JIT = rng.normal(0, .07, (NF, len(NUC), 2))


def pos(k, i):
    pts = np.array(NUC[k][1])
    x = np.interp(i, KEY, pts[:, 0]); y = np.interp(i, KEY, pts[:, 1])
    if 14 <= i <= 19:
        x += JIT[i, k, 0]; y += JIT[i, k, 1]
    return x, y


def frame(i):
    fig, ax = plt.subplots(figsize=(8, 3.3), constrained_layout=True)
    if 15 <= i <= 22:
        ax.add_patch(Circle((0, 0), 1.2 + (i - 15) * .75, color="#fde68a", alpha=max(0, .75 - (i - 15) * .1), lw=0))
    for k, (typ, _) in reversed(list(enumerate(NUC))):
        x, y = pos(k, i)
        ax.add_patch(Circle((x, y), .5, fc=ROUGE if typ == "p" else "#4b5563", ec="white", lw=1))
    ax.set_xlim(-11, 11); ax.set_ylim(-3.2, 3.2); ax.set_aspect("equal"); ax.axis("off")
    if i < 14:
        t = "Deutérium + Tritium : deux noyaux lancés l'un vers l'autre"
    elif i < 20:
        t = "FUSION !"
    else:
        t = "Hélium 4 + neutron rapide + énergie (≈ 17,6 MeV)"
    ax.set_title(t, color=ORANGE if 14 <= i < 20 else "black")
    ax.text(-10.8, -3.0, "● proton   ", color=ROUGE, fontsize=9, va="bottom")
    ax.text(-8.0, -3.0, "● neutron", color="#4b5563", fontsize=9, va="bottom")
    return fig


if __name__ == "__main__":
    export_animation("fusion", frame, NF, fps=8, hold_last=2000)
