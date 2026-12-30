# Le jeu d'Alice et Bob : on teste toutes les strategies classiques
import itertools, math

meilleur = 0
for a0, a1, b0, b1 in itertools.product([0, 1], repeat=4):
    A = {0: a0, 1: a1}                # reponse d'Alice selon sa carte
    B = {0: b0, 1: b1}                # reponse de Bob selon sa carte
    gagnes = 0
    for x in (0, 1):
        for y in (0, 1):
            if (A[x] ^ B[y]) == (x & y):
                gagnes += 1
    meilleur = max(meilleur, gagnes / 4)

print("meilleure strategie classique :", meilleur)
print("avec intrication quantique   :", round(math.cos(math.pi / 8) ** 2, 3))
