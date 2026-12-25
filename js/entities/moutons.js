// Les moutons à compter… et celui qu'il ne faut surtout pas réveiller.
import * as THREE from 'three';
import { Perso } from './perso.js';
import { dyn } from '../core/materials.js';
import { tourne, mix, Saisie } from './ia.js';
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), H = 0.42;
const pres = (o, C) => { let b = null, bd = Infinity; for (const c of C) { const d = Math.hypot(c.head.x - o.x, c.head.z - o.z); if (d < bd) { bd = d; b = c; } } return [b, bd]; };
export class Mouton {
  static async cree(level, i) { const m = new Mouton(); m.level = level; m.game = level.game; m.i = i; m.o = await Perso.cree('mouton', { ech: 0.2, rayon: 1.2, rim: 0.3 }); const r = level.at('mouton' + i); m.p = m.o.position.copy(r.p); m.a = r.yaw; m.o.rotation.order = 'YXZ'; m.etat = 'broute'; m.t = Math.random() * 3; m.v = 0; m.souffle = 1; m.o.joue('Idle', { depuis: Math.random() }); level.root.add(m.o); level.suit(m.o); m.ombre = level.game.fx.ombre(0.36); return m; }
  get compte() { return this.etat === 'vole' || this.etat === 'dort'; }
  touche(C) { for (const c of C) { _v.copy(this.p); _v.y += H; if (c.head.distanceTo(_v) < 0.72) return c; if (c.hands) for (const h of c.hands) if (h.distanceTo(_v) < 0.58) return c; } return null; }
  marche(dt, cap, vit, k = 5) { const S = this.level.sol, p = this.p; this.a = tourne(this.a, cap, dt * k); this.v += (vit - this.v) * Math.min(1, dt * 4); p.x += Math.sin(this.a) * this.v * dt; p.z += Math.cos(this.a) * this.v * dt; S.pousse(p, 0.42); this.pente(dt); }
  pente(dt) { const S = this.level.sol, p = this.p, c = Math.cos(this.a), s = Math.sin(this.a), d = S.haut(p.x + s * 0.4, p.z + c * 0.4) - S.haut(p.x - s * 0.4, p.z - c * 0.4); this.o.rotation.y = this.a; this.o.rotation.x += (-Math.atan2(d, 0.8) - this.o.rotation.x) * Math.min(1, dt * 8); }
  anim(nom, vit = 1, o = {}) { if (this.nom !== nom) { this.nom = nom; this.o.joue(nom, { fondu: 0.2, ...o }); } this.o.vitesse(vit); }
  simule(dt, C) {
    const [j, d] = pres(this.p, C); this.t -= dt; const S = this.level.sol;
    if (this.etat === 'broute') { if (this.t < 0) { this.t = 1.5 + Math.random() * 3.5; this.but = Math.random() < 0.6 ? this.a + (Math.random() - 0.5) * 3 : null; if (Math.random() < 0.3) this.game.audio.play('mouton', { pos: this.p, vol: 0.6 }); } if (this.but != null) { _w.set(this.p.x + Math.sin(this.but) * 5, 0, this.p.z + Math.cos(this.but) * 5); this.marche(dt, S.cap(this.p, _w, 1, 0.5, this.a), 0.9, 2.5); } else this.v *= Math.exp(-6 * dt); if (j && d < (j.v?.length() > 3 ? 8.5 : 6) && Math.abs(j.head.y - this.p.y) < 5) { this.etat = 'fuit'; this.cap = this.a; this.game.audio.play('mouton', { pos: this.p, vol: 0.9, rate: 1.12 }); this.game.fx.spawn(_v.copy(this.p).setY(this.p.y + 1.2), _w.set(0, 0.5, 0), { sorte: 1, vie: 0.5, taille: 0.12, couleur: 0xfff3a0 }); } }
    else if (this.etat === 'fuit') { this.souffle = Math.max(0.5, this.souffle - dt * 0.085); this.tc = (this.tc || 0) - dt; if (this.tc < 0 && j) { this.tc = 0.16; this.cap = S.cap(this.p, j.head, -1, 0.5, this.a); } this.marche(dt, this.cap, 4.5 * this.souffle * (d < 3 ? 1.08 : 1), 6.5); if (d > 11 || !j) { this.etat = 'broute'; this.t = 1; this.but = null; } }
    if (this.etat === 'broute') this.souffle = Math.min(1, this.souffle + dt * 0.12);
  }
  update(dt) {
    if (this.etat === 'vole') { this.k = Math.min(1, this.k + dt / 1.5); const k = this.k, e = k * k * (3 - 2 * k); this.p.lerpVectors(this.de, this.vers, e); this.p.y = mix(this.de.y, this.vers.y, k) + Math.sin(k * Math.PI) * 4.2; this.o.rotation.x = -k * Math.PI * 2; this.o.rotation.y = this.a = tourne(this.a, Math.atan2(this.vers.x - this.de.x, this.vers.z - this.de.z), dt * 9); if (k >= 1) { this.etat = 'dort'; this.o.rotation.x = 0; this.a = this.yaw; this.anim('Death', 1.4, { boucle: false }); this.game.audio.play('rebond', { pos: this.p, vol: 0.7, rate: 1.2 }); this.game.fx.gerbe(this.p, 10, { sorte: 0, vit: 1.2, haut: 1, taille: 0.09, couleur: 0xffffff }); } }
    else if (this.etat === 'dort') { this.t -= dt; this.o.rotation.y = this.a; if (this.t < 0) { this.t = 1.8 + Math.random(); this.game.fx.zzz(_v.copy(this.p).setY(this.p.y + 0.7)); } }
    else this.anim(this.v > 1.9 ? 'Run' : this.v > 0.25 ? 'Walk' : 'Idle', this.v > 1.9 ? 0.55 + this.v * 0.22 : this.v > 0.25 ? 0.7 + this.v * 0.5 : 1);
    this.o.update(dt); this.game.fx.poseOmbre(this.ombre, _v.copy(this.p).setY(this.p.y + 0.35), 0.4);
  }
  // un mouton de plus : il saute par-dessus la barrière et s'endort sur son coussin
  saute(n) { const c = this.level.at('coussin' + n); this.etat = 'vole'; this.k = 0; this.de = this.p.clone(); this.vers = c.p.clone(); this.yaw = c.yaw + Math.PI; this.anim('Jump', 0.8, { boucle: false }); this.game.audio.play('mouton', { pos: this.p, vol: 1, rate: 1.25 }); }
}

// corne enroulée (repère du modèle : museau vers +z)
function cornes(s, probe) { const c = new THREE.CatmullRomCurve3([[0.34, 4.05, 2.35], [0.8, 4.5, 2.0], [1.3, 4.25, 1.9], [1.42, 3.7, 2.3], [1.15, 3.35, 2.75]].map((p) => new THREE.Vector3(p[0] * s, p[1], p[2]))), n = 14, m = 7, g = new THREE.TubeGeometry(c, n, 1, m), P = g.attributes.position, o = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); const r = 0.25 * (1 - i / n) ** 0.8 + 0.015 + (i % 2) * 0.018; for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; q.fromBufferAttribute(P, k).sub(o).multiplyScalar(r).add(o); P.setXYZ(k, q.x, q.y, q.z); } } g.computeVertexNormals(); const M = dyn({ color: 0xb8a58c, rim: 0.3 }); M.uniforms.uProbe = probe; const h = new THREE.Mesh(g, M); h.frustumCulled = false; return h; }
export class MoutonNoir {
  static async cree(level) {
    const m = new MoutonNoir(), r = level.at('noir'); m.level = level; m.game = level.game; m.uO = { value: new THREE.Color(0, 0, 0) }; m.o = await Perso.cree('mouton', { ech: 0.38, rayon: 2, teinte: 0x2c2338, rim: 0.42, uniforms: { uOeil: m.uO }, chunk: { pars: 'uniform vec3 uOeil;', main: 'float oe = step(.97, min(vCol.r, min(vCol.g, vCol.b))); alb *= 1. - oe; emi += oe*uOeil;' } }); m.o.rotation.order = 'YXZ'; m.p = m.o.position;
    for (const s of [-1, 1]) m.o.accroche('Head', cornes(s, m.o.mat.uniforms.uProbe), new THREE.Matrix4()); m.p.copy(r.p); m.a = m.o.rotation.y = r.yaw; m.etat = 'dort'; m.t = 0; m.v = 0; m.but = new THREE.Vector3(); m.perdu = 0; m.vu = 0; m.o.joue('Death', { boucle: false, depuis: 9 }); m.nom = 'Death';
    m.lueur = 0; level.root.add(m.o); level.suit(m.o); m.ombre = level.game.fx.ombre(0.7); m.position = m.p; return m;
  }
  marche(dt, cap, vit, k = 4) { Mouton.prototype.marche.call(this, dt, cap, vit, k); }
  pente(dt) { Mouton.prototype.pente.call(this, dt); }
  anim(n, v, o) { Mouton.prototype.anim.call(this, n, v, o); }
  get eveille() { return this.etat !== 'dort'; }
  reveille() { if (this.etat !== 'dort') return; this.etat = 'leve'; this.t = 1.9; this.anim('Jump', 0.7, { boucle: false }); this.game.audio.play('noir', { pos: this.p, ref: 7, vol: 1 }); }
  sonne() { if (this.etat === 'dort' || this.etat === 'sonne') return false; this.etat = 'sonne'; this.t = 4.2; this.v = 0; this.anim('Death', 1.5, { boucle: false }); this.game.audio.play('etourdi', { pos: this.p, ref: 3 }); return true; }
  simule(dt, C, vit) {
    if (this.saisi) return; this.t -= dt; const S = this.level.sol, p = this.p; this.tc = (this.tc || 0) - dt; const [j, d] = pres(p, C); this.d = d;
    if (this.etat === 'dort') return; if (this.etat === 'leve') { if (this.t < 0) { this.etat = 'chasse'; this.perdu = 0; } return; } if (this.etat === 'sonne') { if (this.t < 0) { this.etat = 'chasse'; this.game.audio.play('grogne', { pos: p, ref: 4 }); } return; }
    const perche = (c) => { const sol = S.haut(c.head.x, c.head.z); return c.head.y - 0.59 > sol + 1.0 || c.dansEau || S.gene(c.head.x, c.head.z, 0) > 0.9; };
    let cible = null, cd = Infinity; for (const c of C) { if (perche(c)) continue; const e = Math.hypot(c.head.x - p.x, c.head.z - p.z); if (e < cd) { cd = e; cible = c; } }
    if (cible && cd < 34) { this.etat = 'chasse'; this.but.copy(cible.head); this.perdu = 0; if (this.tc < 0) { this.tc = 0.14; this.cap = S.cap(p, this.but, 1, 0.7, this.a); } this.elan = (this.elan ?? 5) - dt; if (this.elan < 0 && cd < 13 && cd > 3.5) { this.elan = 7 + Math.random() * 3; this.game.audio.play('noir', { pos: p, ref: 5, vol: 0.8, rate: 1.2 }); this.game.fx.gerbe(p, 8, { sorte: 0, vit: 1.4, haut: 0.7, taille: 0.1, couleur: 0xe8ddff }); } const el = this.elan > 6.2 ? 1.55 : 1; this.marche(dt, this.cap ?? this.a, vit * el * (cd < 5 ? 1.06 : 1), el > 1 ? 2.2 : 4.6); }
    else { // tout le monde est perché : il tourne autour, puis s'éloigne un moment
      this.etat = 'tourne'; this.perdu += dt; const loin = this.perdu % 17 > 8; if (this.tc < 0) { this.tc = 0.3; const c = j?.head || p, a = Math.atan2(p.x - c.x, p.z - c.z) + 0.7, r = loin ? 17 : 4.6; this.but.set(c.x + Math.sin(a) * r, 0, c.z + Math.cos(a) * r); this.cap = S.cap(p, this.but, 1, 0.7, this.a); } this.marche(dt, this.cap ?? this.a, loin ? 2.2 : 2.7, 3); }
  }
  update(dt) {
    const o = this.o, av = this.eveille && this.etat !== 'sonne'; this.lueur += ((av ? 1 : 0) - this.lueur) * Math.min(1, dt * 4); this.uO.value.setRGB(3.4 * this.lueur, 0.1 * this.lueur, 0.07 * this.lueur);
    if (this.saisi) { this.saisi.avance(dt); this.p.y = this.level.sol.haut(this.p.x, this.p.z) - 0.3 * this.saisi.k; o.rotation.y = this.a; o.rotation.x = 0.16 * this.saisi.k; o.os.Head.getWorldPosition(this.visage); }
    else if (this.etat === 'dort') { this.z = (this.z || 0) - dt; if (this.z < 0) { this.z = 2.6; this.game.fx.spawn(_v.copy(this.p).setY(this.p.y + 1.2), _w.set(0.1, 0.55, 0), { sorte: 2, vie: 2.6, taille: 0.2, couleur: 0xe8d8ff }); this.game.audio.play('ronfle', { pos: this.p, ref: 2.5, vol: 0.9, rate: 0.75 }); } }
    else if (this.etat === 'leve' && this.t < 0.9 && this.nom !== 'Idle') this.anim('Idle', 2); else if (av && this.etat !== 'leve') { this.anim(this.v > 2 ? 'Run' : this.v > 0.2 ? 'Walk' : 'Idle', this.v > 2 ? 0.35 + this.v * 0.17 : 1); this.pas = (this.pas || 0) - dt * this.v; if (this.pas < 0) { this.pas = 1.5; this.game.audio.play('pas_lourd', { pos: this.p, ref: 3, vol: 0.55 }); } this.g = (this.g ?? 4) - dt; if (this.g < 0) { this.g = 4 + Math.random() * 5; this.game.audio.play('grogne', { pos: this.p, ref: 4 }); } }
    if (this.etat === 'sonne' && Math.random() < dt * 6) this.game.fx.spawn(_v.copy(this.p).setY(this.p.y + 1.5), _w.set((Math.random() - 0.5) * 1.4, 0.5, (Math.random() - 0.5) * 1.4), { sorte: 1, vie: 0.8, taille: 0.08, couleur: 0xffe27a });
    o.update(dt); this.game.fx.poseOmbre(this.ombre, _v.copy(this.p).setY(this.p.y + 0.5), 0.6);
  }
  mord(P) { if (!this.eveille || this.etat === 'sonne' || this.etat === 'leve') return false; _v.copy(P.head).sub(this.p); return Math.hypot(_v.x, _v.z) < 0.98 && _v.y > -0.3 && _v.y < 1.75; }
  sursaut(P, dir) { this.saisi = new Saisie(this, P, dir, 1.9); this.visage = this.o.os.Head.getWorldPosition(new THREE.Vector3()); this.anim('Jump', 1.5, { boucle: false }); this.game.audio.play('noir', { pos: this.p, ref: 6 }); }
}
