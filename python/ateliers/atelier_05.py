# La mesure donne 0 ou 1 au hasard ; la frequence revele la probabilite
import numpy as np

rng = np.random.default_rng(0)
p1 = 0.3                              # probabilite de mesurer 1

for n in (10, 100, 1000, 100000):
    mesures = rng.random(n) < p1      # True = on a mesure 1
    print(f"{n:6d} mesures -> frequence de 1 = {mesures.mean():.3f}")
