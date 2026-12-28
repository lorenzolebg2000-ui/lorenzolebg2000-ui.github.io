// Bruits fabriqués par calcul, au moment où l'on en a besoin : rien à télécharger.
// Chaque recette : [durée en secondes, volume maximal, préparation(fréquence d'échantillonnage) → fonction(temps) → échantillon, en boucle ?].
const T = 6.283185, al = Math.random, w = () => al() * 2 - 1;
// filtre passe-bas (k : 0 à 1) ; ce qui reste au-dessus sert de passe-haut
const bas = () => { let y = 0; return (x, k) => (y += (x - y) * k); };
// résonance : une voyelle, une tôle, un ressort…
const reson = (R) => { let a = 0, b = 0; return (x, f, q) => { const r = Math.exp(-Math.PI * f / q / R), c = 2 * r * Math.cos(T * f / R), y = x * (1 - r) + c * a - r * r * b; b = a; a = y; return y; }; };
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));
export const RECETTES = {
  // un arc électrique : ça claque et ça grésille
  eclair: [0.75, 0.95, (R) => { let k = 0; const h = bas(); return (t) => { if (al() < 420 / R * (1 + 3 * Math.exp(-t * 9))) k = 0.4 + al() * 0.6; k *= 1 - 260 / R; const n = w(), b = Math.sin(T * 100 * t) > 0 ? 1 : -1; return ((n - h(n, 0.25)) * k * 1.6 + n * b * 0.22 + Math.exp(-t * 60) * n * 1.4) * Math.exp(-t * 3.4); }; }],
  // la bobine se charge
  charge: [1.0, 0.6, () => { let p = 0; const f = bas(); return (t) => { p = (p + (55 + 95 * t * t) / 48000) % 1; return f((p * 2 - 1) * 0.8 + w() * 0.16, 0.12) * Math.min(1, t * 2.2) * (0.75 + 0.25 * Math.sin(T * 11 * t)); }; }],
  // un gros moteur qui tousse
  moteur: [0.5, 0.75, (R) => { const g = bas(), r = reson(R); return (t) => { const u = (t * 12) % 1, c = (t * 12 | 0) % 2; return Math.sin(T * (62 - 14 * u) * u / 12) * Math.exp(-u * 5) * 1.3 + g(w(), 0.09) * Math.exp(-u * 4) * (c ? 2 : 1.4) + r(w() * Math.exp(-u * 9), 210, 5) * 1.6; }; }],
  // des lames qui tournent très vite
  mixeur: [0.42, 0.5, (R) => { let p = 0; const r = reson(R), q = reson(R); return (t) => { p = (p + (168 + 5 * Math.sin(T * 9 * t)) / R) % 1; const s = p * 2 - 1; return s * 0.3 + r(s + w() * 0.8, 1350, 6) * 0.9 + q(w(), 2900, 5) * 0.8; }; }],
  // les réacteurs : un grondement et un grand souffle
  fusee: [3.4, 0.95, () => { const a = bas(), b = bas(), c = bas(); return (t) => { const n = w(), e = Math.min(1, t * 5) * Math.exp(-Math.max(0, t - 1.1) * 0.85); return (a(n, 0.012) * 9 + b(n, 0.13) * 1.5 + (n - c(n, 0.4)) * 0.2 * (0.6 + 0.4 * Math.sin(T * 23 * t))) * e; }; }],
  // un sifflement qui monte (la fusée s'éloigne)
  siffle: [1.5, 0.4, () => { let p = 0; return (t) => { p += (520 + 900 * t) / 48000; return (Math.sin(T * p) + 0.3 * Math.sin(T * p * 2.01)) * Math.min(1, t * 8) * (1 - t / 1.5); }; }],
  // la gueule se referme : des os et de la salade
  croc: [0.5, 0.95, (R) => { const g = bas(), r = reson(R); let k = 0; return (t) => { for (const s of [0, 0.09, 0.2]) if (Math.abs(t - s) < 0.6 / R) k = 1; if (al() < 300 * Math.exp(-t * 6) / R) k = Math.max(k, 0.3 + al() * 0.5); k *= 1 - 420 / R; const n = w(); return n * k * 0.8 + r(n * k, 480, 3) * 2.4 + g(n, 0.02) * 5 * Math.exp(-t * 16); }; }],
  // mâcher
  mache: [0.34, 0.6, (R) => { const r = reson(R), f = bas(); let k = 0; return (t) => { if (al() < 190 * Math.sin(Math.PI * t / 0.34) / R) k = 0.3 + al() * 0.7; k *= 1 - 700 / R; return r(w() * k, 620 + 500 * t, 3) * 3 + f(w(), 0.05) * Math.sin(Math.PI * t / 0.34) * 0.8; }; }],
  // un énorme rot
  rot: [1.05, 0.9, (R) => { let p = 0; const a = reson(R), b = reson(R); return (t) => { const f = 74 + 26 * Math.sin(Math.min(1, t * 1.5) * Math.PI) + 9 * Math.sin(T * 17 * t) + w() * 3; p += f / R; if (p >= 1) p -= 1; const s = (p < 0.32 ? 1 - p * 6 : -0.4) * (0.7 + 0.3 * Math.sin(T * 27 * t)); const e = Math.min(1, t * 14) * Math.min(1, (1.05 - t) * 4); return (a(s, 430 + 170 * Math.sin(t * 3), 4) * 2.2 + b(s, 980, 5) * 0.9 + s * 0.12) * e; }; }],
  // la lame glisse, puis se plante dans le bois
  lame: [0.62, 0.95, (R) => { const r = reson(R), q = reson(R), g = bas(); return (t) => { const n = w(), v = t < 0.2 ? t / 0.2 : 0, c = t - 0.2; return r(n * v, 3200 + 2600 * v, 9) * 1.5 + (c > 0 ? Math.sin(T * 92 * c) * Math.exp(-c * 22) * 1.5 + g(n, 0.16) * Math.exp(-c * 34) * 3.4 + q(n * Math.exp(-c * 60), 2350, 60) * 7 * Math.exp(-c * 4) : 0); }; }],
  // la tapette à souris : clac !
  clac: [0.42, 1, (R) => { const g = bas(), r = reson(R); return (t) => { const n = w(); return n * Math.exp(-t * 130) * 1.6 + g(n, 0.2) * Math.exp(-t * 38) * 2.4 + Math.sin(T * 168 * t) * Math.exp(-t * 26) + r(n * Math.exp(-t * 80), 1750, 40) * 5 * Math.exp(-t * 8); }; }],
  // un ressort qui tremble
  ressort: [0.8, 0.55, () => { let p = 0; return (t) => { p += (150 + 95 * Math.sin(T * 13 * t) * Math.exp(-t * 3)) / 48000; const s = Math.sin(T * p); return (s + 0.4 * Math.sin(T * p * 2.7) + 0.25 * Math.sin(T * p * 5.1) * Math.exp(-t * 6)) * Math.exp(-t * 4.2); }; }],
  // quelque chose de très lourd passe tout près
  passe: [0.95, 0.7, () => { const a = bas(), b = bas(); return (t) => { const u = t / 0.95, e = Math.sin(Math.PI * u) ** 2; return (a(w(), 0.02 + 0.06 * e) * 5 + b(w(), 0.2) * 0.4) * e; }; }],
  // le coup de la boule en fonte
  choc: [0.9, 1, (R) => { const g = bas(), r = reson(R), q = reson(R); return (t) => { const n = w(); return Math.sin(T * (48 + 40 * Math.exp(-t * 20)) * t) * Math.exp(-t * 7) * 1.7 + g(n, 0.12) * Math.exp(-t * 26) * 3 + r(n * Math.exp(-t * 90), 610, 90) * 9 * Math.exp(-t * 3) + q(n * Math.exp(-t * 90), 1130, 80) * 5 * Math.exp(-t * 4); }; }],
  // une mèche qui brûle
  meche: [1.1, 0.42, (R) => { const h = bas(); let k = 0; return (t) => { const n = w(); if (al() < 260 / R) k = 0.5 + al(); k *= 1 - 900 / R; return ((n - h(n, 0.35)) * (0.42 + 0.1 * Math.sin(T * 7 * t)) + n * k * 0.5) * Math.min(1, t * 30); }; }],
  // la lave bouillonne : une grosse bulle qui crève
  bulle_lave: [0.55, 0.8, () => { let p = 0; const g = bas(); return (t) => { p += (62 + 190 * t * t * 4) / 48000; return Math.sin(T * p) * env(t, 0.05, 0.12) * 1.3 + g(w(), 0.03) * 4 * env(t, 0.02, 0.09); }; }],
  // une alarme de dessin animé
  alarme: [0.62, 0.55, (R) => { let p = 0; const r = reson(R); return (t) => { const f = t < 0.31 ? 620 : 466; p = (p + f / R) % 1; const s = p < 0.5 ? 1 : -1; return r(s, 1100, 2.5) * 1.2 * Math.min(1, ((t % 0.31) * 60)) * Math.min(1, (0.31 - (t % 0.31)) * 40); }; }],
  // une tomate qui s'écrase
  splat: [0.42, 0.9, (R) => { const g = bas(), r = reson(R), q = reson(R); let k = 0; return (t) => { const n = w(); if (al() < 520 * Math.exp(-t * 13) / R) k = 0.4 + al() * 0.6; k *= 1 - 900 / R; return g(n, 0.16) * Math.exp(-t * 42) * 3.2 + Math.sin(T * (120 - 70 * Math.min(1, t * 9)) * t) * Math.exp(-t * 24) * 0.9 + r(n * Math.exp(-t * 11), 820 - 900 * Math.min(0.4, t), 3) * 2.1 + q(n * k, 2100, 3) * 1.7; }; }],
  // un vrai déclic d'appareil photo
  photo: [0.22, 0.8, (R) => { const r = reson(R), g = bas(); return (t) => { const n = w(), c = t - 0.085; return r(n * Math.exp(-t * 170), 2400, 8) * 4 + g(n, 0.3) * Math.exp(-t * 120) + (c > 0 ? r(n * Math.exp(-c * 150), 1900, 8) * 4 + g(n, 0.25) * Math.exp(-c * 100) * 0.9 : 0); }; }],
  // --- le parc d'attractions ---
  // le dragon rugit
  rugir: [1.9, 0.95, (R) => { let p = 0, q = 0; const a = reson(R), b = reson(R), c = reson(R), g = bas(); return (t) => { const u = t / 1.9, f = 58 + 44 * Math.sin(Math.PI * Math.min(1, u * 1.25)) + 7 * Math.sin(T * 21 * t) + w() * 5; p = (p + f / R) % 1; q = (q + f * 1.51 / R) % 1; const s = (p < 0.35 ? 1 - p * 5.7 : -0.5) * (0.65 + 0.35 * Math.sin(T * 33 * t)) + (q * 2 - 1) * 0.35 + g(w(), 0.3) * 0.9, o = 340 + 420 * Math.sin(Math.PI * Math.min(1, u * 1.1)); return (a(s, o, 3.2) * 2.4 + b(s, o * 2.3, 4) * 1.1 + c(s, 2600, 3) * 0.35 + s * 0.16) * Math.min(1, t * 9) * Math.min(1, (1.9 - t) * 2.2); }; }],
  // pouêt pouêt !
  klaxon: [0.62, 0.55, (R) => { let p = 0, q = 0; const a = reson(R), b = reson(R); return (t) => { const c = t % 0.31, f = 349 * (1 - 0.05 * Math.exp(-c * 40)); p = (p + f / R) % 1; q = (q + f * 1.26 / R) % 1; const s = (p < 0.28 ? 1 : -0.39) + (q < 0.3 ? 0.8 : -0.34); return (a(s, 880, 2.5) * 1.3 + b(s, 1900, 3) * 0.7 + s * 0.2) * Math.min(1, c * 90) * Math.min(1, Math.max(0, (t < 0.31 ? 0.19 : 0.29) - c) * 40); }; }],
  // tchou tchou !
  tchou: [1.55, 0.65, (R) => { let a = 0, b = 0, c = 0; const h = bas(), r = reson(R); return (t) => { const i = t < 0.5 ? 0 : 1, u = t - i * 0.55, L = i ? 0.95 : 0.4, e = u < 0 || u > L ? 0 : Math.min(1, u * 16) * Math.min(1, (L - u) * 9), k = 0.94 + 0.06 * Math.min(1, Math.max(0, u) * 9); a += 523 * k / R; b += 659 * k / R; c += 784 * k / R; const n = w(); return (Math.sin(T * a) + 0.8 * Math.sin(T * b) + 0.7 * Math.sin(T * c) + 0.25 * Math.sin(T * a * 2) + r(n, 1400, 2) * 1.1 + (n - h(n, 0.4)) * 0.12) * e; }; }],
  // un feu d'artifice qui éclate, et ses petites étincelles
  petard: [1.5, 0.8, (R) => { const g = bas(), h = bas(); let k = 0; return (t) => { const n = w(); if (t > 0.18 && al() < 130 * Math.exp(-(t - 0.18) * 2.6) / R) k = 0.35 + al() * 0.65; k *= 1 - 520 / R; return Math.sin(T * (58 + 60 * Math.exp(-t * 22)) * t) * Math.exp(-t * 9) * 1.5 + g(n, 0.05 + 0.25 * Math.exp(-t * 14)) * Math.exp(-t * 6.5) * 3 + (n - h(n, 0.4)) * k * 0.9; }; }],
  // le vent dans les oreilles (en boucle)
  vent: [3.2, 0.7, () => { const a = bas(), b = bas(), c = bas(); return (t) => { const n = w(), m = 0.78 + 0.22 * Math.sin(T * t / 3.2 * 3) * Math.sin(T * t / 3.2 * 5 + 1); return (a(n, 0.03) * 4.2 + (b(n, 0.11) - c(n, 0.03)) * 2.1 * m) * m; }; }, true],
  // un train qui roule sur ses rails (en boucle)
  rails: [2, 0.7, (R) => { const g = bas(), r = reson(R), q = reson(R), z = reson(R); return (t) => { const c = t % 0.25, n = w(), k = Math.exp(-c * 46) + 0.7 * Math.exp(-Math.abs(c - 0.07) * 60); return g(n, 0.02) * 5.5 + r(n, 132, 3) * 1.9 + q(n * (0.35 + k), 690, 7) * 1.5 + z(n * k, 1850, 9) * 0.9; }; }, true],
};
export function fabrique(ctx, nom) {
  const [dur, vol, prep, tourne] = RECETTES[nom], R = ctx.sampleRate, n = Math.floor(dur * R), q = tourne ? Math.floor(R * 0.4) : 0, b = ctx.createBuffer(1, n, R), d = b.getChannelData(0), x_ = new Float32Array(n + q), f = prep(R), fin = tourne ? 1e-9 : R * 0.02; let m = 1e-6;
  let px = 0, y = 0; for (let i = 0; i < n + q; i++) { let x = f(i / R); if (!Number.isFinite(x)) x = 0; y = x - px + y * (1 - 130 / R); px = x; x_[i] = y; } /* sans composante continue ; en boucle : la fin se fond dans le début */ for (let i = 0; i < q; i++) { const k = i / q * 1.5708; x_[i] = x_[i] * Math.sin(k) + x_[n + i] * Math.cos(k); } for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(x_[i])); for (let i = 0; i < n; i++) d[i] = Math.tanh(x_[i] / m * 1.6) / 0.922 * vol * Math.min(1, (n - i) / fin); return b;
}
