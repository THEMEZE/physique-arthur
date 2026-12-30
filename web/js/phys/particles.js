// Table de particules et vérification des lois de conservation (charge Q, baryonique B, leptoniques Le, Lmu).
const P = (nom, sym, Q, B, L, spin, m, type) => ({ nom, sym, Q, B, Le: L[0], Lmu: L[1], Ltau: L[2], spin, m, type });
export const PARTICLES = {
  e: P('électron', 'e⁻', -1, 0, [1, 0, 0], 0.5, 0.511, 'lepton'), ep: P('positron', 'e⁺', 1, 0, [-1, 0, 0], 0.5, 0.511, 'lepton'),
  mu: P('muon', 'μ⁻', -1, 0, [0, 1, 0], 0.5, 105.66, 'lepton'), mup: P('antimuon', 'μ⁺', 1, 0, [0, -1, 0], 0.5, 105.66, 'lepton'),
  nue: P('neutrino électronique', 'νₑ', 0, 0, [1, 0, 0], 0.5, 0, 'lepton'), anue: P('antineutrino électronique', 'ν̄ₑ', 0, 0, [-1, 0, 0], 0.5, 0, 'lepton'),
  numu: P('neutrino muonique', 'ν_μ', 0, 0, [0, 1, 0], 0.5, 0, 'lepton'), anumu: P('antineutrino muonique', 'ν̄_μ', 0, 0, [0, -1, 0], 0.5, 0, 'lepton'),
  gamma: P('photon', 'γ', 0, 0, [0, 0, 0], 1, 0, 'boson'),
  p: P('proton', 'p', 1, 1, [0, 0, 0], 0.5, 938.27, 'hadron'), n: P('neutron', 'n', 0, 1, [0, 0, 0], 0.5, 939.57, 'hadron'), ap: P('antiproton', 'p̄', -1, -1, [0, 0, 0], 0.5, 938.27, 'hadron'),
  pip: P('pion +', 'π⁺', 1, 0, [0, 0, 0], 0, 139.57, 'hadron'), pim: P('pion −', 'π⁻', -1, 0, [0, 0, 0], 0, 139.57, 'hadron'), pi0: P('pion 0', 'π⁰', 0, 0, [0, 0, 0], 0, 134.98, 'hadron'),
};
export function checkProcess(inKeys, outKeys) {
  const sum = (keys, f) => keys.reduce((s, k) => s + PARTICLES[k][f], 0), res = { quantities: {}, reasons: [] };
  for (const [f, lab] of [['Q', 'charge électrique'], ['B', 'nombre baryonique'], ['Le', 'nombre leptonique électronique'], ['Lmu', 'nombre leptonique muonique']]) {
    const a = sum(inKeys, f), b = sum(outKeys, f); res.quantities[f] = [a, b]; if (a !== b) res.reasons.push(`${lab} non conservé(e) (${a} → ${b})`); }
  const Ein = sum(inKeys, 'm'), Eout = sum(outKeys, 'm'); res.mass = [Ein, Eout];
  if (inKeys.length === 1 && Eout > Ein + 1e-9) res.reasons.push(`énergie insuffisante : les produits (${Eout.toFixed(1)} MeV) sont plus lourds que la particule (${Ein.toFixed(1)} MeV)`);
  res.allowed = res.reasons.length === 0;
  const all = [...inKeys, ...outKeys], hasNu = all.some((k) => /nu/.test(k)), hadrons = all.some((k) => PARTICLES[k].type === 'hadron');
  res.interaction = !res.allowed ? '—' : hasNu ? 'faible' : all.includes('gamma') ? 'électromagnétique' : hadrons && outKeys.length > 1 && !all.some((k) => PARTICLES[k].Q !== 0) ? 'forte' : 'électromagnétique (ou forte)';
  return res;
}
export const HIGGS_V = 246000;
export const yukawa = (mMeV) => (mMeV * Math.SQRT2) / HIGGS_V;
export const PROTON = { total: 938.27, quarksUUD: 2 * 2.16 + 4.67 };
