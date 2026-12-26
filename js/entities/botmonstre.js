// La bête jouée par l'ordinateur : elle rôde, écoute, renifle, court après ce qu'elle voit, et tend la griffe dans les trous.
import * as THREE from 'three';
import { Bot } from './bot.js';
import { Bete, ECHELLE } from './bete.js';
import { duree, libre } from './graphe.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _c = V(), _d = V(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), borne = (x, a, b) => Math.min(b, Math.max(a, x)), al = Math.random, SINGE = 0.56;
export const ID_BETE = 110;
const VITE = 1.08, INTRO_BUCHE = 20;
export class BotMonstre extends Bot {
  constructor(level) {
    super(level, 0, { nom: 'Le Monstre', vit: VITE, look: {} }); this.id = ID_BETE; this.i = 9; this.g = level.grapheB; this.e = ECHELLE; this.yeux = 0.86; this.costume(new Bete(level.game, { peau: ['bete', 'bucheron', 'yeti', 'toxique', 'bete', 'bucheron'][(level.graine || 0) % 6] })); this.sansNom = true;
    this.mem = new Map(); this.tv = 0; this.piste = null; this.renifle = 9 + al() * 5; this.calme = 0; this.bloque = 0; this.alerte = 0; this.souffle = 1; this.las = 0; this.proie = null; this.bondT = -9; this.rate = false; this.tBuche = level.game.time + INTRO_BUCHE; this.jet = null;
  }
  // --- ce qu'elle perçoit ---
  percoit(dt) {
    const L = this.level, W = this.game.world, t = this.game.time; this.tv -= dt; this.renifle -= dt; this.calme += dt; if (this.tv > 0) return; this.tv = 0.14; _a.set(0, 0, -1).applyQuaternion(this.av.quat);
    for (const q of L.T) { if (!L.chassable(q)) { this.mem.delete(q.id); continue; } const h = q.head; _b.copy(h).sub(this.av.head); const d = _b.length(), f = _b.dot(_a) / Math.max(0.01, d), voit = d < 16 && (d < 4 || f > (d > 8 ? 0.4 : 0.15)) && (W.lineClear(this.av.head, h) || W.lineClear(this.av.head, _c.copy(h).setY(h.y - 0.35))), entend = d < 7.5 && q.v.length() > 2.6 || d < 2.4, revele = (L.revele?.get(q.id) || 0) > t; if (voit || entend || revele) { const m = this.mem.get(q.id); if (voit && (!m || t - m.t > 5) && !(this.alerteT > t - 7)) { this.alerteT = t; this.alerte = 0.55; } this.mem.set(q.id, { t, p: h.clone(), sur: voit }); this.calme = 0; } }
  }
  suivis() { const t = this.game.time, L = []; for (const q of this.level.T) { const m = this.mem.get(q.id); if (m && t - m.t < 1.2 && this.level.chassable(q)) L.push(q); } return L; }
  // --- décisions ---
  pense() {
    const L = this.level, g = this.g, t = this.game.time; if (this.etourdi > 0) return this.pause(0.2); if (this.fige > 0) return this.pause(Math.min(0.4, this.fige)); if (L.ph !== 1) { this.regard = null; return this.pause(0.4); }
    if (this.rate) { this.rate = false; return this.pause(0.5); } /* bond manqué : elle se remet d'aplomb */ const C = this.suivis(); if (C.length && this.alerte > 0) { let b = C[0]; for (const c of C) if (c.head.distanceToSquared(this.p) < b.head.distanceToSquared(this.p)) b = c; this.regard = b.head; this.bete.gronde(0.9, 1); this.game.audio.play('grogne', { pos: this.av.head, vol: 1, rate: 1.1, ref: 4 }); const a = this.alerte; this.alerte = 0; return this.pause(a); /* elle s'arrête une demi-seconde et montre les dents : le temps de détaler */ } if (C.length) return this.chasse(C); this.proie = null; this.regard = null;
    // on l'a perdu de vue : on va voir là où il était
    let m = null; for (const [, x] of this.mem) if (t - x.t < 9 && !x.fait && (!m || x.t > m.t)) m = x; if (m) { _a.copy(m.p); _a.y -= SINGE; const n = g.proche(_a); g.temps([[this.n, 0]], false, 0, 30); const k = g.etape(n); if (n === this.n || k < 0) { m.fait = true; this.guette = 2; return this.pause(0.5 + al() * 0.5); } return this.suitLien(g.lien(this.n, k)); }
    if (this.guette > 0) { this.guette--; this.dir.applyAxisAngle(_c.set(0, 1, 0), 1.6 + al() * 1.6); return this.pause(0.45 + al() * 0.4); }
    if (this.renifle <= 0 && this.calme > 3) { this.renifle = 15 + al() * 6; L.flaire(this.id); return this.pause(1.5); }
    // ronde : elle tourne là où il y a du monde, sans savoir exactement où
    if (this.but_ === undefined || this.but_ === this.n || al() < 0.02) { const P = L.T.filter((q) => L.chassable(q)), q = P[al() * P.length | 0]; let b = -1; for (let e = 0; e < 40; e++) { const i = al() * g.n | 0; if (!g.L[i].length || !g.R[i].length || i === this.n) continue; if (b < 0) b = i; if (!q || g.P[i].distanceTo(q.head) < 9 + e * 0.15) { b = i; break; } } this.but_ = b < 0 ? this.n : b; if (al() < 0.3) { this.guette = 1; return this.pause(0.35 + al() * 0.5); } }
    g.temps([[this.n, 0]], false, 0, 40); const k = g.etape(this.but_); if (k < 0) { this.but_ = undefined; return this.pause(0.2); } this.suitLien(g.lien(this.n, k));
  }
  chasse(C) {
    const g = this.g, L = this.level, W = this.game.world, A = L.graphe, D = g.temps([[this.n, 0]], false, 0, 26); let b = null, bs = 1e9, bn = 0, bp = null; for (const c of C) { _a.copy(c.head); _a.y -= SINGE; let n = g.proche(_a), p = null; const i = A.proche(_a), q = L.postes[i]; if (q && A.P[i].distanceTo(_a) < g.P[n].distanceTo(_a) + 0.35) { p = q; n = q[0]; } const s = D[n] + (p ? 0.8 : 0) + c.head.distanceTo(this.av.head) * 0.12 + (c.id === this.proie ? -1 : 0); if (s < bs) { bs = s; b = c; bn = n; bp = p; } } this.proie = b.id; this.regard = b.head;
    // Le Bûcheron : de loin, il attrape une bûche dans son dos et la lance
    const loin = this.av.head.distanceTo(b.head); if (this.bete.X.modele && this.game.time > this.tBuche && loin > 4.4 && loin < 11.5 && this.mem.get(b.id)?.sur && W.lineClear(this.av.head, b.head)) { this.tBuche = this.game.time + 11 + al() * 5; this.jet = { t: 0, q: b }; this.dir.copy(b.head).sub(this.p).setY(0).normalize(); this.bete.gronde(0.8, 0.8); L.cri('grogne', { pos: this.av.head, vol: 1, rate: 1.15, ref: 4 }); return this.pause(1); }
    // assez près : elle bondit, gueule ouverte
    _b.copy(b.head); _b.y -= SINGE; const d = Math.hypot(_b.x - this.p.x, _b.z - this.p.z), dy = _b.y - this.p.y; if (!bp && d < 3.3 && dy < 2.2 && dy > -4.5 && this.game.time - this.bondT > 2.4) { const T = borne(d / 6.4, 0.3, 0.62); _b.addScaledVector(b.v, T * 0.5 * L.force); _b.y = Math.max(_b.y, b.head.y - SINGE - 0.1); const T2 = Math.max(T, duree(this.p, _b) * 0.9); if (libre(W, this.p, _b, T2, 0.2, 1.5)) { if (d > 1.6) this.bete.gronde(0.7, 0.9); this.bondT = this.game.time; this.rate = true; return this.saute(_b, -1, T2); } }
    const k = g.etape(bn), haut = this.av.head.distanceTo(b.head);
    // il est perché, ou dans un trou trop petit : elle saute pour l'arracher de là, ou elle y passe la griffe
    if (bp && this.n === bn) { this.bloque++; if (this.bloque > 7) { this.bloque = 0; this.guette = 2; this.but_ = undefined; this.mem.delete(b.id); return this.pause(0.3); } this.dir.copy(b.head).sub(this.p).setY(0); if (this.dir.lengthSq() > 0.01) this.dir.normalize(); if (bp[1] && haut > 1.5) { this.bete.gronde(0.8, 1); _c.set(bp[2], bp[3], bp[4]); return this.saute(_c, -1, borne(0.34 + (bp[3] - this.p.y) * 0.12, 0.36, 0.7)); } this.pause(0.55); this.m.griffe = 1; this.bete.gronde(0.5, 0.7); return; }
    if ((k < 0 || bn === this.n) && haut < 2.6) { this.bloque++; const vise = this.dir.copy(b.head).sub(this.p).setY(0); if (vise.lengthSq() > 0.01) vise.normalize(); if (this.bloque % 4 === 0) { this.guette = 2; this.but_ = undefined; } this.pause(0.55); this.m.griffe = 1; this.bete.gronde(0.5, 0.7); return; } this.bloque = 0;
    if (k < 0) { let q = null, qd = 1e9; for (const l of g.L[this.n]) { const e = g.P[l.k].distanceTo(b.head); if (e < qd) { qd = e; q = l; } } return this.suitLien(q); } this.suitLien(g.lien(this.n, k));
  }
  // mains au repos : griffe tendue vers la proie, ou scène de mise à mort (voir carnage.js)
  gestes(i, s, a, q) { if (this.jet) return this.lancer(i, a, q); if (!this.m?.griffe || !this.regard) return; const u = Math.min(1, this.m.t / this.m.T), k = Math.sin(u * Math.PI); if (i !== (this.bloque & 1)) return; a.lerpVectors(this.av.head, this.regard, 0.25 + 0.75 * k); _d.copy(this.regard).sub(this.av.head); q.setFromEuler(_e.set(-0.2 + Math.atan2(_d.y, Math.hypot(_d.x, _d.z)), Math.atan2(-_d.x, -_d.z), 0)); }
  // le bras passe derrière la tête, puis se détend d'un coup
  lancer(i, a, q) { if (!i) return; const t = this.jet.t, k = t < 0.5 ? 0 : Math.min(1, (t - 0.5) / 0.14), d = Math.sin(Math.min(1, t / 0.4) * Math.PI / 2), A = this.av; _c.set(0.3, 0.22, 0.34).lerp(_b.set(0.22, -0.02, -0.95), k).multiplyScalar(this.e / 1.5).applyAxisAngle(_d.set(0, 1, 0), A.bodyYaw).add(A.head); a.lerp(_c, k > 0 ? 1 : d); q.setFromEuler(_e.set(k ? -0.5 : 0.9, A.bodyYaw, 0)); }
  update(dt) {
    if (this.sim) {
      this.percoit(dt); this.haleine(dt); const j = this.jet; if (j) { if (this.etourdi > 0 || this.fige > 0 || !this.level.chassable(j.q)) this.jet = null; else { j.t += dt; if (j.t > 0.57 && !j.fait) { j.fait = true; const d = this.av.head.distanceTo(j.q.head), e = 0.2 + d * 0.05 + (1.1 - Math.min(1.1, this.vigueur || 1)) * 1.2, w = al() * 6.283; _a.copy(j.q.head).addScaledVector(j.q.v, d / 11 * 0.75).add(_b.set(Math.cos(w) * e, -0.4, Math.sin(w) * e)); this.level.jetteBot(this, _a.clone()); } if (j.t > 1) this.jet = null; } }
    } super.update(dt);
  }
  // elle ne peut pas sprinter sans fin : après une longue poursuite elle souffle, c'est le moment de la semer
  haleine(dt) { const court = this.regard && this.proie !== null && !(this.fige > 0); if (this.las > 0) { this.las -= dt; if (this.las <= 0) this.souffle = 1; } else { this.souffle = Math.min(1, this.souffle + (court ? -dt / 9 : dt / 5)); if (this.souffle <= 0) { this.las = 4.2; this.game.audio.play('souffle_bete', { pos: this.av.head, vol: 1, ref: 4 }); } } this.vit = VITE * (this.las > 0 ? 0.68 : 1); }
  sonPas(v) { const A = this.game.audio; if (this.p.distanceToSquared(this.game.player.head) < 700) A.play('pas_bete', { pos: this.p, vol: 0.55 + v * 0.35, rate: 0.95, ref: 2.4 }); this.level.empreinte?.('b' + (this.pas ^= 1), this.plante[this.pas], this.dir, this.pas === 0, 0.2); }
}
