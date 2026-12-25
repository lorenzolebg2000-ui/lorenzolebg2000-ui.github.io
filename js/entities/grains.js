// Petits tas de sable doré à ramasser dans les rêves.
import * as THREE from 'three';
import { objets } from '../core/cosmetiques.js';
import { dyn } from '../core/materials.js';
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export class Grains {
  constructor(level, valeur = 6, ech = 1.5) { this.level = level; this.v = valeur; this.L = Object.keys(level.mark).filter((k) => k.startsWith('grain')).map((k) => ({ p: level.mark[k].p.clone(), on: true })); this.ech = ech; }
  async prepare() { const g = (await objets()).grain, m = dyn({ vertexColors: true, emissive: 0x3a2400, rim: 0.7, gloss: 0.5 }); m.uniforms.uProbe.value.setScalar(1.1); this.mesh = new THREE.InstancedMesh(g.geometry, m, this.L.length); this.mesh.frustumCulled = false; this.base = new THREE.Matrix4().compose(g.position.clone().set(0, 0, 0), g.quaternion, g.scale); this.level.root.add(this.mesh); this.level.jetables.push(m); return this; }
  get reste() { return this.L.filter((g) => g.on).length; }
  update(dt) {
    const g = this.level.game, P = g.player, t = g.time; this.L.forEach((o, i) => { const s = o.on ? this.ech : 0; if (o.on) { const y = 0.1 + Math.sin(t * 2.2 + i) * 0.05; _p.copy(o.p); _p.y += y; if (P.head.distanceTo(_p) < 0.62 || P.hands.some((h) => h.last.distanceTo(_p) < 0.34)) { o.on = false; g.trouve(this.v, _p); } else if (Math.random() < dt * 0.5) g.fx.spawn(_p, _s.set((Math.random() - 0.5) * 0.3, 0.35, (Math.random() - 0.5) * 0.3), { sorte: 1, vie: 0.9, taille: 0.035, couleur: 0xffe08a }); }
      _m.compose(_p, _q.setFromAxisAngle(UP, t * 1.4 + i), _s.setScalar(Math.max(s, 0.0001))).multiply(this.base); this.mesh.setMatrixAt(i, _m); }); this.mesh.instanceMatrix.needsUpdate = true;
  }
}
