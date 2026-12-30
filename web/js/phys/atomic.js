// Expériences-clés : Compton, Davisson–Germer, Franck–Hertz.
import { h, c, e, me } from './consts.js';
export const comptonShift = (theta) => (h / (me * c)) * (1 - Math.cos(theta));
export const comptonWavelength = h / (me * c);
export const comptonEnergyRatio = (E_keV, theta) => 1 / (1 + (E_keV / 511) * (1 - Math.cos(theta)));
export const deBroglieV = (V) => h / Math.sqrt(2 * me * e * V);
export const gratingAngle = (D, lambda, n = 1) => (n * lambda <= D ? Math.asin((n * lambda) / D) : NaN);   // D sin φ = n λ
export function franckHertzCurrent(U, rng, { n = 600, dE = 4.9, L = 1, lam = 0.1, retard = 1.5, steps = 400 } = {}) {
  let ok = 0; const dx = L / steps;
  for (let k = 0; k < n; k++) { let K = 0.3 * rng.next();
    for (let s = 0; s < steps; s++) { K += (U / L) * dx; if (K >= dE && rng.next() < dx / lam) K -= dE; }
    if (K > retard) ok++; }
  return ok / n;
}
