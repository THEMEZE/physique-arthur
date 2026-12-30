# Dilatation du temps : combien d'annees passent sur Terre ?
import math

for beta in (0.1, 0.5, 0.9, 0.99, 0.999):          # v / c
    gamma = 1 / math.sqrt(1 - beta**2)
    print(f"v = {beta} c   gamma = {gamma:6.3f}   10 ans a bord = {10 * gamma:6.1f} ans sur Terre")
