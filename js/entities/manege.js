// Le manège de la fête foraine : il tourne tout seul, la nuit. La couronne et les barres d'un bloc, et chaque cheval monte et descend à son tour.
// On peut grimper sur un cheval : il t'emporte. L'axe est au centre de la carte.
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _p = V(), _m = new THREE.Matrix4(), TOUR = Math.PI * 2, AXE = V(0, 2.9, 0);
export const RAYON = 3.3;
const VITESSE = 0.15, MONTE = 0.12, NEZ = 0.36, QUEUE = 0.26, plie = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// les triangles d'une pièce, mis à plat dans le repère du manège (pour les collisions)
function dur(g, M, garde, plus) { const P = g.attributes.position, I = g.index, n = I ? I.count : P.count, L = []; for (let t = 0; t < n; t += 3) { if (garde && !garde(t / 3)) continue; for (let k = 0; k < 3; k++) { _p.fromBufferAttribute(P, I ? I.getX(t + k) : t + k).applyMatrix4(M); L.push(_p.x, _p.y, _p.z); } } if (plus) L.push(...plus); const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(new Float32Array(L), 3)); return o; }
// une assise bien plate sur la selle (invisible) : on tient dessus sans glisser
function selle(b) { const g = new THREE.BoxGeometry(1.02, 0.12, 0.46).rotateY(b).translate(Math.sin(b) * RAYON - Math.cos(b) * 0.15, 1.33, Math.cos(b) * RAYON + Math.sin(b) * 0.15).toNonIndexed(), P = [...g.attributes.position.array]; g.dispose(); return P; }
export class Manege {
  constructor(level, n = 6) {
    const W = level.game.world, { manege: A, chevaux: B } = level.mobile; this.level = level; this.n = n; this.a = 0; this.t = 0; this.air = 4; this.o = new THREE.Group(); level.root.add(this.o); this.murs = [];
    const mur = (g, o) => { const m = W.addMover(g, o, 'bois'); m.porte = true; this.murs.push(m); level.jetables.push(m.geo); };
    A.updateMatrixWorld(true); _m.copy(A.matrixWorld); this.pose_(A, this.o, _m); mur(dur(A.geometry, _m), this.o);
    // un cheval par part de gâteau
    const g = B.geometry, P = g.attributes.position, I = g.index; B.updateMatrixWorld(true); const M = B.matrixWorld.clone(), part = new Int8Array(I.count / 3); for (let t = 0; t < part.length; t++) { let x = 0, z = 0; for (let k = 0; k < 3; k++) { _p.fromBufferAttribute(P, I.getX(t * 3 + k)).applyMatrix4(M); x += _p.x; z += _p.z; } part[t] = ((Math.round(Math.atan2(x, z) / TOUR * n) % n) + n) % n; }
    this.chevaux = Array.from({ length: n }, (_, i) => { const h = new THREE.Group(), c = new THREE.BufferGeometry(), J = []; for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); for (let t = 0; t < part.length; t++) if (part[t] === i) J.push(I.getX(t * 3), I.getX(t * 3 + 1), I.getX(t * 3 + 2)); c.setIndex(J); const m = new THREE.Mesh(c, B.material); level.jetables.push(c); this.o.add(h); this.pose_(m, h, M); mur(dur(g, M, (t) => part[t] === i, selle(i * TOUR / n)), h); return h; });
    B.removeFromParent(); this.place(); level.game.audio.morceau('comptine');
    // traverser la ronde des chevaux demande d'attendre un trou : les singes ordinateurs en tiennent compte
    for (const G of [level.graphe, level.grapheB]) if (G) for (const L of G.L) for (const l of L) if (this.croise(G.P[l.i], G.P[l.k]) !== null) l.t += 1.1;
  }
  pose_(m, dans, M) { m.matrixAutoUpdate = false; m.matrix.copy(M); dans.add(m); }
  place() { this.o.rotation.y = this.a; this.chevaux.forEach((h, i) => { h.position.y = MONTE * Math.sin(this.a * 6 + i * 2.1); }); }
  // l'angle où ce trajet coupe la ronde des chevaux (null s'il ne la coupe pas)
  croise(a, b) { if (Math.max(a.y, b.y) > 1.6) return null; const ra = Math.hypot(a.x, a.z), rb = Math.hypot(b.x, b.z); if ((ra - RAYON) * (rb - RAYON) >= 0) return null; const k = (RAYON - ra) / (rb - ra); return Math.atan2(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k); }
  // un cheval va-t-il passer là ? (angle compté depuis chaque cheval, le nez en avant)
  barre(a, b) { const c = this.croise(a, b); if (c === null) return false; for (let i = 0; i < this.n; i++) { const d = plie(c - this.a - i * TOUR / this.n); if (d < NEZ && d > -QUEUE) return true; } return false; }
  recale(a) { if (!Number.isFinite(a)) return; const d = plie(a - this.a); this.a += Math.abs(d) > 0.4 ? d : d * 0.12; }
  dispose() { const s = this.son; if (s) try { s.g.gain.setTargetAtTime(0, s.g.context.currentTime, 0.2); s.s.stop(s.g.context.currentTime + 1); } catch { /* déjà fini */ } this.son = null; }
  update(dt) {
    this.a = (this.a + VITESSE * dt) % TOUR; this.place(); const g = this.level.game;
    if ((this.air -= dt) <= 0) { this.air = 27 + Math.random() * 3; this.son = g.audio.play('comptine', { pos: AXE, vol: 0.75, vary: 0, rate: 0.94 + Math.random() * 0.05, ref: 4.5, max: 46 }); }
    if ((this.t -= dt) <= 0) { this.t = 2.2 + Math.random() * 3; g.audio.play('grince', { pos: AXE, vol: 0.22, rate: 0.6 + Math.random() * 0.2, ref: 3, max: 18 }); }
  }
}
