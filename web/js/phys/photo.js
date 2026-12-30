// Effet photoélectrique : modèle d'Einstein (photons) vs prédiction de l'onde classique.
import { h, c, e, hc_eVnm } from './consts.js';

// Travaux d'extraction approximatifs (eV) : dépendent de l'état de surface ; ordres de grandeur usuels.
export const MATERIALS = [
  { id: 'Cs', nom: 'Césium', phi: 2.1 },
  { id: 'Na', nom: 'Sodium', phi: 2.3 },
  { id: 'Zn', nom: 'Zinc', phi: 4.3 },
  { id: 'Cu', nom: 'Cuivre', phi: 4.7 },
  { id: 'Pt', nom: 'Platine', phi: 5.6 },
];
export const photonEnergyEV = (f) => (h * f) / e;                    // E = h f (eV)
export const freqFromNm = (nm) => c / (nm * 1e-9);
export const nmFromFreq = (f) => (c / f) * 1e9;
export const thresholdFreq = (phi) => (phi * e) / h;                  // f0 = φ/h
export const Kmax = (f, phi) => Math.max(0, photonEnergyEV(f) - phi); // eV
export const stoppingPotential = (f, phi) => Kmax(f, phi);            // V (K en eV = V0 en volts)
export const hOverE = h / e;                                          // pente de la droite de Millikan (V/Hz)
// Taux de photons (s⁻¹) pour une puissance lumineuse P (W) à la fréquence f
export const photonRate = (P, f) => P / (h * f);
// Fraction du courant restante pour une tension retardatrice V (allure schématique en (1 - V/V0)²)
export const retardFraction = (V, V0) => (V <= 0 ? 1 : V >= V0 ? 0 : Math.pow(1 - V / V0, 2));
// Tirage de l'énergie cinétique d'un électron émis (eV), distribution compatible avec retardFraction
export function sampleK(f, phi, rng) {
  const K0 = Kmax(f, phi);
  if (K0 <= 0) return 0;
  return K0 * (1 - Math.sqrt(rng.next())) ;                           // inverse de S(s)=(1−s)²... avec s=K/Kmax
}
// Prédiction classique (onde) : l'énergie cédée à un électron croît avec l'intensité et sans seuil ;
// délai d'accumulation t = φ / (I·σ), σ = section efficace géométrique atomique ≈ π(0,1 nm)².
export const SIGMA_ATOM = Math.PI * (1e-10) ** 2;
export const classicalDelay = (phi, I) => (phi * e) / (I * SIGMA_ATOM);   // s ; I en W/m²
// Rendement quantique typique (probabilité d'émission par photon absorbé, ordre de grandeur)
export const QUANTUM_EFFICIENCY = 0.01;
export { hc_eVnm };
