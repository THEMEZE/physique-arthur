"""Séance 8 — 400 noyaux radioactifs : chacun a la même chance de se désintégrer,
mais on ne sait jamais lequel partira. 33 images (t = 0 à 4 demi-vies)."""
import numpy as np
from common import *

N0, SIDE, T, DT, NF = 400, 20, 1.0, 0.125, 33
rng = np.random.default_rng(11)
p = 1 - 2 ** (-DT / T)                       # proba de désintégration par pas
alive = np.ones(N0, bool)
states, counts = [alive.copy()], [N0]
for _ in range(NF - 1):
    alive = alive & (rng.random(N0) >= p)
    states.append(alive.copy())
    counts.append(int(alive.sum()))
xs, ys = [a.ravel() for a in np.meshgrid(range(SIDE), range(SIDE))]
tt = np.linspace(0, 4, 200)


def frame(i):
    fig, (a, b) = plt.subplots(1, 2, figsize=(8, 3.8), constrained_layout=True,
                               gridspec_kw={"width_ratios": [1, 1.25]})
    s = states[i]
    a.scatter(xs[~s], ys[~s], s=70, c="#d1d5db", edgecolor="white")
    a.scatter(xs[s], ys[s], s=70, c=ORANGE, edgecolor="white")
    a.set_aspect("equal"); a.axis("off")
    a.set_title(f"Noyaux restants : {counts[i]}")
    b.plot(tt, N0 * 2 ** (-tt / T), "--", c=GRIS, label="prévision $N_0\\,2^{-t/T}$")
    b.plot(np.arange(i + 1) * DT, counts[: i + 1], "o", c=ORANGE, ms=4, label="notre simulation")
    for k in (1, 2, 3):
        b.axvline(k, c="#e5e7eb", zorder=0)
    b.set_xlim(0, 4); b.set_ylim(0, 420)
    b.set_xticks(range(5)); b.set_xlabel("temps (en demi-vies)")
    b.set_ylabel("nombre de noyaux"); b.legend(frameon=False, loc="upper right")
    b.set_title(f"t = {i * DT:.2f} demi-vie")
    return fig


if __name__ == "__main__":
    export_animation("radioactivite", frame, NF, fps=6)
