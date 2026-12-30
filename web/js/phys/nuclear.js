// Radioactivité et réaction en chaîne (modèles stochastiques pédagogiques).
export const decayProb = (dt, T12) => 1 - Math.pow(2, -dt / T12);           // proba de désintégration d'un noyau pendant dt
export const remaining = (N0, t, T12) => N0 * Math.pow(2, -t / T12);
export const lambdaOf = (T12) => Math.LN2 / T12;
// Activité (désintégrations par intervalle) : tirage de Poisson, écart-type √N
export function stepDecay(alive, p, rng) {                                  // alive : Uint8Array ; renvoie le nombre de désintégrations
  let k = 0;
  for (let i = 0; i < alive.length; i++) if (alive[i] && rng.next() < p) { alive[i] = 0; k++; }
  return k;
}
// Réaction en chaîne (illustrative) : boîte 1×1, neutrons à vitesse unitaire, libre parcours moyen λ.
// Chaque collision : avec proba pf → fission (ν ∈ {2,3}, moyenne ≈ 2,43), sinon capture. Barres : absorption si traversée.
export class Chain {
  constructor({ rodDepth = 0, rods = 8, mfp = 0.06, pFiss = 0.62, maxN = 4000, rng }) {
    this.maxN = maxN; this.saturated = false;
    this.rng = rng; this.mfp = mfp; this.pFiss = pFiss; this.rodDepth = rodDepth; this.rods = rods;
    this.neutrons = []; this.gen = 0; this.fissions = 0; this.captures = 0; this.leaks = 0; this.absorbedRods = 0;
    this.history = [];
  }
  rodX(i) { return (i + 1) / (this.rods + 1); }
  add(x, y) { const a = 2 * Math.PI * this.rng.next(); this.neutrons.push({ x, y, vx: Math.cos(a), vy: Math.sin(a) }); }
  // Avance d'un pas dt (en unités où la vitesse est 1) ; renvoie les événements pour l'affichage
  step(dt) {
    const ev = [], next = [];
    for (const n of this.neutrons) {
      const ox = n.x;
      n.x += n.vx * dt; n.y += n.vy * dt;
      if (n.x < 0 || n.x > 1 || n.y < 0 || n.y > 1) { this.leaks++; continue; }
      let dead = false;
      for (let i = 0; i < this.rods && !dead; i++) {                         // franchissement d'une barre insérée jusqu'à rodDepth
        const xr = this.rodX(i);
        if ((ox - xr) * (n.x - xr) < 0 && n.y < this.rodDepth) { if (this.rng.next() < 0.97) { this.absorbedRods++; dead = true; ev.push({ t: 'rod', x: n.x, y: n.y }); } }
      }
      if (dead) continue;
      if (this.rng.next() < dt / this.mfp) {                                  // collision avec un noyau
        if (this.rng.next() < this.pFiss) {
          this.fissions++; const nu = this.rng.next() < 0.43 ? 3 : 2;
          ev.push({ t: 'fission', x: n.x, y: n.y });
          for (let k = 0; k < nu; k++) { if (next.length >= this.maxN) { this.saturated = true; break; } const a = 2 * Math.PI * this.rng.next(); next.push({ x: n.x, y: n.y, vx: Math.cos(a), vy: Math.sin(a) }); }
        } else { this.captures++; ev.push({ t: 'capture', x: n.x, y: n.y }); }
      } else next.push(n);
    }
    this.neutrons = next;
    return ev;
  }
}
