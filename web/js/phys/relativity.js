// Relativité restreinte (unités où c = 1 sauf mention contraire ; β = v/c).
export const gamma = (beta) => 1 / Math.sqrt(1 - beta * beta);
// Transformation de Lorentz : événement (x, t) du repère R → repère R' en mouvement à β le long de x
export const lorentz = (x, t, beta) => { const g = gamma(beta); return { x: g * (x - beta * t), t: g * (t - beta * x) }; };
export const interval = (x, t) => t * t - x * x;                    // invariant (c=1)
// Horloge à lumière (miroirs distants de L) : tic au repos T0 = 2L/c ; vu en mouvement T = γ T0
export const lightClockTick = (L, beta) => ({ rest: 2 * L, moving: 2 * L * gamma(beta) });
// Contraction des longueurs : L = L0/γ
export const contracted = (L0, beta) => L0 / gamma(beta);
// Simultanéité : deux événements simultanés dans R (Δt=0, Δx = D) ont Δt' = −γ β D dans R'
export const simultaneityShift = (D, beta) => -gamma(beta) * beta * D;
// Paradoxe des jumeaux : aller à β sur une distance D (années-lumière), retour à même vitesse (demi-tour instantané)
export function twins(D, beta) {
  const tEarth = (2 * D) / beta, tTraveller = tEarth / gamma(beta);
  return { tEarth, tTraveller, gamma: gamma(beta) };
}
// Effet Doppler relativiste longitudinal (source qui s'éloigne si beta>0) : f_obs/f_src
export const doppler = (beta) => Math.sqrt((1 - beta) / (1 + beta));
// Éclairs au bout d'un train de longueur propre Lp (Einstein) : vus simultanés par l'observateur au sol,
// l'observateur au milieu du train voit l'éclair avant (Δt' = γ β Lp /... ) → renvoie les instants dans le train
export function trainFlashes(Lp, beta) {
  const g = gamma(beta), xs = [-Lp / (2 * g), Lp / (2 * g)];       // éclairs simultanés (t=0) dans le repère du sol
  return xs.map((x) => lorentz(x, 0, beta));                       // coordonnées dans le repère du train
}
