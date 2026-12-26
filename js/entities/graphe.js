// Carte de passages pour les singes ordinateurs : des points reliés par des bonds, des montées le long des troncs et un toboggan.
import * as THREE from 'three';
import { newHit } from '../core/world.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _d = V(), _h = newHit(), BAS = V(0, -1, 0), HAUT = V(0, 1, 0);
export const G0 = 9.8, VIT = 5.2; // vitesse de référence d'un bond (m/s)
export function duree(a, b) { const dy = b.y - a.y, d = Math.hypot(b.x - a.x, b.z - a.z); return Math.min(1.5, Math.max(d / VIT, dy < 0 ? Math.sqrt(-2 * dy / G0) + 0.06 : dy > 0.15 ? 0.42 + dy * 0.2 : 0.3)); }
export function arc(a, b, T, u, o) { o.lerpVectors(a, b, u); o.y += 0.5 * G0 * T * T * u * (1 - u); return o; }
export class Graphe {
  constructor(j, liens = j.liens, montees = j.montees) {
    this.P = j.noeuds.map((n) => V(n[0], n[1], n[2])); this.K = j.noeuds.map((n) => n[3] || 0); this.S = j.surf || []; const n = this.n = this.P.length; this.L = Array.from({ length: n }, () => []); this.R = Array.from({ length: n }, () => []);
    const lien = (i, k, t, sorte, plus) => { const l = { i, k, t, sorte, plus }; this.L[i].push(l); this.R[k].push(l); }; (liens || []).forEach((L, i) => L.forEach((k) => lien(i, k, duree(this.P[i], this.P[k]), this.K[i] === 2 || this.K[k] === 2 ? 'cours' : 'saut')));
    for (const m of montees || []) { const [a, b, c] = m; if (this.mort(a) || this.mort(b)) continue; if (Array.isArray(c)) { const pts = c.map((q) => V(...q)); let l = 0; for (let i = 1; i < pts.length; i++) l += pts[i].distanceTo(pts[i - 1]); lien(a, b, l / 6 + 0.5, 'glisse', { pts, l }); } else { const A = this.P[a], B = this.P[b], dy = B.y - A.y; if (dy > 0.6) lien(a, b, dy / 2.7 + 0.75, 'grimpe', { x: c, z: m[3], r: m[4], nx: m[5], nz: m[6] }); } }
    this.bas = -99; /* on ne passe pas par les points plus bas que cette hauteur (la lave) */ this.D = [0, 1, 2].map(() => new Float64Array(n)); this.av = new Int32Array(n); this.tas = []; this.perches = []; for (let i = 0; i < n; i++) if (this.K[i] === 1 && this.R[i].length && this.L[i].length) this.perches.push(i);
  }
  mort(i) { return this.P[i].y < -50; }
  // point le plus proche (en se méfiant des différences de hauteur)
  proche(p) { let b = 0, bd = 1e9; for (let i = 0; i < this.n; i++) { const q = this.P[i]; if (!this.L[i].length) continue; const dy = q.y - p.y, d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2 + dy * dy * (dy > 0.4 ? 9 : 2.5); if (d < bd) { bd = d; b = i; } } return b; }
  // temps de trajet depuis (ou vers) quelques points ; sources : [[point, temps de départ]…]
  temps(sources, vers = false, k = 0, max = 30) {
    const D = this.D[k].fill(1e9), T = this.tas, A = this.av; T.length = 0; const met = (i, d) => { let c = T.length; T.push(null); while (c > 0) { const p = (c - 1) >> 1; if (T[p][1] <= d) break; T[c] = T[p]; c = p; } T[c] = [i, d]; }, prend = () => { const r = T[0], x = T.pop(), n = T.length; if (n) { let c = 0; for (;;) { let q = 2 * c + 1; if (q >= n) break; if (q + 1 < n && T[q + 1][1] < T[q][1]) q++; if (T[q][1] >= x[1]) break; T[c] = T[q]; c = q; } T[c] = x; } return r; };
    for (const [i, d] of sources) if (d < D[i]) { D[i] = d; if (!vers) A[i] = -1; met(i, d); } while (T.length) { const [i, d] = prend(); if (d > D[i] || d > max) continue; for (const l of vers ? this.R[i] : this.L[i]) { const m = vers ? l.i : l.k, e = d + l.t; if (e < D[m] && this.P[m].y >= this.bas) { D[m] = e; if (!vers && k === 0) A[m] = i; met(m, e); } } } return D;
  }
  // après temps(…, false, 0) : première étape du chemin vers « but »
  etape(but) { let c = but, p = this.av[c], g = 0; if (this.D[0][c] > 1e8) return -1; while (p >= 0 && this.av[p] >= 0 && g++ < 500) { c = p; p = this.av[c]; } return p < 0 ? -1 : c; }
  lien(i, k) { let b = null; for (const l of this.L[i]) if (l.k === k && (!b || l.t < b.t)) b = l; return b; }
}
// peut-on passer de a à b sans rien toucher ? (corps de 15 cm de rayon ; e : taille du corps, 1.5 pour la bête)
export function libre(W, a, b, T = duree(a, b), r = 0.15, e = 1) { // T = 0 : tout droit, pour passer sous un abri
 for (const dy of e > 1 ? [0.8, 0.5, 0.3] : T ? [0.5, 0.24] : [0.46, 0.22]) { _a.copy(a); _a.y += dy; for (let s = 1; s <= 7; s++) { arc(a, b, T, s / 7, _b); _b.y += dy; if (W.sweep(_a, _d.subVectors(_b, _a), r, _h)) return false; _a.copy(_b); } } return true; }
// --- calculé une fois pour toutes à la fabrication du niveau (tests/liens.mjs), puis rangé dans le fichier .json ---
export function calcule(j, W, depart = V(0, 0.3, 15)) {
  const N = j.noeuds, P = N.map((n) => V(n[0], n[1], n[2])), surf = []; let jetes = 0;
  N.forEach((n, i) => { const p = P[i], k = n[3] || 0, h = k === 3 ? 1.6 : 0.55, f = k === 3 ? 4 : 1.3; _a.set(p.x, p.y + h, p.z); const d = W.ray(_a, BAS, f, _h); let ok = d < f && _h.normal.y > 0.55; if (ok) { p.y = _h.point.y; surf[i] = _h.surf; _a.set(p.x, p.y + 0.12, p.z); if (W.ray(_a, HAUT, 0.62, _h) < 0.62) ok = false; } if (!ok) { p.y = -99; surf[i] = 0; jetes++; } n[1] = Math.round(p.y * 100) / 100; });
  let c = 0; j.liens = P.map((a, i) => { const L = []; if (a.y < -50) return L; P.forEach((b, k) => { if (k === i || b.y < -50) return; const d = Math.hypot(b.x - a.x, b.z - a.z), dy = b.y - a.y, sol = !(N[i][3] || N[k][3]); if (d > (sol ? 3.0 : dy > 0.5 ? 3.0 : 4.6) || dy > 1.45 || dy < -6.5) return; const abri = N[i][3] === 2 || N[k][3] === 2; if (abri && Math.abs(dy) > 0.5) return; if (libre(W, a, b, abri ? 0 : duree(a, b), abri ? 0.12 : 0.15)) { L.push(k); c++; } }); return L; }); j.surf = surf;
  // personne ne doit rester coincé : d'un point sans retour, on saute vers le point le plus proche d'où l'on peut repartir
  let forces = 0; for (let tour = 0; tour < 30; tour++) { const g = new Graphe(j), D = g.temps([[g.proche(depart), 0]], true, 1, 1e6); let fait = 0; for (let i = 0; i < g.n; i++) { if (g.mort(i) || D[i] < 1e8) continue; let b = -1, bs = 1e9; for (let k = 0; k < g.n; k++) { if (g.mort(k) || D[k] > 1e8 || N[k][3] === 2) continue; const dy = P[k].y - P[i].y, s = Math.hypot(P[k].x - P[i].x, P[k].z - P[i].z) + (dy > 0 ? dy * 6 : -dy * 0.12); if (s < bs) { bs = s; b = k; } } if (b >= 0 && bs < 9) { j.liens[i].push(b); forces++; fait++; } } if (!fait) break; }
  return { points: P.length - jetes, jetes, liens: c, forces };
}
