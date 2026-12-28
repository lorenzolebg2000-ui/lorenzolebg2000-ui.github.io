// La mer autour du bateau pirate : l'eau, ses remous, et le grand plouf de ceux qui passent par-dessus bord.
import * as THREE from 'three';
import { eau } from './eau.js';
const _v = new THREE.Vector3();
export class Mer {
  constructor(level, { y = -1.4, w = 420, d = 420 } = {}, style = {}) { this.level = level; this.y = y; this.t = 0; const o = this.o = eau({ w, d, clair: 0x59d8dc, fond: 0x0e6c96, ciel: 0xffffff, ciel2: 0xbfe9ff, opac: 0.96, force: 0.9, ...style }); o.position.y = y; o.frustumCulled = false; level.root.add(o); level.jetables.push(o.material); level.game.world.killY = y - 0.3; }
  update(dt) { if ((this.t -= dt) < 0) { this.t = 0.5 + Math.random(); this.o.ride(_v.set((Math.random() - 0.5) * 30, 0, (Math.random() - 0.5) * 22), 0.5); } }
  plouf(p) { const g = this.level.game; _v.copy(p).y = this.y + 0.05; g.audio.play('plouf', { vol: 0.9 }); g.fx.gerbe(_v, 26, { sorte: 0, vit: 1.6, haut: 4, gravite: 7, couleur: [0xffffff, 0xd8f6ff], taille: 0.08, vie: 0.9 }); this.o.ride(_v, 2); g.hud.dit('Plouf ! Un homme à la mer !', { dur: 1.4 }); }
}
