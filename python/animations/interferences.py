"""Séance 3 — deux sources d'ondes circulaires : les ondes se renforcent ou
s'annulent. 24 images = une période complète (boucle parfaite)."""
import numpy as np
from common import *

lam, d, XM = 1.0, 3.0, 14.0
k = 2 * np.pi / lam
x = np.linspace(0, XM, 400); y = np.linspace(-7, 7, 400)
X, Y = np.meshgrid(x, y)
r1 = np.maximum(np.hypot(X, Y - d / 2), 1.2)
r2 = np.maximum(np.hypot(X, Y + d / 2), 1.2)
NF = 24
phis = np.linspace(0, 2 * np.pi, NF, endpoint=False)


def field(phi):
    return np.cos(k * r1 - phi) / np.sqrt(r1) + np.cos(k * r2 - phi) / np.sqrt(r2)


I_screen = np.mean([field(p)[:, -1] ** 2 for p in phis], axis=0)


def frame(i):
    fig, (a, b) = plt.subplots(1, 2, figsize=(8, 3.8), constrained_layout=True,
                               gridspec_kw={"width_ratios": [3.2, 1]}, sharey=True)
    a.imshow(field(phis[i]), extent=[0, XM, -7, 7], origin="lower",
             cmap="coolwarm", vmin=-1.3, vmax=1.3, aspect="auto")
    a.plot([0, 0], [-d / 2, d / 2], "o", c="black", ms=6)
    a.axvline(XM - 0.05, c="black", lw=2)
    a.set_xlabel("x"); a.set_ylabel("y"); a.set_title("Deux sources, deux ondes")
    b.fill_betweenx(y, I_screen, color=ORANGE, alpha=.8)
    b.set_xlabel("intensité sur l'écran"); b.set_title("Ce qu'on voit")
    b.set_xticks([])
    return fig


if __name__ == "__main__":
    export_animation("interferences", frame, NF, fps=12, hold_last=0)
