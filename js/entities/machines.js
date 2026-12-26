// La grille que la bête fait sauter, les leviers qui appellent les secours, et ce que l'on peut lui lancer à la figure.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dyn, glow } from '../core/materials.js';
import { Dessin, police, FORT } from '../core/ui3d.js';
import { newHit } from '../core/world.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _c = new THREE.Color(), _h = newHit(), BAS = V(0, -1, 0), PI = Math.PI, borne = (x, a, b) => Math.min(b, Math.max(a, x)), al = Math.random;
// une pièce : géométrie + couleur (avec un peu d'usure), prête à être fondue avec les autres
export function piece(g, couleur, usure = 0.18) { const c = _c.set(couleur), P = g.attributes.position, C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const k = 1 - usure * (0.5 + 0.5 * Math.sin(P.getX(i) * 37 + P.getY(i) * 53 + P.getZ(i) * 41)); C[i * 3] = c.r * k; C[i * 3 + 1] = c.g * k; C[i * 3 + 2] = c.b * k; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) g.deleteAttribute(n); return g.index ? g.toNonIndexed() : g; }
export const pave = (w, h, d, x, y, z, c, u) => piece(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c, u), barre = (r, l, x, y, z, c, seg = 7) => piece(new THREE.CylinderGeometry(r, r, l, seg).translate(x, y, z), c);
export const probe = (o, ...M) => { o.probe = (c) => { for (const m of M) m.uniforms.uProbe.value.set(c.r, c.g, c.b); }; return o; };

// --- la grille : deux vantaux de barreaux. Quand la chasse commence, l'un s'envole, l'autre pend sur ses gonds. ---
export class Grille3 {
  constructor(level) {
    this.level = level; const g = this.game = level.game, W = g.world, m = level.at('grille'), w = m.s.x, h = m.s.y; const d = W.ray(_a.copy(m.p).setY(m.p.y + 0.3), BAS, 5, _h), sol = d < 5 ? _h.point.y : m.p.y, y0 = Math.abs(sol - m.p.y) < 0.35 ? m.p.y : m.p.y - h / 2; this.centre = V(m.p.x, y0 + h / 2, m.p.z); this.w = w; this.h = h;
    const o = this.o = new THREE.Group(); o.position.set(m.p.x, y0, m.p.z); o.quaternion.copy(m.q); level.root.add(o); const mo = level.at('monstre').p, n = V(0, 0, 1).applyQuaternion(m.q); this.sens = n.dot(_b.subVectors(this.centre, mo).setY(0)) > 0 ? 1 : -1; // la bête pousse vers l'extérieur
    this.mat = dyn({ vertexColors: true, gloss: 0.35, rim: 0.12 }); probe(o, this.mat); level.suit(o); this.v = [-1, 1].map((c) => { const L = w / 2 - 0.02, P = [], nb = Math.max(4, Math.round(L / 0.165)); for (let i = 0; i <= nb; i++) { const x = -c * (0.03 + i * (L - 0.06) / nb), g2 = barre(i % nb ? 0.019 : 0.032, h - 0.06, x, h / 2, 0, i % nb ? 0x4a3a30 : 0x352c28, i % nb ? 6 : 8); if (i % nb && al() < 0.4) { const q = g2.attributes.position, f = (al() - 0.5) * 0.1; for (let k = 0; k < q.count; k++) q.setZ(k, q.getZ(k) + f * Math.sin(q.getY(k) / h * PI)); } P.push(g2); } for (const y of [0.1, h * 0.36, h * 0.66, h - 0.1]) P.push(pave(L - 0.02, 0.055, 0.03, -c * L / 2, y, 0, 0x3d302a)); if (c > 0) P.push(pave(0.13, 0.26, 0.09, -L + 0.07, h * 0.44, 0.02, 0x2a2624), pave(0.05, 0.08, 0.1, -L + 0.07, h * 0.44, 0.03, 0x8a6a2a)); const M = new THREE.Mesh(mergeGeometries(P), this.mat), piv = new THREE.Group(); piv.position.x = c * w / 2; piv.add(M); o.add(piv); return { piv, c, L }; });
    this.mur = W.addMover(new THREE.BoxGeometry(w, h, 0.14).translate(0, h / 2, 0), o, 'metal'); this.ouverte = false; this.t = 0; this.choc = 0; this.tc = 2;
  }
  // la bête secoue les barreaux en attendant
  secoue(k = 1) { this.choc = k; this.game.audio.play('secoue', { pos: this.centre, vol: 0.5 + 0.5 * k, ref: 5, max: 60 }); }
  saute() {
    if (this.ouverte) return; this.ouverte = true; this.mur.active = false; this.t = 0; this.choc = 0; const g = this.game, W = g.world, o = this.o, s = this.sens;
    // où retombe le vantail arraché
    const v = this.v[0], loin = 1.5 + this.h * 0.5; _a.set(-this.w * 0.12, 0, s * loin).applyQuaternion(o.quaternion).add(o.position); _b.copy(this.centre); const dir = _a.clone().setY(this.centre.y).sub(_b), l = dir.length(), q = W.ray(_b, dir.divideScalar(l), l + this.h * 0.5, _h), k = q < l + this.h * 0.5 ? borne((q - this.h * 0.55) / l, 0.15, 1) : 1; _a.set(-this.w * 0.12, 0, s * loin * k).applyQuaternion(o.quaternion).add(o.position); const d = W.ray(_a.setY(this.centre.y), BAS, 6, _h), y = d < 6 ? _h.point.y - o.position.y : 0;
    v.a = v.piv.position.clone(); v.b = V(-this.w * 0.12 - v.L / 2, y + 0.05, s * (loin * k - this.h / 2)); v.tz = (al() - 0.5) * 0.7;
    for (let i = 0; i < 26; i++) { _a.set((al() - 0.5) * this.w, al() * this.h - this.h / 2, 0).applyQuaternion(o.quaternion).add(this.centre); g.fx.spawn(_a, V((al() - 0.5) * 3, al() * 2.4, s * (1 + al() * 4)).applyQuaternion(o.quaternion), { sorte: 4, vie: 0.4 + al() * 0.4, taille: 0.032, couleur: 0xffb060 }); }
  }
  update(dt) {
    if (!this.ouverte) { this.tc -= dt; if (this.level.ph === 0 && this.tc < 0 && !this.level.moiBete) { this.tc = 1.6 + al() * 2.6; this.secoue(0.5 + al() * 0.5); } if (this.choc > 0.01) { this.choc *= Math.exp(-5 * dt); const a = Math.sin(this.game.time * 58) * this.choc * 0.05; this.v[0].piv.rotation.y = a; this.v[1].piv.rotation.y = a * 0.8; } return; }
    if (this.t > 4) return; const a = this.t; this.t += dt; const [v, z] = this.v, u = Math.min(1, this.t / 0.72), s = this.sens; v.piv.position.lerpVectors(v.a, v.b, u); v.piv.position.y += Math.sin(u * PI) * 0.7 * (1 - u * 0.4); v.piv.rotation.set(s * (PI / 2) * Math.min(1, u * 1.08), 0, v.tz * u); if (u >= 1) { const r = Math.max(0, this.t - 0.72), b = Math.exp(-7 * r) * Math.abs(Math.sin(r * 17)) * 0.1; v.piv.position.y = v.b.y + b; if (a < 0.72) this.game.audio.play('secoue', { pos: _a.copy(v.b).applyQuaternion(this.o.quaternion).add(this.o.position), vol: 1, rate: 0.8, ref: 6 }); }
    const w = Math.min(1, this.t / 0.42), f = 1 - Math.exp(-3.2 * this.t) * Math.cos(this.t * 9); z.piv.rotation.set(0, -s * z.c * -1.95 * w * f, 0); z.piv.rotation.z = -0.07 * w; z.piv.position.y = -0.03 * w;
  }
}

// --- un levier d'alarme : on l'attrape, on le tire vers le bas, et les secours arrivent plus vite ---
export class Levier {
  constructor(level, i) {
    this.level = level; this.i = i; const g = this.game = level.game, m = level.at('levier' + i), o = this.o = new THREE.Group(); o.position.copy(m.p); o.quaternion.copy(m.q); level.root.add(o); this.fait = false; this.k = 0; this.bouge = 0; this.tire_ = false; this.y0 = null; this.age = i * 0.37; this.n = V(0, 0, 1).applyQuaternion(m.q);
    const acier = 0x3b3f44, jaune = 0xd8a21a, noir = 0x15151a, P = [pave(0.36, 0.56, 0.05, 0, 0, 0.025, acier), pave(0.3, 0.44, 0.07, 0, -0.03, 0.05, 0x5a2320), pave(0.07, 0.36, 0.03, 0, -0.03, 0.09, noir)]; for (const [x, y] of [[-0.15, 0.25], [0.15, 0.25], [-0.15, -0.25], [0.15, -0.25]]) P.push(piece(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 6).rotateX(PI / 2).translate(x, y, 0.055), 0x8a8f96)); for (let k = 0; k < 7; k++) P.push(pave(0.034, 0.03, 0.012, -0.15 + k * 0.05, -0.262, 0.052, k % 2 ? noir : jaune)); P.push(piece(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8).rotateZ(PI / 2).translate(0, -0.03, 0.1), 0x8a8f96));
    this.mat = dyn({ vertexColors: true, gloss: 0.4, rim: 0.12 }); o.add(new THREE.Mesh(mergeGeometries(P), this.mat)); probe(o, this.mat); level.suit(o);
    const b = this.bras = new THREE.Group(); b.position.set(0, -0.03, 0.1); b.add(new THREE.Mesh(mergeGeometries([barre(0.016, 0.24, 0, 0.12, 0, 0x9a9fa6, 8), piece(new THREE.CapsuleGeometry(0.032, 0.1, 4, 10).rotateZ(PI / 2).translate(0, 0.26, 0), 0xd2201a, 0.1)]), this.mat)); o.add(b);
    this.lampe = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 8), glow({ color: 0xff2a1a })); this.lampe.scale.z = 0.7; this.lampe.position.set(0, 0.335, 0.03); o.add(this.lampe); this.halo = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), glow({ map: halo(level), color: 0xff2a1a, additive: true, opacity: 0.5 })); this.halo.position.set(0, 0.335, 0.075); o.add(this.halo);
    this.pan = new Dessin({ w: 0.36, h: 0.09, px: 256, draw: (c, L, H) => { c.fillStyle = '#d8a21a'; c.fillRect(0, 0, L, H); c.fillStyle = '#17171c'; c.font = police(FORT, H * 0.74); c.fillText('SECOURS', L / 2, H * 0.55); } }); this.pan.position.set(0, 0.43, 0.012); o.add(this.pan);
    // au sol, devant le levier
    const d = g.world.ray(_a.copy(m.p).addScaledVector(this.n, 0.5), BAS, 4, _h); this.pied = d < 4 ? _h.point.clone() : m.p.clone().addScaledVector(this.n, 0.5).setY(m.p.y - 1.3);
    const z = this.zone = new THREE.Object3D(); z.position.set(0, -0.02, 0.2); o.add(z); g.interact.zone(z, V(0.24, 0.42, 0.26), () => { if (!g.player.flat) return false; this.tire_ = true; return true; }, { aide: 'Tirer le levier', portee: 2.7, tenir: (h) => this.tenir(h) }); this.angle();
  }
  // au casque : on serre la poignée et on tire vers le bas
  tenir(h) { if (this.fait || !this.zone.actif) return; const t = this.game.time; if (this.main !== h.i || t - this.vu > 0.12) { _a.set(0, 0.26, 0).applyMatrix4(this.bras.matrixWorld); if (h.last.distanceTo(_a) > 0.24) return; this.main = h.i; this.y0 = h.last.y + this.k * 0.24; this.game.haptique(h.i, 0.5, 40); } this.vu = t; const k = borne((this.y0 - h.last.y) / 0.24, 0, 1); if (Math.abs(k - this.k) > 0.02) this.game.haptique(h.i, 0.25, 15); this.k = Math.max(k, this.k - 0.1); if (this.k >= 0.98) this.fini(); }
  fini() { this.tire_ = false; this.level.tireLevier(this.i, this.game.net.moi.id); }
  tire() { if (this.fait) return; this.fait = true; this.k = 1; this.bouge = 0; this.lampe.material.uniforms.uColor.value.set(0x3aff5a); this.halo.material.uniforms.uColor.value.set(0x2aff4a); for (let i = 0; i < 12; i++) this.game.fx.spawn(_a.set((al() - 0.5) * 0.2, 0.2 * al(), 0.1).applyMatrix4(this.o.matrixWorld), _b.set((al() - 0.5) * 1.5, al() * 1.6, 0.6 + al()).applyQuaternion(this.o.quaternion), { sorte: 4, vie: 0.4, taille: 0.028, couleur: 0xffd070 }); }
  angle() { this.bras.rotation.x = 0.55 + this.k * 1.75; } // de presque droit à presque couché vers le bas
  update(dt) {
    const g = this.game, L = this.level, t = this.age += dt; this.zone.actif = !this.fait && L.ph === 1 && !L.moiBete && !L.fantome; const c = this.fait ? 0.85 : Math.sin(t * 5.2) > 0.1 ? 1 : 0.12; this.lampe.material.uniforms.uI.value = 0.25 + c * 1.6; this.halo.material.uniforms.uOp.value = c * 0.42; if (this.fait) { this.angle(); return; }
    if (this.bouge > 0) { this.bouge -= dt; this.k = Math.min(0.94, this.k + dt * 0.42); } else if (this.tire_ && this.zone.actif && g.player.head.distanceTo(this.o.position) < 2.9) { const a = this.k; this.k = Math.min(1, this.k + dt / 1.15); if (Math.floor(a * 5) !== Math.floor(this.k * 5)) g.audio.play('tic', { pos: this.o.position, vol: 0.6, rate: 0.6 }); if (this.k >= 1) this.fini(); } else { this.tire_ = false; if (!(g.time - this.vu < 0.12)) this.k = Math.max(0, this.k - dt * 2.4); } this.angle();
  }
}
function halo(level) { if (level.halo_) return level.halo_; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), k = x.createRadialGradient(32, 32, 1, 32, 32, 31); k.addColorStop(0, 'rgba(255,255,255,1)'); k.addColorStop(0.2, 'rgba(255,255,255,.45)'); k.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = k; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); level.jetables.push(t); return (level.halo_ = t); }

// --- ce que l'on ramasse pour assommer la bête : brique, bouteille ou marteau ---
const MODELES = [
  { r: 0.095, son: 'brique', gloss: 0.02, f: () => [pave(0.22, 0.075, 0.11, 0, 0, 0, 0x8a3a26, 0.4), pave(0.16, 0.02, 0.05, 0, 0.034, 0, 0x5c2418, 0.3)] },
  { r: 0.085, son: 'verre', gloss: 0.95, f: () => [piece(new THREE.LatheGeometry([[0, -0.15], [0.043, -0.15], [0.046, -0.13], [0.046, 0.0], [0.036, 0.05], [0.017, 0.085], [0.016, 0.14], [0.021, 0.143], [0.021, 0.157], [0, 0.157]].map((p) => new THREE.Vector2(...p)), 14), 0x2f5a2a, 0.12), piece(new THREE.CylinderGeometry(0.0468, 0.0468, 0.07, 14, 1, true).translate(0, -0.06, 0), 0xb8a878, 0.3)] },
  { r: 0.09, son: 'marteau', gloss: 0.4, f: () => [piece(new THREE.CylinderGeometry(0.013, 0.017, 0.27, 8).translate(0, -0.05, 0), 0x7a5230), pave(0.13, 0.042, 0.042, 0, 0.09, 0, 0x565b62), piece(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 10).rotateZ(PI / 2).translate(0.072, 0.09, 0), 0x6d737b)] },
];
export function projectile(i) { const M = MODELES[i % MODELES.length], g = new THREE.Group(), m = new THREE.Mesh(M.geo ??= Object.assign(mergeGeometries(M.f()), { garde: true }), dyn({ vertexColors: true, gloss: M.gloss, rim: 0.3 })); g.add(m); g.mesh = m; g.r = M.r; g.son = M.son; g.name = M.son; return g; }
