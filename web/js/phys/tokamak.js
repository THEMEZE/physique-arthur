// Tokamak : champs magnétiques prescrits + particule test (intégrateur de Boris).
// Champ toroïdal B_φ = B0·R0/R ; champ poloïdal d'un courant plasma Ip uniforme dans le rayon a (loi d'Ampère).
// Ce n'est PAS un code MHD : on suit une particule chargée dans des champs imposés (physique réelle de la gyration et des dérives).
import { e, mD, mu0 } from './consts.js';

export const ITER = { R0: 6.2, a: 2.0, B0: 5.3, Ip: 15e6 };         // ordres de grandeur ITER (m, m, T, A)
export function field(x, y, z, P) {
  const R = Math.hypot(x, y), ex = x / R, ey = y / R;
  const Bphi = (P.B0 * P.R0) / R;                                     // toroïdal (direction φ̂ = (−ey, ex, 0))
  const dR = R - P.R0, r = Math.hypot(dR, z);
  let Bth = 0;
  if (P.Ip > 0 && r > 1e-9) Bth = r <= P.a ? (mu0 * P.Ip * r) / (2 * Math.PI * P.a * P.a) : (mu0 * P.Ip) / (2 * Math.PI * r);
  // θ̂ = (−z/r) R̂ + (dR/r) ẑ
  const thR = -z / (r || 1), thZ = dR / (r || 1);
  return [-ey * Bphi + Bth * thR * ex, ex * Bphi + Bth * thR * ey, Bth * thZ];
}
export const larmorRadius = (Ekev, B, m = mD) => Math.sqrt(2 * m * Ekev * 1e3 * e) / (e * B);
export const thermalSpeed = (Ekev, m = mD) => Math.sqrt((2 * Ekev * 1e3 * e) / m);
export const cyclotronOmega = (B, m = mD) => (e * B) / m;
// Boris : avance (x,v) d'un pas dt dans le champ B(x) (pas de champ électrique)
export function borisStep(s, dt, P, m = mD, q = e) {
  const B = field(s[0], s[1], s[2], P), t = B.map((b) => (q * b * dt) / (2 * m)), t2 = t[0] ** 2 + t[1] ** 2 + t[2] ** 2;
  const sv = t.map((v) => (2 * v) / (1 + t2));
  const v = [s[3], s[4], s[5]];
  const vp = [v[0] + (v[1] * t[2] - v[2] * t[1]), v[1] + (v[2] * t[0] - v[0] * t[2]), v[2] + (v[0] * t[1] - v[1] * t[0])];
  const vn = [v[0] + (vp[1] * sv[2] - vp[2] * sv[1]), v[1] + (vp[2] * sv[0] - vp[0] * sv[2]), v[2] + (vp[0] * sv[1] - vp[1] * sv[0])];
  return [s[0] + vn[0] * dt, s[1] + vn[1] * dt, s[2] + vn[2] * dt, vn[0], vn[1], vn[2]];
}
export const insidePlasma = (s, P) => Math.hypot(Math.hypot(s[0], s[1]) - P.R0, s[2]) < P.a;
// Critère de Lawson (D–T) : n·T·τE ≳ 3×10²¹ keV·s·m⁻³ pour T ≈ 10–20 keV (ordre de grandeur, ignition)
export const LAWSON_TRIPLE = 3e21;
export const tripleProduct = (n, TkeV, tauE) => n * TkeV * tauE;
// Section efficace D–T moyennée (approximation de Wesson, valable ≈ 5–25 keV) en m³/s
export const sigmaV_DT = (TkeV) => 1.1e-24 * TkeV * TkeV;
// Puissance de fusion volumique D–T (W/m³) pour n_D = n_T = n/2, énergie par réaction 17,6 MeV
export const fusionPowerDensity = (n, TkeV) => (n / 2) * (n / 2) * sigmaV_DT(TkeV) * 17.6e6 * e;
export const Q_gain = (Pfus, Pheat) => Pfus / Pheat;
