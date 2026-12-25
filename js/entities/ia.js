// Ce que partagent les créatures : la carte du sol, le choix d'une direction, le cœur qui bat quand un monstre approche.
import * as THREE from 'three';
export class Sol {
  static async charge(nom) { return new Sol(await fetch(`assets/niveaux/${nom}.json`).then((r) => r.json())); }
  constructor(j) { const b = atob(j.sol), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); this.h = new Int16Array(u.buffer); this.n = j.n; this.o = j.o; this.R = j.rayon; this.obs = j.obstacles; this.flaques = []; }
  haut(x, z) { const n = this.n, u = Math.min(n - 1.001, Math.max(0, x - this.o)), v = Math.min(n - 1.001, Math.max(0, z - this.o)), i = u | 0, j = v | 0, a = u - i, b = v - j, H = this.h, k = j * n + i; return ((H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + n] * (1 - a) + H[k + n + 1] * a) * b) / 100; }
  // place libre ? renvoie de combien on empiète (0 = libre)
  gene(x, z, r) { let g = Math.max(0, Math.hypot(x, z) + r - this.R); for (const o of this.obs) { const d = o[2] + r - Math.hypot(x - o[0], z - o[1]); if (d > g) g = d; } for (const f of this.flaques) { const d = f[2] + r - Math.hypot(x - f[0], z - f[1]); if (d > g) g = d; } return g; }
  pousse(p, r) { for (const L of [this.obs, this.flaques]) for (const o of L) { const dx = p.x - o[0], dz = p.z - o[1], d = Math.hypot(dx, dz), m = o[2] + r; if (d < m && d > 1e-4) { p.x = o[0] + dx / d * m; p.z = o[1] + dz / d * m; } } const d = Math.hypot(p.x, p.z), m = this.R - r; if (d > m) { p.x *= m / d; p.z *= m / d; } p.y = this.haut(p.x, p.z); return p; }
  // meilleure direction (angle) pour s'approcher (s = 1) ou s'éloigner (s = -1) de c, sans rentrer dans les obstacles
  cap(p, c, s, r, actuel = 0) { let best = -1e9, ba = actuel; const vers = Math.atan2((c.x - p.x) * s, (c.z - p.z) * s); for (let i = 0; i < 13; i++) { const a = vers + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.42; let v = -Math.abs(Math.atan2(Math.sin(a - vers), Math.cos(a - vers))) * 1.1 + 0.35 * Math.cos(a - actuel); for (const L of [0.8, 1.9, 3.4]) v -= this.gene(p.x + Math.sin(a) * L, p.z + Math.cos(a) * L, r) * (5 - L); if (v > best) { best = v; ba = a; } } return ba; }
}
export const tourne = (a, b, m) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + Math.max(-m, Math.min(m, d)); };
export const mix = (a, b, k) => a + (b - a) * k;
// battements de cœur et bords sombres quand le danger est près
export class Peur {
  constructor(game, couleur = 0x1a0630) { this.game = game; this.couleur = couleur; this.t = 0; this.k = 0; }
  update(dt, dist, loin = 11) { const g = this.game; if (g.pris) return; const b = Math.max(0, 1 - dist / loin); this.k += (b - this.k) * Math.min(1, dt * 3); g.voile.bord(this.couleur, this.k * 0.72); if (this.k > 0.08) { this.t -= dt; if (this.t < 0) { this.t = 1.15 - this.k * 0.62; g.audio.play('coeur', { vol: 0.25 + this.k * 0.75, vary: 0.02 }); if (this.k > 0.5) for (const i of [0, 1]) g.haptique(i, this.k * 0.35, 40); } } }
}
export const Z3 = new THREE.Vector3();
// Un monstre vient d'attraper le joueur : en un quart de seconde il vient se placer face à lui (dir : du joueur vers le monstre), pour qu'on voie qui c'est.
export class Saisie {
  constructor(m, P, dir, loin) { this.m = m; this.P = P; this.dir = dir; this.t = this.k = 0; this.a = Math.atan2(-dir.x, -dir.z); this.vers = new THREE.Vector3(P.head.x + dir.x * loin, m.p.y, P.head.z + dir.z * loin); this.de = m.p.clone(); if (Z3.copy(m.p).sub(P.head).setY(0).normalize().dot(dir) < 0.7) this.de.copy(this.vers).addScaledVector(dir, 0.5); /* il était ailleurs : il surgit devant */ }
  avance(dt) { const m = this.m; this.t += dt; this.k = 1 - (1 - Math.min(1, this.t / 0.24)) ** 3; m.p.x = mix(this.de.x, this.vers.x, this.k); m.p.z = mix(this.de.z, this.vers.z, this.k); m.a = this.a; m.v = 0; return this.k; }
}
// Carte en cases d'un lieu fermé (faite par tools/plan.py) : hauteurs du sol et du plafond, sur plusieurs couches. Donne le chemin vers une cible.
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export class Grille {
  static async charge(nom) { return new Grille(await fetch(`assets/niveaux/${nom}.json`).then((r) => r.json())); }
  constructor(j) {
    const dec = (t) => { const b = atob(t), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return Float32Array.from(new Int16Array(u.buffer), (v) => v / 100); }; Object.assign(this, { c: j.c, ox: j.ox, oz: j.oz, nx: j.nx, nz: j.nz, obs: j.obstacles || [], j }); this.S = j.sol.map(dec); this.H = j.haut.map(dec); this.N = this.nx * this.nz; this.L = this.S.length; this.dist = new Uint16Array(this.N * this.L).fill(65535); this.file = new Int32Array(this.N * this.L); this.bloc = new Uint8Array(this.N * this.L);
    for (let l = 0; l < this.L; l++) for (let k = 0; k < this.N; k++) { if (this.S[l][k] < -300) { this.bloc[l * this.N + k] = 1; continue; } if (l) continue; const x = this.ox + (k % this.nx + 0.5) * this.c, z = this.oz + ((k / this.nx | 0) + 0.5) * this.c; for (const o of this.obs) if (Math.hypot(x - o[0], z - o[1]) < o[2] + this.c * 0.3) this.bloc[k] = 1; } this.eau = -99; for (const k of j.blocs || []) this.bloc[k] = 1;
  }
  k(x, z) { const i = Math.floor((x - this.ox) / this.c), j = Math.floor((z - this.oz) / this.c); return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i; }
  cx(n) { return this.ox + ((n % this.N) % this.nx + 0.5) * this.c; }
  cz(n) { return this.oz + (((n % this.N) / this.nx | 0) + 0.5) * this.c; }
  sol(n) { return this.S[n / this.N | 0][n % this.N]; }
  flotte(n) { const s = this.sol(n); return Math.max(s, this.eau); } // hauteur à laquelle se tient une créature qui flotte
  // numéro de la case où se trouve un point (la couche dont le sol est juste en dessous)
  noeud(x, y, z) { const k = this.k(x, z); if (k < 0) return -1; let b = -1, bs = -1e9; for (let l = 0; l < this.L; l++) { const s = this.S[l][k]; if (s > -300 && y > s - 0.7 && y < this.H[l][k] + 0.7 && s > bs) { bs = s; b = l * this.N + k; } } return b; }
  // peut-on passer de la case a à la case b (monter un peu, tomber de haut), en étant haut de h ?
  passe(a, b, o) { const la = a / this.N | 0, lb = b / this.N | 0, ka = a % this.N, kb = b % this.N, sa = this.S[la][ka], sb = this.S[lb][kb]; if (sa < -300 || sb < -300 || this.bloc[b]) return false; const fa = Math.max(sa, this.eau), fb = Math.max(sb, this.eau); return Math.min(this.H[la][ka], this.H[lb][kb]) - Math.max(fa, fb) >= o.haut && fb - fa <= o.monte && fa - fb <= o.chute; }
  // distances (en cases) de partout jusqu'à la cible
  champ(p, o = { haut: 1.4, monte: 0.8, chute: 7 }) {
    const D = this.dist, F = this.file, N = this.N; D.fill(65535); this.o = o; let a = 0, z = 0; const met = (q) => { if (q >= 0 && D[q] && this.libre(q, o)) { D[q] = 0; F[z++] = q; } }; met(this.noeud(p.x, p.y, p.z)); this.direct = z > 0;
    for (let r = 1; r < 6 && !z; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r) met(this.noeud(p.x + i * this.c, p.y, p.z + j * this.c)); if (!z) return false; // cachée ? on vise les cases libres les plus proches
    while (a < z) { const m = F[a++], d = D[m] + 1, km = m % N, x = km % this.nx, y = km / this.nx | 0; for (const [i, j] of D4) { const u = x + i, v = y + j; if (u < 0 || v < 0 || u >= this.nx || v >= this.nz) continue; for (let l = 0; l < this.L; l++) { const q = l * N + v * this.nx + u; if (D[q] <= d || this.bloc[q] || !this.passe(q, m, o)) continue; D[q] = d; F[z++] = q; } } } return true;
  }
  libre(q, o) { const l = q / this.N | 0, k = q % this.N; return !this.bloc[q] && this.S[l][k] > -300 && this.H[l][k] - Math.max(this.S[l][k], this.eau) >= o.haut; }
  voisin(n) { // case suivante sur le chemin
    const N = this.N, k = n % N, x = k % this.nx, y = k / this.nx | 0; let b = -1, bd = this.dist[n]; for (const [i, j] of D4) { const u = x + i, v = y + j; if (u < 0 || v < 0 || u >= this.nx || v >= this.nz) continue; for (let l = 0; l < this.L; l++) { const q = l * N + v * this.nx + u; if (this.dist[q] < bd && this.passe(n, q, this.o)) { bd = this.dist[q]; b = q; } } } return b;
  }
  // point à viser pour suivre le chemin sans zigzag ; null si aucun chemin
  suivre(p, out, r = 0.5) {
    let n = this.noeud(p.x, p.y, p.z); if (n < 0) return null; if (this.dist[n] === 65535) { let b = -1, bd = 65535; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const m = this.noeud(p.x + i * this.c, p.y, p.z + j * this.c); if (m >= 0 && this.dist[m] < bd) { bd = this.dist[m]; b = m; } } if (b < 0) return null; n = b; out.set(this.cx(n), 0, this.cz(n)); return out; }
    let bon = -1; for (let i = 0; i < 9; i++) { const m = this.voisin(n); if (m < 0) break; if (bon >= 0 && !this.droit(p, m, r)) break; n = bon = m; } if (bon < 0) return null; out.set(this.cx(bon), this.flotte(bon), this.cz(bon)); return out;
  }
  droit(p, m, r) { const x = this.cx(m), z = this.cz(m), dx = x - p.x, dz = z - p.z, L = Math.hypot(dx, dz) || 1, ux = dz / L * r, uz = -dx / L * r, n = Math.ceil(L / (this.c * 0.45)); const y0 = p.y, y1 = this.flotte(m); for (let i = 1; i <= n; i++) { const t = i / n, y = y0 + (y1 - y0) * t; for (const s of [-1, 0, 1]) { const q = this.noeud(p.x + dx * t + ux * s, y + 0.3, p.z + dz * t + uz * s); if (q < 0 || this.dist[q] === 65535 || Math.abs(this.flotte(q) - y) > 0.9) return false; } } return true; }
  // écarte un cercle des murs
  pousse(p, r, monte = 0.8) { const c = this.c, n = Math.ceil(r / c); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const x = Math.floor((p.x - this.ox) / c) + i, z = Math.floor((p.z - this.oz) / c) + j; if (!i && !j) continue; const mx = this.ox + x * c, mz = this.oz + z * c, q = this.noeud(mx + c / 2, p.y + 0.3, mz + c / 2); if (q >= 0 && Math.max(this.sol(q), this.eau) - p.y <= monte) continue; const px = Math.max(mx, Math.min(p.x, mx + c)), pz = Math.max(mz, Math.min(p.z, mz + c)), dx = p.x - px, dz = p.z - pz, d = Math.hypot(dx, dz); if (d < r && d > 1e-4) { p.x = px + dx / d * r; p.z = pz + dz / d * r; } } for (const o of this.obs) { const dx = p.x - o[0], dz = p.z - o[1], d = Math.hypot(dx, dz), m = o[2] + r * 0.8; if (d < m && d > 1e-4) { p.x = o[0] + dx / d * m; p.z = o[1] + dz / d * m; } } return p; }
}
// un joueur voit-il ce point ? (dans son champ de vision et sans mur entre les deux)
const _r = new THREE.Vector3(), _hh = { point: new THREE.Vector3(), normal: new THREE.Vector3() };
export function voit(world, j, p, rayon = 0.5, cos = 0.56, loin = 60) { _r.copy(p).sub(j.head); const d = _r.length(); if (d > loin) return false; if (d < rayon) return true; _r.divideScalar(d); const a = Math.asin(Math.min(1, rayon / d)), c = Math.acos(Math.min(1, Math.max(-1, _r.dot(j.regard)))); if (c - a > Math.acos(cos)) return false; return world.ray(j.head, _r, Math.max(0.05, d - rayon * 0.9), _hh) === Infinity; }
