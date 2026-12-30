// Évolution des trois constantes de couplage (une boucle) : 1/α_i(μ) = 1/α_i(M_Z) − b_i/(2π) ln(μ/M_Z), avec ou sans supersymétrie.
export const MZ = 91.1876;                                          // GeV
export const ALPHA_INV_MZ = [59.0, 29.6, 8.47];                     // U(1) (normalisation GUT), SU(2), SU(3)
export const B = { sm: [41 / 10, -19 / 6, -7], susy: [33 / 5, 1, -3] };
export const alphaInv = (i, mu, model = 'sm') => ALPHA_INV_MZ[i] - (B[model][i] / (2 * Math.PI)) * Math.log(mu / MZ);
export function crossing(i, j, model = 'sm') {                     // échelle (GeV) où 1/α_i = 1/α_j
  const t = (2 * Math.PI * (ALPHA_INV_MZ[i] - ALPHA_INV_MZ[j])) / (B[model][i] - B[model][j]); return { mu: MZ * Math.exp(t), alphaInv: alphaInv(i, MZ * Math.exp(t), model) };
}
export const spread = (mu, model) => { const v = [0, 1, 2].map((i) => alphaInv(i, mu, model)); return (Math.max(...v) - Math.min(...v)) / (v.reduce((a, b) => a + b, 0) / 3); };
// échelle de Planck
const G = 6.6743e-11, hbar = 1.054571817e-34, c = 299792458;
export const planckLength = Math.sqrt((hbar * G) / c ** 3), planckTime = planckLength / c, planckEnergyGeV = Math.sqrt((hbar * c ** 5) / G) / 1.602176634e-10;
export const STRING_DIMENSIONS = { bosonique: 26, supercordes: 10, 'théorie M': 11 };
