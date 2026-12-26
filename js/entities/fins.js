// Comment finissent les victimes des machines : aplaties, broyées, sciées en morceaux ou éclatées contre la cible.
// Chez tous les joueurs, à partir du dernier geste de la victime. Sans sang (level.coton), c'est du rembourrage et des bruits de peluche.
import * as THREE from 'three';
import { F, J } from './morceaux.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _p = V(), _n = V(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), HAUT = V(0, 1, 0), al = Math.random, h2 = () => al() * 2 - 1, borne = (x, a, b) => Math.min(b, Math.max(a, x));
const DOUX = { cri: 'couic', os: 'toc', chair_sol: 'tissu' };
export class Fins {
  constructor(level) { this.level = level; this.game = level.game; this.L = []; }
  son(n, p, o = {}) { this.game.audio.play(this.level.coton ? DOUX[n] || n : n, { pos: p, ref: 3, ...o }); }
  // vic : { look, av, perso (vrai joueur : il garde son chapeau) } → les dix morceaux, encore attachés
  corps(vic) { const L = this.level, M = L.morceaux, o = M.alloue(vic.look); M.suitOs(o, vic.av); M.lumiere(o, vic.av.lum || { r: 0.8, g: 0.8, b: 0.8 }); M.saigne(o, 0.85); if (!vic.perso) L.carnage.coiffe({ av: vic.av, vic: {}, o }); return o; }
  milieu(vic) { return V().copy(vic.av.head).setY(vic.av.head.y - 0.28 * vic.av.scale); }
  jets(o, j, c, d = 1.6) { const { morceaux: M, sang: S } = this.level; S.jet((a, n) => { if (M.L[o.k] !== o) return false; M.plaie(o, j, 0, a, n); return true; }, d, { debit: 110, vit: 3, taille: 0.0125, cone: 0.2 }); if (c) S.jet((a, n) => { if (M.L[o.k] !== o || c.dort) return false; M.plaie(o, j, 1, a, n); return true; }, d * 0.7, { debit: 60, vit: 1.8, taille: 0.011, cone: 0.25 }); }
  gicle(p, n = 60, vit = 3.8) { const L = this.level, S = L.sang, d = p.distanceTo(this.game.player.head); S.eclabousse(p, HAUT, n, { vit, cone: 1.25, taille: 0.0135, trace: 0.5, gros: 1.25 }); if (d < 2.6) L.giclures.lance(d < 1.6 ? 5 : 3, 1); }

  // tout part dans tous les sens
  eclate(vic, v, force = 1) {
    const L = this.level, M = L.morceaux, S = L.sang, o = this.corps(vic), c = this.milieu(vic), y = vic.av.bodyYaw; const d = (x, h, z) => V(x, h, z).applyAxisAngle(HAUT, y).multiplyScalar(force).addScaledVector(v, 0.4);
    for (const [j, x, h, z] of [[J.cou, h2(), 3.6, h2()], [J.epauleG, -2.6, 1.6, h2()], [J.epauleD, 2.6, 1.6, h2()], [J.taille, h2() * 0.6, -0.6, 1.4]]) { M.plaie(o, j, 0, _p, _n); const b = M.arrache(o, j, d(x, h, z)); if (al() < 0.75 || j === J.cou) this.jets(o, j, b); }
    M.tombe(o, d(h2() * 0.5, 1, h2() * 0.5)); this.gicle(c, 70); S.flaque(c, 0.85, 7); this.son('dechire', c); this.son('os', c, { vol: 0.9 }); this.son('chair_sol', c, { delay: 0.1 });
  }
  // la presse : le corps s'écrase à mesure que le plateau descend. y() : dessous du plateau ; y0 : dessus de l'enclume
  aplati(vic, y, y0) {
    const L = this.level, M = L.morceaux, S = L.sang, o = this.corps(vic), c = this.milieu(vic), h = Math.max(0.35, vic.av.head.y + 0.14 * vic.av.scale - y0), M0 = M.M.map((m) => { const x = new THREE.Matrix4(); m.getMatrixAt(o.k, x); return x; }); let k = 1, fait = false; this.son('cri', c, { vol: 0.8 });
    this.L.push(() => {
      if (M.L[o.k] !== o) return false; const n = borne((y() - y0 - 0.03) / h, 0.085, k); if (n >= k && fait) return true; k = n; const e = 1 + 0.75 * (1 - k); _m2.makeTranslation(c.x, y0 + 0.005, c.z).multiply(_m.makeScale(e, k, e)).multiply(_m.makeTranslation(-c.x, -y0, -c.z)); for (let f = 0; f < 10; f++) if (o.forme[f]) { M.M[f].setMatrixAt(o.k, _m.multiplyMatrices(_m2, M0[f])); M.M[f].instanceMatrix.needsUpdate = true; }
      if (k < 0.12 && !fait) { fait = true; for (const j of [J.cou, J.taille, J.epauleG]) M.ouvre(o, j); _p.set(c.x, y0 + 0.07, c.z); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + al(); _n.set(Math.cos(a), 0.12, Math.sin(a)).normalize(); S.eclabousse(_a.copy(_p).addScaledVector(_n, 0.4), _n, 9, { vit: 5.2, cone: 0.22, taille: 0.014, trace: 0.65, gros: 1.4 }); } S.flaque(_p, 1.15, 1.2); S.flaque(_a.copy(_p).add(_b.set(h2() * 0.5, 0, h2() * 0.5)), 0.7, 3); this.son('os', _p, { vol: 1, rate: 0.8 }); this.son('chair_sol', _p, { vol: 1, rate: 0.7 }); this.son('dechire', _p, { vol: 0.8, delay: 0.04 }); if (_p.distanceTo(this.game.player.head) < 3.2) L.giclures.lance(4, 1.1); }
      return true;
    });
  }
  // le broyeur : il descend entre les rouleaux en secouant, puis ressort en morceaux par la goulotte. g : repère de la goulotte
  broie(vic, bas, g) {
    const L = this.level, M = L.morceaux, S = L.sang, o = this.corps(vic), c = this.milieu(vic), M0 = M.M.map((m) => { const x = new THREE.Matrix4(); m.getMatrixAt(o.k, x); return x; }), y0 = bas - 0.5; let t = 0, fin = 0, sorti = 0; const file = [[F.bassin, F.queue], [F.avantG, F.mainG], [F.avantD, F.mainD], [F.brasG], [F.buste], [F.brasD], [F.tete]], dir = V(0, 0.32, 1).applyQuaternion(g.q).normalize(); for (const j of Object.values(J)) M.ouvre(o, j); this.son('cri', c, { vol: 1 }); this.son('dechire', c);
    this.L.push((dt) => {
      if (M.L[o.k] !== o) return false; t += dt; const u = Math.min(1, t / 1.25), d = Math.max(0, c.y - y0) * u * u + 0.15 * u;
      if (u < 1) { _m2.makeTranslation(0.05 * Math.sin(t * 47), -d, 0.05 * Math.sin(t * 39)); for (let f = 0; f < 10; f++) if (o.forme[f] && !file.some((l, i) => i < sorti && l.includes(f))) { M.M[f].setMatrixAt(o.k, _m.multiplyMatrices(_m2, M0[f])); M.M[f].instanceMatrix.needsUpdate = true; } if (al() < dt * 26) { _p.set(c.x + h2() * 0.25, bas, c.z + h2() * 0.25); S.eclabousse(_p, _n.set(h2() * 0.3, 1, h2() * 0.3).normalize(), 9, { vit: 3.6, cone: 0.5, taille: 0.013, trace: 0.45, gros: 1.2 }); } if (al() < dt * 9) { this.son(al() < 0.5 ? 'os' : 'dechire', c, { vol: 0.7, rate: 0.8 + al() * 0.4 }); if (c.distanceTo(this.game.player.head) < 2.6) L.giclures.lance(1, 0.9); } }
      else if (!fin) { fin = 1; for (let f = 0; f < 10; f++) if (!file.some((l, i) => i < sorti && l.includes(f))) M.cache(o, f); }
      if (t > 0.75 + sorti * 0.24 && sorti < file.length) { // un morceau sort par la goulotte
        const l = file[sorti++], A = new THREE.Matrix4().compose(V().copy(g.p).add(_a.set(h2() * 0.25, 0.1, 0).applyQuaternion(g.q)), _q.set(h2(), h2(), h2(), h2()).normalize().clone(), V(1, 1, 1)), inv = _m2.copy(M0[l[0]]).invert().clone(); for (const f of l) { o.forme[f] = true; M.M[f].setMatrixAt(o.k, _m.multiplyMatrices(A, inv).multiply(M0[f])); M.M[f].instanceMatrix.needsUpdate = true; }
        M.detache(o, l, V().copy(dir).multiplyScalar(2.6 + al() * 2.2).add(_a.set(h2() * 0.6, al() * 0.8, h2() * 0.6)), null); S.eclabousse(g.p, dir, 14, { vit: 3.4, cone: 0.35, taille: 0.013, trace: 0.5, gros: 1.2 }); this.son('chair_sol', g.p, { vol: 0.7, rate: 0.9 + al() * 0.3 }); if (sorti === 2) S.flaque(_p.copy(g.p).addScaledVector(dir, 0.5), 0.8, 6);
      }
      if (sorti >= file.length) { o.vivant = false; return false; } return true;
    });
  }
  // la scie : la taille, une épaule, puis la tête. d : sens de la lame
  scie(vic, d) {
    const L = this.level, M = L.morceaux, S = L.sang, o = this.corps(vic), c = this.milieu(vic); let t = 0, n = 0; const ordre = [[J.taille, 1.4, 1.2], [al() < 0.5 ? J.epauleG : J.epauleD, 2.4, 2.6], [J.cou, 1.8, 4.2]]; this.son('cri', c, { vol: 1 });
    this.L.push((dt) => {
      if (M.L[o.k] !== o) return false; t += dt; while (n < 3 && t > n * 0.09) { const [j, a, h] = ordre[n++]; M.plaie(o, j, 0, _p, _n); const p = _p.clone(), b = M.arrache(o, j, V().copy(d).multiplyScalar(a).add(_a.set(h2() * 1.4, h, h2() * 1.4))); this.jets(o, j, b, 2); S.eclabousse(p, _b.copy(d).setY(1.2).normalize(), 26, { vit: 4.6, cone: 0.3, taille: 0.0135, trace: 0.55, gros: 1.2 }); this.son('dechire', p, { vol: 1 }); this.son('os', p, { vol: 0.8 }); }
      if (n < 3) return true; M.tombe(o, V().copy(d).multiplyScalar(0.6).setY(0.8)); this.gicle(c, 30); S.flaque(c, 0.8, 5); return false;
    });
  }
  // éclaté contre la cible
  cible(vic, p, n) {
    const S = this.level.sang, v = V().copy(n).multiplyScalar(2.4); this.eclate(vic, v, 0.8); for (let i = 0; i < 4; i++) { _a.set(h2() * 0.5, h2() * 0.5, 0); if (i) _a.addScaledVector(HAUT, -0.3); S.tache(_b.copy(p).add(_a), n, { r: i ? 0.35 + al() * 0.4 : 1.0, cell: 4 + (al() * 4 | 0), prof: 0.35, mini: 0.4 }); } for (let i = 0; i < 5; i++) S.tache(_b.copy(p).add(_a.set(h2() * 0.8, -0.2 - al() * 0.5, 0)), n, { r: 0.16 + al() * 0.1, h: 0.5 + al() * 0.4, cell: 10 + (al() * 2 | 0), dir: _n.set(0, -1, 0), duree: 4 + al() * 5, prof: 0.2 }); this.game.fx.gerbe(p, 16, { sorte: 1, vit: 2.4, haut: 1.5, taille: 0.1, couleur: 0xffe27a }); this.game.audio.play('ding', { pos: p, vol: 1, ref: 7 });
  }
  update(dt) { for (let i = this.L.length - 1; i >= 0; i--) if (!this.L[i](dt)) this.L.splice(i, 1); }
  // nettoie : plus une goutte, plus un morceau
  efface() { this.L.length = 0; const { morceaux: M, sang: S, carnage: C } = this.level; for (let k = 0; k < M.L.length; k++) if (!(C.s && C.s.o === M.L[k])) M.libere(k); S.file.length = S.flaques.length = S.jets.length = 0; S.k = 0; S.max = 0; S.lo = 1e9; S.hi = -1; S.geo.setDrawRange(0, 0); S.mains.clear(); for (const c of C.chapeaux) if (!(C.s && c.o === C.s.o)) c.g.removeFromParent(); C.chapeaux = C.chapeaux.filter((c) => C.s && c.o === C.s.o); }
}
