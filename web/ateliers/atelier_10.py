# Les charges des quarks : le proton et le neutron
from fractions import Fraction as F

u, d = F(2, 3), F(-1, 3)
print("proton  (uud) :", 2 * u + d)
print("neutron (udd) :", u + 2 * d)
