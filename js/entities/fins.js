// Comment finissent les victimes des machines : aplaties, broyées, sciées, croquées, mixées, grillées, foudroyées ou éclatées contre la cible.
// Chez tous les joueurs, à partir du dernier geste de la victime. Sans sang (level.coton), c'est du rembourrage et des bruits de peluche.
import * as THREE from 'three';
import { F, J } from './morceaux.js';
import { newHit } from '../core/world.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _p = V(), _n = V(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _h = newHit(), HAUT = V(0, 1, 0), al = Math.random, h2 = () => al() * 2 - 1, borne = (x, a, b) => Math.min(b, Math.max(a, x));
const DOUX = { cri: 'couic', os: 'toc', chair_sol: 'tissu' };
export class Fins {
  constructor(level) { this.level = level; this.game = level.game; this.L = []; }
  son(n, p, o = {}) { this.game.audio.play(this.level.coton ? DOUX[n] || n : n, { pos: p, ref: 3, ...o }); }
  // vic : { look, av, perso (vrai joueur : il garde son chapeau) } → les dix morceaux, encore attachés
  corps(vic) { const L = this.level, M = L.morceaux, o = M.alloue(vic.look); M.suitOs(o, vic.av); M.lumiere(o, vic.av.lum || { r: 0.8, g: 0.8, b: 0.8 }); M.saigne(o, 0.85); if (!vic.perso) L.carnage.coiffe({ av: vic.av, vic: {}, o }); return o; }
  milieu(vic) { return V().copy(vic.av.head).setY(vic.av.head.y - 0.28 * vic.av.scale); }
  jets(o, j, c, d = 1.6) { const { morceaux: M, sang: S } = this.level; S.jet((a, n) => { if (M.L[o.k] !== o) return false; M.plaie(o, j, 0, a, n); return true; }, d, { debit: 110, vit: 3, taille: 0.0125, cone: 0.2 }); if (c) S.jet((a, n) => { if (M.L[o.k] !== o || c.dort) return false; M.plaie(o, j, 1, a, n); return true; }, d * 0.7, { debit: 60, vit: 1.8, taille: 0.011, cone: 0.25 }); }
  gicle(p, n = 60, vit = 3.8) { const L = this.level, S = L.sang, d = p.distanceTo(this.game.player.head); S.eclabousse(p, HAUT, n, { vit, cone: 1.25, taille: 0.0135, trace: 0.5, gros: 1.25 }); if (d < 2.6) L.giclures.lance(d < 1.6 ? 5 : 3, 1); }

  // brûlé : le pelage et la peau deviennent tout noirs ; et la fumée qui s'en échappe
  noircit(o) { for (const m of this.level.morceaux.M) { m.I.iFur.setXYZW(o.k, 0.013, 0.011, 0.01, 0); m.I.iSkin.setXYZ(o.k, 0.022, 0.018, 0.016); m.I.iFur.needsUpdate = m.I.iSkin.needsUpdate = true; } }
  fumee(p, n = 1, haut = 0.9) { for (let i = 0; i < n; i++) this.game.fx.spawn(_a.set(h2() * 0.16, h2() * 0.16, h2() * 0.16).add(p), _b.set(h2() * 0.35, haut * (0.5 + al() * 0.8), h2() * 0.35), { sorte: 0, vie: 1.1 + al() * 0.9, taille: 0.17 + al() * 0.14, couleur: al() < 0.5 ? 0x3a3634 : 0x6a6562, frein: 0.6, gravite: -0.1 }); }
  // les dix morceaux dans leur dernière position, pour les bouger tous ensemble
  photo(o) { return this.level.morceaux.M.map((m) => { const x = new THREE.Matrix4(); m.getMatrixAt(o.k, x); return x; }); }
  bouge(o, M0, T, L = null) { const M = this.level.morceaux; for (let f = 0; f < 10; f++) if (o.forme[f] && (!L || L.includes(f))) { M.M[f].setMatrixAt(o.k, _m.multiplyMatrices(T, M0[f])); M.M[f].instanceMatrix.needsUpdate = true; } }
  tremble(c, e, a) { return _m2.makeTranslation(c.x + h2() * e, c.y + h2() * e, c.z + h2() * e).multiply(_m.makeRotationFromEuler(_e.set(h2() * a, h2() * a, h2() * a))).multiply(_m.makeTranslation(-c.x, -c.y, -c.z)); }

  // tout part dans tous les sens (noir : les morceaux sont brûlés)
  eclate(vic, v, force = 1, noir = false) {
    const L = this.level, M = L.morceaux, S = L.sang, o = this.corps(vic), c = this.milieu(vic), y = vic.av.bodyYaw; if (noir) this.noircit(o); const d = (x, h, z) => V(x, h, z).applyAxisAngle(HAUT, y).multiplyScalar(force).addScaledVector(v, 0.4);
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
  // la guillotine : la tête saute dans le panier (p), le corps reste assis un instant, puis s'affaisse
  decapite(vic, p) {
    const L = this.level, M = L.morceaux, S = L.sang, o = this.corps(vic), c = this.milieu(vic), T = 0.6; let t = 0; M.plaie(o, J.cou, 0, _p, _n); const q = _p.clone(), v = V().copy(p).sub(q).divideScalar(T); v.y += 4.9 * T; const b = M.arrache(o, J.cou, v, V(h2() * 3, h2() * 3, h2() * 3)); this.jets(o, J.cou, b, 2.4); this.gicle(q, 46, 3.4); S.eclabousse(q, _b.copy(v).setY(1).normalize(), 24, { vit: 4.4, cone: 0.3, taille: 0.0135, trace: 0.55, gros: 1.2 }); this.son('dechire', q); this.son('os', q, { vol: 1 }); if (!L.coton) this.game.audio.play('cri', { pos: q, vol: 0.5, ref: 3, rate: 1.2, max: 40 });
    this.L.push((dt) => { if (M.L[o.k] !== o) return false; if ((t += dt) < 0.55) return true; M.tombe(o, V(h2() * 0.5, 0.3, h2() * 0.5)); S.flaque(c, 0.85, 7); this.son('tissu', c, { vol: 0.8 }); return false; });
  }
  // la plante : croqué, secoué, mâché… et elle recrache la tête. E : la machine (E.mord : milieu de la gueule)
  croque(vic, E) {
    const L = this.level, M = L.morceaux, S = L.sang, o = this.corps(vic), c = this.milieu(vic), M0 = this.photo(o), q0 = E.mord.q.clone().invert(); let t = 0, vide = false; this.son('cri', c, { vol: 1 }); this.son('dechire', c, { vol: 1 }); this.son('os', c, { vol: 0.8, delay: 0.1 });
    for (const j of [J.coudeG, J.coudeD, J.queue]) { M.plaie(o, j, 0, _p, _n); M.arrache(o, j, V(h2() * 2.2, 1.2 + al() * 1.6, h2() * 1.6)); S.eclabousse(_p, HAUT, 9, { vit: 2.6, cone: 0.9, taille: 0.0125, trace: 0.5 }); } this.gicle(c, 40, 3.2); S.flaque(c, 0.6, 5);
    this.L.push((dt) => {
      if (M.L[o.k] !== o) return false; t += dt; const T = E.marche ? E.t : 99, g = E.mord.p, bas = _n.set(0, -1, 0);
      if (T < 2.35) { const u = Math.min(1, t / 0.12); _q.copy(E.mord.q).multiply(q0); _q2.identity().slerp(_q, u); const e = 1 - 0.22 * u; _m2.makeTranslation(c.x + (g.x - c.x) * u, c.y + (g.y - c.y) * u, c.z + (g.z - c.z) * u).multiply(_m.makeRotationFromQuaternion(_q2)).multiply(_m.makeScale(e, e, e)).multiply(_m.makeTranslation(-c.x, -c.y, -c.z)); this.bouge(o, M0, _m2); if (al() < dt * 34) S.eclabousse(_a.copy(g).add(_b.set(h2() * 0.4, -0.1, h2() * 0.3)), bas, 3, { vit: 1.6, cone: 0.7, taille: 0.0125, trace: 0.5 }); return true; }
      if (!vide) { vide = true; for (let f = 0; f < 10; f++) if (o.forme[f]) M.cache(o, f); S.flaque(_a.copy(g).setY(c.y), 0.7, 6); }
      if (T < 4.2) { if (al() < dt * 15) S.eclabousse(_a.copy(g).add(_b.set(h2() * 0.35, -0.12, h2() * 0.3)), bas, 2, { vit: 1.1, cone: 0.8, taille: 0.012, trace: 0.5 }); return true; } if (T < 4.55) return true;
      if (T < 9) { o.forme[F.tete] = true; M.ouvre(o, J.cou); const A = _m2.makeTranslation(g.x, g.y, g.z).multiply(_m.makeRotationFromQuaternion(E.mord.q)).multiply(_m.makeTranslation(-c.x, -c.y - 0.3, -c.z)); M.M[F.tete].setMatrixAt(o.k, _m.multiplyMatrices(A, M0[F.tete])); const d = V(h2() * 0.5, 2.4, 3.6).applyQuaternion(E.o.quaternion); M.detache(o, [F.tete], d, V(6, h2() * 4, h2() * 3), J.cou); S.eclabousse(g, _b.copy(d).normalize(), 16, { vit: 4, cone: 0.35, taille: 0.013, trace: 0.5 }); this.son('plop', g, { vol: 1, rate: 0.7 }); } o.vivant = false; return false;
    });
  }
  // le mixeur : les morceaux tournent dans le bol, de plus en plus petits. E : la machine
  mixe(vic, E) {
    const L = this.level, M = L.morceaux, S = L.sang, o = this.corps(vic), c = this.milieu(vic), M0 = this.photo(o); let t = 0; for (const j of Object.values(J)) M.ouvre(o, j); E.couleur(!L.coton); E.verse(); this.son('cri', c, { vol: 1 }); this.son('dechire', c); this.son('os', c, { vol: 0.9, delay: 0.12 });
    const N = [[F.tete], [F.buste], [F.bassin, F.queue], [F.brasG, F.avantG, F.mainG], [F.brasD, F.avantD, F.mainD]].map((l, i) => ({ l, a: i * 1.26 + al(), r: 0.18 + al() * 0.5, w: 10 + al() * 5, h: al() * 6.28, k: V().setFromMatrixPosition(M0[l[0]]), ax: V(h2(), h2(), h2()).normalize(), fin: 1.5 + i * 0.28 }));
    this.L.push((dt) => {
      if (M.L[o.k] !== o) return false; t += dt; const u = Math.min(1, t / 0.22); for (const n of N) { n.a += n.w * dt; const p = E.la(Math.cos(n.a) * n.r, 1.42 + 0.3 * Math.sin(t * 7 + n.h) + 0.32 * Math.min(1, t), Math.sin(n.a) * n.r, _p), e = Math.max(0, Math.min(1, (n.fin + 0.9 - t) / 0.9)); _m2.makeTranslation(n.k.x + (p.x - n.k.x) * u, n.k.y + (p.y - n.k.y) * u, n.k.z + (p.z - n.k.z) * u).multiply(_m.makeRotationFromQuaternion(_q.setFromAxisAngle(n.ax, t * 13))).multiply(_m.makeScale(e, e, e)).multiply(_m.makeTranslation(-n.k.x, -n.k.y, -n.k.z)); this.bouge(o, M0, _m2, n.l); }
      if (t < 2.4 && al() < dt * 26) { const a = al() * 6.283; E.la(Math.cos(a) * 0.5, 1.5 + al() * 0.5, Math.sin(a) * 0.5, _p); E.la(Math.cos(a), 1.75 + al() * 0.6, Math.sin(a), _n); S.eclabousse(_p, _n.sub(_p).normalize(), 6, { vit: 3.4, cone: 0.5, taille: 0.0125, trace: 0.5 }); } if (t < 2.2 && al() < dt * 8) this.son(al() < 0.5 ? 'chair_sol' : 'os', c, { vol: 0.5, rate: 0.8 + al() * 0.5 });
      if (t < 3.7) return true; for (let f = 0; f < 10; f++) M.cache(o, f); o.vivant = false; return false;
    });
  }
  // le grille-pain : éjecté tout noir, il retombe en morceaux. E : la machine
  grille(vic, E) {
    const L = this.level, M = L.morceaux, S = L.sang, o = this.corps(vic), c = this.milieu(vic); this.noircit(o); let t = 0, tf = 0; const d = V(h2() * 0.5, 9.3, 1.9).applyQuaternion(E.o.quaternion), l = [F.buste, F.brasG, F.avantG, F.mainG, F.brasD, F.avantD, F.mainD, F.tete, F.bassin, F.queue].filter((f) => o.forme[f]), b = M.detache(o, l, d, V(7, h2() * 2, h2() * 3), -1); this.son('cri', c, { vol: 0.9 }); this.fumee(c, 8, 2);
    this.L.push((dt) => {
      if (M.L[o.k] !== o) return false; t += dt; if ((tf -= dt) < 0) { tf = 0.05; this.fumee(b.a); } if (t < 0.7 || t < 3.2 && !b.dort && !(b.va.y < 0 && this.game.world.ray(b.a, _n.set(0, -1, 0), 0.4, _h) < 0.4)) return true;
      const i = M.corps.indexOf(b); if (i >= 0) M.corps.splice(i, 1); for (const e of b.L) o.forme[e.f] = true; const p = b.a.clone(); for (const [j, x, h, z] of [[J.cou, h2() * 1.4, 2.8, h2() * 1.4], [J.epauleG, -1.9, 1.7, h2()], [J.epauleD, 1.9, 1.5, h2()], [J.taille, h2() * 0.6, 0.6, 1.4]]) M.arrache(o, j, V(x, h, z)); M.tombe(o, V(h2() * 0.6, 0.6, h2() * 0.6)); this.fumee(p, 14, 1.2); S.eclabousse(p, HAUT, 22, { vit: 2.8, cone: 1.2, taille: 0.012, trace: 0.5 }); S.flaque(p, 0.5, 6); this.son('os', p, { vol: 1, rate: 0.9 }); this.son('chair_sol', p, { vol: 1 }); return false;
    });
  }
  // l'éclair : il tremble et clignote, puis s'écroule tout noir. E : la machine
  foudroie(vic, E) {
    const L = this.level, M = L.morceaux, S = L.sang, o = this.corps(vic), c = this.milieu(vic), M0 = this.photo(o), D = 1.05, coul = M.M.map((m) => [m.I.iFur.getX(o.k), m.I.iFur.getY(o.k), m.I.iFur.getZ(o.k), m.I.iFur.getW(o.k), m.I.iSkin.getX(o.k), m.I.iSkin.getY(o.k), m.I.iSkin.getZ(o.k)]); let t = 0, k = -1; E.foudre?.(c, D); this.son('cri', c, { vol: 1 });
    this.L.push((dt) => {
      if (M.L[o.k] !== o) return false; if ((t += dt) < D) { this.bouge(o, M0, this.tremble(c, 0.022, 0.13)); const n = Math.floor(t * 15); if (n !== k) { k = n; if (n % 2) { this.noircit(o); M.lumiere(o, { r: 0.05, g: 0.06, b: 0.1 }); } else { M.M.forEach((m, f) => { const a = coul[f]; m.I.iFur.setXYZW(o.k, a[0], a[1], a[2], a[3]); m.I.iSkin.setXYZ(o.k, a[4], a[5], a[6]); }); M.lumiere(o, { r: 2.1, g: 2.6, b: 4.2 }); } } if (al() < dt * 20) this.fumee(c, 1, 1.4); return true; }
      this.noircit(o); this.bouge(o, M0, _m2.identity()); M.lumiere(o, vic.av.lum || { r: 0.7, g: 0.7, b: 0.7 }); this.fumee(c, 16, 1.4); M.plaie(o, J.cou, 0, _p, _n); const b = M.arrache(o, J.cou, V(h2() * 0.8, 1.7, h2() * 0.8)); this.jets(o, J.cou, b, 0.7); if (al() < 0.6) M.arrache(o, al() < 0.5 ? J.epauleG : J.epauleD, V(h2() * 1.5, 1, h2() * 1.5)); M.tombe(o, V(h2() * 0.3, 0.1, h2() * 0.3)); S.flaque(c, 0.5, 8); this.son('chair_sol', c, { delay: 0.25 }); this.game.audio.play('gresille', { pos: c, vol: 0.7, ref: 3 }); return false;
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
