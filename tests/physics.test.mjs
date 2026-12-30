// Tests de la physique (node --test tests/). Chaque test compare à une valeur connue ou à une identité exacte.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../web/js/phys/consts.js';
import { Rng, makeSampler } from '../web/js/phys/rng.js';
import * as P from '../web/js/phys/planck.js';
import * as Y from '../web/js/phys/young.js';
import * as PH from '../web/js/phys/photo.js';
import * as H from '../web/js/phys/hydrogen.js';
import * as S from '../web/js/phys/spin.js';
import * as B from '../web/js/phys/bell.js';
import * as Q from '../web/js/phys/qubits.js';
import * as R from '../web/js/phys/relativity.js';
import * as G from '../web/js/phys/gr.js';
import * as T from '../web/js/phys/tokamak.js';
import * as N from '../web/js/phys/nuclear.js';
import * as SC from '../web/js/phys/schrodinger.js';
import * as EN from '../web/js/phys/entropy.js';
import * as FD from '../web/js/phys/fdtd.js';
import * as KR from '../web/js/phys/kerr.js';
import * as AT from '../web/js/phys/atomic.js';
import * as MM from '../web/js/phys/mermin.js';
import * as PT from '../web/js/phys/particles.js';
import * as DI from '../web/js/phys/dirac.js';
import * as SY from '../web/js/phys/symmetries.js';
import * as UN from '../web/js/phys/unification.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${msg ?? ''} ${a} ≠ ${b}`);

test('RNG reproductible et statistiquement correct', () => {
  const a = new Rng(42), b = new Rng(42);
  for (let i = 0; i < 5; i++) assert.equal(a.next(), b.next());
  const r = new Rng(1); let s = 0, s2 = 0; const n = 200000;
  for (let i = 0; i < n; i++) { const x = r.normal(); s += x; s2 += x * x; }
  near(s / n, 0, 0.01); near(s2 / n, 1, 0.02);
  let k = 0; for (let i = 0; i < n; i++) k += r.poisson(3.5); near(k / n, 3.5, 0.01);
});

test('Planck : loi de Wien, Rayleigh–Jeans à grand λ, Stefan–Boltzmann, catastrophe ultraviolette', () => {
  for (const T of [300, 3000, 5772]) {
    const lm = P.wienPeak(T);
    assert.ok(P.planck(lm, T) > P.planck(lm * 0.9, T) && P.planck(lm, T) > P.planck(lm * 1.1, T));
  }
  near(P.planck(1, 300) / P.rayleighJeans(1, 300), 1, 1e-3);                        // λ = 1 m ≫ hc/kT : limite classique
  const T = 5772, tot = Math.PI * P.integrate((l) => P.planck(l, T), 2e-9, 1e-2, 40000);
  near(tot / P.stefan(T), 1, 1e-3, 'Stefan');
  const rj1 = P.integrate((l) => P.rayleighJeans(l, T), 1e-7, 1e-3), rj2 = P.integrate((l) => P.rayleighJeans(l, T), 1e-8, 1e-3);
  assert.ok(rj2 > 100 * rj1, 'RJ diverge quand λmin → 0');
  assert.ok(P.planck(1e-8, T) < P.rayleighJeans(1e-8, T) * 1e-6);
  near(P.wienPeak(5772) * 1e9, 502, 0.01);
});

test('Young : minima, enveloppe, sommes d\'amplitudes vs probabilités', () => {
  const p = { lambda: 500e-9, d: 100e-6, a: 20e-6, L: 1, slit1: true, slit2: true, V: 1 };
  near(Y.fringeSpacing(p), 5e-3, 1e-9);
  near(Y.intensity(0, p), 4, 1e-9);                                           // 4 fois une fente seule au centre
  near(Y.intensity(Y.fringeSpacing(p) / 2, p), 0, 1e-9);                      // 1er minimum à λL/2d
  near(Y.intensity(Y.fringeSpacing(p), p) / Y.intensity(0, p), Y.sinc(Math.PI * p.a / p.d) ** 2, 1e-9); // frange brillante suivante
  near(Y.intensity(Y.envelopeZero(p), p), 0, 1e-9);                           // zéro de diffraction
  const q = { ...p, V: 0 };                                                    // information de chemin complète
  for (const y of [0, 1e-3, 2.3e-3]) near(Y.intensity(y, q), Y.intensityAdditive(y, p), 1e-12);
  const one = { ...p, slit2: false };
  near(Y.intensity(1e-3, one), Y.sinc(Math.PI * 1e-3 * p.a / (p.lambda * p.L)) ** 2, 1e-12);
  near(Y.visibilityMax(0.6), 0.8, 1e-12);
  near(Y.deBroglieElectron(100) * 1e9, 0.1226, 5e-3);                          // λ = 0,1226 nm à 100 V
});

test('Young : l\'échantillonnage reproduit la loi quantique (franges) et pas la somme de probabilités', () => {
  const p = { lambda: 500e-9, d: 100e-6, a: 20e-6, L: 1, slit1: true, slit2: true, V: 1 };
  const scr = Y.buildScreen(p, 0.02), r = new Rng(7), n = 60000;
  let centre = 0, sombre = 0;
  for (let i = 0; i < n; i++) { const y = scr.sampler(r.next()); if (Math.abs(y) < 0.4e-3) centre++; if (Math.abs(Math.abs(y) - 2.5e-3) < 0.4e-3) sombre++; }
  assert.ok(centre > 8 * sombre, `centre ${centre} vs sombre ${sombre}`);
});

test('Photoélectrique : seuil, Millikan, indépendance vis-à-vis de l\'intensité', () => {
  const Zn = PH.MATERIALS.find((m) => m.id === 'Zn');
  const f0 = PH.thresholdFreq(Zn.phi);
  near(PH.nmFromFreq(f0), 1239.84 / 4.3, 1e-3);
  assert.equal(PH.Kmax(0.9 * f0, Zn.phi), 0);
  near(PH.Kmax(2 * f0, Zn.phi), Zn.phi, 1e-9);
  const f1 = 1.5 * f0, f2 = 2.5 * f0;
  near((PH.stoppingPotential(f2, Zn.phi) - PH.stoppingPotential(f1, Zn.phi)) / (f2 - f1), PH.hOverE, 1e-9);
  const r = new Rng(3); let max = 0, n = 20000;
  for (let i = 0; i < n; i++) max = Math.max(max, PH.sampleK(f2, Zn.phi, r));
  assert.ok(max <= PH.Kmax(f2, Zn.phi) + 1e-12);
  assert.ok(PH.classicalDelay(2.3, 1e-3) > 100);                               // l'onde classique prédit un délai mesurable
});

test('Hydrogène : niveaux, raies, normalisation, ⟨r⟩ exacts', () => {
  near(H.levelEV(1), -13.6057, 1e-6);
  near(H.transitionNm(3, 2), 656.1, 1e-3);                                     // Hα (≈ 656,3 nm dans l'air)
  near(H.transitionNm(4, 2), 486.0, 1e-3);
  for (const [n, l] of [[1, 0], [2, 0], [2, 1], [3, 2], [4, 3]]) {
    const o = H.radial(n, l); let s = 0; for (let i = 0; i < o.rs.length; i++) s += o.P[i] * o.dr; near(s, 1, 1e-6, `norme ${n}${l}`);
    near(H.meanR(n, l), 0.5 * (3 * n * n - l * (l + 1)), 2e-3, `<r> ${n}${l}`);
  }
  // orthogonalité radiale 1s/2s
  const a = H.radial(1, 0), b = H.radial(2, 0); let s = 0; const m = Math.min(a.rs.length, b.rs.length);
  for (let i = 0; i < m; i++) { const r = a.rs[i]; if (r > Math.min(a.rmax, b.rmax)) break; const j = Math.min(b.rs.length - 1, Math.round(r / b.dr)); s += a.R[i] * b.R[j] * r * r * a.dr; }
  near(s, 0, 5e-3);
  // normalisation angulaire de toutes les harmoniques réelles : ∫|Y|²dΩ = 1
  for (let l = 0; l <= 3; l++) for (const y of H.REAL_Y[l]) {
    let t = 0; const N = 300; for (let i = 0; i < N; i++) { const th = (Math.PI * (i + .5)) / N; for (let j = 0; j < 2 * N; j++) { const ph = (Math.PI * (j + .5)) / N; t += y.f(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)) ** 2 * Math.sin(th) * (Math.PI / N) ** 2; } }
    near(t, 1, 2e-3, `Y ${y.id}`);
  }
});

test('Hydrogène : échantillonnage de |ψ|² (⟨r⟩ et forme de 2pz)', () => {
  const orb = H.orbitalsFor(2).find((o) => o.id === '2pz'), r = new Rng(11), pts = H.sampleOrbital(orb, 20000, r);
  let sr = 0, zz = 0, xx = 0; for (let k = 0; k < 20000; k++) { const x = pts[3 * k], y = pts[3 * k + 1], z = pts[3 * k + 2]; sr += Math.hypot(x, y, z); zz += z * z; xx += x * x; }
  near(sr / 20000, 5, 0.02); near(zz / xx, 3, 0.05); // ⟨z²⟩/⟨x²⟩ = 3 pour une orbitale p_z
  const o1 = H.orbitalsFor(2).find((o) => o.id === '2s'); assert.ok(H.density(o1, 0, 0, 0) > 0);
});

test('Spin : probabilités de mesure, Stern–Gerlach z-x-z, cos²(δ/2)', () => {
  const rng = new Rng(5), z = S.axis(0), x = S.axis(Math.PI / 2, 0);
  near(S.malus(Math.PI / 2), 0.5, 1e-12); near(S.malus(Math.PI), 0, 1e-12);
  // Quantique : on ne garde que z+ puis x+ ; une 2e mesure selon z redonne ↑ et ↓ à 50/50
  let tot = 0, up = 0;
  for (let i = 0; i < 60000; i++) {
    let s;
    const mu = rng.unitVector(); s = S.measureQuantum(mu, z, rng); if (s.result < 0) continue;
    s = S.measureQuantum(s.state, x, rng); if (s.result < 0) continue;
    tot++; if (S.measureQuantum(s.state, z, rng).result > 0) up++;
  }
  near(up / tot, 0.5, 0.02);
  // Classique : μ garde son orientation : après filtres μ_z>0 puis μ_x>0, une mesure z donne TOUJOURS μ_z>0
  const rc = new Rng(9); let cl = 0, tc = 0;
  for (let i = 0; i < 60000; i++) { const mu = rc.unitVector(); if (S.deflectionClassical(mu, z) > 0 && S.deflectionClassical(mu, x) > 0) { tc++; if (S.deflectionClassical(mu, z) > 0) cl++; } }
  near(cl / tc, 1, 1e-12);
  // la déviation classique (μ·z) est continue et uniforme sur [−1,1] ; le résultat quantique prend 2 valeurs
  let hist = [0, 0, 0, 0]; for (let i = 0; i < 40000; i++) { const d = S.deflectionClassical(rc.unitVector(), z); hist[Math.min(3, Math.floor((d + 1) * 2))]++; }
  hist.forEach((c) => near(c / 40000, 0.25, 0.03));
});

test('Bell : singulet, CHSH quantique 2√2, borne locale 2', () => {
  const { a, a2, b, b2 } = B.CHSH_ANGLES;
  near(Math.abs(B.chsh(B.EQuantum, a, a2, b, b2)), 2 * Math.SQRT2, 1e-12);
  assert.ok(Math.abs(B.chsh(B.ELocal, a, a2, b, b2)) <= 2 + 1e-12);
  const rng = new Rng(2); let s = 0, n = 200000;
  for (const [x, y] of [[0.3, 1.1]]) { for (let i = 0; i < n; i++) { const [A, Bv] = B.pairQuantum(x, y, rng); s += A * Bv; } near(s / n, -Math.cos(x - y), 0.01); }
  s = 0; for (let i = 0; i < n; i++) { const [A, Bv] = B.pairLocal(0.3, 1.1, rng); s += A * Bv; } near(s / n, B.ELocal(0.3, 1.1), 0.01);
  // Pas de signalisation : la marginale d'Alice reste 50/50 quel que soit l'angle de Bob
  let plus = 0; for (let i = 0; i < n; i++) { const [A] = B.pairQuantum(0, 2.2, rng); if (A > 0) plus++; } near(plus / n, 0.5, 0.01);
  // toute stratégie locale déterministe respecte |S| ≤ 2
  let best = 0; for (let m = 0; m < 16; m++) { const A0 = m & 1 ? 1 : -1, A1 = m & 2 ? 1 : -1, B0 = m & 4 ? 1 : -1, B1 = m & 8 ? 1 : -1; best = Math.max(best, Math.abs(A0 * B0 - A0 * B1 + A1 * B0 + A1 * B1)); }
  assert.equal(best, 2);
});

test('Téléportation : fidélité 1 avec corrections, Bob mélangé sans le message, qubit d\'Alice détruit', () => {
  const rng = new Rng(21);
  const sums = [0, 0, 0]; let nBefore = 0;
  for (let i = 0; i < 400; i++) {
    const th = Math.acos(2 * rng.next() - 1), ph = 2 * Math.PI * rng.next();
    const t = Q.teleport(th, ph, rng);
    near(t.fidelity, 1, 1e-9);
    near(Math.hypot(...t.blochBobAfterEPR), 0, 1e-9);                           // Bob seul : état complètement mélangé
    assert.ok(Math.abs(Math.hypot(...t.blochAliceQ0) - 1) < 1e-9);             // qubit 0 effondré : état de base (pas une copie de ψ)
    const sans = Q.teleport(th, ph, rng, { applyCorrections: false });
    nBefore += sans.fidelity;
  }
  near(nBefore / 400, 0.5, 0.06);                                              // sans les 2 bits : Bob ne fait pas mieux que le hasard
  const hist = [0, 0, 0, 0]; for (let i = 0; i < 4000; i++) { const t = Q.teleport(0.7, 0.4, rng); hist[2 * t.bits[0] + t.bits[1]]++; }
  hist.forEach((h) => near(h / 4000, 0.25, 0.04));                              // les 4 résultats sont équiprobables : aucune information dans les bits seuls
});

test('Relativité : γ, invariant, jumeaux, simultanéité', () => {
  near(R.gamma(0.6), 1.25, 1e-12); near(R.gamma(0.99), 7.0888, 1e-4);
  const e1 = R.lorentz(3, 5, 0.8); near(R.interval(e1.x, e1.t), R.interval(3, 5), 1e-12);
  const tw = R.twins(4, 0.8); near(tw.tEarth, 10, 1e-12); near(tw.tTraveller, 6, 1e-12);
  near(R.simultaneityShift(1, 0.6), -0.75, 1e-12);
  near(R.contracted(10, 0.6), 8, 1e-12);
  const f = R.trainFlashes(2, 0.6); assert.ok(Math.abs(f[0].t + f[1].t) < 1e-12 && f[0].t !== f[1].t);
});

test('Relativité générale : Mercure 43″/siècle et précession intégrée', () => {
  near(G.mercuryArcsecPerCentury(), 42.98, 0.01);
  const Kk = 5000, an = G.precessionPerOrbit(G.MERCURY.a, G.MERCURY.e, Kk);
  const angs = G.perihelionAngles(G.MERCURY.a, G.MERCURY.e, Kk, 6);
  assert.ok(angs.length >= 6);
  near((angs[5] - angs[0]) / 5, an, 0.03, 'précession numérique');
  const newt = G.perihelionAngles(G.MERCURY.a, G.MERCURY.e, 0, 4); near((newt[3] - newt[0]) / 3, 0, 1e-3);   // sans correction : orbite fermée
  near(G.lightDeflectionArcsec(2), 1.75, 0.02); near(G.lightDeflectionArcsec(1), 0.875, 0.02);
});

test('Tokamak : Larmor, énergie conservée (Boris), confinement avec courant, dérive sans courant', () => {
  const P = { ...T.ITER };
  near(T.larmorRadius(10, 5.3) * 1000, 3.85, 0.01);                            // ≈ 3,9 mm pour D⁺ de 10 keV à 5,3 T
  const E0 = 10, v = T.thermalSpeed(E0), wc = T.cyclotronOmega(5.3), dt = 0.05 / wc;
  let s = [P.R0 + 1, 0, 0, 0.3 * v, 0.2 * v, Math.sqrt(1 - 0.13) * v];
  const KE = (u) => u[3] ** 2 + u[4] ** 2 + u[5] ** 2;
  const k0 = KE(s); let confined = true;
  for (let i = 0; i < 300000; i++) { s = T.borisStep(s, dt, P); if (!T.insidePlasma(s, P)) { confined = false; break; } }
  near(KE(s) / k0, 1, 1e-6); assert.ok(confined, 'avec Ip : confiné sur ~300 000 pas');
  // Sans courant plasma : dérive verticale (∇B + courbure) → la particule sort. Champ faible (0,5 T) pour que le test soit court.
  const Pw = { R0: 6.2, a: 2.0, B0: 0.5, Ip: 0 }, dtw = 0.05 / T.cyclotronOmega(0.5);
  let u = [Pw.R0 + 0.5, 0, 0, 0.5 * v, 0.2 * v, 0.84 * v], lost = false;
  for (let i = 0; i < 6e5 && !lost; i++) { u = T.borisStep(u, dtw, Pw); if (!T.insidePlasma(u, Pw)) lost = true; }
  assert.ok(lost, 'sans courant poloïdal : la dérive verticale expulse la particule');
  near(T.tripleProduct(1e20, 10, 3), 3e21, 1e-9);
  near(T.Q_gain(500, 50), 10, 1e-12);
});

test('Radioactivité et réaction en chaîne', () => {
  const rng = new Rng(8); const N0 = 20000, alive = new Uint8Array(N0).fill(1); const p = N.decayProb(0.1, 1);
  let t = 0; while (t < 2 - 1e-9) { N.stepDecay(alive, p, rng); t += 0.1; }
  let n = 0; for (const v of alive) n += v; near(n / N0, 0.25, 0.02);
  near(N.decayProb(1, 1), 0.5, 1e-12);
  const sub = new N.Chain({ rodDepth: 1, rng: new Rng(1) }), sup = new N.Chain({ rodDepth: 0, rng: new Rng(1) });
  for (const c of [sub, sup]) { for (let i = 0; i < 30; i++) c.add(0.5, 0.5); for (let i = 0; i < 400; i++) c.step(0.02); }
  assert.ok(sup.neutrons.length + sup.fissions > sub.neutrons.length + sub.fissions);
});

test('Schrödinger : méthode du tir — valeurs propres exactes (puits, oscillateur, hydrogène)', () => {
  const w = SC.eigenvalues('puits', 0.5, 60, 300); assert.ok(w.length >= 3);
  for (let n = 1; n <= 3; n++) near(w[n - 1], SC.POTENTIALS.puits.exact(n), 2e-4, `puits n=${n}`);
  const o = SC.eigenvalues('oscillateur', 0.1, 4, 300); for (let n = 1; n <= 4; n++) near(o[n - 1], n - 0.5, 1e-3, `oscillateur n=${n}`);
  const hy = SC.eigenvalues('coulomb', -0.6, -0.04, 400, 6000); near(hy[0], -0.5, 5e-3, 'hydrogène 1s'); near(hy[1], -0.125, 5e-3, 'hydrogène 2s');
  assert.ok(Math.abs(SC.shoot(SC.POTENTIALS.puits.V, 0.9 * w[0], 0, 1).end) > 0.05, 'hors valeur propre : ψ ≠ 0 à la paroi');
  assert.equal(SC.shoot(SC.POTENTIALS.puits.V, w[1], 0, 1).nodes, 1);
});
test('Effet tunnel : transmission exacte et paquet d’onde numérique', () => {
  assert.ok(SC.transmission(2, 3, 1.5) < SC.transmission(2, 3, 0.5)); near(SC.transmission(2, 3, 1.5), 1 / (1 + 9 * Math.sinh(Math.sqrt(2) * 1.5) ** 2 / 8), 1e-12);
  const pk = new SC.Packet({ sigma: 10, k0: 2, V0: 3, w: 1.5 }); near(pk.probs().total, 1, 1e-6);
  let steps = 0; while (pk.t < 70 && steps < 40000) { pk.step(50); steps += 50; }
  const p = pk.probs(); near(p.total, 1, 2e-3, 'norme'); near(p.right, SC.transmission(2, 3, 1.5), 0.25, 'T mesuré ≈ T exact'); assert.ok(p.right > 0.005 && p.left > 0.7);
});
test('Entropie : solide d’Einstein, urne d’Ehrenfest, trous noirs', () => {
  assert.ok(Math.abs(EN.twoSolids(30, 60, 90).qMostProbable - 30) <= 1); near(EN.lnBinom(10, 3), Math.log(120), 1e-12); near(EN.lnOmega(3, 2), Math.log(6), 1e-12);
  const rng = new Rng(4), N = 60; let n = N, s = 0, s2 = 0, T = 200000;
  for (let t = 0; t < T; t++) { n = EN.ehrenfestStep(n, N, rng); if (t > 2000) { s += n; s2 += n * n; } }
  const mean = s / (T - 2001), v = s2 / (T - 2001) - mean * mean; near(mean, N / 2, 0.03); near(v, N / 4, 0.12); near(EN.probAllOneSide(10), 2 ** -9, 1e-12);
  near(EN.schwarzschildRadius(1.989e30), 2953, 2e-3); near(EN.hawkingT(1.989e30), 6.17e-8, 0.02); near(Math.log10(EN.bekensteinS(1.989e30)), 77.0, 0.01);
});
test('Maxwell 1D : c = 1/√(μ0ε0) et c/n dans un milieu', () => {
  near(FD.cFromMaxwell(), 299792458, 1e-6);
  const run = (epsr) => { const N = 1200, e = new Float64Array(N).fill(epsr), y = new FD.Yee({ N, dx: 0.01, epsr: e, source: 300 }), pulse = FD.gaussianPulse(40 * y.dt, 8 * y.dt);
    for (let k = 0; k < 900; k++) y.step(pulse); let imax = 0; for (let i = 301; i < N; i++) if (Math.abs(y.E[i]) > Math.abs(y.E[imax])) imax = i; return ((imax - 300) * y.dx) / (y.t - 40 * y.dt); };
  const v1 = run(1), v4 = run(4); near(v1 / FD.cFromMaxwell(), 1, 0.06); near(v1 / v4, 2, 0.12);
});
test('Kerr et Schwarzschild : horizons, ergosphère, anneau, machine de Carter, Kruskal', () => {
  const m = 1, a = 0.9, H = KR.horizons(m, a); near(H.plus + H.minus, 2, 1e-12); near(H.plus * H.minus, a * a, 1e-12);
  near(KR.ergoR(m, a, 0, +1), H.plus, 1e-12); near(KR.ergoR(m, a, Math.PI / 2, +1), 2, 1e-12);
  assert.ok(KR.gtt(m, a, 1.9, Math.PI / 2) > 0 && KR.gtt(m, a, 2.5, Math.PI / 2) < 0);
  assert.ok(KR.inCTC(m, a, -0.3, Math.PI / 2) && !KR.inCTC(m, a, 0.3, Math.PI / 2) && !KR.inCTC(m, a, -3, Math.PI / 2));
  for (const r of [0.5, 1.2, 3, 10]) for (const th of [0.4, 1.2, Math.PI / 2]) assert.ok(KR.gpp(m, a, r, th) > 0);
  near(KR.toXZ(a, 0, Math.PI / 2).x, a, 1e-12);
  const k1 = KR.kruskal(1, 3, 2); near(-(k1.T - k1.X) * (k1.T + k1.X), Math.exp(1.5) * 0.5, 1e-9);
  near(KR.properTimeToSingularity(1, 2), Math.PI, 1e-12); near(KR.properTimeToHorizon(1, 2 + 1e-9), 0, 1e-4);
});
test('Compton, Davisson–Germer, Franck–Hertz', () => {
  near(AT.comptonWavelength * 1e12, 2.426, 1e-3); near(AT.comptonShift(Math.PI) * 1e12, 4.852, 1e-3); near(AT.comptonEnergyRatio(511, Math.PI), 1 / 3, 1e-12);
  near(AT.deBroglieV(54) * 1e9, 0.1668, 3e-3); near(AT.gratingAngle(0.215e-9, AT.deBroglieV(54)) * 180 / Math.PI, 50.9, 5e-3);
  const rng = new Rng(12), I = []; for (let U = 2; U <= 26; U += 0.25) I.push([U, AT.franckHertzCurrent(U, rng, { n: 600 })]);
  const mx = Math.max(...I.map((p) => p[1])), dips = [];
  for (let i = 4; i < I.length - 4; i++) { const v = I[i][1]; if (v < 0.6 * mx && v <= Math.min(...I.slice(i - 4, i + 5).map((p) => p[1]))) { if (!dips.length || I[i][0] - dips[dips.length - 1] > 2) dips.push(I[i][0]); } }
  assert.ok(dips.length >= 3); const gap = dips[1] - dips[0]; assert.ok(gap > 4.2 && gap < 5.8, `écart entre creux ≈ 4,9 V : ${gap}`);
});
test('Appareil de Mermin et jeu CHSH', () => {
  const m = MM.INSTRUCTIONS.map(MM.sameFractionDifferent); near(Math.min(...m), 1 / 3, 1e-12); near(Math.max(...m), 1, 1e-12);
  const rng = new Rng(5), q = MM.runQuantum(rng, 120000), c = MM.runClassical(rng, 120000);
  near(q.same / q.diff, 0.25, 0.02); near(q.sameSet[0] / q.sameSet[1], 1, 1e-9); assert.ok(c.same / c.diff > 0.32); near(c.sameSet[0] / c.sameSet[1], 1, 1e-9); near(MM.CHSH_QUANTUM, 0.8536, 1e-3);
});
test('Particules : lois de conservation et origine de la masse', () => {
  const ok = (a, b) => PT.checkProcess(a, b);
  assert.ok(ok(['n'], ['p', 'e', 'anue']).allowed); assert.equal(ok(['n'], ['p', 'e', 'anue']).interaction, 'faible');
  assert.ok(ok(['e', 'ep'], ['gamma', 'gamma']).allowed); assert.ok(ok(['pi0'], ['gamma', 'gamma']).allowed); assert.ok(ok(['mu'], ['e', 'anue', 'numu']).allowed);
  assert.ok(!ok(['p'], ['ep', 'gamma']).allowed); assert.ok(!ok(['mu'], ['e', 'gamma']).allowed); assert.ok(!ok(['p'], ['n', 'ep']).allowed);
  near(PT.yukawa(0.511), 2.94e-6, 0.01); near(PT.PROTON.quarksUUD / PT.PROTON.total, 0.0096, 0.03);
});

test('Dirac : vitesse « à travers l’espace-temps », matrices, deux branches d’énergie, paires', () => {
  for (const b of [0, 0.3, 0.8, 0.999999]) { const p = DI.circlePoint(b); near(p.v ** 2 + p.w ** 2, 1, 1e-12, 'cercle'); const u = DI.fourVelocity(b); near(u.ct ** 2 - u.x ** 2, 1, 1e-9, 'hyperbole'); }
  near(DI.properTimeRate(1 - 1e-12), 0, 1e-5); near(DI.properTimeRate(0), 1, 1e-15);                                // la lumière : temps propre nul
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const ac = DI.matAdd(DI.matMul(DI.ALPHA[i], DI.ALPHA[j]), DI.matMul(DI.ALPHA[j], DI.ALPHA[i])); near(DI.maxDeviation(ac, DI.matScale(DI.IDENT4, i === j ? 2 : 0)), 0, 1e-12, 'anticommutation α'); }
  for (let i = 0; i < 3; i++) near(DI.maxDeviation(DI.matAdd(DI.matMul(DI.ALPHA[i], DI.BETA), DI.matMul(DI.BETA, DI.ALPHA[i])), DI.matScale(DI.IDENT4, 0)), 0, 1e-12, 'αβ + βα = 0');
  const px = 0.7, py = -1.2, pz = 0.4, m = 1.3, H = DI.hamiltonian(px, py, pz, m), E2 = px * px + py * py + pz * pz + m * m;
  near(DI.maxDeviation(DI.matMul(H, H), DI.matScale(DI.IDENT4, E2)), 0, 1e-12, 'H² = E² I');                                   // « racine carrée » de E² = p²c² + m²c⁴
  const br = DI.energyBranches(Math.sqrt(px * px + py * py + pz * pz), m); near(br.plus, Math.sqrt(E2), 1e-12); near(br.minus, -Math.sqrt(E2), 1e-12); near(DI.gap(m), 2 * m, 1e-12);
  near(DI.pairThresholdMeV, 1.022, 1e-3); near(DI.annihilationPhotonMeV, 0.511, 1e-3); near(DI.gSchwinger, 2.00232, 1e-5); assert.equal(DI.gDirac, 2);
});
test('Symétries : décuplet de Gell-Mann, prédiction de l’Ω⁻, tableau des prédictions', () => {
  const pr = SY.predictOmega(); near(pr.mass, 1672.45, 0.01, 'masse prédite de l’Ω⁻ à 1 %'); near(pr.step, 149, 0.01);
  let n = 0; for (const d of SY.DECUPLET) for (const i3 of d.I3) { n++; const Q = SY.gellMannNishijima(i3, d.S); assert.ok(Math.abs(Q - Math.round(Q)) < 1e-12, 'charge entière'); } assert.equal(n, 10);
  near(SY.gellMannNishijima(0, -3), -1, 1e-12); assert.ok(SY.PREDICTIONS.every((p) => p.dec > p.pred)); assert.ok(SY.PREDICTIONS.length >= 9);
  assert.ok(SY.isFermion(0.5) && !SY.isFermion(1) && !SY.isFermion(0) && SY.isFermion(1.5));
  const f = SY.STANDARD_MODEL.filter((x) => SY.isFermion(x[3])).length, b = SY.STANDARD_MODEL.length - f; assert.equal(f, 10); assert.equal(b, 5);
  assert.ok(SY.STANDARD_MODEL.filter((x) => x[5] === 'matière').every((x) => SY.isFermion(x[3])), 'matière = fermions');
});
test('Unification des couplages (une boucle) et échelle de Planck', () => {
  const ms = UN.crossing(0, 1, 'susy'); near(ms.mu, 1.9e16, 0.15, 'M_GUT supersymétrique'); near(UN.spread(ms.mu, 'susy'), 0, 0.02);
  assert.ok(UN.spread(UN.crossing(0, 1, 'sm').mu, 'sm') > 0.1, 'sans supersymétrie les trois droites ne se coupent pas en un point');
  near(UN.alphaInv(2, UN.MZ, 'sm'), 8.47, 1e-12);
  near(UN.planckLength, 1.616e-35, 1e-3); near(UN.planckTime, 5.39e-44, 1e-3); near(UN.planckEnergyGeV, 1.22e19, 5e-3);
});
