// Symétries et particules : Noether, décuplet baryonique de Gell-Mann, prédictions successives, modèle standard.
export const NOETHER = [
  { sym: 'translation dans le temps', cons: 'énergie' }, { sym: 'translation dans l’espace', cons: 'quantité de mouvement' },
  { sym: 'rotation dans l’espace', cons: 'moment cinétique' }, { sym: 'transformation de Lorentz (boost)', cons: 'position du centre d’énergie' },
  { sym: 'changement de phase de la fonction d’onde (U(1))', cons: 'charge électrique' }, { sym: 'symétrie de couleur SU(3)', cons: 'charge de couleur' },
];
// décuplet baryonique (spin 3/2) : S = étrangeté, masses en MeV (Ω⁻ : valeur mesurée 1672,45)
export const DECUPLET = [
  { nom: 'Δ', S: 0, I3: [-1.5, -0.5, 0.5, 1.5], m: 1232 }, { nom: 'Σ*', S: -1, I3: [-1, 0, 1], m: 1385 },
  { nom: 'Ξ*', S: -2, I3: [-0.5, 0.5], m: 1530 }, { nom: 'Ω⁻', S: -3, I3: [0], m: 1672.45 },
];
export const gellMannNishijima = (I3, S, B = 1) => I3 + (B + S) / 2;                      // Q
export function predictOmega() {                                                      // espacement constant entre les lignes (Gell-Mann, 1962)
  const k = DECUPLET.slice(0, 3), step = (k[2].m - k[0].m) / 2; return { step, mass: k[2].m + step };
}
// prédictions successives de la théorie (année de la prédiction, de la découverte)
export const PREDICTIONS = [
  { objet: 'positron', pred: 1931, qui: 'Dirac', dec: 1932, ou: 'Anderson (rayons cosmiques)' },
  { objet: 'neutrino', pred: 1930, qui: 'Pauli', dec: 1956, ou: 'Cowan et Reines (réacteur)' },
  { objet: 'pion', pred: 1935, qui: 'Yukawa', dec: 1947, ou: 'Powell, Lattes (émulsions)' },
  { objet: 'baryon Ω⁻', pred: 1962, qui: 'Gell-Mann', dec: 1964, ou: 'Brookhaven (chambre à bulles)' },
  { objet: 'quark charmé', pred: 1970, qui: 'Glashow, Iliopoulos, Maiani', dec: 1974, ou: 'SLAC et Brookhaven (J/ψ)' },
  { objet: 'bosons W et Z', pred: 1968, qui: 'Glashow, Weinberg, Salam', dec: 1983, ou: 'CERN (UA1, UA2)' },
  { objet: 'quark top', pred: 1973, qui: 'Kobayashi, Maskawa', dec: 1995, ou: 'Fermilab (CDF, D0)' },
  { objet: 'boson de Higgs', pred: 1964, qui: 'Englert, Brout, Higgs', dec: 2012, ou: 'CERN (ATLAS, CMS)' },
  { objet: 'ondes gravitationnelles', pred: 1916, qui: 'Einstein', dec: 2015, ou: 'LIGO' },
];
// modèle standard : [nom, symbole, famille, spin, masse en MeV, rôle]
export const STANDARD_MODEL = [
  ['up', 'u', 'quark', 0.5, 2.16, 'matière'], ['down', 'd', 'quark', 0.5, 4.67, 'matière'], ['charm', 'c', 'quark', 0.5, 1270, 'matière'], ['strange', 's', 'quark', 0.5, 93.4, 'matière'], ['top', 't', 'quark', 0.5, 172760, 'matière'], ['bottom', 'b', 'quark', 0.5, 4180, 'matière'],
  ['électron', 'e', 'lepton', 0.5, 0.511, 'matière'], ['muon', 'μ', 'lepton', 0.5, 105.66, 'matière'], ['tau', 'τ', 'lepton', 0.5, 1776.86, 'matière'], ['neutrinos', 'ν', 'lepton', 0.5, 0, 'matière'],
  ['photon', 'γ', 'boson de jauge', 1, 0, 'électromagnétisme'], ['gluon', 'g', 'boson de jauge', 1, 0, 'interaction forte'], ['W', 'W±', 'boson de jauge', 1, 80379, 'interaction faible'], ['Z', 'Z', 'boson de jauge', 1, 91188, 'interaction faible'],
  ['Higgs', 'H', 'boson scalaire', 0, 125250, 'masse des particules élémentaires'],
];
export const isFermion = (spin) => Math.abs(spin * 2 - Math.round(spin * 2)) < 1e-9 && Math.round(spin * 2) % 2 === 1;
