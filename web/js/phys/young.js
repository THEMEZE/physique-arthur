// Fentes de Young en approximation de Fraunhofer (λ ≪ d, a ; écran lointain).
// Chaque fente j (largeur a, position ±d/2) donne une amplitude ψ_j(y) = sinc(π a y/λL)·exp(±iπ d y/λL).
import { makeSampler } from './rng.js';
import { h, me, e } from './consts.js';

export const sinc = (x) => (Math.abs(x) < 1e-8 ? 1 : Math.sin(x) / x);

// p = {lambda, d, a, L, slit1:bool, slit2:bool, V: visibilité 0..1 (1 = aucune information de chemin)}
export function amplitudes(y, p) {
  const k = (Math.PI * y) / (p.lambda * p.L);
  const env = sinc(k * p.a);
  const ph = k * p.d;                           // déphasage ±ph de chaque fente
  return {
    r1: p.slit1 ? env * Math.cos(-ph) : 0, i1: p.slit1 ? env * Math.sin(-ph) : 0,
    r2: p.slit2 ? env * Math.cos(+ph) : 0, i2: p.slit2 ? env * Math.sin(+ph) : 0,
  };
}
// Somme des amplitudes (quantique) avec visibilité V : |ψ1|² + |ψ2|² + V·2Re(ψ1*ψ2)
export function intensity(y, p) {
  const A = amplitudes(y, p);
  const I1 = A.r1 * A.r1 + A.i1 * A.i1, I2 = A.r2 * A.r2 + A.i2 * A.i2;
  const cross = 2 * (A.r1 * A.r2 + A.i1 * A.i2);
  return I1 + I2 + (p.V ?? 1) * cross;
}
// Somme des probabilités : chaque particule passe par UNE fente (sans interférence)
export function intensityAdditive(y, p) {
  const A = amplitudes(y, p);
  return A.r1 * A.r1 + A.i1 * A.i1 + A.r2 * A.r2 + A.i2 * A.i2;
}
export const fringeSpacing = (p) => (p.lambda * p.L) / p.d;
export const envelopeZero = (p) => (p.lambda * p.L) / p.a;       // premier zéro de l'enveloppe de diffraction
// Longueur d'onde de de Broglie d'un électron accéléré sous V volts (non relativiste ; relativiste léger)
export function deBroglieElectron(Vacc) {
  const E = e * Vacc;
  return h / Math.sqrt(2 * me * E * (1 + E / (2 * me * 299792458 ** 2)));
}
// Tableau de densité sur [-ymax, ymax] et échantillonneur
export function buildScreen(p, ymax, n = 2400, fn = intensity) {
  const ys = new Float64Array(n), I = new Float64Array(n);
  for (let i = 0; i < n; i++) { ys[i] = -ymax + (2 * ymax * i) / (n - 1); I[i] = fn(ys[i], p); }
  let tot = 0; for (let i = 0; i < n; i++) tot += I[i];
  const dy = (2 * ymax) / (n - 1);
  return { ys, I, tot, dy, sampler: tot > 0 ? makeSampler(ys, I) : null };
}
// Limite de Englert : V² + D² ≤ 1 (D : distinguabilité du chemin) → visibilité maximale
export const visibilityMax = (D) => Math.sqrt(Math.max(0, 1 - D * D));
