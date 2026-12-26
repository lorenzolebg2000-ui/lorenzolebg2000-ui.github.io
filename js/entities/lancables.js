// Coussins (et autres objets) que l'on attrape et que l'on lance. Un bon tir étourdit les monstres.
import * as THREE from 'three';
import { SURFACES, newHit } from '../core/world.js';
import { objet } from '../core/cosmetiques.js';
const _d = new THREE.Vector3(), _p = new THREE.Vector3(), _h = newHit(), _c = new THREE.Vector3(), _q = new THREE.Quaternion();
export class Lancables {
  constructor(level) { this.level = level; this.game = level.game; this.items = []; this.cibles = []; this.serre = [false, false]; }
  // cible : { position (Vector3), rayon, haut, touche(objet, vitesse) }
  cible(c) { this.cibles.push(c); return c; }
  ajoute(p, nom = 'coussin', { r = 0.15, ech = 1, yaw = Math.random() * 6.28, fait = null } = {}) {
    const o = fait || objet(nom, {}); o.position.copy(p); o.rotation.y = yaw; o.scale.setScalar(ech); o.r = r; o.v = new THREE.Vector3(); o.tour = new THREE.Vector3(); o.etat = 'pose'; o.origine = p.clone(); o.n = this.items.length; o.t = 0; o.probe = (c) => o.mesh.material.uniforms.uProbe.value.set(c.r, c.g, c.b);
    o.pris = (i) => { o.etat = 'tenu'; o.main = i; this.game.net.evt('prend', { o: o.n, m: i }); }; o.lache = (v) => { o.etat = 'vol'; o.t = 0; o.dernier = null; o.moi = true; o.v.copy(v).clampLength(0, 13); if (o.v.length() > 2.5) this.game.audio.play('lance', { pos: o.position }); o.tour.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(o.v.length() * 1.6); this.game.net.evt('lance', { o: o.n, p: o.position.toArray().map(r2), v: o.v.toArray().map(r2) }); };
    this.level.root.add(o); this.level.suit(o); this.items.push(o); return o;
  }
  distant(k, d, j) { const o = this.items[d.o]; if (!o) return; if (k === 'prend') { const i = this.game.tenus.indexOf(o); if (i >= 0) this.game.tenus[i] = null; o.etat = 'ailleurs'; o.par = j?.singe || null; o.m = d.m ? 1 : 0; o.visible = !!o.par; } else { o.visible = true; o.etat = 'vol'; o.t = 0; o.dernier = null; o.moi = false; o.position.fromArray(d.p); o.v.fromArray(d.v); } }
  proche(o, d, max = 3.4) { if (this.interdit) return null; let b = null, bd = 0.94; for (const it of this.items) { if (it.etat !== 'pose' && it.etat !== 'vol') continue; _d.copy(it.position).sub(o); const l = _d.length(); if (l > max) continue; const k = _d.dot(d) / l + 0.05 / Math.max(0.5, l); if (k > bd) { bd = k; b = it; } } return b; }
  clic(i, o, d) { if (this.interdit) return false; if (this.game.tenus[i]) { this.game.lanceObjet(i); return true; } const it = this.proche(o, d); if (it) { this.game.prend(it, i); return true; } return false; }
  update(dt) {
    const P = this.game.player, W = this.game.world;
    if (!P.flat && !this.interdit) for (const h of P.hands) { const g = h.grip > 0.6; if (g && !this.serre[h.i] && !this.game.tenus[h.i] && !h.grab) { let b = null, bd = 0.27; for (const it of this.items) { if (it.etat === 'tenu' || it.etat === 'ailleurs') continue; const d = it.position.distanceTo(h.last); if (d < bd) { bd = d; b = it; } } if (b) this.game.prend(b, h.i); } this.serre[h.i] = g; }
    for (const o of this.items) {
      if (o.etat === 'ailleurs' && o.visible) { if (o.par.parti) { o.etat = 'vol'; o.v.set(0, 0, 0); o.t = 0; } else { const H = o.par.av.hands[o.m]; o.position.set(0, -0.02, -0.06).applyQuaternion(H.q).add(H.p); o.quaternion.copy(H.q); } } // tenu par un ami
      if (o.etat !== 'vol') continue; o.t += dt; const w = W.waterAt(o.position); o.v.y -= (w > 0 ? -3 : 9.8) * dt; if (w > 0) o.v.multiplyScalar(Math.exp(-2.5 * dt)); else o.v.multiplyScalar(Math.exp(-0.12 * dt)); _d.copy(o.v).multiplyScalar(dt); let sol = false;
      for (let k = 0; k < 3 && _d.lengthSq() > 1e-9; k++) { if (!W.sweep(o.position, _d, o.r, _h)) { o.position.copy(_h.end); break; } const vn = o.v.dot(_h.normal); _p.copy(o.position).add(_d).sub(_h.end); o.position.copy(_h.end); if (vn < 0) { const e = SURFACES[_h.surf].bounce > 0.5 ? 0.75 : 0.32; if (vn < -1.2) { this.game.audio.play(o.son || 'tissu', { pos: o.position, vol: Math.min(1, -vn * 0.13) }); this.level.bruit?.(o.position, -vn * 0.8, SURFACES[_h.surf], true); } o.v.addScaledVector(_h.normal, -vn * (1 + e)); o.v.multiplyScalar(0.72); o.tour.multiplyScalar(0.6); } if (_h.normal.y > 0.6) sol = true; _p.addScaledVector(_h.normal, -_p.dot(_h.normal)); _d.copy(_p); }
      const a = o.tour.length() * dt; if (a > 1e-5) o.quaternion.premultiply(_q.setFromAxisAngle(_c.copy(o.tour).normalize(), a)); if (sol && o.v.length() < 0.45) { o.etat = 'pose'; o.v.set(0, 0, 0); }
      if (o.position.y < W.killY) { o.position.copy(o.origine); o.v.set(0, 0, 0); o.etat = 'pose'; }
      const vit = o.v.length(); if (vit > 2.2) for (const c of this.cibles) { if (o.dernier === c && o.t < 0.6) continue; _c.copy(c.position); _c.y = THREE.MathUtils.clamp(o.position.y, c.position.y, c.position.y + (c.haut || 0)); if (_c.distanceTo(o.position) < c.rayon + o.r) { o.dernier = c; if (c.touche(o, vit) !== false) { _d.copy(o.position).sub(_c).setY(0.4).normalize(); o.v.copy(_d).multiplyScalar(2.2); this.game.fx.gerbe(o.position, 9, { sorte: 1, vit: 1.4, haut: 1.4, taille: 0.07, couleur: 0xfff0b0 }); this.game.audio.play(o.son || 'tissu', { pos: o.position, vol: 1 }); } } }
    }
  }
}
const r2 = (x) => Math.round(x * 100) / 100;
