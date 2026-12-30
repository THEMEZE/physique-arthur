"""Séance 4 — où trouve-t-on l'électron de l'atome d'hydrogène ?
Figure statique (1s, 2s, 2p, 3d) + animation : 2 500 mesures de position pour 2p."""
import numpy as np
from matplotlib.colors import PowerNorm
from common import *

# Unités : rayon de Bohr a0 = 1
psi = {
    "1s": lambda r, c: np.exp(-r) / np.sqrt(np.pi),
    "2s": lambda r, c: (2 - r) * np.exp(-r / 2) / (4 * np.sqrt(2 * np.pi)),
    "2p": lambda r, c: r * c * np.exp(-r / 2) / (4 * np.sqrt(2 * np.pi)),
    "3d": lambda r, c: r ** 2 * (3 * c ** 2 - 1) * np.exp(-r / 3) / (81 * np.sqrt(6 * np.pi)),
}
EXT = {"1s": 6, "2s": 16, "2p": 16, "3d": 26}


def cos_theta(r, z):
    return np.where(r > 0, z / np.maximum(r, 1e-12), 0.0)


def figure_statique():
    fig, axs = plt.subplots(1, 4, figsize=(11, 3.2), constrained_layout=True)
    for ax, (nom, f) in zip(axs, psi.items()):
        L = EXT[nom]
        g = np.linspace(-L, L, 500)
        X, Z = np.meshgrid(g, g)
        R = np.hypot(X, Z)
        D = f(R, cos_theta(R, Z)) ** 2
        ax.imshow(D, extent=[-L, L, -L, L], origin="lower", cmap="Blues", norm=PowerNorm(0.45))
        ax.plot(0, 0, "o", c=ROUGE, ms=3)
        ax.set_title(f"orbitale {nom}"); ax.set_xticks([]); ax.set_yticks([])
        ax.spines[:].set_visible(False)
    save_static("orbitales", fig)


rng = np.random.default_rng(5)


def echantillon_2p(n_max=3000, L=20.0):
    pts = []
    while sum(len(p) for p in pts) < n_max:
        c = rng.uniform(-L, L, (1_000_000, 3))
        r = np.linalg.norm(c, axis=1)
        d = psi["2p"](r, cos_theta(r, c[:, 2])) ** 2
        pts.append(c[rng.random(len(c)) * 0.0031 < d])
    return np.vstack(pts)[:n_max]


P = echantillon_2p()
COUNTS = sorted(set(np.geomspace(1, 2500, 24).astype(int).tolist()))


def frame(i):
    n = COUNTS[i]
    fig, ax = plt.subplots(figsize=(5.2, 4.2), constrained_layout=True)
    ax.scatter(P[:n, 0], P[:n, 2], s=max(3, 40 / n ** 0.5), c=BLEU, alpha=.6, linewidths=0)
    ax.plot(0, 0, "o", c=ROUGE, ms=7)
    ax.set_xlim(-16, 16); ax.set_ylim(-16, 16); ax.set_aspect("equal")
    ax.set_xticks([]); ax.set_yticks([]); ax.spines[:].set_visible(False)
    ax.set_title(f"{n} mesure{'s' if n > 1 else ''} de la position de l'électron (2p)")
    ax.text(0.5, -0.02, "point rouge = noyau", transform=ax.transAxes, ha="center", va="top", fontsize=8, color=ROUGE)
    return fig


if __name__ == "__main__":
    figure_statique()
    export_animation("orbitale_2p", frame, len(COUNTS), fps=4, hold_last=2000)
