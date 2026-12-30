# Frequence et energie d'un photon selon sa couleur
c = 3e8            # vitesse de la lumiere (m/s)
h = 6.63e-34       # constante de Planck (J.s)
eV = 1.602e-19     # un electron-volt en joules

for couleur, lam_nm in [("rouge", 700), ("vert", 550), ("violet", 400), ("rayons X", 1)]:
    lam = lam_nm * 1e-9
    f = c / lam
    E = h * f / eV
    print(f"{couleur:9s} f = {f:.2e} Hz   E = {E:.2f} eV")
