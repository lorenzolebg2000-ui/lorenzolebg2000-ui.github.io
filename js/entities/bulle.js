// Bulle de dialogue : le texte apparaît lettre par lettre, avec une petite voix.
import * as THREE from 'three';
import { Dessin, police, rond, lignes, COUL, FORT, TEXTE } from '../core/ui3d.js';
const _p = new THREE.Vector3(), _q = new THREE.Vector3();
export class Bulle extends THREE.Group {
  constructor(game, { w = 1.7, h = 0.74, nom = '', voix = 1, couleur = COUL.or, queue = 0 } = {}) { super(); this.queue = queue; this.game = game; this.nom = nom; this.voix = voix; this.couleur = couleur; this.d = new Dessin({ w, h, px: 640 }); this.d.renderOrder = 12; this.add(this.d); this.d.visible = false; this.file = []; this.k = 0; this.scale.setScalar(0.001); }
  dit(t, { force = true, dur = null } = {}) { if (force) this.file.length = 0; this.file.push({ t, dur }); if (force || !this.cur) this.suivant(); }
  suivant() { const m = this.cur = this.file.shift(); if (!m) return; this.n = 0; this.tt = 0; this.reste = m.dur ?? 1.6 + m.t.length * 0.055; this.d.visible = true; this.peint(); }
  get parle() { return !!this.cur && this.n < this.cur.t.length; }
  peint() {
    const t = this.cur.t; this.d.refait((c, W, H) => { const b = H * 0.13; c.fillStyle = COUL.creme; rond(c, 6, 6, W - 12, H - b - 12, H * 0.2); c.fill(); const q = W * (0.5 + this.queue * 0.34); c.beginPath(); c.moveTo(q - W * 0.06, H - b - 9); c.lineTo(q + this.queue * W * 0.09, H - 6); c.lineTo(q + W * 0.06, H - b - 9); c.fill();
      let px = 54, L; do { c.font = police(FORT, px); L = lignes(c, t, W - 74); px -= 2; } while (L.length * px * 1.22 > H - b - (this.nom ? 84 : 40) && px > 20); let r = this.n; c.fillStyle = COUL.nuit; c.textAlign = 'left'; const y0 = (H - b) / 2 + (this.nom ? 18 : 0); L.forEach((l, i) => { const w = c.measureText(l).width; c.fillText(l.slice(0, Math.max(0, r)), (W - w) / 2, y0 + (i - (L.length - 1) / 2) * px * 1.22); r -= l.length + 1; });
      if (this.nom) { c.font = police(TEXTE, 25); const w = c.measureText(this.nom).width + 34; c.fillStyle = this.couleur; rond(c, 40, 0, w, 40, 18); c.fill(); c.fillStyle = COUL.nuit; c.fillText(this.nom, 57, 21); } c.textAlign = 'center'; });
  }
  update(dt) {
    const s = this.cur ? 1 : 0.001; this.scale.setScalar(this.scale.x + (s - this.scale.x) * Math.min(1, dt * 12)); if (this.scale.x < 0.02) this.d.visible = false; if (!this.d.visible) return;
    this.getWorldPosition(_p); _q.copy(this.game.player.head).sub(_p); this.rotation.y = Math.atan2(_q.x, _q.z) - (this.parent?.getWorldRotY?.() || 0);
    if (this.cur) { if (this.n < this.cur.t.length) { this.tt += dt * 34; const n = Math.min(this.cur.t.length, Math.floor(this.tt)); if (n !== this.n) { const ch = this.cur.t[n - 1]; if (n % 3 === 0 && /[a-zà-ÿ]/i.test(ch || '')) this.game.audio.play('voix', { pos: _p, rate: this.voix, vary: 0.16, vol: 0.55 }); this.n = n; this.peint(); } } else { this.reste -= dt; if (this.reste <= 0) { this.cur = null; this.suivant(); } } }
  }
}
