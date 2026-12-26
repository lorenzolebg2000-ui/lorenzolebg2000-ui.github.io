// Les dix machines du deuxième bac : guillotine, marteau, plante carnivore, mixeur, grille-pain, fusée, piège à souris, boule de démolition, éclair et rouleau.
// Mêmes règles que les cinq premières (engins.js) : tout le monde voit la machine bouger, et celui qui anime un bot décide s'il se fait attraper.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dyn, glow } from '../core/materials.js';
import { Engin } from './engins.js';
import { piece, pave, barre } from './machines.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _c = V(), _d = V(), PI = Math.PI, al = Math.random, h2 = () => al() * 2 - 1, borne = (x, a, b) => Math.min(b, Math.max(a, x)), doux = (x) => { x = borne(x, 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
const JAUNE = 0xf4b41e, NOIR = 0x23262b, ACIER = 0xb8c0c9, SOMBRE = 0x474d55, ROUGE = 0xd8342a, BLANC = 0xfbf3e4, BOIS = 0x9c6a40;
const boule = (r, x, y, z, c, n = 14) => piece(new THREE.SphereGeometry(r, n, Math.max(6, n * 0.7 | 0)).translate(x, y, z), c, 0.06), tour = (pts, c, n = 26, u = 0.06) => piece(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), c, u), tube = (pts, r, c, n = 20, m = 8) => piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), n, r, m), c, 0.08);
const plat = (pts, e, c, u = 0.06) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return piece(new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: false }).translate(0, 0, -e / 2), c, u); };

// --- 1. la guillotine : un couperet en biais, et la tête finit dans le panier ---
const G_HAUT = 3.36, G_BAS = 0.9;
export class Guillotine extends Engin {
  constructor(level, i) {
    super(level, i, 'guillotine', 'LA GUILLOTINE', 'Pose un bot sur le banc', 'COUPER', '#b3202c');
    const P = [plat([[-0.86, 0.46], [-0.86, -0.34], [0.86, 0.02], [0.86, 0.46]], 0.045, 0xc9d1d9), plat([[-0.86, -0.27], [-0.86, -0.36], [0.86, 0], [0.86, 0.09]], 0.018, 0xf4f8fb, 0), pave(1.8, 0.34, 0.24, 0, 0.6, 0, 0x7c2420, 0.2), pave(1.84, 0.05, 0.27, 0, 0.45, 0, JAUNE), pave(1.84, 0.05, 0.27, 0, 0.75, 0, JAUNE)]; for (const s of [-1, 1]) P.push(pave(0.1, 0.9, 0.15, s * 0.9, 0.36, 0, SOMBRE)); for (const x of [-0.6, -0.2, 0.2, 0.6]) P.push(barre(0.05, 0.27, 0, 0, 0, ACIER, 8).rotateX(PI / 2).translate(x, 0.6, 0));
    this.lame = this.mesh(P); this.corde = this.mesh([barre(0.028, 1, 0, 0.5, 0, 0xd9c08c, 7)]); this.y = G_HAUT; this.place(); this.panier = this.la(0, 0.35, 2.25, V()); this.cible = { p: this.la(0, 0.85, 0.05, V()), r: 1.2, doux: true, pente: 0.55 }; this.tache = 0;
  }
  place() { this.lame.position.y = this.y; const b = this.y + 0.77; this.corde.position.y = b; this.corde.scale.y = Math.max(0.05, 4.3 - b); }
  bouche() { return this.y > 2.4 ? this.cible : null; }
  dessus(p) { const l = this.ici(p); return Math.abs(l.x) < 0.95 && Math.abs(l.z) < 1.55 && l.y > 0.5 && l.y < 1.5; }
  fin(F, vic) { F.decapite(vic, this.panier); }
  depart() { this.son('levier', this.la(0, 2.4, 0)); }
  update(dt) {
    if (!this.marche) return; const a = this.t, t = this.t += dt, y0 = this.y; if (t < 0.45) this.y = G_HAUT + 0.03 * Math.sin(t * 50); else if (t < 0.75) { const u = (t - 0.45) / 0.3; this.y = mix(G_HAUT, G_BAS, u * u); } else if (t < 1.9) this.y = G_BAS; else this.y = mix(G_BAS, G_HAUT, doux((t - 1.9) / 2.3)); this.place();
    if (t >= 0.45 && a < 0.45) this.son('lame', this.la(0, 1.6, 0), { vol: 1, ref: 6 });
    if (t > 0.45 && y0 > G_BAS + 0.01) this.chacun((p, e, b) => { const l = this.ici(p); if (Math.abs(l.x) < 0.95 && Math.abs(l.z) < 0.5 * e && l.y > 0.4 && l.y < 0.6 + 1.2 * e && this.y - 0.3 < l.y + 0.3 * e) this.prend(b, { v: _d.copy(this.panier).sub(p).setY(0).normalize().toArray() }); });
    if (t > 1.9 && t < 4.1 && (t * 5 | 0) !== (a * 5 | 0)) this.son('tic', this.la(0, 4.2, 0), { vol: 0.5, rate: 0.7 }); if (t > 4.3) { this.y = G_HAUT; this.place(); this.arrete(); }
  }
}

// --- 2. le marteau géant ---
export class Marteau extends Engin {
  constructor(level, i) {
    super(level, i, 'marteau', 'LE MARTEAU', 'Pose un bot sur la souche', 'TAPER', '#7a45b8'); const P = [barre(0.12, 1.75, 0, 0.95, 0, BOIS, 12), barre(0.145, 0.3, 0, 0.42, 0, NOIR, 12), barre(0.145, 0.12, 0, 0.66, 0, JAUNE, 12), barre(0.3, 0.9, 0, 0, 0, SOMBRE, 18).rotateZ(PI / 2)].map((g) => g.rotateX(PI / 2)); /* le manche part vers l'avant */
    P.push(tour([[0, -0.6], [0.56, -0.6], [0.62, -0.54], [0.62, -0.34], [0.5, -0.28], [0.5, 0.28], [0.62, 0.34], [0.62, 0.54], [0.56, 0.6], [0, 0.6]], ROUGE, 26).translate(0, 0, 2.1), tour([[0.63, -0.5], [0.645, -0.47], [0.645, -0.41], [0.63, -0.38]], BLANC).translate(0, 0, 2.1), tour([[0.63, 0.38], [0.645, 0.41], [0.645, 0.47], [0.63, 0.5]], BLANC).translate(0, 0, 2.1));
    this.piv = new THREE.Group(); this.piv.position.set(0, 1.12, -1.15); this.o.add(this.piv); this.piv.add(new THREE.Mesh(mergeGeometries(P), this.mat)); this.r = 1.95; this.place(); this.mur = level.game.world.addMover(new THREE.CylinderGeometry(0.6, 0.6, 1.2, 12).translate(0, 0, 2.1), this.piv, 'bois'); this.cible = { p: this.la(0, 0.8, 0.95, V()), r: 1.15, doux: true, pente: 0.55 };
  }
  place() { this.piv.rotation.x = -this.r; }
  bas() { return 1.12 + 2.1 * Math.sin(this.r) - 0.6 * Math.cos(this.r); } // dessous de la tête du marteau
  bouche() { return this.r > 1.2 ? this.cible : null; }
  dessus(p) { const l = this.ici(p); return Math.hypot(l.x, l.z - 0.95) < 1 && l.y > 0.45 && l.y < 1.4; }
  fin(F, vic) { const y = this.o.position.y; F.aplati(vic, () => y + this.bas(), y + 0.48); }
  depart() { this.son('grince', this.la(0, 1.6, -1), { vol: 0.8, rate: 0.7 }); }
  update(dt) {
    if (!this.marche) return; const a = this.t, t = this.t += dt, r0 = this.r; if (t < 0.55) this.r = 1.95 + 0.32 * doux(t / 0.5); else if (t < 0.74) { const u = (t - 0.55) / 0.19; this.r = 2.27 * (1 - u * u); } else if (t < 0.92) this.r = 0.1 * Math.sin((t - 0.74) / 0.18 * PI); else if (t < 1.7) this.r = 0; else this.r = 1.95 * doux((t - 1.7) / 1.9); this.place();
    if (t >= 0.5 && a < 0.5) this.son('passe', this.la(0, 2, 0), { vol: 0.8, rate: 1.7 });
    if (t > 0.55 && r0 > 0.02 && a < 0.76) this.chacun((p, e, b) => { const l = this.ici(p); if (Math.hypot(l.x, l.z - 0.95) < 0.95 + 0.1 * e && l.y > 0.3 && l.y < 1.9 && this.bas() < l.y + 0.36 * e) this.prend(b); });
    if (t >= 0.74 && a < 0.74) { const p = this.la(0, 0.52, 0.95, V()), g = this.game, d = p.distanceTo(g.player.head); this.son('choc', p, { vol: 1, ref: 7, rate: 1.1 }); this.son('bois', p, { vol: 1, rate: 0.5, ref: 6 }); for (let k = 0; k < 16; k++) { const q = k / 16 * 6.283; g.fx.spawn(_a.copy(p).add(_b.set(Math.cos(q) * 0.9, 0, Math.sin(q) * 0.9)), _b.set(Math.cos(q) * 2.4, 0.6, Math.sin(q) * 2.4), { sorte: 0, vie: 0.7, taille: 0.15, couleur: 0xe8cf9a, frein: 2.5 }); } for (let k = 0; k < 6; k++) g.fx.spawn(p, _b.set(h2() * 3, 2 + al() * 2, h2() * 3), { sorte: 1, vie: 0.7, taille: 0.1, couleur: 0xffe27a, gravite: 5 }); if (d < 7) for (const i of [0, 1]) g.haptique(i, 1 - d / 9, 120); }
    if (t > 3.7) { this.r = 1.95; this.place(); this.arrete(); }
  }
}

// --- 3. la plante carnivore : deux grosses lèvres à épines sur une tige qui se tortille ---
// une moitié de gueule : dehors, dedans, le bord et les épines (s : 1 en haut, -1 en bas)
function levre(s, dehors, dedans) {
  const RX = 0.66, RY = 0.46, RZ = 0.78, P = []; for (const [k, c, tourne] of [[1, dehors, false], [0.93, dedans, true]]) { const g = new THREE.SphereGeometry(1, 26, 9, 0, 2 * PI, 0, PI / 2).scale(RX * k, RY * k * s, RZ * k).translate(0, 0, RZ * 0.96); const i = g.index.array; if (s < 0 !== tourne) for (let q = 0; q < i.length; q += 3) [i[q], i[q + 1]] = [i[q + 1], i[q]]; g.computeVertexNormals(); P.push(piece(g, c, tourne ? 0.3 : 0.22)); }
  const n = 26, bord = new THREE.TorusGeometry(1, 0.055, 7, 34).rotateX(PI / 2).scale(RX * 0.97, 0.9, RZ * 0.97).translate(0, 0, RZ * 0.96); P.push(piece(bord, 0xe7f29a, 0.1));
  for (let k = 0; k < n; k++) { const a = -2.35 + 4.7 * (k + (s > 0 ? 0 : 0.5)) / (n - 1), x = Math.sin(a) * RX * 0.98, z = RZ * 0.96 + Math.cos(a) * RZ * 0.98, l = 0.2 + 0.06 * Math.sin(k * 2.4); P.push(piece(new THREE.ConeGeometry(0.03, l, 5).translate(0, l / 2, 0).rotateX(s > 0 ? PI : 0).rotateZ(-Math.sin(a) * 0.35 * s * -1).translate(x, 0, z), 0xfffbe6, 0.05)); } return P;
}
const feuille = (a, L, c) => { const P = [], N = 7; for (let k = 0; k < N; k++) { const t = k / (N - 1), w = 0.27 * L * Math.sin(PI * Math.min(1, 0.14 + t * 0.86)) ** 0.75, q = 0.3 + 1.3 * L * t, y = 0.98 + 0.95 * L * t - 1.15 * L * t * t; P.push([q, y, w]); } const p = [], I = []; for (const s of [1, -1]) { const b = p.length / 3; for (const [q, y, w] of P) for (const [u, h] of [[-1, 0.05], [0, 0], [1, 0.05]]) p.push(Math.sin(a) * q + Math.cos(a) * w * u, y + h * L + 0.006 * s, Math.cos(a) * q - Math.sin(a) * w * u - 0.9); for (let k = 0; k < N - 1; k++) for (const j of [0, 1]) { const A = b + k * 3 + j, B = A + 1, C = A + 3, D = A + 4; if (s > 0) I.push(A, C, B, B, C, D); else I.push(A, B, C, B, D, C); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return piece(g, c, 0.25); };
export class Plante extends Engin {
  constructor(level, i) {
    super(level, i, 'plante', 'LA PLANTE', 'Mets un bot dans l’assiette', 'À TABLE !', '#2f8f3a'); const F = []; for (let k = 0; k < 7; k++) F.push(feuille(k * 0.8976 + 0.35, 1 + 0.22 * (k % 2), k % 2 ? 0x2f9e48 : 0x4fbf52)); this.mesh(F);
    const seg = mergeGeometries([tour([[0, -0.2], [0.13, -0.17], [0.15, 0], [0.13, 0.17], [0, 0.2]], 0x3fa54a, 12), piece(new THREE.ConeGeometry(0.035, 0.12, 5).rotateZ(-PI / 2).translate(0.18, 0.02, 0), 0xd8f08a), piece(new THREE.ConeGeometry(0.035, 0.12, 5).rotateZ(PI / 2).translate(-0.17, -0.05, 0.03), 0xd8f08a)]); this.nb = 12; this.tige = new THREE.InstancedMesh(seg, this.mat, this.nb); this.tige.frustumCulled = false; this.o.add(this.tige);
    const T = this.tete = new THREE.Group(); this.o.add(T); const haut = levre(1, 0x58b84a, 0xe0357c), bas = levre(-1, 0x3f9a45, 0xc42a6c); for (const [x, y, z, r] of [[0.28, 0.36, 0.55, 0.085], [-0.3, 0.33, 0.8, 0.1], [0.12, 0.42, 1.0, 0.07], [-0.1, 0.44, 0.5, 0.06], [0.42, 0.24, 1.0, 0.07], [-0.46, 0.22, 0.45, 0.075]]) haut.push(piece(new THREE.SphereGeometry(r, 10, 7).scale(1, 0.5, 1).translate(x, y, z), 0xb7e35a, 0.05));
    for (const s of [-1, 1]) haut.push(barre(0.035, 0.22, 0, 0.11, 0, 0x3f9a45, 8).rotateZ(-s * 0.35).translate(s * 0.2, 0.42, 0.42), boule(0.15, s * 0.29, 0.7, 0.45, 0xffffff, 16), boule(0.072, s * 0.3, 0.72, 0.565, 0x14141c, 10)); bas.push(piece(new THREE.SphereGeometry(1, 14, 8).scale(0.26, 0.06, 0.5).translate(0, -0.17, 0.75), 0xff6f9f, 0.1)); this.H = new THREE.Mesh(mergeGeometries(haut), this.mat); this.B = new THREE.Mesh(mergeGeometries(bas), this.mat); T.add(this.H, this.B, new THREE.Mesh(mergeGeometries([boule(0.2, 0, 0, 0, 0x3fa54a, 14)]), this.mat));
    this.p = V(0, 2.2, -0.3); this.q = V(0, 0, 0); this.inc = 0.35; this.cap = 0; this.ouvre = 0.4; this.ph = al() * 9; this.mord = { p: V(), q: new THREE.Quaternion(), t: 9 }; this.plein = 0; this.cible = { p: this.la(0, 0.75, 1.6, V()), r: 1.15, doux: true, pente: 0.55 }; this.pose(0.1);
  }
  bouche() { return this.marche ? null : this.cible; }
  dessus(p) { const l = this.ici(p); return Math.hypot(l.x, l.z - 1.6) < 1 && l.y < 1.1; }
  fin(F, vic) { this.plein = 1; F.croque(vic, this); }
  depart() { this.plein = 0; this.son('grogne', this.la(0, 2, 0), { vol: 1, rate: 0.8 }); }
  // tige : une courbe du pot jusqu'à la tête
  pose(dt) {
    const T = this.tete, k = 1 - Math.exp(-14 * dt); T.position.lerp(this.p, k); T.rotation.set(this.inc, this.cap, 0, 'YXZ'); this.H.rotation.x = -this.ouvre * 0.62; this.B.rotation.x = this.ouvre * 0.5; const A = _a.set(0, 0.92, -0.9), D = _b.copy(T.position), n = this.nb, m = Plante.m ??= new THREE.Matrix4(), q = Plante.q ??= new THREE.Quaternion(), u = Plante.u ??= V(1, 1, 1), ar = _d.set(Math.sin(this.cap), 0, Math.cos(this.cap)).multiplyScalar(-0.5); let px = 0, py = 0, pz = 0; const w = Math.sin(this.game.time * 1.3 + this.ph) * 0.12;
    for (let j = 0; j <= n; j++) { const t = j / n, i = 1 - t, a = i * i * i, b = 3 * i * i * t, c = 3 * i * t * t, d = t * t * t, x = A.x * (a + b) + (D.x + ar.x + w) * c + D.x * d, y = A.y * a + (A.y + 1.15) * b + (D.y + 0.35) * c + D.y * d, z = A.z * (a + b) + (D.z + ar.z) * c + D.z * d; if (j) { _c.set(x - px, y - py, z - pz); const l = _c.length(); q.setFromUnitVectors(HAUT, _c.divideScalar(l || 1)); const e = 1.12 - 0.3 * t; m.compose(V2.set((x + px) / 2, (y + py) / 2, (z + pz) / 2), q, u.set(e, l / 0.34, e)); this.tige.setMatrixAt(j - 1, m); } px = x; py = y; pz = z; } this.tige.instanceMatrix.needsUpdate = true;
    T.updateMatrixWorld(true); this.mord.p.set(0, 0.02, 1.02).applyMatrix4(T.matrixWorld); T.getWorldQuaternion(this.mord.q);
  }
  update(dt) {
    const g = this.game, s = g.time + this.ph; if (!this.o.visible && !this.marche) return; const a = this.t; if (this.marche) this.t += dt; const t = this.t;
    if (!this.marche) { // elle attend, et suit du regard celui qui passe
      let m = null, bd = 49; this.level.cobayes.L.forEach((b) => { const d = b.centre.distanceToSquared(this.m.p); if (d < bd) { bd = d; m = b.centre; } }); const d = g.player.head.distanceToSquared(this.m.p); if (d < bd) m = g.player.head; let c = 0; if (m) { const l = this.ici(m); c = borne(Math.atan2(l.x, l.z + 0.4), -1.3, 1.3); } this.cap += (c - this.cap) * Math.min(1, dt * 2.5); this.p.set(Math.sin(this.cap) * 0.25 + 0.1 * Math.sin(s * 0.9), 2.2 + 0.09 * Math.sin(s * 1.7), -0.35 + 0.08 * Math.sin(s * 1.1)); this.inc += (0.42 + 0.06 * Math.sin(s * 1.4) - this.inc) * Math.min(1, dt * 4); this.ouvre += (0.36 + 0.14 * Math.sin(s * 2.1) - this.ouvre) * Math.min(1, dt * 6);
    } else {
      this.cap += (0 - this.cap) * Math.min(1, dt * 9); if (t < 0.6) { const u = doux(t / 0.55); this.p.set(0, 2.2 + 0.55 * u, -0.35 - 0.45 * u); this.inc = mix(0.42, -0.15, u); this.ouvre = mix(0.4, 1.5, u); } else if (t < 0.8) { const u = (t - 0.6) / 0.2; this.p.set(0, mix(2.75, 1.0, u * u), mix(-0.8, 0.85, u)); this.inc = mix(-0.15, 0.72, u); this.ouvre = 1.55; } else if (t < 0.9) { this.p.set(0, 0.92, 0.86); this.ouvre = mix(1.55, 0.05, (t - 0.8) / 0.1); this.inc = 0.72; } else if (t < 1.35) { this.p.set(0.07 * Math.sin(t * 38), 0.95, 0.86); this.inc = 0.72; this.ouvre = 0.04; } else if (t < 2.3) { const u = doux((t - 1.35) / 0.8); this.p.set(0, mix(0.95, 2.5, u), mix(0.86, -0.3, u)); this.inc = mix(0.72, -0.5, u); this.ouvre = this.plein ? 0.12 : 0.05; } else if (t < 4.3) { const m = Math.abs(Math.sin((t - 2.3) * 7.2)); this.p.set(0.08 * Math.sin(t * 7), 2.3 + 0.05 * m, -0.3); this.inc = 0.12; this.ouvre = this.plein ? 0.05 + 0.4 * m : 0.1; } else { const u = Math.sin(Math.min(1, (t - 4.3) / 0.9) * PI); this.p.set(0, 2.3, -0.3 + 0.35 * u); this.inc = 0.12 - 0.25 * u; this.ouvre = this.plein ? 0.1 + 1.25 * u : 0.3; }
      if (t >= 0.62 && a < 0.62) this.son('passe', this.mord.p, { vol: 0.6, rate: 1.8 }); if (t > 0.72 && t < 0.95) this.chacun((p, e, b) => { const l = this.ici(p); if (Math.hypot(l.x, l.z - 1.6) < 1.0 + 0.1 * e && l.y < 1.7) { this.plein = 1; this.prend(b); } }); if (t >= 0.9 && a < 0.9) this.son('croc', this.mord.p, { vol: 1, ref: 5 });
      if (this.plein && t > 2.3 && t < 4.2 && Math.floor((t - 2.3) * 2.29) !== Math.floor((a - 2.3) * 2.29)) this.son('mache', this.mord.p, { vol: 0.9, rate: 0.9 + al() * 0.2 }); if (t >= 4.45 && a < 4.45 && this.plein) this.son('rot', this.mord.p, { vol: 1, ref: 6 }); if (t > 5.3) { this.plein = 0; this.arrete(); }
    }
    this.pose(dt);
  }
}
const HAUT = V(0, 1, 0), V2 = V();

// --- 4. le mixeur : un grand bol en verre, quatre lames, et un smoothie qui monte ---
export class Mixeur extends Engin {
  constructor(level, i) {
    super(level, i, 'mixeur', 'LE MIXEUR', 'Lance un bot dans le bol', 'MIXER', '#e0701a'); const P = [barre(0.16, 0.2, 0, 0, 0, SOMBRE, 14), tour([[0, 0.24], [0.1, 0.2], [0.13, 0.1]], ACIER, 14)]; for (let k = 0; k < 4; k++) P.push(plat([[0.08, -0.07], [0.74, -0.04], [0.86, 0.06], [0.7, 0.07], [0.08, 0.08]], 0.02, 0xdde4ea).rotateX(-PI / 2 + 0.35).rotateZ(k % 2 ? 0.3 : -0.06).rotateY(k * PI / 2)); this.lames = this.mesh(P); this.lames.position.y = 1.1;
    this.verre = new THREE.Mesh(new THREE.LatheGeometry([[0.93, 0.95], [1.0, 1.02], [1.19, 2.88]].map((p) => new THREE.Vector2(...p)), 34), glow({ color: 0xd8f2ff, opacity: 0.13, side: THREE.DoubleSide })); this.verre.renderOrder = 6; const R = []; for (const [a, l] of [[0.5, 0.05], [0.66, 0.02], [2.6, 0.035], [4.1, 0.05], [4.24, 0.018]]) R.push(new THREE.PlaneGeometry(l, 1.72).rotateX(-0.1).translate(0, 1.95, 1.115).rotateY(a)); this.reflet = new THREE.Mesh(mergeGeometries(R), glow({ color: 0xffffff, opacity: 0.42, side: THREE.DoubleSide })); this.reflet.renderOrder = 7; this.o.add(this.verre, this.reflet);
    const N = [], n = 5; for (let k = 0; k <= n; k++) { const r = k / n; N.push(new THREE.Vector2(r * 0.985, 1 - 0.16 * (1 - r) ** 1.5)); } N.push(new THREE.Vector2(0.94, 0)); N.reverse(); this.jusM = dyn({ color: 0x8a0a10, gloss: 1.1, rim: 0.3, chunk: { main: 'float a_ = atan(vUv.x - .5, vUv.y - .5); alb *= .75 + .5*bruit(vW.xz*6. + vec2(uTime*2.1, -uTime*1.7)) ; alb += vec3(.35,.1,.1)*smoothstep(.62,.8, bruit(vW.xz*11. + uTime*3.))*step(.6, n.y);' } }); level.jetables.push(this.jusM); this.jus = new THREE.Mesh(new THREE.LatheGeometry(N, 28), this.jusM); this.jus.position.y = 0.97; this.jus.visible = false; this.o.add(this.jus);
    const pr = this.o.probe; this.o.probe = (c) => { pr(c); this.jusM.uniforms.uProbe.value.set(c.r, c.g, c.b); }; this.v = 0; this.niv = 0; this.but = 0; this.ts = 0; this.seul = 0; this.cible = { p: this.la(0, 3.1, 0, V()), r: 1.3 };
  }
  bouche() { return this.cible; }
  fin(F, vic) { F.mixe(vic, this); }
  dedans(p) { const l = this.ici(p); return Math.hypot(l.x, l.z) < 1.2 && l.y > 0.9 && l.y < 2.95; }
  depart() { this.son('levier', this.la(0, 0.6, 1)); }
  couleur(sang) { this.jusM.uniforms.uColor.value.set(sang ? 0x8a0a10 : 0xf6a6bc); }
  // une victime de plus dans le verre
  vide() { this.but = 0; } // « Tout nettoyer »
  verse(k = 1) { this.but = Math.min(1.75, this.but + 0.5 * k); this.sec = 0; }
  update(dt) {
    const g = this.game; if (this.marche && (this.t += dt) > 7) this.arrete(); this.v += ((this.marche ? 1 : 0) - this.v) * Math.min(1, dt * 2.6); if (!this.marche && this.v < 0.01) this.v = 0; this.lames.rotation.y += 34 * this.v * dt;
    if (this.niv > 0 || this.but > 0) { this.sec = (this.sec || 0) + dt; if (this.sec > 9) this.but = Math.max(0, this.but - dt * 0.12); this.niv += (this.but - this.niv) * Math.min(1, dt * 0.9); const n = this.niv, e = mix(0.99, 1.2, n / 1.95); this.jus.visible = n > 0.02; this.jus.scale.set(e, Math.max(0.02, n) * (1 + 0.05 * this.v * Math.sin(g.time * 21)), e); this.jus.rotation.y += this.v * 9 * dt; if (this.but <= 0 && n < 0.03) this.niv = 0; }
    if (this.v > 0.1 && (this.ts -= dt) < 0) { this.ts = 0.3; this.son('mixeur', this.la(0, 1.4, 0), { vol: 0.34 * this.v, rate: 0.6 + 0.5 * this.v, vary: 0.02 }); } if (this.v > 0.5 && this.niv > 0.1 && al() < dt * 16) g.fx.spawn(this.la(h2() * 0.8, 1.05 + this.niv, h2() * 0.8), _a.set(h2() * 0.8, 1.4 + al() * 1.4, h2() * 0.8), { sorte: 0, vie: 0.6, taille: 0.05, couleur: this.level.coton ? 0xffc4d2 : 0x8a0a10, gravite: 6 });
    if (this.marche && this.v > 0.4) this.chacun((p, e, b) => { const l = this.ici(p); if (Math.hypot(l.x, l.z) < 1.15 && l.y > 0.85 && l.y < 1.55 + 0.5 * (e - 1) + 0.25) this.prend(b); });
    if (!this.marche && this.level.vivant()) { const P = g.player; _c.copy(P.head).setY(P.head.y - P.corps.yeux * 0.5); this.seul = this.dedans(_c) && P.grounded ? this.seul + dt : 0; if (this.seul > 2.6) { this.seul = 0; this.appuie(); } } /* on est tombé dedans : il se met en marche tout seul */
  }
}

// --- 5. le grille-pain : ça chauffe, et ça saute ---
const mie = () => { const s = new THREE.Shape(); s.moveTo(-0.62, -0.62); s.lineTo(0.62, -0.62); s.lineTo(0.62, 0.22); s.bezierCurveTo(0.86, 0.34, 0.78, 0.72, 0.42, 0.7); s.lineTo(-0.42, 0.7); s.bezierCurveTo(-0.78, 0.72, -0.86, 0.34, -0.62, 0.22); s.closePath(); return s; };
export class GrillePain extends Engin {
  constructor(level, i) {
    super(level, i, 'grillepain', 'LE GRILLE-PAIN', 'Un bot dans la fente !', 'GRILLER', '#2f6fc4'); const croute = piece(new THREE.ExtrudeGeometry(mie(), { depth: 0.13, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -0.065), 0xa8682c, 0.2), pain = piece(new THREE.ExtrudeGeometry(mie(), { depth: 0.19, bevelEnabled: false, curveSegments: 6 }).scale(0.9, 0.9, 1).translate(0, 0, -0.095), 0xeab870, 0.25), t = mergeGeometries([croute, pain]);
    this.T = [-0.29, 0.29].map((z) => { const m = new THREE.Mesh(t, this.mat); m.position.set(0, 1.0, z); this.o.add(m); m.z0 = z; return m; }); this.lev = this.mesh([pave(0.2, 0.12, 0.42, 0.1, 0, 0, JAUNE), pave(0.06, 0.16, 0.12, 0, 0, 0, NOIR)]); this.lev.position.set(1.44, 1.42, 0);
    const F = []; for (const s of [-1, 1]) for (let k = 0; k < 6; k++) F.push(new THREE.PlaneGeometry(1.86, 0.045).rotateY(s > 0 ? PI : 0).translate(0, 0.5 + k * 0.2, s * 0.512)); this.fil = new THREE.Mesh(mergeGeometries(F), glow({ color: 0xff6a1e, additive: true, opacity: 0 })); this.o.add(this.fil); this.lueur = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.0).rotateX(-PI / 2), glow({ color: 0xff5a14, additive: true, opacity: 0 })); this.lueur.position.y = 0.36; this.o.add(this.lueur); this.k = 0; this.seul = 0; this.tf = 0; this.cible = { p: this.la(0, 1.95, 0, V()), r: 1.2, doux: true, pente: 0.9 };
  }
  bouche() { return this.marche && this.t > 2 ? null : this.cible; }
  fin(F, vic) { F.grille(vic, this); }
  dedans(p) { const l = this.ici(p); return Math.abs(l.x) < 1.02 && Math.abs(l.z) < 0.56 && l.y > 0.1 && l.y < 1.65; }
  depart() { this.son('levier', this.la(1.4, 1, 0)); this.vide = !this.occupe(); }
  occupe() { return this.level.cobayes.L.some((b) => this.dedans(b.centre)); }
  update(dt) {
    const g = this.game, L = this.level; if (!this.marche) { this.k += (0 - this.k) * Math.min(1, dt * 1.6); if (this.k > 0.004 || this.fil.material.uniforms.uOp.value) this.chauffe(this.k > 0.004 ? this.k : 0); for (const m of this.T) { const oc = this.o.visible && this.occupe(); m.visible = !oc; } if (L.vivant()) { const P = g.player; _c.copy(P.head).setY(P.head.y - P.corps.yeux * 0.5); this.seul = this.dedans(_c) && P.grounded ? this.seul + dt : 0; if (this.seul > 2.6) { this.seul = 0; this.appuie(); } } return; }
    const a = this.t, t = this.t += dt; this.lev.position.y = t < 2.6 ? mix(1.42, 0.62, doux(t / 0.22)) : mix(0.62, 1.42, doux((t - 2.6) / 0.1)); this.k += ((t < 2.6 ? 1 : 0) - this.k) * Math.min(1, dt * (t < 2.6 ? 1.7 : 1.2)); this.chauffe(this.k); if (t < 2.6 && Math.floor(t * 4) !== Math.floor(a * 4)) this.son('tic', this.la(0, 1.6, 0), { vol: 0.5, rate: 1.3 }); if (t < 2.6 && t > 0.5 && (this.tf -= dt) < 0) { this.tf = 0.13; this.son('gresille', this.la(0, 1, 0), { vol: 0.14 + 0.2 * this.k, rate: 1.1 + al() * 0.3 }); g.fx.spawn(this.la(h2() * 0.9, 1.7, h2() * 0.35), _a.set(h2() * 0.2, 0.7 + al() * 0.6, h2() * 0.2), { sorte: 0, vie: 1.5, taille: 0.16, couleur: 0x8a8580, frein: 0.4 }); }
    if (t >= 2.6 && a < 2.6) { const p = this.la(0, 1.7, 0, V()); this.son('ding', p, { vol: 1, ref: 7 }); this.son('ressort', p, { vol: 0.8, rate: 1.4 }); for (let k = 0; k < 14; k++) g.fx.spawn(p, _a.set(h2() * 1.2, 1.5 + al() * 2.5, h2() * 0.7), { sorte: 0, vie: 1.2 + al(), taille: 0.24, couleur: k % 2 ? 0x55504c : 0x8a8580, frein: 1 }); this.chacun((q, e, b) => { const l = this.ici(q); if (Math.abs(l.x) < 1.05 && Math.abs(l.z) < 0.6 && l.y > 0.05 && l.y < 1.5 + 0.4 * e) this.prend(b); }); }
    const u = t - 2.6; for (const m of this.T) { m.visible = this.vide; if (u > 0) { const s = m.z0 > 0 ? 1 : -1, T = 1.42; if (u < T) { const h = 7 * u - 4.93 * u * u; m.position.y = 1.0 + Math.max(0, h); m.rotation.set(u / T * 2 * PI * s, 0, 0); } else { m.position.y = 1.0; m.rotation.set(0, 0, 0); } } } if (t > 4.3) this.arrete();
  }
  chauffe(k) { const f = 0.9 + 0.1 * Math.sin(this.game.time * 27); this.fil.material.uniforms.uOp.value = k * f; this.fil.material.uniforms.uI.value = 1 + k * 1.4; this.lueur.material.uniforms.uOp.value = 0.5 * k * f; }
}

// --- 6. la fusée : on s'y colle, et elle explose dans le ciel ---
export const F_HAUT = 14.5;
const PLACES = [0, PI / 2, -PI / 2];
export class Fusee extends Engin {
  constructor(level, i) {
    super(level, i, 'fusee', 'LA FUSÉE', 'Colle un bot dessus… ou toi !', 'DÉCOLLER', '#d23a2a'); const P = [tour([[0, 0.42], [0.2, 0.42], [0.3, 0.2], [0.34, 0.2], [0.24, 0.5], [0, 0.5]].reverse(), SOMBRE, 22), tour([[0.36, 0.42], [0.44, 0.7], [0.46, 1.3], [0.45, 1.9]], BLANC, 26), tour([[0.45, 1.9], [0.42, 2.25], [0.32, 2.6], [0.17, 2.88], [0, 3.0]], ROUGE, 26), tour([[0.462, 1.02], [0.475, 1.05], [0.475, 1.17], [0.463, 1.2]], ROUGE), tour([[0, 0.42], [0.36, 0.42]], NOIR), boule(0.05, 0, 3.02, 0, JAUNE, 10)];
    for (let k = 0; k < 4; k++) P.push(plat([[0.38, 0.95], [0.86, 0.35], [0.86, 0.02], [0.36, 0.45]], 0.07, k % 2 ? ROUGE : 0xb3241c).rotateY(k * PI / 2 + PI / 4)); P.push(piece(new THREE.TorusGeometry(0.17, 0.035, 8, 22).translate(0, 1.62, 0.44), JAUNE), piece(new THREE.CircleGeometry(0.165, 20).translate(0, 1.62, 0.462), 0x274a78, 0)); for (const y of [0.98, 1.36]) P.push(piece(new THREE.TorusGeometry(0.5, 0.035, 6, 26).rotateX(PI / 2).translate(0, y, 0), 0x3a2a20)); /* les sangles */
    this.f = new THREE.Group(); this.f.add(new THREE.Mesh(mergeGeometries(P), this.mat)); this.o.add(this.f); this.flamme = new THREE.Mesh(new THREE.LatheGeometry([[0, -1.7], [0.1, -1.2], [0.23, -0.55], [0.26, -0.15], [0.2, 0]].map((p) => new THREE.Vector2(...p)), 16), glow({ color: 0xffa22e, additive: true, opacity: 0.85, side: THREE.DoubleSide })); this.coeur = new THREE.Mesh(this.flamme.geometry.clone().scale(0.5, 0.62, 0.5), glow({ color: 0xfff2c0, additive: true, opacity: 1, side: THREE.DoubleSide })); for (const m of [this.flamme, this.coeur]) { m.position.y = 0.3; m.visible = false; this.f.add(m); }
    this.mur = level.game.world.addMover(new THREE.CylinderGeometry(0.4, 0.46, 2.4, 10).translate(0, 1.6, 0), this.f, 'metal'); this.h = 0; this.vit = 0; this.n = 3; this.cible = { p: this.la(0, 1.1, 0.55, V()), r: 1.3, pente: 0.7 }; this.siege = V(); this.dir = V(0, 1, 0); this.zone = 0; this.neuve = 1;
  }
  bouche() { return this.marche || this.neuve < 1 ? null : this.cible; }
  // là où l'on est attaché : trois places, dos contre la fusée (k : 0 devant, 1 à droite, 2 à gauche)
  place(k = 0, o = this.siege) { const a = PLACES[k] || 0; return this.la(Math.sin(a) * 0.68, 1.12 + this.h, Math.cos(a) * 0.68, o); }
  cap_(k = 0) { return this.m.yaw + PI + (PLACES[k] || 0); }
  pris(k) { const L = this.level; return L.siege_ === this && L.slot_ === k || L.cobayes.L.some((b) => b.siege === this && b.slot === k && b.etat === 'canon'); }
  // une place libre tout près de p ? (sinon -1)
  libre(p, r) { if (this.marche || this.neuve < 1) return -1; let m = -1, bd = r; for (const k of [0, 1, 2]) { const d = p.distanceTo(this.place(k)); if (d < bd && !this.pris(k)) { bd = d; m = k; } } return m; }
  fin(F, vic, d, c) { const h = c.y - this.o.position.y; if (h > 4) F.eclate(vic, V(...(d.v || [0, 0, 0])).multiplyScalar(4), 2.1); else { const l = this.ici(c); F.eclate(vic, V(l.x, 0.5, l.z).normalize().multiplyScalar(5), 1.1, true); F.fumee(c, 12, 2); } }
  depart() { this.n = 4; this.son('interrupteur', this.la(0, 1, 0)); this.boum = false; if (this.game.player.head.distanceTo(this.m.p) < 12) this.game.hud.vide(); }
  update(dt) {
    const g = this.game, L = this.level; if (!this.marche && this.neuve >= 1) { for (const b of L.cobayes.L) { if (!b.sim || b.mort || !(b.etat === 'vol' && !b.obus || b.etat === 'tenu' && g.time - b.tPris > 0.7)) continue; const s = this.libre(b.centre, 0.85); if (s < 0) continue; for (const k of [0, 1]) if (g.tenus[k] === b.prise) g.tenus[k] = null; b.etat = 'canon'; b.siege = this; b.slot = s; this.son('plop', b.centre, { rate: 0.7 }); this.son('couic', b.centre, { vol: 0.8 }); } return; }
    if (!this.marche) { this.neuve = Math.min(1, this.neuve + dt / 0.5); const s = doux(this.neuve); this.f.scale.setScalar(Math.max(0.01, s * (1 + 0.25 * Math.sin(s * PI)))); return; }
    const a = this.t, t = this.t += dt, D = 2.4; if (t < D) { const n = Math.ceil((D - t) / 0.8); if (n !== this.n) { this.n = n; this.son('tic', this.la(0, 1.5, 0), { vol: 1, rate: 0.6 }); if (g.player.head.distanceTo(this.m.p) < 12) g.hud.dit(`${n}…`, { dur: 0.6, titre: true, couleur: '#ffc44d' }); } if (al() < dt * 30) g.fx.spawn(this.la(h2() * 0.3, 0.25, h2() * 0.3), _a.set(h2() * 1.2, 0.3 + al() * 0.5, h2() * 1.2), { sorte: 0, vie: 1.2, taille: 0.2, couleur: 0xf0ece4, frein: 1.2 }); this.f.position.x = t > 1.6 ? h2() * 0.012 : 0; return; }
    if (a < D) { this.f.position.x = 0; this.son('fusee', this.la(0, 0.5, 0, V()), { vol: 1, ref: 9, max: 90 }); this.son('siffle', this.la(0, 3, 0, V()), { vol: 0.6, ref: 8, delay: 0.5 }); this.flamme.visible = this.coeur.visible = true; const d = g.player.head.distanceTo(this.m.p); if (d < 9) for (const i of [0, 1]) g.haptique(i, 1 - d / 11, 700); }
    if (!this.boum) {
      const u = t - D; this.h = Math.min(F_HAUT, 3.1 * u * u); this.f.position.y = this.h; this.f.rotation.set(0.02 * Math.sin(u * 9), 0, 0.02 * Math.cos(u * 11)); const k = 0.85 + al() * 0.4; this.flamme.scale.set(k, 0.8 + al() * 0.6, k); this.coeur.scale.set(k, 0.8 + al() * 0.5, k); const p = this.la(0, this.h + 0.1, 0, _c); if (al() < dt * 95) g.fx.spawn(p, _a.set(h2() * 0.9, -1.5 - al() * 2, h2() * 0.9), { sorte: 0, vie: 1.4 + al(), taille: 0.28 + al() * 0.2, couleur: al() < 0.3 ? 0xffb050 : 0xe8e4dc, frein: 1.4 }); if (this.h < 2) for (let i = 0; i < 2; i++) { const q = al() * 6.283; g.fx.spawn(this.la(0, 0.15, 0), _a.set(Math.cos(q) * 5, 0.4 + al(), Math.sin(q) * 5), { sorte: 0, vie: 1.1, taille: 0.34, couleur: al() < 0.25 ? 0xffa040 : 0xe4ddd0, frein: 2.6 }); }
      if (u < 0.75) this.chacun((q, e, b) => { if (b && b.etat === 'canon' || !b && L.siege_ === this) return; const l = this.ici(q); if (Math.hypot(l.x, l.z) < 1.55 + 0.15 * e && l.y < 1.6) this.prend(b); }); /* trop près des réacteurs */
      if (this.h >= F_HAUT) this.eclate();
    }
    if (t > D + 4.4) { this.h = 0; this.f.position.set(0, 0, 0); this.f.rotation.set(0, 0, 0); this.f.visible = true; this.mur.active = true; this.boum = false; this.neuve = 0; this.f.scale.setScalar(0.01); this.son('plop', this.la(0, 1, 0), { rate: 0.6 }); this.arrete(); }
  }
  // le bouquet final
  eclate() { const g = this.game, L = this.level, p = this.la(0, this.h + 1.3, 0.3, V()); this.boum = true; this.f.visible = this.flamme.visible = this.coeur.visible = false; this.mur.active = false; L.gadgets.feu(p); this.son('boum', p, { vol: 1, ref: 12, max: 120 }); for (let k = 0; k < 4; k++) g.fx.gerbe(p, 26, { sorte: k % 2 ? 1 : 3, vit: 5 + k, haut: 5, gravite: 5, vie: 2.4, taille: 0.13, frein: 0.6, couleur: [0xffc44d, 0xff5a8a, 0x7cc0ff, 0x93dd8a, 0xffffff] }); for (const b of [...L.cobayes.L]) if (b.sim && b.etat === 'canon' && b.siege === this) this.prend(b, { v: [h2() * 0.4, 0.3, h2() * 0.4] }); if (L.siege_ === this) L.jeMeurs(this.nom); }
}

// --- 7. le piège à souris : il se referme aussi tout seul si l'on touche au fromage ---
export class Tapette extends Engin {
  constructor(level, i) {
    super(level, i, 'tapette', 'LE PIÈGE', 'Pose un bot sur le fromage', 'CLAC !', '#c98a10'); const P = [], tige = (a, b, r = 0.055, c = 0xc4ccd4) => P.push(tube([a, a.map((x, k) => (x + b[k]) / 2), b], r, c, 1, 8)); for (const s of [-1, 1]) tige([s * 1.32, 0, 0], [s * 1.32, 0, 2.05]); tige([-1.32, 0, 2.05], [1.32, 0, 2.05], 0.07); tige([-1.32, 0, 1.15], [1.32, 0, 1.15]); for (const x of [-0.66, 0, 0.66]) tige([x, 0, 1.15], [x, 0, 2.05], 0.045); for (const s of [-1, 1]) P.push(boule(0.085, s * 1.32, 0, 2.05, 0xc4ccd4, 10), boule(0.11, s * 1.32, 0, 0, SOMBRE, 10)); for (let k = 0; k < 9; k++) P.push(piece(new THREE.ConeGeometry(0.045, 0.16, 6).rotateX(PI).translate(-1.12 + k * 0.28, -0.06, 2.05), 0xe8edf2, 0));
    this.piv = new THREE.Group(); this.piv.position.y = 0.12; this.o.add(this.piv); this.piv.add(new THREE.Mesh(mergeGeometries(P), this.mat)); this.r = PI - 0.1; this.place(); this.mur = level.game.world.addMover(new THREE.BoxGeometry(2.7, 0.12, 1.0).translate(0, 0, 1.6), this.piv, 'metal'); this.cible = { p: this.la(0, 0.6, 1.15, V()), r: 1.15, doux: true, pente: 0.55 }; this.vu = 0; this.repos = 0; const fr = new THREE.Shape([[-0.34, -1.5], [0.34, -1.5], [0, -0.82]].map((p) => new THREE.Vector2(...p))), C = [piece(new THREE.ExtrudeGeometry(fr, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 }).rotateX(-PI / 2), 0xf6c52e, 0.08)]; for (const [x, y, q] of [[-0.16, 0.2, 0.08], [0.13, 0.11, 0.06], [0.2, 0.26, 0.045], [-0.02, 0.29, 0.035]]) C.push(piece(new THREE.SphereGeometry(q, 10, 7).scale(1, 1, 0.3).translate(x, y, 1.512), 0xd9920e, 0)); this.fromage = this.mesh(C); this.fromage.position.y = 0.065; this.ef = 1;
  }
  place() { this.piv.rotation.x = -this.r; if (this.fromage) { const h = borne((0.05 + 1.15 * Math.sin(Math.min(this.r, 1.5))) / 0.34, 0.14, 1); this.ef = this.r < 1 ? Math.min(this.ef, h) : this.ef + (1 - this.ef) * 0.12; const e = this.ef, l = 1 + 0.5 * (1 - e); this.fromage.scale.set(l, e, 1 + 0.2 * (1 - e)); } }
  bouche() { return this.marche ? null : this.cible; }
  dessus(p) { const l = this.ici(p); return Math.abs(l.x) < 1.2 && l.z > 0.2 && l.z < 2.2 && l.y > 0 && l.y < 1.1; }
  fin(F, vic, d, c) { const z = borne(this.ici(c).z, 0.3, 2.2), y = this.o.position.y; F.aplati(vic, () => y + 0.12 + z * Math.sin(Math.min(this.r, 1.5)), y + 0.06); }
  depart() { this.son('interrupteur', this.la(0, 0.3, 1)); }
  update(dt) {
    if (!this.marche) { if ((this.repos -= dt) > 0 || !this.o.visible) return; let q = false; this.chacun((p, e) => { const l = this.ici(p); if (Math.hypot(l.x, l.z - 1.15) < 0.5 && l.y < 0.55 + 0.5 * e) q = true; }); this.vu = q ? this.vu + dt : 0; if (this.vu > 0.5) { this.vu = 0; this.appuie(); } return; }
    const a = this.t, t = this.t += dt, r0 = this.r; if (t < 0.12) this.r = PI - 0.1; else if (t < 0.29) { const u = (t - 0.12) / 0.17; this.r = (PI - 0.1) * (1 - u * u); } else if (t < 0.5) this.r = 0.1 * Math.abs(Math.sin((t - 0.29) / 0.21 * PI * 2)) * (1 - (t - 0.29) / 0.21); else if (t < 1.9) this.r = 0; else this.r = (PI - 0.1) * doux((t - 1.9) / 2.2); this.place();
    if (r0 > 0.01 && t < 0.4) this.chacun((p, e, b) => { const l = this.ici(p); if (Math.abs(l.x) < 1.35 && l.z > 0.25 && l.z < 2.3 && l.y < 1.2 * e && this.r < 0.95) this.prend(b); });
    if (t >= 0.29 && a < 0.29) { const p = this.la(0, 0.15, 1.9, V()), g = this.game, d = p.distanceTo(g.player.head); this.son('clac', p, { vol: 1, ref: 7 }); this.son('ressort', p, { vol: 0.5, delay: 0.05 }); for (let k = 0; k < 12; k++) g.fx.spawn(this.la(h2() * 1.3, 0.1, 2.1), _a.set(h2() * 2, 0.6 + al(), h2() * 2), { sorte: 0, vie: 0.6, taille: 0.12, couleur: 0xe8cf9a, frein: 2 }); if (d < 6) for (const i of [0, 1]) g.haptique(i, 1 - d / 8, 90); }
    if (t > 1.9 && t < 4 && (t * 6 | 0) !== (a * 6 | 0)) this.son('tic', this.la(0, 0.3, 0), { vol: 0.5, rate: 0.8 }); if (t > 4.2) { this.r = PI - 0.1; this.place(); this.repos = 2; this.arrete(); }
  }
}

// --- 8. la boule de démolition ---
const B_LONG = 3.95, B_COURT = 2.35, B_ANGLE = 1.22, B_W = 2.05;
export class Boule extends Engin {
  constructor(level, i) {
    super(level, i, 'boule', 'LA BOULE', 'Pose un bot sur la croix', 'LÂCHER', '#3a3f46'); const P = [boule(0.76, 0, 0, 0, 0x3b4048, 26), barre(0.2, 0.22, 0, 0.8, 0, ACIER, 14), piece(new THREE.TorusGeometry(0.14, 0.045, 8, 18).translate(0, 0.98, 0), ACIER), piece(new THREE.TorusGeometry(0.765, 0.03, 6, 34).rotateX(PI / 2), 0x5a616b)]; for (let k = 0; k < 6; k++) { const a = k * PI / 3; P.push(boule(0.06, Math.cos(a) * 0.74, 0.18, Math.sin(a) * 0.74, 0x6b737e, 8)); } /* un visage peint, pour rire */ for (const s of [-1, 1]) P.push(piece(new THREE.CircleGeometry(0.15, 18).translate(s * 0.24, 0.16, 0.77), 0xffffff, 0), piece(new THREE.CircleGeometry(0.075, 14).translate(s * 0.22, 0.13, 0.775), 0x111118, 0), plat([[-0.17, 0], [0.17, 0.09], [0.17, 0.17], [-0.17, 0.07]], 0.02, 0x111118, 0).scale(-s, 1, 1).translate(s * 0.24, 0.33, 0.765)); P.push(plat([[-0.27, -0.18], [-0.2, -0.26], [0, -0.3], [0.2, -0.26], [0.27, -0.18], [0.16, -0.21], [0, -0.23], [-0.16, -0.21]], 0.02, 0x111118, 0).translate(0, 0, 0.765));
    for (const p of P) { const q = p.attributes.position, n = p.attributes.normal; void q; void n; } this.piv = new THREE.Group(); this.o.add(this.piv); this.bl = new THREE.Group(); this.bl.add(new THREE.Mesh(mergeGeometries(P), this.mat)); this.piv.add(this.bl); const m = 26, C = []; for (let k = 0; k < m; k++) C.push(piece(new THREE.TorusGeometry(0.05, 0.016, 5, 10).scale(0.72, 1, 1).rotateY(k % 2 ? PI / 2 : 0).translate(0, -(k + 0.5) / m, 0).scale(1, 1, 1), 0x9aa3ad, 0.1)); this.ch = new THREE.Mesh(mergeGeometries(C), this.mat); this.piv.add(this.ch); this.L = B_COURT; this.r = 0; this.place(); this.mur = level.game.world.addMover(new THREE.SphereGeometry(0.76, 14, 10), this.bl, 'metal'); this.cible = { p: this.la(0, -4.5, 0, V()), r: 1.3, doux: true, pente: 0.55 }; this.pc = V(); this.vx = 0;
  }
  place() { this.piv.rotation.z = this.r; this.bl.position.y = -this.L; const l = Math.max(0.2, this.L - 1.08); this.ch.scale.set(1, l, 1); }
  bouche() { return this.marche && this.t > 1 ? null : this.cible; }
  dessus(p) { const l = this.ici(p); return Math.hypot(l.x, l.z) < 1.15 && l.y > -5.2 && l.y < -3.9; }
  fin(F, vic, d) { F.eclate(vic, V(...(d.v || [1, 0, 0])).multiplyScalar(3), 1.15); }
  depart() { this.son('porte_fer', this.la(0, 0, 0), { vol: 0.7, rate: 0.7 }); this.n = 0; }
  update(dt) {
    if (!this.marche) return; const g = this.game, a = this.t, t = this.t += dt, D = 1.5, u = t - D, r0 = this.r; if (u < 0) { const k = doux(t / D); this.r = -B_ANGLE * k; this.L = mix(B_COURT, B_LONG, k); if ((t * 7 | 0) !== (a * 7 | 0)) this.son('tic', this.la(0, 0, 0), { vol: 0.6, rate: 0.6 }); } else if (u < 9.2) this.r = -B_ANGLE * Math.cos(B_W * u) * Math.exp(-0.13 * u); else { const k = doux((u - 9.2) / 1.6); this.r = -B_ANGLE * Math.cos(B_W * u) * Math.exp(-0.13 * u) * (1 - k); this.L = mix(B_LONG, B_COURT, k); } this.place(); this.vx = (this.r - r0) / Math.max(dt, 1e-3) * this.L;
    if (u > 0 && Math.sign(this.r) !== Math.sign(r0) && Math.abs(this.vx) > 2) this.son('passe', this.la(0, -4, 0), { vol: borne(Math.abs(this.vx) / 9, 0.2, 1), rate: 0.9, ref: 5 }); if (u > 0 && Math.abs(this.vx) < 1 && al() < dt * 3) this.son('grince', this.la(0, 0, 0), { vol: 0.25, rate: 0.7 });
    if (u > 0 && Math.abs(this.vx) > 2.4) { this.la(Math.sin(this.r) * this.L, -Math.cos(this.r) * this.L, 0, this.pc); this.chacun((p, e, b) => { if (p.distanceTo(this.pc) > 0.8 + 0.26 * e) return; const s = Math.sign(this.vx), d = this.la(s, 0, 0, V()).sub(this.la(0, 0, 0)); this.son('choc', p, { vol: 1, ref: 7 }); this.prend(b, { v: [d.x * Math.abs(this.vx) / 3, 1.1, d.z * Math.abs(this.vx) / 3] }); }); }
    if (u > 10.9) { this.r = 0; this.L = B_COURT; this.place(); this.arrete(); }
  }
}

// --- 9. l'éclair : une bobine géante qui envoie la foudre sur la plaque ---
export class Foudre extends Engin {
  constructor(level, i) {
    super(level, i, 'eclair', 'L’ÉCLAIR', 'Pose un bot sur la plaque', 'ALLUMER', '#2f6fc4'); this.nb = 7; this.seg = 13; const n = this.nb * this.seg * 8, g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); const uv = new Float32Array(n * 2), I = []; for (let k = 0; k < n / 4; k++) { uv.set([0, 0, 1, 0, 0, 1, 1, 1], k * 8); I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 2, k * 4 + 1, k * 4 + 3); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(I);
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 4; const c = cv.getContext('2d'), d = c.createLinearGradient(0, 0, 64, 0); for (const [k, q] of [[0, 'rgba(90,120,255,0)'], [0.32, 'rgba(110,150,255,.28)'], [0.44, 'rgba(190,220,255,.9)'], [0.5, 'rgba(255,255,255,1)'], [0.56, 'rgba(190,220,255,.9)'], [0.68, 'rgba(110,150,255,.28)'], [1, 'rgba(90,120,255,0)']]) d.addColorStop(k, q); c.fillStyle = d; c.fillRect(0, 0, 64, 4); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; level.jetables.push(t);
    this.arc = new THREE.Mesh(g, glow({ map: t, additive: true, side: THREE.DoubleSide, intensity: 1.7 })); this.arc.frustumCulled = false; this.arc.visible = false; this.arc.renderOrder = 19; level.root.add(this.arc); const h = document.createElement('canvas'); h.width = h.height = 64; const x = h.getContext('2d'), r = x.createRadialGradient(32, 32, 1, 32, 32, 31); r.addColorStop(0, 'rgba(220,235,255,1)'); r.addColorStop(0.3, 'rgba(120,160,255,.5)'); r.addColorStop(1, 'rgba(60,90,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); const th = new THREE.CanvasTexture(h); th.colorSpace = THREE.SRGBColorSpace; level.jetables.push(th); this.halo = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), glow({ map: th, additive: true, opacity: 0 })); this.halo.position.copy(this.la(0, 3.3, -1.55, V())); this.halo.visible = false; this.halo.renderOrder = 18; level.root.add(this.halo);
    this.haut = this.la(0, 3.3, -1.55, V()); this.F = []; this.ta = 0; this.ts = 0; this.k = 0; this.cible = { p: this.la(0, 0.7, 0.75, V()), r: 1.3, doux: true, pente: 0.55 };
  }
  bouche() { return this.cible; }
  dessus(p) { const l = this.ici(p); return Math.hypot(l.x, l.z - 0.75) < 1.5 && l.y > 0.1 && l.y < 1.2; }
  fin(F, vic) { F.foudroie(vic, this); }
  depart() { this.son('interrupteur', this.la(0, 1, 0)); for (const d of [0, 0.5]) this.son('charge', this.haut, { vol: 0.8, delay: d, rate: 1 + d }); }
  // la foudre reste accrochée à une victime pendant un moment
  foudre(p, t = 1.05) { this.F.push({ p: p.clone(), t }); }
  trace(j, a, b, w, brise) { // un éclair : une ligne brisée faite de deux rubans croisés
    const P = this.geo.attributes.position.array, n = this.seg; let o = j * n * 24; _d.subVectors(b, a); const l = _d.length() || 1; _d.divideScalar(l); const u = V2.set(0.3, 0.9, 0.2).cross(_d).normalize(), v = _c.crossVectors(_d, u); let ax = a.x, ay = a.y, az = a.z; const u0 = u.x, u1 = u.y, u2 = u.z, v0 = v.x, v1 = v.y, v2 = v.z;
    for (let k = 1; k <= n; k++) { const t = k / n, e = k < n ? l * brise * Math.sin(PI * t) ** 0.5 : 0, r = h2() * e, s = h2() * e, x = a.x + (b.x - a.x) * t + u0 * r + v0 * s, y = a.y + (b.y - a.y) * t + u1 * r + v1 * s, z = a.z + (b.z - a.z) * t + u2 * r + v2 * s; for (const [p0, p1, p2] of [[u0, u1, u2], [v0, v1, v2]]) { P[o++] = ax - p0 * w; P[o++] = ay - p1 * w; P[o++] = az - p2 * w; P[o++] = ax + p0 * w; P[o++] = ay + p1 * w; P[o++] = az + p2 * w; P[o++] = x - p0 * w; P[o++] = y - p1 * w; P[o++] = z - p2 * w; P[o++] = x + p0 * w; P[o++] = y + p1 * w; P[o++] = z + p2 * w; } ax = x; ay = y; az = z; }
  }
  update(dt) {
    const g = this.game, on = this.marche; if (!on && !this.F.length && this.k < 0.01) { this.arc.visible = this.halo.visible = false; return; } const a = this.t; if (on) this.t += dt; const t = this.t, tir = on && t > 1.05 && t < 3; for (const f of this.F) f.t -= dt; this.F = this.F.filter((f) => f.t > 0); this.k += (((on && t < 3) || this.F.length ? 1 : 0) - this.k) * Math.min(1, dt * 5);
    this.halo.visible = true; this.halo.lookAt(g.player.head); this.halo.material.uniforms.uOp.value = this.k * (tir ? 0.75 + 0.25 * al() : 0.25 + 0.3 * al()) * (on ? Math.min(1, t) : 1);
    if ((this.ta -= dt) < 0) { this.ta = 0.045; const n = this.nb; this.arc.visible = this.k > 0.05; let j = 0; const pt = () => { const q = al() * 6.283; return _a.set(Math.cos(q) * 0.72, h2() * 0.2, Math.sin(q) * 0.72).applyQuaternion(this.o.quaternion).add(this.haut); };
      for (const f of this.F) for (let i = 0; i < 2 && j < n; i++) this.trace(j++, pt(), _b.copy(f.p).add(FF.set(h2() * 0.22, h2() * 0.3, h2() * 0.22)), 0.1, 0.09); if (tir && !this.F.length) for (; j < 4;) { const q = al() * 6.283, r = Math.sqrt(al()) * 1.3; this.trace(j++, pt(), this.la(Math.cos(q) * r, 0.17, 0.75 + Math.sin(q) * r, _b), 0.085, 0.1); }
      for (; j < n; j++) { if (al() < (on ? 0.75 : 0.35)) { const p = pt(); this.trace(j, p, _b.copy(p).add(FF.set(h2(), 0.3 + h2(), h2()).multiplyScalar(0.7)), 0.045, 0.16); } else this.geo.attributes.position.array.fill(0, j * this.seg * 24, (j + 1) * this.seg * 24); } this.geo.attributes.position.needsUpdate = true; }
    if ((tir || this.F.length) && (this.ts -= dt) < 0) { this.ts = 0.16 + al() * 0.12; this.son('eclair', this.haut, { vol: 0.75, rate: 0.85 + al() * 0.4, ref: 6 }); if (al() < 0.7) g.fx.gerbe(this.la(h2() * 0.8, 0.2, 0.75 + h2() * 0.8), 5, { sorte: 4, vit: 3, haut: 2.8, gravite: 6, taille: 0.03, couleur: [0xbfd8ff, 0xffffff] }); }
    if (tir) this.chacun((p, e, b) => { const l = this.ici(p); if (Math.hypot(l.x, l.z - 0.75) < 1.42 + 0.1 * e && l.y < 0.9 + 0.9 * e) this.prend(b); }); if (on && t > 3.5) this.arrete(); void a;
  }
}
const FF = V();

// --- 10. le rouleau compresseur ---
const R_ARR = -1.2, R_AV = 2.1, R_R = 0.78;
export class Rouleau extends Engin {
  constructor(level, i) {
    super(level, i, 'rouleau', 'LE ROULEAU', 'Pose un bot sur la route', 'ROULER', '#e0701a'); const c = this.corps = new THREE.Group(); this.o.add(c); const P = [pave(1.5, 0.62, 1.35, 0, 0.82, -1.25, JAUNE), pave(1.3, 0.36, 0.5, 0, 0.98, -0.95, 0xd99a12), pave(1.56, 0.12, 1.45, 0, 0.5, -1.25, NOIR), pave(0.8, 0.12, 0.5, 0, 1.2, -1.45, NOIR), pave(0.8, 0.5, 0.1, 0, 1.42, -1.74, NOIR), pave(1.66, 0.1, 1.5, 0, 2.42, -1.3, ROUGE), pave(1.5, 0.05, 1.34, 0, 2.5, -1.3, 0xb3241c), tube([[0.42, 1.1, -0.72], [0.42, 1.75, -0.72], [0.42, 1.95, -0.66]], 0.055, SOMBRE), barre(0.025, 0.4, 0, 1.3, -1.02, NOIR, 8), piece(new THREE.TorusGeometry(0.17, 0.028, 7, 20).rotateX(-1.1).translate(0, 1.52, -1.06), NOIR)];
    for (const s of [-1, 1]) { P.push(pave(0.14, 0.18, 1.5, s * 1.13, 0.86, -0.42, 0xd99a12), pave(0.14, 0.3, 0.3, s * 1.13, 0.84, 0.0, SOMBRE), pave(0.4, 0.14, 0.14, s * 0.95, 0.86, -1.1, 0xd99a12), boule(0.1, s * 0.5, 1.02, -0.66, 0xfff3c4, 12)); for (const z of [-0.68, -1.92]) P.push(barre(0.035, 1.3, s * 0.72, 1.76, z, NOIR, 7)); } c.add(new THREE.Mesh(mergeGeometries(P), this.mat));
    const D = [piece(new THREE.CylinderGeometry(R_R, R_R, 2.06, 34).rotateZ(PI / 2), 0x9aa2ab, 0.16)]; for (const s of [-1, 1]) { D.push(piece(new THREE.CylinderGeometry(R_R * 0.86, R_R * 0.86, 0.02, 30).rotateZ(PI / 2).translate(s * 1.035, 0, 0), JAUNE), piece(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 14).rotateZ(PI / 2).translate(s * 1.05, 0, 0), NOIR)); for (let k = 0; k < 5; k++) { const a = k * 1.2566; D.push(piece(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 10).rotateZ(PI / 2).translate(s * 1.045, Math.cos(a) * 0.42, Math.sin(a) * 0.42), NOIR)); } } this.fut = new THREE.Mesh(mergeGeometries(D), this.mat); this.fut.position.y = R_R; c.add(this.fut);
    const Q = []; for (const s of [-1, 1]) Q.push(piece(new THREE.CylinderGeometry(0.5, 0.5, 0.34, 22).rotateZ(PI / 2).translate(s * 0.86, 0, 0), NOIR), piece(new THREE.CylinderGeometry(0.25, 0.25, 0.36, 16).rotateZ(PI / 2).translate(s * 0.86, 0, 0), JAUNE)); for (let k = 0; k < 12; k++) for (const s of [-1, 1]) Q.push(piece(new THREE.BoxGeometry(0.34, 0.06, 0.09).translate(0, 0.505, 0).rotateX(k * PI / 6).translate(s * 0.86, 0, 0), 0x2f343a)); this.roues = new THREE.Mesh(mergeGeometries(Q), this.mat); this.roues.position.set(0, 0.5, -1.5); c.add(this.roues);
    this.z = R_ARR; const W = level.game.world; W.addMover(new THREE.CylinderGeometry(R_R, R_R, 2.06, 18).rotateZ(PI / 2).translate(0, R_R, 0), c, 'metal'); W.addMover(new THREE.BoxGeometry(1.7, 1.0, 1.5).translate(0, 0.62, -1.25), c, 'metal'); W.addMover(new THREE.BoxGeometry(1.66, 0.14, 1.5).translate(0, 2.43, -1.3), c, 'metal'); this.cible = { p: this.la(0, 0.6, 1.0, V()), r: 1.4, doux: true, pente: 0.55 }; this.ts = 0; this.place(0);
  }
  place(d) { this.corps.position.z = this.z; this.fut.rotation.x += d / R_R; this.roues.rotation.x += d / 0.5; }
  bouche() { return this.marche ? null : this.cible; }
  dessus(p) { const l = this.ici(p); return Math.abs(l.x) < 1.2 && l.z > this.z + 0.4 && l.z < 3 && l.y > -0.1 && l.y < 0.9; }
  fin(F, vic, d, c) { const z = this.ici(c).z, y = this.o.position.y; F.aplati(vic, () => y + this.sous(z), y); }
  depart() { this.son('alarme', this.la(0, 1.5, this.z), { vol: 0.9, ref: 6 }); this.son('levier', this.la(0, 1, this.z)); }
  // hauteur libre sous le rouleau, à un endroit de la route
  sous(z) { const d = z - this.z; return d >= R_R ? 9 : d <= 0 ? 0 : R_R - Math.sqrt(R_R * R_R - d * d); }
  update(dt) {
    if (!this.marche) return; const g = this.game, a = this.t, t = this.t += dt, z0 = this.z, T1 = 0.8, T2 = T1 + 3, T3 = T2 + 0.7, T4 = T3 + 2.8; if (t < T1) this.corps.position.x = 0.008 * Math.sin(t * 70); else { this.corps.position.x = 0; this.z = t < T2 ? mix(R_ARR, R_AV, (t - T1) / 3) : t < T3 ? R_AV : mix(R_AV, R_ARR, doux((t - T3) / 2.8)); } this.place(this.z - z0); this.corps.position.y = 0.006 * Math.sin(t * 61);
    if ((this.ts -= dt) < 0) { this.ts = 0.45; this.son('moteur', this.la(0, 1, this.z - 1), { vol: t > T1 && t < T2 ? 0.8 : 0.45, rate: t > T1 && t < T2 ? 1.05 : 0.8, vary: 0.02, ref: 4 }); } if (al() < dt * 14) g.fx.spawn(this.la(0.42, 2.05, this.z - 0.66), _a.set(h2() * 0.2, 0.9 + al() * 0.5, h2() * 0.2), { sorte: 0, vie: 1.5, taille: 0.15, couleur: 0x6a6662, frein: 0.5 });
    if (t > T1 && t < T2) this.chacun((p, e, b) => { const l = this.ici(p), d = l.z - this.z; if (Math.abs(l.x) < 1.05 + 0.12 * e && d > 0 && Math.hypot(d, l.y - R_R) < R_R + (b ? 0.2 : 0.3) * e && l.y < 1.7) this.prend(b); }); if (t > T3 && t < T4 && (t * 2 | 0) !== (a * 2 | 0)) this.son('tic', this.la(0, 1.4, this.z - 2), { vol: 0.8, rate: 1.6 }); if (t > T4) { this.z = R_ARR; this.place(0); this.corps.position.y = 0; this.arrete(); }
  }
}
export const ENGINS2 = [Guillotine, Marteau, Plante, Mixeur, GrillePain, Fusee, Tapette, Boule, Foudre, Rouleau];
export const BRUITS = ['lame', 'passe', 'choc', 'croc', 'mache', 'rot', 'mixeur', 'ressort', 'fusee', 'siffle', 'clac', 'eclair', 'charge', 'moteur', 'alarme'];
