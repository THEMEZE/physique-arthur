# Le rapport neutrons / protons de quelques noyaux
noyaux = {"H-1": (1, 0), "H-2": (1, 1), "He-4": (2, 2), "C-12": (6, 6),
          "Fe-56": (26, 30), "Pb-208": (82, 126), "U-238": (92, 146)}

for nom, (Z, N) in noyaux.items():
    print(f"{nom:7s} A = {Z + N:3d}   N/Z = {N / Z:.2f}")
