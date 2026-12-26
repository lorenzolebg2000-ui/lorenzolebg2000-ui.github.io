// La porte de sortie d'un rêve : fermée par une planche, puis ouverte sur un tourbillon de lumière.
import * as THREE from 'three';
import { dyn } from '../core/materials.js';
import { Dessin, police, lignes, COUL, TITRE, FORT } from '../core/ui3d.js';
import { tourbillon } from './portes.js';
const _v = new THREE.Vector3();
export class Sortie {
  constructor(level, nom, { w = 1.75, h = 2.5, a = 0xff9f3a, b = 0xfff3c0, texte = 'Fermé', couleur = 0x8a6bd0, passe, haut = 1.3, glisse = false, cadre = 0 }) {
    this.level = level; this.game = level.game; this.passe = passe; const m = this.m = level.at(nom); this.w = w; const g = this.g = new THREE.Group(); g.position.copy(m.p); g.quaternion.copy(m.q); level.root.add(g); this.inv = new THREE.Matrix4().compose(m.p, m.q, new THREE.Vector3(1, 1, 1)).invert();
    this.portail = tourbillon(a, b, w, h); this.portail.material.side = THREE.DoubleSide; this.portail.position.y = haut; this.portail.visible = false; g.add(this.portail);
    const piv = this.piv = new THREE.Group(); piv.position.set(-w / 2, 0, 0); g.add(piv); const bois = this.bois = dyn({ color: couleur, rim: 0.15 }), f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1).translate(w / 2, haut, 0), bois); piv.add(f); for (const [y, e] of [[0.32, 0.5], [-0.3, 0.62]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, h * e * 0.78, 0.14).translate(w / 2, haut + y * h * 0.72, 0), bois); piv.add(p); } const b0 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8).translate(w - 0.16, haut - 0.1, 0.1), dyn({ color: 0xffc44d, gloss: 0.8 })); piv.add(b0); this.bouton = b0;
    this.pan = new Dessin({ w: w * 0.7, h: 0.62, px: 420 }); this.pan.position.set(w / 2, haut + 0.55, 0.085); piv.add(this.pan); this.texte(texte); this.ouverte = false; this.k = 0; level.suit({ position: m.p, probe: (c) => { bois.uniforms.uProbe.value.set(c.r, c.g, c.b); b0.material.uniforms.uProbe.value.set(c.r, c.g, c.b); } });
    if (glisse) { piv.visible = false; this.portail.position.z = -0.34; this.pans = [-1, 1].map((c) => { const q = new THREE.Group(); const F = new THREE.Mesh(new THREE.BoxGeometry(w / 2 - 0.01, h, 0.07).translate(0, haut, 0), bois); q.add(F); for (const y of [-0.28, 0.28]) q.add(new THREE.Mesh(new THREE.BoxGeometry(w * 0.33, h * 0.42, 0.1).translate(0, haut + y * h * 0.86, 0), bois)); q.position.set(c * w / 4, 0, -0.13); g.add(q); return q; }); }
    if (cadre) { const c = dyn({ color: cadre, rim: 0.2, gloss: 0.3 }), B = (x, y, l, k, e = 0.24) => { const q = new THREE.Mesh(new THREE.BoxGeometry(l, k, e), c); q.position.set(x, y, 0.02); g.add(q); }, H = haut + h / 2; for (const s of [-1, 1]) B(s * (w / 2 + 0.1), H / 2, 0.2, H); B(0, H + 0.1, w + 0.56, 0.2, 0.3); B(0, (haut - h / 2) / 2, w, haut - h / 2); level.suit({ position: m.p, probe: (k) => c.uniforms.uProbe.value.set(k.r, k.g, k.b) }); level.jetables.push(c); } // l'encadrement, contre le mur
    this.mur = this.game.world.addMover(new THREE.BoxGeometry(w, h, 0.12).translate(0, haut, 0), g, 'bois');
  }
  texte(t) { this.pan.refait((c, W, H) => { c.fillStyle = COUL.creme; c.beginPath(); c.roundRect?.(4, 4, W - 8, H - 8, 34); c.fill(); c.fillStyle = COUL.nuit; let s = 92, L; do { c.font = police(TITRE, s); L = lignes(c, t, W * 0.88); s -= 4; } while (L.length * s * 1.1 > H * 0.86 || L.some((l) => c.measureText(l).width > W * 0.88)); L.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (L.length - 1) / 2) * s * 1.14 + 4)); }); }
  ouvre(son = true) { if (this.ouverte) return; this.ouverte = true; this.mur.active = false; this.portail.visible = true; if (son) this.game.audio.play('porte_ouvre', { pos: this.m.p, ref: 6, vol: 1 }); }
  update(dt) {
    if (!this.ouverte) return; this.k = Math.min(1, this.k + dt * 0.8); const e = 1 - (1 - this.k) ** 3; this.piv.rotation.y = e * 1.95; this.pans?.forEach((q, i) => { q.position.x = (i ? 1 : -1) * this.w * (0.25 + e * 0.48); }); const g = this.game; if (Math.random() < dt * 9) { _v.set((Math.random() - 0.5) * this.w, Math.random() * 2.4, 0.1).applyMatrix4(this.g.matrixWorld); g.fx.spawn(_v, new THREE.Vector3(0, 0.5, 0), { sorte: 1, vie: 1.4, taille: 0.07, couleur: 0xfff0b0 }); }
    if (g.etat !== 'jeu' || g.occupe || this.k < 0.35) return; _v.copy(g.player.head).applyMatrix4(this.inv); if (Math.abs(_v.x) < this.w * 0.52 && Math.abs(_v.z) < 0.36 && _v.y > -0.2 && _v.y < 2.9) this.passe?.();
  }
}
void FORT;
