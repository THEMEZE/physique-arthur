# Desintegration : a chaque demi-vie, chaque noyau a une chance sur deux de partir
import numpy as np

rng = np.random.default_rng(2)
N = 1000
for demi_vie in range(7):
    print(f"apres {demi_vie} demi-vie(s) : {N} noyaux (prevision : {1000 / 2**demi_vie:.0f})")
    N = rng.binomial(N, 0.5)          # chacun survit avec probabilite 1/2
