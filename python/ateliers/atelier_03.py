# Des electrons un par un : la figure d'interferences apparait
import numpy as np
import matplotlib.pyplot as plt

rng = np.random.default_rng(1)

def intensite(y):
    return np.cos(2 * np.pi * 5 * y) ** 2 * np.sinc(1.6 * y) ** 2

n = 2000                                   # nombre d'electrons
y = rng.uniform(-1, 1, 200000)             # positions possibles
impacts = y[rng.random(y.size) < intensite(y)][:n]

plt.hist(impacts, bins=80, density=True)
plt.xlabel("position sur l'ecran")
plt.title(f"{n} electrons")
plt.show()
