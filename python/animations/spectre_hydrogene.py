"""Séance 4 — spectre de raies de l'hydrogène (série de Balmer) calculé avec la
formule de Rydberg : 1/λ = R (1/2² - 1/n²)."""
import numpy as np
from common import *

R = 1.09678e7  # m^-1


def wavelength_to_rgb(wl):
    if 380 <= wl < 440: r, g, b = -(wl - 440) / 60, 0, 1
    elif wl < 490: r, g, b = 0, (wl - 440) / 50, 1
    elif wl < 510: r, g, b = 0, 1, -(wl - 510) / 20
    elif wl < 580: r, g, b = (wl - 510) / 70, 1, 0
    elif wl < 645: r, g, b = 1, -(wl - 645) / 65, 0
    elif wl <= 750: r, g, b = 1, 0, 0
    else: r, g, b = 0, 0, 0
    f = 0.35 + 0.65 * min(1, (wl - 380) / 40, (780 - wl) / 100) if 380 <= wl <= 780 else 0
    return tuple(np.clip(np.array([r, g, b]) * f, 0, 1))


raies = {n: 1e9 / (R * (1 / 4 - 1 / n ** 2)) for n in (3, 4, 5, 6)}
fig, (a, b) = plt.subplots(2, 1, figsize=(8, 3.4), constrained_layout=True)
wl = np.linspace(380, 750, 800)
cont = np.array([[wavelength_to_rgb(w) for w in wl]])
a.imshow(np.repeat(cont, 40, axis=0), extent=[380, 750, 0, 1], aspect="auto")
for w in raies.values():
    a.axvline(w, c="black", lw=2.5)
a.set_title("Lumière blanche traversant de l'hydrogène : raies noires"); a.set_yticks([])
b.set_facecolor("black"); b.set_xlim(380, 750); b.set_yticks([])
for n, w in raies.items():
    b.axvline(w, c=wavelength_to_rgb(w), lw=3)
    b.text(w, .5, f"{n}→2\n{w:.0f} nm", color="white", ha="center", va="center", fontsize=8,
           bbox=dict(fc="black", ec="none", pad=1))
b.set_title("Hydrogène chauffé : raies brillantes"); b.set_xlabel("longueur d'onde (nm)")
b.spines[:].set_visible(False)
save_static("spectre_hydrogene", fig)
