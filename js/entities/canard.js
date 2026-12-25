// Le Grand Canard des Bains : il n'avance que lorsque personne ne le regarde. À la fin, il lui pousse des pattes.
import * as THREE from 'three';
import { objet, objets } from '../core/cosmetiques.js';
import { dyn } from '../core/materials.js';
import { tourne, mix, voit, Saisie } from './ia.js';
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ECH = 1.9, PATTE = 1.35;
const YEUX = { pars: 'uniform vec3 uOeil;', main: 'float oe = step(max(vCol.r, max(vCol.g, vCol.b)), .035)*step(.0001, dot(uOeil, vec3(1.))); alb *= 1. - oe; emi += oe*uOeil;' };
export class Canard {
  constructor(level) {
    this.level = level; this.game = level.game; const r = level.at('canard'); this.g = new THREE.Group(); this.corps = objet('canard', { gloss: 0.35, rim: 0.2, chunk: YEUX, uniforms: { uOeil: { value: new THREE.Color(0, 0, 0) } } }); this.corps.scale.setScalar(ECH); this.g.add(this.corps); this.u = this.corps.mesh.material.uniforms; level.root.add(this.g);
    this.pattes = [-1, 1].map((s) => { const p = objet('canard_patte', { gloss: 0.2 }); p.scale.setScalar(PATTE); p.s = s; p.mesh.material.uniforms.uProbe = this.u.uProbe; this.g.add(p); p.visible = false; return p; });
    this.p = r.p.clone(); this.a = r.yaw; this.position = this.p; this.etat = 'dort'; this.v = 0; this.leve = 0; this.t = 0; this.vise = new THREE.Vector3(); this.vu = false; this.tv = 0; this.fait = 0; this.pas = 0; this.phase = 0; this.vy = 0; level.suit(this); this.ombre = this.game.fx.ombre(1.05); this.tremble = 0; this.haut = 1.5;
  }
  probe(c) { this.u.uProbe.value.set(c.r, c.g, c.b); }
  get centre() { return _w.copy(this.p).setY(this.p.y + 1 + this.leve); }
  sonne() { if (this.etat !== 'furie' && this.etat !== 'guette') return false; this.t = this.etat === 'furie' ? 3.2 : 5; this.ko = this.etat; this.etat = 'sonne'; this.tremble = 1; this.game.audio.play('couic', { pos: this.p, ref: 4, rate: 0.55, vol: 1 }); this.game.audio.play('etourdi', { pos: this.p, ref: 3 }); return true; }
  reveille() { if (this.etat === 'dort') { this.etat = 'guette'; this.t = 5; } }
  furie() { if (this.etat === 'furie') return; this.etat = 'furie'; this.t = 2.6; this.game.audio.play('canard_cri', { pos: this.p, ref: 12, vol: 1, vary: 0 }); }
  sol() { const G = this.level.grille, n = G.noeud(this.p.x, this.p.y + 0.4, this.p.z); if (n < 0) return this.p.y; const s = G.sol(n), e = this.level.eauY - 0.32 * ECH * (this.etat === 'furie' ? 0.2 : 1); return Math.max(s, e); }
  simule(dt, J) {
    if (this.saisi) return; const G = this.level.grille, p = this.p, furie = this.etat === 'furie'; this.t -= dt; this.tv -= dt; this.v = 0;
    if (this.tv < 0) { this.tv = 0.07; const c = this.centre.clone(); let v = false; for (const j of J) { for (const [dx, dy] of [[0, 0], [0.75, -0.2], [-0.75, -0.2], [0, 0.85]]) { _v.set(c.x + Math.cos(this.a) * dx, c.y + dy, c.z - Math.sin(this.a) * dx); if (voit(this.game.world, j, _v, 0.45)) { v = true; break; } } if (v) break; } if (v && !this.vu && this.fait > 1.6) { this.fait = 0; this.game.audio.play('couic', { pos: p, ref: 3.5, rate: 0.62, vol: 0.9 }); this.surpris = 1; } this.vu = v; }
    if (this.etat === 'sonne') { if (this.t < 0) { this.etat = this.ko; this.t = 0; } return; }
    if (this.etat === 'dort' || (furie && this.t > 0) || (!furie && (this.vu || this.t > 0))) return;
    let cible = null, cd = Infinity; for (const j of J) { const d = j.head.distanceTo(p); if (d < cd) { cd = d; cible = j; } } if (!cible) return; this.tc = (this.tc || 0) - dt; if (this.tc < 0) { this.tc = 0.35; this.ok = G.champ({ x: cible.head.x, y: cible.head.y - 0.45, z: cible.head.z }, { haut: furie ? 2.45 : 1.6, monte: 0.85, chute: 7 }); }
    let but = this.ok ? G.suivre(p, this.vise, 0.75) : null; const dh = Math.hypot(cible.head.x - p.x, cible.head.z - p.z); if (dh < 2.2 && Math.abs(cible.head.y - p.y - 1) < 2) but = this.vise.copy(cible.head); if (!but) { this.v = 0; return; }
    const vit = furie ? Math.min(4.75, 4.0 + this.colere * 0.04) : 1.95 + 0.45 * this.level.n; const dans = this.level.eauY > G.sol(Math.max(0, G.noeud(p.x, p.y + 0.4, p.z))) + 0.3; const vf = dans ? vit * 0.72 : vit; const d = Math.hypot(but.x - p.x, but.z - p.z); this.a = tourne(this.a, Math.atan2(but.x - p.x, but.z - p.z), dt * (furie ? 5 : 7)); if (furie) this.colere += dt;
    const k = Math.max(0.15, Math.cos(Math.atan2(but.x - p.x, but.z - p.z) - this.a)); const m = Math.min(d, vf * k * dt); p.x += (but.x - p.x) / Math.max(d, 0.01) * m; p.z += (but.z - p.z) / Math.max(d, 0.01) * m; G.pousse(p, 0.8, 0.85); this.v = vf * k; this.fait += m;
  }
  update(dt) {
    const S = this.saisi; if (S) S.avance(dt); const g = this.game, f = this.etat === 'furie' || (this.etat === 'sonne' && this.ko === 'furie'), s = this.sol(), p = this.p; if (p.y > s + 0.02) { this.vy -= 12 * dt; p.y = Math.max(s, p.y + this.vy * dt); } else { if (this.vy < -3) { g.audio.play(this.level.eauY > s ? 'plouf' : 'canard_pas', { pos: p, ref: 4 }); g.fx.gerbe(p, 12, { sorte: 0, vit: 2, haut: 1.5, gravite: 5, taille: 0.1, couleur: 0xd8f6ff }); } this.vy = 0; p.y += (s - p.y) * Math.min(1, dt * 9); }
    const flotte = this.level.eauY - 0.32 * ECH > s - 0.05 && this.level.eauY > s; const t = g.time; this.leve += ((f && this.t < 1.8 ? 0.62 * PATTE - 0.02 : 0) - this.leve) * Math.min(1, dt * 3); let y = this.leve, rx = 0, rz = 0;
    if (this.v > 0.1) { this.phase += dt * this.v * (f ? 2.6 : 3.4); const w = Math.sin(this.phase); rz = w * (f ? 0.13 : 0.1); y += Math.abs(w) * (flotte && !f ? 0.02 : 0.07); this.pas += this.v * dt; if (this.pas > (f ? 1.15 : 0.95)) { this.pas = 0; g.audio.play('canard_pas', { pos: p, ref: f ? 5 : 2.6, vol: f ? 1 : 0.8 }); } } else if (flotte) { y += Math.sin(t * 1.4) * 0.04; rz = Math.sin(t * 1.1) * 0.03; rx = Math.cos(t * 0.9) * 0.02; }
    if (this.tremble > 0) { this.tremble -= dt * 0.7; rz += Math.sin(t * 40) * 0.12 * this.tremble; } if (this.surpris > 0) this.surpris -= dt * 4; const e = this.surpris > 0 ? 1 + 0.05 * Math.sin(this.surpris * 9) : 1;
    this.g.position.copy(p); this.g.rotation.set(0, this.a + Math.PI, 0); this.corps.position.y = y; this.corps.rotation.set(rx + (f ? -0.06 : 0), 0, rz); this.corps.scale.set(ECH / Math.sqrt(e), ECH * e, ECH / Math.sqrt(e));
    for (const q of this.pattes) { q.visible = this.leve > 0.05; if (q.visible) { const a = this.v > 0.1 ? Math.sin(this.phase + (q.s > 0 ? Math.PI : 0)) : 0; q.position.set(q.s * 0.36, y + 0.12 + Math.max(0, a) * 0.05, 0.05); q.rotation.x = a * 0.75; q.scale.setScalar(PATTE * Math.min(1, this.leve / (0.5 * PATTE))); } }
    if (S) this.penche(S);
    const l = S || (f && this.etat !== 'sonne') ? 1 : 0; this.lu = (this.lu || 0) + (l - (this.lu || 0)) * Math.min(1, dt * 4); this.u.uOeil.value.setRGB(3.6 * this.lu, 0.12 * this.lu, 0.05 * this.lu); g.fx.poseOmbre(this.ombre, _v.copy(p).setY(p.y + 0.5), 0.6); if (flotte) this.ombre.visible = false;
    if (this.etat === 'sonne' && Math.random() < dt * 7) g.fx.spawn(_v.copy(p).setY(p.y + 2.2 + this.leve), _w.set((Math.random() - 0.5) * 1.6, 0.5, (Math.random() - 0.5) * 1.6), { sorte: 1, vie: 0.8, taille: 0.09, couleur: 0xffe27a });
  }
  mord(P) { const f = this.etat === 'furie'; if (this.etat === 'dort' || this.etat === 'sonne' || (f && this.t > 0) || (!f && this.vu) || this.v < 0.1) return false; const dx = P.head.x - this.p.x, dz = P.head.z - this.p.z, dy = P.head.y - this.p.y; return Math.hypot(dx, dz) < 1.22 && dy > -0.4 && dy < 2.1 + this.leve; }
  sursaut(P, dir) {
    const G = this.corps.mesh.geometry.attributes, y = this.yeux = new THREE.Vector3(); let n = 0; for (let i = 0; i < G.position.count; i++) if (Math.max(G.color.getX(i), G.color.getY(i), G.color.getZ(i)) < 0.035) { y.add(_v.fromBufferAttribute(G.position, i)); n++; } y.divideScalar(n || 1); if (!n) y.set(0, 0.9, -0.3);
    this.saisi = new Saisie(this, P, dir, 1.9); this.visage = this.p.clone(); this.game.audio.play('canard_cri', { pos: this.p, ref: 6 });
  }
  // il se penche : ses yeux arrivent juste devant ceux du joueur
  penche(S) {
    const c = this.corps, k = S.k, p = this.p, ou = () => { this.g.updateMatrixWorld(true); return c.mesh.localToWorld(this.visage.copy(this.yeux)); }; c.rotation.x -= 0.5 * k; ou();
    _v.copy(S.P.head).addScaledVector(S.dir, 1.15).sub(this.visage); p.x = this.g.position.x += _v.x * k; p.z = this.g.position.z += _v.z * k; c.position.y += Math.max(-1.5, Math.min(0.6, _v.y + 0.12)) * k; ou();
  }
  dispose() { this.ombre.removeFromParent(); this.u && this.corps.mesh.material.dispose(); }
}
// Les petits canards de bain : ils flottent, couinent, et se tournent vers toi quand tu ne fais pas attention.
export class PetitsCanards {
  constructor(level) { this.level = level; this.game = level.game; this.L = Object.keys(level.mark).filter((k) => k.startsWith('petit')).map((k) => ({ p: level.mark[k].p.clone().setY(3), a: level.mark[k].yaw, s: 0, v: 0, t: 0, y: null, touche: false })); }
  async prepare() { const o = (await objets()).canard_tete; this.mat = dyn({ vertexColors: true, gloss: 0.35 }); this.mesh = new THREE.InstancedMesh(o.geometry, this.mat, this.L.length); this.mesh.frustumCulled = false; this.base = new THREE.Matrix4().makeRotationY(Math.PI).multiply(new THREE.Matrix4().makeTranslation(0, -0.165, -0.06)).multiply(new THREE.Matrix4().compose(o.position, o.quaternion, o.scale)); this.level.root.add(this.mesh); this.level.jetables.push(this.mat); return this; }
  probe(c) { this.mat.uniforms.uProbe.value.set(c.r, c.g, c.b); }
  get position() { return this.game.player.head; }
  update(dt) {
    const g = this.game, P = g.player, G = this.level.grille, e = this.level.eauY, t = g.time; this.L.forEach((o, i) => {
      const n = G.noeud(o.p.x, 0, o.p.z), s = n < 0 ? 0 : Math.min(...G.S.map((S) => S[n % G.N]).filter((x) => x > -300)), fl = e > s + 0.12, y = Math.max(s + 0.01, e - 0.06) + (fl ? Math.sin(t * 1.7 + i * 2) * 0.018 : 0); o.y = o.y === null ? y : Math.max(y, o.y - dt * 2.4); o.h = Math.max(0, (o.h || 0) + (o.v = (o.v || 0) - 9 * dt) * dt); if (o.h <= 0) o.v = 0; o.p.y = o.y + (o.h || 0);
      const d = P.head.distanceTo(o.p), main = P.hands.some((h) => h.last.distanceTo(o.p) < 0.24); if ((main || d < 0.5) && !o.touche) { o.touche = true; o.v = 2.4; o.h = 0.01; g.audio.play('couic', { pos: o.p, rate: 1.25 + (i % 5) * 0.09, vol: 0.9 }); if (fl) { _v.copy(o.p).sub(P.head).setY(0).normalize().multiplyScalar(0.5); o.p.add(_v); const q = G.noeud(o.p.x, 0, o.p.z); if (q < 0) o.p.sub(_v); } } else if (d > 0.8 && !main) o.touche = false;
      const veut = Math.atan2(P.head.x - o.p.x, P.head.z - o.p.z); if (this.level.n > 0 && !(o.vu = (o.tv = (o.tv || 0) - dt) < 0 ? ((o.tv = 0.3), g.net.moi.regard.dot(_v.copy(o.p).sub(P.head).normalize()) > 0.5) : o.vu)) o.a = tourne(o.a, veut, dt * 6); else if (fl) o.a += Math.sin(t * 0.3 + i) * dt * 0.12;
      const k = 1.5 * (1 + (o.v > 0.4 ? 0.12 : 0)); _m.compose(o.p, _q.setFromAxisAngle(UP, o.a), _s.set(1.5, k, 1.5)).multiply(this.base); this.mesh.setMatrixAt(i, _m); }); this.mesh.instanceMatrix.needsUpdate = true;
  }
}
void mix;
