// Coussins (et autres objets) que l'on attrape et que l'on lance. Un bon tir étourdit les monstres.
import * as THREE from 'three';
import { SURFACES, newHit } from '../core/world.js';
import { objet } from '../core/cosmetiques.js';
const _d = new THREE.Vector3(), _p = new THREE.Vector3(), _h = newHit(), _c = new THREE.Vector3(), _q = new THREE.Quaternion(), _n = new THREE.Vector3(), _u = new THREE.Vector3(), AXES = ['x', 'y', 'z'], _m = new THREE.Matrix4(), _zero = new THREE.Matrix4().makeScale(0, 0, 0);
export class Lancables {
  constructor(level) { this.level = level; this.game = level.game; this.items = []; this.cibles = []; this.serre = [false, false]; const F = this.game.fx, O = this.ombres = new THREE.InstancedMesh(F.ombreG, F.ombreM, 32); O.count = 0; O.frustumCulled = false; O.renderOrder = 1; level.root.add(O); }
  // cible : { position (Vector3), rayon, haut, touche(objet, vitesse) }
  cible(c) { this.cibles.push(c); return c; }
  ajoute(p, nom = 'coussin', { r = 0.15, ech = 1, yaw = Math.random() * 6.28, fait = null } = {}) {
    const o = fait || objet(nom, {}); o.position.copy(p); o.rotation.y = yaw; o.scale.setScalar(ech); o.r = r; o.v = new THREE.Vector3(); o.tour = new THREE.Vector3(); o.etat = 'pose'; o.origine = p.clone(); o.n = this.items.length; o.t = 0; o.probe = (c) => o.mesh.material.uniforms.uProbe.value.set(c.r, c.g, c.b);
    o.pris = (i) => { o.etat = 'tenu'; o.main = i; this.game.net.evt('prend', { o: o.n, m: i }); }; o.lache = (v) => { o.etat = 'vol'; o.t = 0; o.dernier = null; o.moi = true; o.v.copy(v).clampLength(0, 13); if (o.v.length() > 2.5) this.game.audio.play('lance', { pos: o.position }); o.tour.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(o.v.length() * 1.6); this.game.net.evt('lance', { o: o.n, p: o.position.toArray().map(r2), v: o.v.toArray().map(r2) }); };
    const M = o.mesh; M.updateMatrix(); if (!M.geometry.boundingBox) M.geometry.computeBoundingBox(); const b = M.geometry.boundingBox.clone().applyMatrix4(M.matrix); o.demi = b.getSize(new THREE.Vector3()).multiplyScalar(ech / 2); o.milieu = b.getCenter(new THREE.Vector3()).multiplyScalar(ech);
    this.level.root.add(o); this.level.suit(o); this.items.push(o); const e = this.plat(p, r); if (e) { o.position.copy(e.p); this.couche(o, e.n, 1); } else o.etat = 'vol'; return o;
  }
  ombre(o, m) { const O = this.ombres; if (o.n >= 32) return; o.sombre = !!m; O.count = Math.max(O.count, o.n + 1); O.setMatrixAt(o.n, m || _zero); O.instanceMatrix.needsUpdate = true; }
  // au départ : cherche sous p, puis tout autour, un endroit plat et dégagé où l'objet peut vraiment tenir
  plat(p, r) {
    const W = this.game.world; let secours = null; for (let j = 0; j < 98; j++) { /* second tour : p est enfermé dans un tronc ou un rocher, on n'exige plus de le voir */
      const k = j % 49, vu = j < 49; const c = k < 1 ? 0 : k < 7 ? 0.3 : k < 17 ? 0.65 : k < 31 ? 1.05 : 1.6; _c.set(p.x + Math.sin(k * 2.4) * c, p.y + 0.12, p.z + Math.cos(k * 2.4) * c); if (vu ? k && !W.lineClear(_u.copy(p).setY(p.y + 0.12), _c) : !k || W.closest(_c, r * 1.5, _h) !== Infinity) continue; if (!W.sweep(_c, _d.set(0, -9, 0), r, _h)) continue; const e = { p: _h.end.clone(), n: _h.normal.clone() }; secours ??= e; if (e.n.y < 0.94) continue; let ok = true;
      for (let i = 0; i < 6 && ok; i++) { const x = Math.sin(i * 1.05) * 0.15, z = Math.cos(i * 1.05) * 0.15, y = e.p.y - r / e.n.y - (e.n.x * x + e.n.z * z) / e.n.y; ok = W.ray(_u.set(e.p.x + x, y + 0.3, e.p.z + z), _d.set(0, -1, 0), 0.5, _h) < 0.5 && Math.abs(_h.point.y - y) < 0.025; } if (ok && W.ray(_u.copy(e.p), _d.set(0, 1, 0), 0.55, _h) >= 0.55) return e;
    } return secours;
  }
  // au repos, l'objet s'allonge sur sa face la plus stable et touche vraiment le sol (la boule invisible qui le fait rouler est plus grosse que lui)
  couche(o, normale, tout = 0) {
    const n = _n.copy(normale), m = Math.min(o.demi.x, o.demi.y, o.demi.z); let A = 'y', k = -1; for (const a of AXES) if (o.demi[a] < m * 1.12) { const d = Math.abs(_u.set(0, 0, 0).setComponent(AXES.indexOf(a), 1).applyQuaternion(o.quaternion).dot(n)); if (d > k) { k = d; A = a; } }
    _u.set(0, 0, 0).setComponent(AXES.indexOf(A), 1).applyQuaternion(o.quaternion); if (_u.dot(n) < 0) _u.negate(); const q1 = new THREE.Quaternion().setFromUnitVectors(_u, n).multiply(o.quaternion), p1 = o.position.clone().addScaledVector(n, o.demi[A] - o.r).sub(_c.copy(o.milieu).applyQuaternion(q1));
    // une ombre douce, à la forme de l'objet, pour qu'on voie bien qu'il est posé
    const [B, C] = AXES.filter((a) => a !== A), x = new THREE.Vector3().setComponent(AXES.indexOf(B), 1).applyQuaternion(q1), z = new THREE.Vector3().crossVectors(x, n); _m.makeBasis(x.multiplyScalar(o.demi[B] * 1.75 + 0.02), n, z.multiplyScalar(o.demi[C] * 1.75 + 0.02)).setPosition(_u.copy(o.position).addScaledVector(n, 0.012 - o.r)); this.ombre(o, _m);
    if (tout) { o.quaternion.copy(q1); o.position.copy(p1); o.lit = null; } else o.lit = { q0: o.quaternion.clone(), p0: o.position.clone(), q1, p1, t: 0 };
  }
  distant(k, d, j) { const o = this.items[d.o]; if (!o) return; if (k === 'prend') { const i = this.game.tenus.indexOf(o); if (i >= 0) this.game.tenus[i] = null; o.etat = 'ailleurs'; o.par = j?.singe || null; o.m = d.m ? 1 : 0; o.visible = !!o.par; } else { o.visible = true; o.etat = 'vol'; o.t = 0; o.dernier = null; o.moi = false; o.position.fromArray(d.p); o.v.fromArray(d.v); } }
  proche(o, d, max = 3.4) { if (this.interdit) return null; let b = null, bd = 0.94; for (const it of this.items) { if (it.etat !== 'pose' && it.etat !== 'vol') continue; _d.copy(it.position).sub(o); const l = _d.length(); if (l > max) continue; const k = _d.dot(d) / l + 0.05 / Math.max(0.5, l); if (k > bd) { bd = k; b = it; } } return b; }
  clic(i, o, d) { if (this.interdit) return false; if (this.game.tenus[i]) { this.game.lanceObjet(i); return true; } const it = this.proche(o, d); if (it) { this.game.prend(it, i); return true; } return false; }
  update(dt) {
    const P = this.game.player, W = this.game.world;
    if (!P.flat && !this.interdit) for (const h of P.hands) { const g = h.grip > 0.6; if (g && !this.serre[h.i] && !this.game.tenus[h.i] && !h.grab) { let b = null, bd = 0.27; for (const it of this.items) { if (it.etat === 'tenu' || it.etat === 'ailleurs') continue; const d = it.position.distanceTo(h.last); if (d < bd) { bd = d; b = it; } } if (b) this.game.prend(b, h.i); } this.serre[h.i] = g; }
    for (const o of this.items) {
      if (o.sombre && o.etat !== 'pose') this.ombre(o, null);
      if (o.etat === 'ailleurs' && o.visible) { if (o.par.parti) { o.etat = 'vol'; o.v.set(0, 0, 0); o.t = 0; } else { const H = o.par.av.hands[o.m]; o.position.set(0, -0.02, -(o.loin || 0.06)).applyQuaternion(H.q).add(H.p); o.quaternion.copy(H.q); } } // tenu par un ami
      if (o.etat === 'pose' && o.lit) { const l = o.lit; l.t = Math.min(1, l.t + dt * 6); const k = l.t * l.t * (3 - 2 * l.t); o.position.lerpVectors(l.p0, l.p1, k); o.quaternion.slerpQuaternions(l.q0, l.q1, k); if (l.t === 1) o.lit = null; }
      if (o.etat !== 'vol') continue; o.t += dt; o.lit = null; const w = W.waterAt(o.position); o.v.y -= (w > 0 ? -3 : 9.8) * dt; if (w > 0) o.v.multiplyScalar(Math.exp(-2.5 * dt)); else o.v.multiplyScalar(Math.exp(-0.12 * dt)); _d.copy(o.v).multiplyScalar(dt); let sol = false;
      for (let k = 0; k < 3 && _d.lengthSq() > 1e-9; k++) { if (!W.sweep(o.position, _d, o.r, _h)) { o.position.copy(_h.end); break; } const vn = o.v.dot(_h.normal); _p.copy(o.position).add(_d).sub(_h.end); o.position.copy(_h.end); if (vn < 0) { const e = SURFACES[_h.surf].bounce > 0.5 ? 0.75 : o.saute || 0.32; if (vn < -1.2) { this.game.audio.play(o.son || 'tissu', { pos: o.position, vol: Math.min(1, -vn * 0.13) }); this.level.bruit?.(o.position, -vn * 0.8, SURFACES[_h.surf], true); } o.v.addScaledVector(_h.normal, -vn * (1 + e)); o.v.multiplyScalar(0.72); o.tour.multiplyScalar(0.6); } if (_h.normal.y > 0.6) { sol = true; _n.copy(_h.normal); } _p.addScaledVector(_h.normal, -_p.dot(_h.normal)); _d.copy(_p); }
      const a = o.tour.length() * dt; if (a > 1e-5) o.quaternion.premultiply(_q.setFromAxisAngle(_c.copy(o.tour).normalize(), a)); if (sol && w <= 0 && o.v.length() < 0.45) { /* jamais posé au fond de l'eau : il remonte */ o.etat = 'pose'; o.v.set(0, 0, 0); this.couche(o, _n); }
      if (o.position.y < W.killY) { o.position.copy(o.origine).y += 0.3; o.v.set(0, 0, 0); o.t = 0; }
      const vit = o.v.length(); if (vit > 2.2) for (const c of this.cibles) { if (o.dernier === c && o.t < 0.6) continue; _c.copy(c.position); _c.y = THREE.MathUtils.clamp(o.position.y, c.position.y, c.position.y + (c.haut || 0)); if (_c.distanceTo(o.position) < c.rayon + o.r) { o.dernier = c; if (c.touche(o, vit) !== false) { _d.copy(o.position).sub(_c).setY(0.4).normalize(); o.v.copy(_d).multiplyScalar(2.2); this.game.fx.gerbe(o.position, 9, { sorte: 1, vit: 1.4, haut: 1.4, taille: 0.07, couleur: 0xfff0b0 }); this.game.audio.play(o.son || 'tissu', { pos: o.position, vol: 1 }); } } }
    }
  }
}
const r2 = (x) => Math.round(x * 100) / 100;
