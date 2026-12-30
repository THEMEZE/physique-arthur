# Les tailles, en puissances de dix
fourmi = 3e-3        # metres
atome = 1e-10
print("atomes alignes sur une fourmi :", fourmi / atome)

objets = [("humain", 1.7), ("fourmi", 3e-3), ("virus", 1e-7),
          ("atome", 1e-10), ("noyau", 1e-15)]
for nom, taille in objets:
    print(f"{nom:8s} {taille:8.1e} m = {taille / 1e-15:.1e} fois le noyau")
