// Un singe ordinateur pour jouer à chat : il court sur les poings, saute, grimpe aux arbres, fuit ou poursuit.
import * as THREE from 'three';
import { Distant, encode } from '../core/singes.js';
import { SURFACES } from '../core/world.js';
import { arc, duree, libre, G0 } from './graphe.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _c = V(), _d = V(), _m = V(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), YEUX = 0.56, borne = (x, a, b) => Math.min(b, Math.max(a, x)), al = Math.random;
export const BOTS = [
  { nom: 'Pantoufle', vit: 0.86, look: { fur: '#e0b26a', motif: 'uni', tete: 'bonnet_nuit' } }, { nom: 'Praline', vit: 0.8, look: { fur: '#6b3f26', motif: 'uni', tete: 'toque', dos: 'sac' } }, { nom: 'Minuit', vit: 0.92, look: { fur: '#33313f', motif: 'etoiles', dos: 'ailes_chauve' } },
  { nom: 'Bidule', vit: 0.84, look: { fur: '#3f9d8f', motif: 'patchwork', tete: 'helice', visage: 'lunettes' } }, { nom: 'Chouquette', vit: 0.78, look: { fur: '#f7a9c0', motif: 'uni', tete: 'lapin', visage: 'moustache' } }];
export class Bot extends Distant {
  constructor(level, i, b = BOTS[i]) {
    super(level.game, { nom: b.nom, look: b.look, couleur: '#fff4dc' }); this.level = level; this.g = level.graphe; this.e = 1; this.yeux = YEUX; /* taille du corps, hauteur des yeux */ this.i = i; this.id = 100 + i; this.vit = b.vit; this.p = V(); this.dir = V(0, 0, -1); this.m = null; this.suite_ = []; this.n = 0; this.etourdi = 0; this.fige = 0; this.reste = 0; this.sim = false; this.plante = [V(), V()]; this.de = [V(), V()]; this.pas = 0; this.regard = null;
  }
  naît(p, yaw = 0) { this.p.copy(p); this.n = this.g.proche(p); this.m = null; this.suite_.length = 0; this.dir.set(-Math.sin(yaw), 0, -Math.cos(yaw)); this.av.first = true; this.av.bodyYaw = yaw; this.etourdi = 0; this.sim = true; this.montre(true); this.vu = 1; this.pause(0.2 + al()); this.pose(0.016); }
  // reprend la main quand celui qui animait les singes s'en va
  reprend() { if (this.sim) return; this.sim = true; this.p.copy(this.av.head); this.p.y -= this.yeux; this.n = this.g.proche(this.p); this.m = null; this.suite_.length = 0; this.saute(this.g.P[this.n], this.n); this.montre(true); }
  // --- mouvements ---
  pause(t) { this.m = { s: 'pause', a: this.p.clone(), b: this.p.clone(), T: t, t: 0, k: this.n }; }
  saute(b, k, T = 0) { const a = this.p.clone(); T ||= duree(a, b); this.m = { s: 'saut', a, b: b.clone(), T, t: 0, k }; _a.subVectors(b, a).setY(0); if (_a.lengthSq() > 0.01) this.dir.copy(_a.normalize()); for (const i of [0, 1]) this.de[i].copy(this.plante[i]); this.sonPas(0.8); }
  suitLien(l) {
    if (!l) return this.pause(0.4); if (this.level.manege?.barre(this.p, this.g.P[l.k])) return this.pause(0.12 + al() * 0.1); /* un cheval du manège passe */ const B = this.g.P[l.k]; if (l.sorte === 'saut') return this.saute(B, l.k); if (l.sorte === 'cours') { this.saute(B, l.k); this.m.bas = true; return; }
    if (l.sorte === 'glisse') { const pts = [this.p.clone().setY(this.p.y - 0.12), ...l.plus.pts], d = pts[0].distanceTo(pts[1]); this.m = { s: 'glisse', pts, l: l.plus.l + d, T: l.t + d / 6, t: 0, k: l.k }; return; }
    // grimper : on se colle au tronc, on monte, puis on bondit sur la branche
    const { x, z, r, nx, nz } = l.plus, mur = nx !== undefined, a = mur ? Math.atan2(nx, nz) : Math.atan2(this.p.x - x, this.p.z - z), R = mur ? 0 : r + 0.3 * this.e, bas = V(x + Math.sin(a) * R, this.p.y + (mur ? 0.12 : 0.35), z + Math.cos(a) * R), haut = V(bas.x, Math.max(bas.y + 0.1, B.y - 0.15), bas.z); this.suite_ = [{ s: 'paroi', a: bas, b: haut, T: (haut.y - bas.y) / 2.7, t: 0, n: V(Math.sin(a), 0, Math.cos(a)) }, { s: 'saut', a: haut, b: B.clone(), T: Math.max(0.38, duree(haut, B)), t: 0, k: l.k, haut: 1 }]; this.saute(bas, this.n, 0.24);
  }
  // --- décisions ---
  pense() {
    const L = this.level, g = this.g; if (this.etourdi > 0) return this.pause(0.25); if (this.fige > 0) return this.pause(Math.min(0.5, this.fige)); if (L.decide?.(this)) return; if (this.level.estPris(this.id)) return this.chasse(); if (L.ph !== 1) return this.flane();
    const T = L.menaces(this); if (!T.length) return this.flane(); const D = L.danger?.(T) || g.temps(T.map((h) => [g.proche(_a.copy(h).setY(h.y - YEUX)), 0]), false, 1, 14); if (D[this.n] > (L.marge ?? 2.6) + this.level.alea * 1.2) return this.flane();
    // le point le plus sûr que l'on peut atteindre avant eux
    const E = g.temps([[this.n, 0]], false, 0, 4.2); let b = -1, bs = -1e9; const force = L.force; for (let i = 0; i < g.n; i++) { if (E[i] > 4.2 || i === this.n || !g.L[i].length) continue; const m = Math.min(D[i], 12) - E[i] * 1.15; if (m < 0.05) continue; const s = Math.min(D[i], 9) - 0.42 * E[i] + (g.K[i] === 1 ? 0.3 : 0) + al() * (2.1 - force) * 1.5; if (s > bs) { bs = s; b = i; } } if (b < 0) { let q = null, qd = D[this.n]; for (const l of g.L[this.n]) if (D[l.k] > qd) { qd = D[l.k]; q = l; } return q ? this.suitLien(q) : this.pause(0.3); } this.regard = null; this.suitLien(g.lien(this.n, g.etape(b)));
  }
  flane() { // rien ne presse : on se promène, on grimpe, on se repose
    const g = this.g, L = this.level; if (this.but_ === undefined || this.but_ === this.n || al() < 0.04) { if (this.but_ === this.n && L.arrive?.(this)) return; this.but_ = L.but?.(this) ?? (al() < 0.62 && g.perches.length ? g.perches[al() * g.perches.length | 0] : al() * g.n | 0); if (al() < 0.55) { this.regard = null; return this.pause(0.6 + al() * 2.4); } } g.temps([[this.n, 0]], false, 0, 22); const k = g.etape(this.but_); if (k < 0) { this.but_ = undefined; return this.pause(0.3); } this.suitLien(g.lien(this.n, k));
  }
  chasse() {
    const g = this.g, L = this.level, C = L.proies(this); if (!C.length) return this.flane(); const D = g.temps([[this.n, 0]], false, 0, 22); let b = null, bs = 1e9, bn = 0; for (const c of C) { _a.copy(c.head); _a.y -= YEUX; const n = g.proche(_a), s = D[n] + (c.id === this.proie ? -0.8 : 0) + (L.visee(c.id) - (c.id === this.proie ? 1 : 0)) * 0.9; if (s < bs) { bs = s; b = c; bn = n; } } if (!b) return this.flane(); this.proie = b.id; this.regard = b.head;
    // assez près : on bondit dessus
    _b.copy(b.head); _b.y -= YEUX; const d = Math.hypot(_b.x - this.p.x, _b.z - this.p.z), dy = _b.y - this.p.y; if (d < 3.1 && dy < 1.3 && dy > -3.5) { const T = borne(d / 6, 0.26, 0.6); _b.addScaledVector(b.v, T * 0.75 * L.force); _b.y = Math.max(_b.y, b.head.y - YEUX - 0.1); if (libre(this.game.world, this.p, _b, Math.max(T, duree(this.p, _b)), 0.12)) return this.saute(_b, -1, Math.max(T, duree(this.p, _b) * 0.95)); }
    const k = g.etape(bn); if (k < 0 && d < 4.2 && dy < 3.4 && this.game.world.lineClear(_c.copy(this.av.head), _d.copy(b.head))) return this.saute(_b, -1, Math.max(0.5 + Math.max(0, dy) * 0.16, duree(this.p, _b))); if (k < 0) { let q = null, qd = 1e9; for (const l of g.L[this.n]) { const e = g.P[l.k].distanceTo(b.head); if (e < qd) { qd = e; q = l; } } return this.suitLien(q); } this.suitLien(g.lien(this.n, k));
  }
  // --- à chaque image ---
  update(dt) { if (!this.sim) { if (this.suitReseau(dt)) this.suite(dt); return; } this.simule(dt); }
  simule(dt) {
    if (this.etourdi > 0) { this.etourdi -= dt; if (al() < dt * 7) this.game.fx.spawn(_a.copy(this.av.head).add(_b.set(al() - 0.5, 0.35, al() - 0.5).multiplyScalar(0.7)), _b.set(0, 0.2, 0), { sorte: 1, vie: 0.7, taille: 0.09, couleur: 0xffe27a }); } if (this.fige > 0) this.fige -= dt;
    if (!this.m) this.pense(); const m = this.m, k = m.s === 'pause' ? 1 : this.vit * (this.vigueur || this.level.force) * (this.level.estPris(this.id) ? 1.03 : 1); m.t += dt * k; const u = Math.min(1, m.t / Math.max(0.01, m.T)); m.u = u;
    if (m.s === 'saut') arc(m.a, m.b, m.bas ? 0 : m.T, u, this.p); else if (m.s === 'paroi') this.p.lerpVectors(m.a, m.b, u); else if (m.s === 'glisse') { let l = m.l * u, i = 1; while (i < m.pts.length - 1 && l > m.pts[i].distanceTo(m.pts[i - 1])) { l -= m.pts[i].distanceTo(m.pts[i - 1]); i++; } const q = Math.min(1, l / Math.max(0.01, m.pts[i].distanceTo(m.pts[i - 1]))); this.p.lerpVectors(m.pts[i - 1], m.pts[i], q); this.p.y += 0.12; _a.subVectors(m.pts[i], m.pts[i - 1]).setY(0); if (_a.lengthSq() > 1e-4) this.dir.lerp(_a.normalize(), Math.min(1, dt * 8)).normalize(); }
    this.pose(dt); if (u >= 1) { if (m.k >= 0 && m.k !== undefined) this.n = m.k; if (this.suite_.length) { this.m = this.suite_.shift(); if (this.m.s === 'saut') { _a.subVectors(this.m.b, this.m.a).setY(0); if (_a.lengthSq() > 0.01) this.dir.copy(_a.normalize()); } } else { if (m.k === -1) { const W = this.game.world, h = this.h_ ??= { point: V(), normal: V() }; _a.copy(this.p); _a.y += 0.4; const d = W.ray(_a, _b.set(0, -1, 0), 8, h); this.n = this.g.proche(this.p); this.m = null; if (d > 0.65 && d < 8) { _c.copy(h.point); this.saute(_c, -1); return; } this.saute(this.g.P[this.n], this.n); return; } this.m = null; } }
  }
  sonPas(v) { const S = SURFACES[this.g.S[this.n] | 0]; if (S && this.p.distanceToSquared(this.game.player.head) < 260) this.game.audio.play(S.son, { pos: this.p, vol: v * (0.35 + al() * 0.25), rate: 1.05 }); }
  pose(dt) { // tête, regard et mains à partir du mouvement en cours
    const av = this.av, e = this.e, m = this.m, u = m?.u || 0, t = this.game.time, yaw = Math.atan2(-this.dir.x, -this.dir.z); _c.set(-this.dir.z, 0, this.dir.x); // droite
    av.head.copy(this.p); av.head.y += this.yeux + (m?.s === 'pause' ? Math.sin(t * 2.1 + this.i) * 0.012 * e : 0); if (m?.s === 'glisse') av.head.y -= 0.12;
    let py = 0, ya = yaw; if (this.regard && m?.s !== 'paroi') { _a.copy(this.regard).sub(av.head); ya = Math.atan2(-_a.x, -_a.z); py = Math.atan2(_a.y, Math.hypot(_a.x, _a.z)); const k = Math.atan2(Math.sin(ya - yaw), Math.cos(ya - yaw)); ya = yaw + borne(k, -1.2, 1.2); } else if (m?.s === 'pause') { ya = yaw + Math.sin(t * 0.7 + this.i * 2) * 0.8; py = Math.sin(t * 0.43 + this.i) * 0.2; } else if (m?.s === 'paroi') { ya = Math.atan2(m.n.x, m.n.z); py = 0.7; } else if (m?.s === 'saut') py = borne((m.b.y - m.a.y) * 0.16, -0.5, 0.5);
    av.quat.slerp(_q.setFromEuler(_e.set(py, ya, 0)), Math.min(1, dt * 9));
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, H = av.hands[i]; let raide = 22; const ph = borne(u + (i ? 0.05 : -0.05), 0, 1);
      if (m?.s === 'paroi') { const c = ((m.t * 2.2) + i * 0.5) % 1, h = c < 0.35 ? c / 0.35 : 1 - (c - 0.35) / 0.65; _a.copy(av.head).addScaledVector(m.n, (-0.25 + (c < 0.35 ? 0.1 * Math.sin(c / 0.35 * Math.PI) : 0)) * e).addScaledVector(_b.set(m.n.z, 0, -m.n.x), s * 0.2 * e); _a.y += (-0.18 + h * 0.5) * e; _q.setFromEuler(_e.set(1.2, Math.atan2(m.n.x, m.n.z), 0)); }
      else if (m?.s === 'glisse') { _a.copy(av.head).addScaledVector(_c, s * 0.36 * e); _a.y += (0.34 + Math.sin(t * 11 + i) * 0.05) * e; _q.setFromEuler(_e.set(1.4, yaw, 0)); }
      else if (m?.s === 'saut') { const A = this.de[i]; _b.copy(m.b).addScaledVector(_c, s * 0.24 * e).addScaledVector(this.dir, 0.14 * e); _b.y += 0.05 * e; if (this.regard && this.level.estPris(this.id) && m.k === -1) { _b.copy(this.regard).addScaledVector(_c, s * 0.12); _b.y -= 0.15; } if (ph < 0.16) _a.copy(A); else if (ph > 0.8) _a.copy(_b); else { const q = (ph - 0.16) / 0.64; _m.copy(av.head).addScaledVector(_c, s * 0.36 * e).addScaledVector(this.dir, 0.3 * e); _m.y += 0.02; _a.copy(A).multiplyScalar((1 - q) ** 2).addScaledVector(_m, 2 * q * (1 - q)).addScaledVector(_b, q * q); } this.plante[i].copy(_b); raide = 34; _q.setFromEuler(_e.set(-0.85 + 1.1 * Math.sin(ph * Math.PI), yaw, 0)); }
      else { _a.copy(this.p).addScaledVector(_c, s * 0.23 * e).addScaledVector(this.dir, 0.2 * e); _a.y += 0.05 * e; this.plante[i].copy(_a); raide = 14; _q.setFromEuler(_e.set(-0.85, yaw, 0)); if (this.etourdi > 0) { _a.copy(av.head).addScaledVector(_c, s * 0.2 * e); _a.y += 0.1 * e; } else if (this.gestes) this.gestes(i, s, _a, _q, _c); }
      _d.copy(_a).sub(av.head); if (_d.length() > 0.76 * e) _a.copy(av.head).addScaledVector(_d.normalize(), 0.76 * e); if (H.p.distanceToSquared(_a) > 4) H.p.copy(_a); H.p.lerp(_a, 1 - Math.exp(-raide * dt)); _d.copy(H.p).sub(av.head); if (_d.length() > 0.8 * e) H.p.copy(av.head).addScaledVector(_d.normalize(), 0.8 * e); H.q.slerp(_q, 1 - Math.exp(-16 * dt)); H.curl += ((m?.s === 'saut' && ph > 0.2 && ph < 0.8 ? 0.35 : 0.08) - H.curl) * Math.min(1, dt * 12);
    }
    this.suite(dt);
  }
  etatNet() { return encode(this.av.head, this.av.quat, this.av.hands); }
}
void G0;
