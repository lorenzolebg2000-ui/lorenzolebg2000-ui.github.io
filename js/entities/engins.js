// Les cinq premières machines du Bac à sable (les dix autres sont dans engins2.js). Chacune a sa borne : un panneau, un gros bouton rouge, et des pièces qui bougent.
// Chaque ordinateur fait tourner les machines de son côté ; celui qui anime un bot décide s'il se fait attraper.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dyn, glow } from '../core/materials.js';
import { Bouton, Dessin, police, rond, lignes, TITRE, TEXTE } from '../core/ui3d.js';
import { piece, pave, barre } from './machines.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _c = V(), _l = V(), _w = V(), PI = Math.PI, al = Math.random, h2 = () => al() * 2 - 1, borne = (x, a, b) => Math.min(b, Math.max(a, x)), doux = (x) => { x = borne(x, 0, 1); return x * x * (3 - 2 * x); };
const JAUNE = 0xf4b41e, NOIR = 0x23262b, ACIER = 0xb8c0c9, SOMBRE = 0x474d55;

export class Engin {
  constructor(level, i, nom, titre, aide, texte, couleur) {
    this.level = level; this.game = level.game; this.i = i; this.nom = nom; this.m = level.at(nom); this.texte = texte; this.t = -1; this.moi = false; const o = this.o = new THREE.Group(); o.position.copy(this.m.p); o.quaternion.copy(this.m.q); level.root.add(o); o.updateMatrixWorld(true); this.inv = o.matrixWorld.clone().invert(); this.mat = dyn({ vertexColors: true, gloss: 0.4, rim: 0.12 }); o.probe = (c) => this.mat.uniforms.uProbe.value.set(c.r, c.g, c.b).multiplyScalar(0.74); /* même teinte que les pièces fixes */ level.suit(o); const e = level.at('b_' + nom).p; o.head = V(e.x, e.y + 0.4, e.z); /* éclairée comme sa borne : sous la machine, il fait trop sombre */
    const p = level.at('p_' + nom); this.pan = level.pose(new Dessin({ w: p.s.x, h: p.s.y, px: 720, draw: (c, W, H) => { c.fillStyle = '#fff4dc'; rond(c, 4, 4, W - 8, H - 8, 34); c.fill(); c.fillStyle = couleur; c.font = police(TITRE, 96); c.fillText(titre, W / 2, H * 0.36, W * 0.94); c.fillStyle = '#4a4038'; c.font = police(TEXTE, 46); const L = lignes(c, aide, W * 0.92); L.forEach((l, k) => c.fillText(l, W / 2, H * (L.length > 1 ? 0.66 : 0.74) + k * 50)); } }), 'p_' + nom, 0, 0, 0.012);
    const b = this.b = new Bouton(this.game, { w: 0.64, h: 0.3, d: 0.1, texte, couleur: '#f2392c', encre: '#fff4dc', presse: () => this.appuie(), delai: 0.5, aide: titre, portee: 4.6, size: 0.42 }); level.pose(b, 'b_' + nom); b.rotateX(-(PI / 2 - 0.62)); b.translateZ(0.03);
  }
  get marche() { return this.t >= 0; }
  // de loin, on ne dessine ni le bouton ni l'affiche ; de très loin, la machine non plus
  distance(h) { const d = Math.hypot(this.m.p.x - h.x, this.m.p.z - h.z); this.o.visible = d < 36; this.b.visible = this.pan.visible = d < 21; }
  appuie() { if (this.marche) return; this.level.dis({ k: 'm', m: this.i }); this.lance(true); }
  // moi : c'est moi qui ai appuyé ; t : temps déjà passé (pour celui qui arrive en cours de route)
  lance(moi, t = 0) { if (this.marche) return; this.t = t; this.moi = moi; this.fait = 0; this.b.texte('…', '#8a8f98'); this.depart?.(); }
  arrete() { this.t = -1; this.b.texte(this.texte, '#f2392c'); }
  // d'un point du monde au repère de la machine, et l'inverse
  ici(p) { return _l.copy(p).applyMatrix4(this.inv); }
  la(x, y, z, o = _w) { return o.set(x, y, z).applyMatrix4(this.o.matrixWorld); }
  mesh(P) { const m = new THREE.Mesh(mergeGeometries(P), this.mat); this.o.add(m); return m; }
  son(n, p, o = {}) { this.game.audio.play(n, { pos: p, ref: 4, max: 60, ...o }); }
  // toutes les victimes possibles que j'anime : mes bots, et moi
  chacun(f) { const L = this.level, P = this.game.player; for (const b of [...L.cobayes.L]) if (b.sim && !b.mort && b.etat !== 'fin') f(b.centre, 1, b); if (L.vivant()) f(_c.copy(P.head).setY(P.head.y - P.corps.yeux * 0.5), P.ech, null); }
  prend(b, d) { if (b) this.level.tue(b, this.nom, d); else this.level.jeMeurs(this.nom); }
  bouche() { return null; }
}

// --- la presse : le plateau tombe d'un coup ---
const HAUT = 3.3, BAS = 0.53;
export class Presse extends Engin {
  constructor(level, i) {
    super(level, i, 'presse', 'LA PRESSE', 'Mets un bot dessous et appuie', 'ÉCRASER', '#d23a2a'); const P = [pave(2.3, 0.34, 2.3, 0, 0.25, 0, JAUNE, 0.06), pave(2.2, 0.08, 2.2, 0, 0.04, 0, ACIER, 0.1), barre(0.55, 0.16, 0, 0.5, 0, SOMBRE, 20)];
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const x = -0.96 + k * 0.385, g = new THREE.BoxGeometry(0.15, 0.36, 0.02).applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0.45, 0, 0, 0)); P.push(piece(g.clone().translate(x, 0.25, s * 1.153), NOIR, 0), piece(g.rotateY(PI / 2).translate(s * 1.153, 0.25, x), NOIR, 0)); } // rayures
    for (const x of [-0.85, 0.85]) for (const z of [-0.85, 0.85]) P.push(barre(0.09, 0.08, x, 0.45, z, ACIER, 6)); this.plat = this.mesh(P); this.tige = this.mesh([barre(0.28, 1, 0, 0.5, 0, 0xd5dbe2, 18)]); this.y = HAUT; this.place(); this.mur = level.game.world.addMover(new THREE.BoxGeometry(2.3, 0.4, 2.3).translate(0, 0.22, 0), this.plat, 'metal'); this.cible = { p: this.la(0, 0.75, 0, V()), r: 1.15, doux: true, pente: 0.5 };
  }
  place() { this.plat.position.y = this.y; const b = this.y + 0.5; this.tige.position.y = b; this.tige.scale.y = Math.max(0.05, 4.3 - b); }
  depart() { this.son('levier', this.la(0, 2.5, 0)); }
  bouche() { return this.y > 2.4 ? this.cible : null; }
  // sur l'enclume, on reste étourdi plus longtemps
  dessus(p) { const l = this.ici(p); return Math.abs(l.x) < 1.25 && Math.abs(l.z) < 1.25 && l.y > 0.4 && l.y < 1.4; }
  update(dt) {
    if (!this.marche) return; const a = this.t, t = this.t += dt; if (t < 0.5) { this.y = HAUT + Math.sin(t * 60) * 0.02; if ((t * 6 | 0) !== (a * 6 | 0)) this.son('tic', this.la(0, 2.8, 0), { vol: 0.8, rate: 0.7 }); } else if (t < 0.64) { const u = (t - 0.5) / 0.14; this.y = HAUT - (HAUT - BAS) * u * u; } else if (t < 1.4) this.y = BAS; else this.y = BAS + (HAUT - BAS) * doux((t - 1.4) / 2.2); this.place();
    if (t > 0.5 && t < 0.72) this.chacun((p, e, b) => { const l = this.ici(p); if (Math.abs(l.x) < 1.28 && Math.abs(l.z) < 1.28 && l.y > 0.35 && this.y < l.y + 0.4 * e) this.prend(b); });
    if (t >= 0.64 && a < 0.64) { const p = this.la(0, 0.6, 0, V()), g = this.game, d = p.distanceTo(g.player.head); this.son('porte_fer', p, { vol: 1, rate: 0.75, ref: 7 }); this.son('metal', p, { vol: 1, rate: 0.5, ref: 7 }); for (let k = 0; k < 18; k++) { const q = k / 18 * 6.283; g.fx.spawn(_a.copy(p).add(_b.set(Math.cos(q) * 1.4, -0.2, Math.sin(q) * 1.4)), _b.set(Math.cos(q) * 2, 0.5, Math.sin(q) * 2), { sorte: 0, vie: 0.8, taille: 0.16, couleur: 0xe8cf9a, frein: 2.5 }); } if (d < 7) for (const i of [0, 1]) g.haptique(i, 1 - d / 9, 120); }
    if (t >= 1.4 && a < 1.4) this.son('valve', this.la(0, 3.6, 0), { vol: 0.8 }); if (t > 3.6) { this.y = HAUT; this.place(); this.arrete(); }
  }
}

// --- le broyeur : deux rouleaux à dents au fond d'un entonnoir, et un tapis roulant qui y monte ---
export class Broyeur extends Engin {
  constructor(level, i) {
    super(level, i, 'broyeur', 'LE BROYEUR', 'Jette un bot dans l’entonnoir', 'BROYER', '#e0701a'); this.R = [-1, 1].map((s) => { const P = [piece(new THREE.CylinderGeometry(0.29, 0.29, 1.98, 16).rotateZ(PI / 2), SOMBRE, 0.1)]; for (let a = 0; a < 7; a++) for (let k = 0; k < 6; k++) P.push(piece(new THREE.ConeGeometry(0.095, 0.24, 4).translate(0, 0.37, 0).rotateX((a + (k % 2) * 0.5) / 7 * 2 * PI).translate(-0.84 + k * 0.32 + (s > 0 ? 0.16 : 0), 0, 0), k % 2 ? 0xd3dae1 : 0xa9b2bc, 0.1)); const m = this.mesh(P); m.position.set(0, 1.5, s * 0.4); return m; });
    const W = level.game.world; this.fond = W.addMover(new THREE.BoxGeometry(2.1, 0.3, 2).translate(0, 1.74, 0), this.o, 'metal'); this.v = 0; this.ts = 0; this.tf = 0; this.dec = 0; const T = this.T = level.at('tapis'), a = this.pente = T.d.pente || 0.59, L = this.lg = T.s.z, n = this.nb = 9, B = []; for (let k = 0; k < n; k++) B.push(pave(1.34, 0.03, 0.07, 0, 0.012, L / 2 - (k + 0.5) * L / n, k % 3 ? 0x5a616a : JAUNE, 0)); this.bar = new THREE.Mesh(mergeGeometries(B), this.mat); const G_ = new THREE.Group(); G_.position.copy(T.p); G_.quaternion.copy(T.q); G_.rotateX(a); G_.add(this.bar); level.root.add(G_);
    this.ti = new THREE.Matrix4().compose(T.p, T.q, V(1, 1, 1)).invert(); this.monte = V(0, Math.sin(a), -Math.cos(a)).applyQuaternion(T.q); this.gou = level.at('goulotte'); this.fum = level.at('fumee').p; this.cible = { p: this.la(0, 2.75, 0, V()), r: 1.3 };
  }
  bouche() { return this.cible; }
  depart() { this.son('levier', this.la(0, 1.5, 0)); this.son('porte_fer', this.la(0, 1.5, 0), { rate: 0.6, vol: 0.7, delay: 0.1 }); }
  dedans(p) { const l = this.ici(p); return Math.abs(l.x) < 1.15 && Math.abs(l.z) < 1.08 && l.y > 1.2 && l.y < 2.6; }
  // sur le tapis ? (p : milieu du corps, r : distance du milieu aux pieds)
  tapis(p, r) { _l.copy(p).applyMatrix4(this.ti); const s = Math.sin(this.pente), c = Math.cos(this.pente), l = _l.y * s - _l.z * c, h = _l.y * c + _l.z * s; return Math.abs(_l.x) < 0.8 && Math.abs(l) < this.lg / 2 + 0.1 && h > 0 && h < r + 0.24; }
  update(dt) {
    const g = this.game; if (this.marche && (this.t += dt) > 22) this.arrete(); this.v += ((this.marche ? 1 : 0) - this.v) * Math.min(1, dt * 1.6); if (this.v < 0.01) return; const w = 8.5 * this.v * dt; this.R[0].rotation.x += w; this.R[1].rotation.x -= w; this.dec = (this.dec + 1.5 * this.v * dt) % (this.lg / this.nb); this.bar.position.z = -this.dec; this.bar.scale.y = 1;
    if ((this.ts -= dt) < 0 && this.v > 0.2) { this.ts = 0.21; this.son('secoue', this.la(0, 1.6, 0), { vol: 0.16 + al() * 0.12, rate: 0.55 + al() * 0.12 }); if (al() < 0.4) this.son('grince', this.la(0, 1.6, 0), { vol: 0.12, rate: 0.6 }); } if ((this.tf -= dt) < 0) { this.tf = 0.12; g.fx.spawn(this.fum, _a.set(h2() * 0.2, 0.9 + al() * 0.5, h2() * 0.2), { sorte: 0, vie: 1.9, taille: 0.16 + al() * 0.12, couleur: 0x9a9a9a, frein: 0.5 }); }
    if (this.v < 0.35) return; this.chacun((p, e, b) => { const l = this.ici(p); if (Math.abs(l.x) < 1.1 && Math.abs(l.z) < 1.04 && l.y > 1.3 && l.y < (b ? 2.12 : 2.27 + 0.3 * (e - 1))) return this.prend(b); if (b) { if (b.etat === 'vie' && this.tapis(p, 0.3)) b.tombe(_a.set(0, 0, 0)); } else if (g.player.grounded && this.tapis(p, g.player.corps.yeux * 0.5 + 0.05)) g.player._shift(_a.copy(this.monte).multiplyScalar(1.5 * this.v * dt)); });
  }
}

// --- la scie : la lame sort de la table et file le long de la fente ---
export class Scie extends Engin {
  constructor(level, i) {
    super(level, i, 'scie', 'LA SCIE', 'Pose un bot sur la table', 'SCIER', '#2f8f3a'); const s = new THREE.Shape(), n = 26, R = 0.95; for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, b = (k + 0.82) / n * 2 * PI, p = (r, q) => [Math.cos(q) * r, Math.sin(q) * r]; if (!k) s.moveTo(...p(R - 0.09, a)); else s.lineTo(...p(R - 0.09, a)); s.lineTo(...p(R, b)); s.lineTo(...p(R - 0.07, b + 0.02)); } s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false }).translate(0, 0, -0.0175), P = [piece(g, 0xcfd6dd, 0.08), barre(0.34, 0.06, 0, 0, 0, 0xc23a2c, 24).rotateX(PI / 2), barre(0.1, 0.1, 0, 0, 0, SOMBRE, 12).rotateX(PI / 2)]; for (let k = 0; k < 5; k++) P.push(barre(0.05, 0.045, 0.56 * Math.cos(k * 1.2566), 0, 0.56 * Math.sin(k * 1.2566), 0x3a3f46, 10).rotateX(PI / 2)); this.lame = this.mesh(P); this.x = -2.2; this.h = 0; this.s = 1; this.ts = 0; this.vr = 0; this.place(); this.cible = { p: this.la(0, 0.9, 0, V()), r: 1.4, doux: true, pente: 0.6 };
  }
  place() { this.lame.position.set(this.x, -0.16 + 0.66 * this.h, 0); }
  bouche() { return this.cible; }
  depart() { this.son('levier', this.la(0, 0.7, 0)); }
  dessus(p) { const l = this.ici(p); return Math.abs(l.x) < 3 && Math.abs(l.z) < 1.1 && l.y > 0.5 && l.y < 1.6; }
  update(dt) {
    if (this.marche && (this.t += dt) > 20) this.arrete(); const on = this.marche; if (!on && this.h < 0.01 && this.vr < 0.05) return; this.h += ((on ? 1 : 0) - this.h) * Math.min(1, dt * 3.2); this.vr += ((on ? 1 : 0) - this.vr) * Math.min(1, dt * 1.8); this.lame.rotation.z -= 23 * this.vr * dt; if (on && this.t > 0.6) { this.x += this.s * 1.55 * dt; if (Math.abs(this.x) > 2.2) { this.x = 2.2 * this.s; this.s = -this.s; } } this.place();
    const p = this.la(this.x, 0.75, 0, _w), g = this.game; if ((this.ts -= dt) < 0 && this.vr > 0.2) { this.ts = 0.13; this.son('grince', p, { vol: 0.2 + 0.12 * al(), rate: 1.7 + al() * 0.3 }); if (al() < 0.6) g.fx.spawn(p, _a.set(h2() * 1.2, 1.5 + al() * 1.5, h2() * 1.2), { sorte: 0, vie: 0.5, taille: 0.04, couleur: 0xe8c48a, gravite: 5 }); } if (this.vr < 0.4 || this.h < 0.5) return;
    this.chacun((c, e, b) => { const l = this.ici(c), dx = l.x - this.x, dy = l.y - this.lame.position.y; if (Math.abs(l.z) < 0.2 * e + 0.03 && Math.hypot(dx, Math.max(0, Math.abs(dy) - 0.2 * e)) < 1.0 + 0.1 * e) this.prend(b, { v: this.la(this.s, 0, 0, V()).sub(this.o.position).toArray() }); });
  }
}

// --- le volcan : de la vraie lave au fond d'un tas de sable, et une passerelle avec une trappe ---
export class Lave extends Engin {
  constructor(level, i) {
    super(level, i, 'lave', 'LE VOLCAN', 'Fais monter un bot et ouvre', 'OUVRIR', '#d2431a'); const W = level.game.world; const m = this.lave = new THREE.Mesh(new THREE.CircleGeometry(1.66, 40).rotateX(-PI / 2), this.ml = dyn({ rim: 0, chunk: { main: 'vec2 q = (vUv - .5)*4.6; float a = bruit(q*1.7 + vec2(uTime*.16, uTime*.05)), b = bruit(q*4.3 - vec2(uTime*.12, -uTime*.21) + a*2.3), k = a*.6 + b*.4, r = length(vUv - .5)*2.; alb = vec3(.03,.012,.01); float c = smoothstep(.32, .5, k)*smoothstep(1.02, .8, r); emi = mix(vec3(.17,.018,.004), mix(vec3(1.25,.2,.015), vec3(2.3,1.25,.28), smoothstep(.5,.78,k)), c); emi *= .9 + .1*sin(uTime*2.3 + r*7.);' } })); m.position.y = 1.5; this.o.add(m); level.jetables.push(this.ml);
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 64; const x = cv.getContext('2d'), d = x.createLinearGradient(0, 0, 0, 64); d.addColorStop(0, 'rgba(255,120,30,0)'); d.addColorStop(1, 'rgba(255,120,30,.75)'); x.fillStyle = d; x.fillRect(0, 0, 4, 64); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; level.jetables.push(t); this.lueur = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.6, 1.15, 32, 1, true).translate(0, 0.58, 0), glow({ map: t, additive: true, opacity: 0.55, side: THREE.DoubleSide })); this.lueur.position.y = 1.5; this.o.add(this.lueur);
    this.F = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(0, 2.75, s * 0.95); const P = [pave(1.46, 0.07, 0.93, 0, -0.035, -s * 0.47, 0xb07a44, 0.2)]; for (const k of [-0.5, 0, 0.5]) P.push(pave(1.46, 0.02, 0.05, 0, 0.002, -s * (0.47 + k * 0.62), 0x7c5128, 0.1)); for (let k = 0; k < 6; k++) P.push(pave(0.12, 0.024, 0.13, -0.66 + k * 0.265, 0.002, -s * 0.86, k % 2 ? NOIR : JAUNE, 0)); g.add(new THREE.Mesh(mergeGeometries(P), this.mat)); this.o.add(g); g.m = W.addMover(new THREE.BoxGeometry(1.46, 0.08, 0.93).translate(0, -0.04, -s * 0.47), g, 'bois'); g.s = s; return g; });
    this.k = 0; this.tb = 0; this.ts = 0; this.C = [-1, 1].map((s) => ({ p: this.la(s * 1.12, 1.95, 0, V()), r: 1.2 })); this.niv = this.o.position.y + 1.5;
  }
  bouche() { const p = this.game.player.head; return this.C[p.distanceToSquared(this.C[0].p) < p.distanceToSquared(this.C[1].p) ? 0 : 1]; }
  depart() { this.son('porte_ferme', this.la(0, 2.75, 0), { rate: 0.8 }); this.son('grince', this.la(0, 2.75, 0), { vol: 0.8 }); }
  // là où se trouve la trappe
  dessus(p) { const l = this.ici(p); return Math.abs(l.x) < 0.8 && Math.abs(l.z) < 0.98 && l.y > 2.6 && l.y < 3.7; }
  update(dt) {
    const g = this.game; if (this.marche && (this.t += dt) > 3) { this.arrete(); this.son('porte_ferme', this.la(0, 2.75, 0), { vol: 0.8, rate: 1.1 }); } const but = this.marche && this.t < 2.4 ? 1 : 0, a = this.k; this.k += (but - this.k) * Math.min(1, dt * (but ? 9 : 5)); if (Math.abs(this.k - a) > 1e-5) for (const f of this.F) f.rotation.x = f.s * -1.72 * this.k;
    if (this.marche && this.k > 0.15) for (const b of this.level.cobayes.L) if (b.sim && b.etat === 'vie' && this.dessus(b.centre)) b.tombe(_a.set(0, -0.5, 0));
    if ((this.tb -= dt) < 0) { this.tb = 0.22 + al() * 0.3; const q = al() * 6.283, r = Math.sqrt(al()) * 1.4, p = this.la(Math.cos(q) * r, 1.52, Math.sin(q) * r); g.fx.spawn(p, _a.set(h2() * 0.4, 1.1 + al() * 1.6, h2() * 0.4), { sorte: 0, vie: 0.7 + al() * 0.5, taille: 0.05 + al() * 0.05, couleur: al() < 0.5 ? 0xffa02a : 0xff5a10, gravite: 2.6 }); if (al() < 0.4) g.fx.spawn(this.la(h2(), 1.8, h2()), _a.set(h2() * 0.15, 0.7, h2() * 0.15), { sorte: 0, vie: 3.2, taille: 0.3, couleur: 0x6a5a52, frein: 0.2 }); } if ((this.ts -= dt) < 0) { this.ts = 1.1 + al() * 1.8; this.son('goutte', this.la(0, 1.5, 0), { vol: 0.5, rate: 0.35 + al() * 0.2 }); }
    this.chacun((p, e, b) => { const l = this.ici(p); if (Math.hypot(l.x, l.z) < 1.62 && l.y < 1.62 + 0.12 * (e - 1) && l.y > 0.3) this.prend(b); });
  }
}

// --- le canon : on charge un bot (ou soi-même), et on vise la cible ---
export class Canon extends Engin {
  constructor(level, i) {
    super(level, i, 'canon', 'LE CANON', 'Mets un bot dedans… ou toi !', 'FEU !', '#b3202c'); const c = level.at('cible').p, T = this.T = 1.33, dep = V(0, 0.85, 2.05).applyMatrix4(this.o.matrixWorld), v = this.v = V().copy(c).add(_a.set(0, 0, 0.12)).sub(dep).divideScalar(T); v.y += 4.9 * T; this.dir = v.clone().normalize(); for (let k = 0; k < 3; k++) { dep.copy(this.o.position).addScaledVector(this.dir, 2.2); v.copy(c).add(_a.set(0, 0, 0.12)).sub(dep).divideScalar(T); v.y += 4.9 * T; this.dir.copy(v).normalize(); } this.bouche_ = dep.clone(); this.but = c;
    const L = (pts, col, u = 0.08) => piece(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 26), col, u), fer = 0x3a4358, or = 0xd9a441; const P = [L([[0, 1.15], [0.31, 1.15]], 0x050505, 0), L([[0.33, 2.26], [0.31, 2.2], [0.31, 1.15]].reverse(), 0x14161c, 0), L([[0, -0.98], [0.26, -0.94], [0.43, -0.78], [0.52, -0.5], [0.53, -0.1], [0.5, 0.4], [0.44, 1.2], [0.4, 2.0]], fer), L([[0.4, 1.98], [0.47, 2.02], [0.5, 2.1], [0.49, 2.2], [0.44, 2.26], [0.33, 2.26]], or), L([[0.5, 0.36], [0.54, 0.4], [0.54, 0.5], [0.49, 0.54]], or), L([[0.52, -0.52], [0.57, -0.48], [0.57, -0.34], [0.53, -0.3]], or), piece(new THREE.SphereGeometry(0.13, 14, 10).translate(0, -1.08, 0), or)];
    const fut = this.fut = new THREE.Group(); fut.add(new THREE.Mesh(mergeGeometries(P), this.mat)); this.meche = new THREE.Mesh(mergeGeometries([barre(0.03, 0.22, 0, 0, 0, 0xe8dcc4, 6)]), this.mat); this.meche.position.set(0, -0.62, 0.58); this.meche.rotation.x = PI / 2 - 0.4; fut.add(this.meche); const d = this.dir.clone().applyQuaternion(this.o.quaternion.clone().invert()); fut.quaternion.setFromUnitVectors(_a.set(0, 1, 0), d); /* la mèche au-dessus */ const q = new THREE.Quaternion(), up = _b.set(0, 0, 1).applyQuaternion(fut.quaternion), an = Math.atan2(_c.crossVectors(up, _w.set(0, 1, 0).addScaledVector(d, -d.y).normalize()).dot(d), up.dot(_w)); fut.quaternion.premultiply(q.setFromAxisAngle(d, an)); this.o.add(fut); level.game.world.addMover(new THREE.CylinderGeometry(0.47, 0.53, 2.9, 12).translate(0, 0.45, 0), fut, 'metal'); this.dl = d; this.recul = 0; this.cible = { p: this.bouche_, r: 0.9 }; this.libre = 0;
  }
  bouche() { return this.libre > 0 ? null : this.cible; }
  depart() { this.son('gresille', this.o.position, { vol: 1 }); this.son('interrupteur', this.o.position); }
  // quelqu'un entre dans le tube
  charge(p, r) { return this.libre <= 0 && p.distanceTo(this.bouche_) < r; }
  update(dt) {
    const g = this.game, L = this.level; this.libre = Math.max(0, this.libre - dt); this.recul *= Math.exp(-5 * dt); this.fut.position.copy(this.dl).multiplyScalar(-0.42 * this.recul);
    for (const b of L.cobayes.L) if (b.sim && !b.mort && (b.etat === 'vol' && !b.obus || b.etat === 'tenu') && this.charge(b.centre, 0.72)) { for (const k of [0, 1]) if (g.tenus[k] === b.prise) g.tenus[k] = null; b.etat = 'canon'; this.son('plop', this.bouche_, { rate: 0.6 }); this.son('couic', this.bouche_, { vol: 0.7 }); }
    if (!this.marche) return; const a = this.t, t = this.t += dt; if (t < 0.9) { if (al() < dt * 60) { this.meche.getWorldPosition(_a); g.fx.spawn(_a, _b.set(h2(), 1 + al() * 1.5, h2()), { sorte: 4, vie: 0.35, taille: 0.03, couleur: 0xffd23a, gravite: 4 }); } }
    if (t >= 0.9 && a < 0.9) {
      this.recul = 1; this.libre = 1.2; const p = this.bouche_; this.son('boum', p, { vol: 0.9, rate: 1.35, ref: 7 }); this.son('porte_fer', p, { vol: 0.5, rate: 0.55, ref: 7 }); for (let k = 0; k < 26; k++) g.fx.spawn(p, _a.copy(this.dir).multiplyScalar(2 + al() * 5).add(_b.set(h2() * 1.3, h2() * 1.3, h2() * 1.3)), { sorte: 0, vie: 0.8 + al() * 0.9, taille: 0.18 + al() * 0.22, couleur: k % 3 ? 0xf2ece0 : 0xffb347, frein: 2.6 }); let n = 0; for (const b of L.cobayes.L) if (b.etat === 'canon') { n++; if (b.sim) { b.tombe(this.v); b.centre.copy(p); b.obus = true; b.tour.crossVectors(_a.set(0, 1, 0), this.dir).multiplyScalar(9); this.son('cri', p, { vol: L.coton ? 0 : 0.8 }); } }
      const d = p.distanceTo(g.player.head); if (d < 9) for (const i of [0, 1]) g.haptique(i, 1 - d / 11, 200); if (L.dansCanon) L.tireMoi(); else if (!n && L.cobayes.L.every((b) => b.sim || b.centre.distanceTo(p) > 1)) g.fx.confettis(p);
    }
    if (t > 1.8) this.arrete();
  }
}
export const ENGINS = [Presse, Broyeur, Scie, Lave, Canon];
