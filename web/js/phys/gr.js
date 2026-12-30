// Relativité générale — éléments quantitatifs.
// (1) Mercure : intégration d'une orbite avec la correction relativiste du premier ordre (1PN)
//     a = −GM r̂/r² · (1 + K·3h²/(c²r²)),  h = |r × v|, K = facteur d'amplification (K = 1 : valeur réelle).
//     Cette forme reproduit la précession de Schwarzschild  Δφ = 6πGM / (c² a (1−e²)) par orbite.
// Unités : UA, an, masse solaire (GM = 4π² UA³/an²), c = 63241,077 UA/an.
export const GM = 4 * Math.PI * Math.PI;
export const C_AU_YR = 63241.077;
export const MERCURY = { a: 0.38709893, e: 0.20563069, period: 0.2408467 };
export const precessionPerOrbit = (a, e, K = 1) => K * (6 * Math.PI * GM) / (C_AU_YR ** 2 * a * (1 - e * e)); // rad
// Précession séculaire de Mercure en secondes d'arc par siècle (valeur GR attendue ≈ 42,98″)
export const mercuryArcsecPerCentury = () => precessionPerOrbit(MERCURY.a, MERCURY.e) * (100 / MERCURY.period) * (180 / Math.PI) * 3600;
export function accel(x, y, vx, vy, K) {
  const r2 = x * x + y * y, r = Math.sqrt(r2), h = x * vy - y * vx;
  const f = -GM / (r2 * r) * (1 + K * 3 * h * h / (C_AU_YR ** 2 * r2));
  return [f * x, f * y];
}
export function stepRK4(s, dt, K) {                                 // s = [x,y,vx,vy]
  const f = (u) => { const a = accel(u[0], u[1], u[2], u[3], K); return [u[2], u[3], a[0], a[1]]; };
  const add = (u, k, m) => u.map((v, i) => v + m * k[i]);
  const k1 = f(s), k2 = f(add(s, k1, dt / 2)), k3 = f(add(s, k2, dt / 2)), k4 = f(add(s, k3, dt));
  return s.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}
// État initial au périhélie (a, e) : vitesse maximale
export function initialPerihelion(a, e) {
  const rp = a * (1 - e), vp = Math.sqrt(GM * (1 + e) / (a * (1 - e)));
  return [rp, 0, 0, vp];
}
// Intègre n orbites et renvoie les angles des périhélies successifs (rad), par interpolation parabolique de r(t)
export function perihelionAngles(a, e, K, nOrbits, stepsPerOrbit = 6000) {
  const T = 2 * Math.PI * Math.sqrt(a ** 3 / GM), dt = T / stepsPerOrbit;
  let s = initialPerihelion(a, e);
  const ang = (u) => Math.atan2(u[1], u[0]);
  const out = [ang(s)];
  let hist = [s, s, s];                                             // trois états consécutifs (i−1, i, i+1)
  for (let i = 0; i < nOrbits * stepsPerOrbit * 1.05 && out.length <= nOrbits; i++) {
    const nxt = stepRK4(hist[2], dt, K);
    hist = [hist[1], hist[2], nxt];
    const r = hist.map((u) => Math.hypot(u[0], u[1]));
    if (i > stepsPerOrbit / 4 && r[1] < r[0] && r[1] <= r[2]) {
      const den = r[0] - 2 * r[1] + r[2], f = den !== 0 ? (0.5 * (r[0] - r[2])) / den : 0;
      let d1 = ang(hist[2]) - ang(hist[0]); if (d1 > Math.PI) d1 -= 2 * Math.PI; if (d1 < -Math.PI) d1 += 2 * Math.PI;
      let th = ang(hist[1]) + f * d1 / 2;
      let diff = th - out[0]; while (diff < -Math.PI) diff += 2 * Math.PI; while (diff > Math.PI) diff -= 2 * Math.PI;
      out.push(out[0] + diff);
    }
  }
  return out;
}
// (2) Déviation de la lumière rasant le Soleil : relativité générale 4GM/(c²R) (le double du calcul « newtonien »)
export const SUN_R_AU = 0.00465047;
export const lightDeflectionArcsec = (factor = 2) => factor * (2 * GM) / (C_AU_YR ** 2 * SUN_R_AU) * (180 / Math.PI) * 3600; // factor 1 = newtonien, 2 = RG
// (3) Dilatation gravitationnelle : fraction de ralentissement à l'altitude h au-dessus de la Terre (champ faible)
export const gravitationalRate = (g, h, c = 299792458) => (g * h) / (c * c);
