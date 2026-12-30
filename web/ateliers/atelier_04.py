# Les raies de l'hydrogene qui arrivent sur le niveau n = 2
def E(n):
    return -13.6 / n**2          # energie du niveau n (eV)

for haut in (3, 4, 5, 6):
    dE = E(haut) - E(2)          # energie du photon emis
    print(f"{haut} -> 2 : E = {dE:.2f} eV, lambda = {1240 / dE:.0f} nm")
