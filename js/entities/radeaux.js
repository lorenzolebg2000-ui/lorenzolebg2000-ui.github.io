// De gros coussins qui flottent sur la lave : on peut s'y poser un instant, puis ils s'enfoncent.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { dyn } from '../core/materials.js';
import { texture } from '../core/level.js';
import { newHit } from '../core/world.js';
const D = 1.35, H = 0.36, TIENT = 1.7, COULEURS = [0xff8f7d, 0x7cc0ff, 0xffd05c, 0x93dd8a, 0xc79bff, 0xff9fc4, 0x8fe3dc], _v = new THREE.Vector3(), _w = new THREE.Vector3(), _h = newHit();
function coussin() { // carré, dodu au milieu, aux coins pointus
  let g = new THREE.BoxGeometry(D, H, D, 14, 4, 14); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g, 1e-4); const P = g.attributes.position, U = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) / D * 2, y = P.getY(i) / H * 2, z = P.getZ(i) / D * 2, k = 0.16 + 0.84 * Math.sqrt(Math.max(0, (1 - x ** 6) * (1 - z ** 6))); P.setXYZ(i, x * D / 2 * (1 - 0.07 * (1 - z * z)), y * k * H / 2, z * D / 2 * (1 - 0.07 * (1 - x * x))); U[i * 2] = x * 0.55; U[i * 2 + 1] = z * 0.55 + y * 0.12; }
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.computeVertexNormals(); return g;
}
export class Radeaux {
  constructor(level) { this.level = level; this.game = level.game; }
  async prepare() {
    const L = this.level, map = await texture('textures/laine_rose.jpg'), g = coussin(), dur = new THREE.BoxGeometry(D * 0.96, H * 0.9, D * 0.96); this.R = Object.keys(L.mark).filter((k) => k.startsWith('radeau')).map((k, i) => {
      const m = L.mark[k], d = this.game.world.ray(_v.copy(m.p).setY(0.7), _w.set(0, -1, 0), 1, _h), bas = d < 1 ? 0.7 - d : m.p.y, mat = dyn({ map, color: COULEURS[i % COULEURS.length], rim: 0.3 }), o = new THREE.Mesh(g, mat); o.position.copy(m.p).y = bas + H / 2; o.rotation.y = m.yaw; L.root.add(o); L.jetables.push(mat); L.suit({ position: o.position, probe: (c) => mat.uniforms.uProbe.value.set(c.r, c.g, c.b) });
      return { o, i, yaw: m.yaw, x: m.p.x, z: m.p.z, sol: bas + H / 2, t: 0, coule: 0, mur: this.game.world.addMover(dur, o, 'tissu') }; }); L.jetables.push(dur); return this;
  }
  // lave : l'état de la lave ; J : les joueurs et les singes
  avance(dt, lave, J) {
    const g = this.game, t = g.time; for (const r of this.R) {
      const o = r.o, ici = lave.sous(r.x, r.z), brule = lave.on && lave.y > 4.75 + r.i * 0.05; if (brule !== !!r.brule) { r.brule = brule; r.mur.active = o.visible = !brule; if (brule) { g.fx.gerbe(o.position, 14, { sorte: 4, vit: 2, haut: 3, taille: 0.05, gravite: 6, couleur: 0xffa030 }); g.audio.play('meche', { pos: o.position, vol: 0.7 }); } } if (brule) { o.position.y = lave.y; continue; }
      let q = false; const haut = o.position.y + H / 2; for (const p of J) { const y = p.head.y - 0.59; if (Math.abs(p.head.x - r.x) < D * 0.6 && Math.abs(p.head.z - r.z) < D * 0.6 && y > haut - 0.3 && y < haut + 0.3) { q = true; break; } }
      let but = r.sol, v = 2.6; if (ici) { but = Math.max(r.sol, lave.y + 0.09); if (r.coule > 0) { r.coule -= dt; but = Math.max(r.sol, lave.y - 0.9); v = 1.5; } else if (lave.y > 0.3) { r.t = q ? r.t + dt : Math.max(0, r.t - dt * 0.7); if (r.t > TIENT) { r.t = 0; r.coule = 3.4; g.audio.play('bulle_lave', { pos: o.position, ref: 4 }); g.fx.gerbe(_v.set(r.x, lave.y + 0.1, r.z), 12, { sorte: 0, vit: 1.2, haut: 1.6, taille: 0.09, couleur: [0xff7a20, 0x552018], gravite: 1 }); } } else r.t = 0; } else r.t = r.coule = 0;
      const e = but - o.position.y; o.position.y += Math.sign(e) * Math.min(Math.abs(e), dt * v); const k = ici && lave.y > 0.2 ? 0.035 : 0, s = r.t > 0.7 ? 0.05 * (r.t - 0.7) : 0; o.rotation.set(Math.sin(t * 1.2 + r.i) * k + Math.sin(t * 31) * s, r.yaw, Math.cos(t * 1.05 + r.i * 2) * k + Math.cos(t * 27) * s); if (s && Math.random() < dt * 14) g.fx.spawn(_v.set(r.x + (Math.random() - 0.5) * D, lave.y + 0.05, r.z + (Math.random() - 0.5) * D), _w.set(0, 0.8, 0), { sorte: 0, vie: 0.8, taille: 0.09, couleur: 0x4a3a38 });
    }
  }
}
