# Defaut de masse et energie de liaison de l'helium 4
u_MeV = 931.494                       # 1 u en MeV/c^2
mp, mn, mHe = 1.007276, 1.008665, 4.001506   # masses en u

defaut = 2 * mp + 2 * mn - mHe
E = defaut * u_MeV
print(f"defaut de masse = {defaut:.6f} u")
print(f"energie de liaison = {E:.1f} MeV, soit {E / 4:.2f} MeV par nucleon")
