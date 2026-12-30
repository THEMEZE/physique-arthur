# L'annee-lumiere et quelques distances
c = 299792.458                                    # km/s
annee_lumiere = c * 3600 * 24 * 365.25            # km
print(f"1 annee-lumiere = {annee_lumiere:.3e} km")

for nom, al in [("Soleil", 1.58e-5), ("Proxima du Centaure", 4.24), ("Andromede", 2.5e6)]:
    print(f"{nom:20s} {al:.3g} al = {al * annee_lumiere:.2e} km")
