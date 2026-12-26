// Un doudou mis en pièces. Le modèle du singe est découpé en morceaux ; chaque coupure a sa chair, son os cassé et ses lambeaux.
// Les morceaux tombent, roulent, saignent et restent par terre jusqu'à la fin de la manche.
import * as THREE from 'three';
import { modele, B } from '../core/avatar.js';
import { peluche, GLSL } from '../core/materials.js';
import { motifN } from '../core/cosmetiques.js';
import { newHit } from '../core/world.js';
import { LAMPES, REFLETS, COULEURS } from './sang.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v3 = (a) => `vec3(${a.map((x) => x.toFixed(4)).join(',')})`, _a = V(), _b = V(), _c = V(), _d = V(), _n = V(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _s = V(), _h = newHit(), HAUT = V(0, 1, 0), NUL = new THREE.Matrix4().makeScale(0, 0, 0);
export const F = { tete: 0, buste: 1, bassin: 2, brasG: 3, brasD: 4, avantG: 5, avantD: 6, mainG: 7, mainD: 8, queue: 9 }, NOMS = Object.keys(F), OS = [B.tete, B.corps, B.corps, B.brasG, B.brasD, B.avantG, B.avantD, B.mainG, B.mainD, B.queue1];
export const J = { cou: 0, taille: 1, epauleG: 2, epauleD: 3, coudeG: 4, coudeD: 5, queue: 6 };
const LIENS = [[F.buste, F.tete], [F.buste, F.bassin], [F.buste, F.brasG], [F.buste, F.brasD], [F.brasG, F.avantG], [F.brasD, F.avantD], [F.bassin, F.queue]]; // [côté corps, côté arraché]
const MAX = 9;
let FORMES = null; // géométries (une seule fois), et point de chaque coupure dans le repère de chaque morceau

function decoupe() {
  const { geometry: g, K } = modele('singe'), P = g.attributes.position, N = g.attributes.normal, T = g.attributes._part, A = g.attributes._ao, X = g.index.array, nt = X.length / 3, forme = new Uint8Array(nt), cle = new Map(), soude = new Int32Array(P.count), p = V(), r = V(); let s = 11; const rnd = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * (s / 2147483647); };
  for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 4e4)},${Math.round(P.getY(i) * 4e4)},${Math.round(P.getZ(i) * 4e4)},${T.getX(i) > 0.5 && T.getX(i) < 1.5 ? 1 : 0}`; if (!cle.has(k)) cle.set(k, cle.size); soude[i] = cle.get(k); }
  for (let t = 0; t < nt; t++) {
    const a = X[t * 3], part = Math.round(T.getX(a)); if (part !== 1) { forme[t] = part === 2 ? F.mainG : part === 3 ? F.mainD : F.tete; continue; }
    p.set(0, 0, 0); for (let k = 0; k < 3; k++) p.add(_a.fromBufferAttribute(P, X[t * 3 + k])); p.divideScalar(3); const c = p.x < 0 ? -1 : 1; _d.set(K.DIR.x * c, K.DIR.y, K.DIR.z); r.copy(p).sub(_a.set(K.SH.x * c, K.SH.y, K.SH.z)); const l = r.dot(_d), d = Math.sqrt(Math.max(0, r.lengthSq() - l * l));
    if (l > 0.05 && d < (l > 0.12 ? 0.13 : 0.095)) forme[t] = (l > K.L1 + 0.01 ? F.avantG : F.brasG) + (c > 0 ? 1 : 0); else if (p.z > 0.225) forme[t] = F.queue; else if (p.y > -0.152 && Math.abs(p.x) < 0.13) forme[t] = F.tete; else forme[t] = p.y > -0.372 ? F.buste : F.bassin;
  }
  const inv = OS.map((b) => modele('singe').inverses[b]), G = NOMS.map(() => ({ P: [], N: [], R: [], Q: [], D: [], I: [] })), bords = NOMS.map(() => []), aretes = new Map();
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const a = X[t * 3 + k], b = X[t * 3 + (k + 1) % 3], u = soude[a], v = soude[b], id = u < v ? `${u}_${v}` : `${v}_${u}`; let L = aretes.get(id); if (!L) aretes.set(id, L = []); L.push([t, a, b]); }
  for (const L of aretes.values()) { if (L.length !== 2) continue; const [x, y] = L, f = forme[x[0]], h = forme[y[0]]; if (f === h) continue; const j = LIENS.findIndex((l) => l.includes(f) && l.includes(h)); if (j < 0) continue; bords[f].push([x[1], x[2], j]); bords[h].push([y[1], y[2], j]); }
  const coupes = LIENS.map(() => ({}));
  G.forEach((o, f) => {
    const mat = inv[f], nm = new THREE.Matrix3().setFromMatrix4(mat), vu = new Map(), put = (pt, no, part, ao, c, j, d) => { o.R.push(pt.x, pt.y, pt.z); _a.copy(pt).applyMatrix4(mat); o.P.push(_a.x, _a.y, _a.z); _b.copy(no).applyMatrix3(nm).normalize(); o.N.push(_b.x, _b.y, _b.z); o.Q.push(part, ao, c, j); o.D.push(d); return o.P.length / 3 - 1; };
    const B0 = bords[f].flatMap(([a]) => [V().fromBufferAttribute(P, a)]);
    for (let t = 0; t < nt; t++) { if (forme[t] !== f) continue; for (let k = 0; k < 3; k++) { const i = X[t * 3 + k]; if (!vu.has(i)) { p.fromBufferAttribute(P, i); let d = 9; for (const q of B0) d = Math.min(d, q.distanceTo(p)); vu.set(i, put(p, r.fromBufferAttribute(N, i), T.getX(i), A.getX(i), -1, -1, d)); } o.I.push(vu.get(i)); } }
    const centre = V(); let nc = 0; for (const i of vu.keys()) { centre.add(_a.fromBufferAttribute(P, i)); nc++; } centre.divideScalar(Math.max(1, nc));
    for (let j = 0; j < LIENS.length; j++) { // bouche chaque trou
      let R = bords[f].filter((b) => b[2] === j); if (!R.length) continue; const suite = new Map(R.map((b) => [soude[b[0]], b])); let best = [];
      while (suite.size) { const d0 = suite.keys().next().value, L = []; let c = d0; while (suite.has(c)) { const b = suite.get(c); suite.delete(c); L.push(V().fromBufferAttribute(P, b[0])); c = soude[b[1]]; } if (L.length > best.length) best = L; }
      if (best.length < 4) continue; const m = best.length, C = V(), no = V(); for (const q of best) C.add(q); C.divideScalar(m); for (let i = 0; i < m; i++) { const u = best[i], v = best[(i + 1) % m]; no.x += (u.y - v.y) * (u.z + v.z); no.y += (u.z - v.z) * (u.x + v.x); no.z += (u.x - v.x) * (u.y + v.y); } no.normalize(); if (no.dot(_a.copy(C).sub(centre)) < 0) no.negate(); const ray = best.reduce((a, q) => a + q.distanceTo(C), 0) / m;
      coupes[j][f] = { p: C.clone().applyMatrix4(mat), n: no.clone().applyMatrix3(nm).normalize(), r: ray };
      const an = [best.map((q) => put(q, no, 1, 1, 1, j, 0))]; for (const [k, h] of [[0.86, 0.05], [0.62, 0.16], [0.36, 0.12]]) an.push(best.map((q, i) => put(_c.copy(C).lerp(q, k * (1 + rnd(-0.07, 0.07))).addScaledVector(no, ray * (h + rnd(-0.12, 0.16))), _d.copy(no).addScaledVector(_n.copy(q).sub(C).normalize(), 0.5).normalize(), 1, 1, k, j, 0))); const c0 = put(_c.copy(C).addScaledVector(no, ray * 0.05), no, 1, 1, 0, j, 0);
      const tri = (a, b, c) => { const g3 = (i) => V(o.R[i * 3], o.R[i * 3 + 1], o.R[i * 3 + 2]), u = g3(a), v = g3(b), w = g3(c); if (v.clone().sub(u).cross(w.clone().sub(u)).dot(no) < 0) o.I.push(a, c, b); else o.I.push(a, b, c); };
      for (let k = 0; k < 3; k++) for (let i = 0; i < m; i++) { const e = (i + 1) % m; tri(an[k][i], an[k][e], an[k + 1][e]); tri(an[k][i], an[k + 1][e], an[k + 1][i]); } for (let i = 0; i < m; i++) tri(an[3][i], an[3][(i + 1) % m], c0);
      // os cassé, pointes de travers
      const os = [0.026, 0.03, 0.019, 0.019, 0.016, 0.016, 0.011][j], cote = LIENS[j][0] === f ? 1 : 0.55, u = V(0.3, 0.8, 0.5).cross(no).normalize(), w = V().crossVectors(no, u), k = 7, H = [[1.12, -0.1], [0.92, 0.35], [0.98, 0.72]], bague = H.map(([e, h]) => Array.from({ length: k }, (_, i) => { const a = i / k * 6.283; return put(_c.copy(C).addScaledVector(u, Math.cos(a) * os * e).addScaledVector(w, Math.sin(a) * os * e).addScaledVector(no, os * 3.1 * h * cote + (h > 0.7 ? rnd(-0.8, 1.6) * os * cote : 0)), _d.set(0, 0, 0).addScaledVector(u, Math.cos(a)).addScaledVector(w, Math.sin(a)), 1, 1, 2, j, 0); })), fond = put(_c.copy(C).addScaledVector(no, os * 1.5 * cote), no, 1, 1, 3, j, 0);
      for (let q = 0; q < 2; q++) for (let i = 0; i < k; i++) { const e = (i + 1) % k; o.I.push(bague[q][i], bague[q][e], bague[q + 1][e], bague[q][i], bague[q + 1][e], bague[q + 1][i]); } for (let i = 0; i < k; i++) o.I.push(bague[2][i], bague[2][(i + 1) % k], fond);
      // lambeaux de peau et filets de chair
      for (let i = 0; i < m; i++) { if (rnd() < 0.35) continue; const a = best[i], b = best[(i + 1) % m], l = ray * rnd(0.15, 0.75) * (rnd() < 0.2 ? 1.6 : 1), e = _c.copy(a).add(b).multiplyScalar(0.5).addScaledVector(no, l).addScaledVector(_n.copy(a).sub(C).normalize(), ray * rnd(-0.28, 0.16)).clone(), nn = _n.clone(); o.I.push(put(a, nn, 1, 1, 4, j, 0), put(b, nn, 1, 1, 4, j, 0), put(e, nn, 1, 1, 5, j, 0)); }
    }
    const geo = new THREE.BufferGeometry(); for (const [n, L, k] of [['position', o.P, 3], ['normal', o.N, 3], ['aR', o.R, 3], ['aQ', o.Q, 4], ['aD', o.D, 1]]) geo.setAttribute(n, new THREE.Float32BufferAttribute(L, k)); geo.setIndex(o.I); geo.garde = true; geo.computeBoundingSphere(); o.geo = geo;
  });
  FORMES = { geo: G.map((o) => o.geo), coupes };
}

const GREFFE = (chair, coton) => ({
  side: THREE.DoubleSide, uniforms: { ...LAMPES, tChair: { value: chair } },
  vertex: /* glsl */`attribute float aD; attribute vec3 aR; attribute vec4 aQ, iFur, iSkin, iPro; varying vec3 vW, vN, vR, uFur, uSkin, vPro; varying float vPart, vAo, vC, vD, vS, uMotif;
    void main(){ vPart = aQ.x; vAo = aQ.y; vR = aR; vC = aQ.z; vD = aD; uFur = iFur.rgb; uSkin = iSkin.rgb; uMotif = iFur.w; vPro = iPro.rgb; vS = iPro.w; mat4 m = modelMatrix*instanceMatrix; vN = normalize(mat3(m)*normal); vec4 w = m*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w;
      if(aQ.w > -.5 && mod(floor(iSkin.w/exp2(aQ.w) + .001), 2.) < .5) gl_Position = vec4(2.,2.,2.,1.); }`,
  pars: 'varying vec3 uFur, uSkin, vPro; varying float uMotif, vC, vD, vS; uniform sampler2D tChair;', fonctions: REFLETS.replace(/uProbe/g, 'vPro'),
  main: /* glsl */`float mouille = 0.; bool dedans = !gl_FrontFacing; if(dedans) n = -n; vec3 vq = p*60.; float net = clamp(1.25 - length(fwidth(p))*260., 0., 1.);
    { float gros = bruit(p.xy*21. + p.z*17.), fin = bruit(p.xy*63. + p.zz*vec2(41.,-37.)), s = max(smoothstep(.016, .0, vD + (gros*.62 + fin*.38 - .5)*.17 - .05*vS), smoothstep(.7, .74, gros*.75 + fin*.25)*smoothstep(.5, .9, vS))*step(.01, vS); if(vC < -.5 && !dedans){ ${coton ? '' : `float poil = mix(.5, bruit(vec2(p.x + p.z*.6, p.y*.4 - p.z*.3)*150.)*.55 + bruit(vec2(p.x - p.z, p.y*.45)*67.)*.45, net); alb = mix(alb, mix(${v3(COULEURS.fin)}*.62, ${v3(COULEURS.epais)}, .25 + .75*smoothstep(.09, .0, vD))*mix(.4, 1.6, poil) + alb*vec3(.09,.012,.01), s*.97); emi *= 1.-s; n = normalize(mix(n, bosse(vW, n, poil*.006), s*net*.85)); mouille = s*mix(.12, 1., smoothstep(.42, .74, poil));`} }
      if(vC > -.5 || dedans){ float c = clamp(vC, 0., 1.), g = mix(.5, bruit(p.xy*170.+p.z*90.), net); emi = vec3(0.);
        ${coton ? 'alb = vec3(.86,.82,.74)*(.62+.45*g); if(vC > 1.5 && vC < 3.5) alb = vec3(.9,.87,.8);' : /* glsl */`vec2 uvc = (p.xy + p.zz*vec2(.6,.3))*7.; vec3 t = texture2D(tChair, uvc).rgb; float hb = texture2D(tChair, uvc, 2.2).r; alb = t*vec3(.62,.34,.34)*mix(.5, 1.1, g); // viande
        if(vC > -.5 && vC < 1.05){ alb = mix(alb, vec3(.5,.24,.1)*(.55+.6*g), smoothstep(.84,.9,c)*smoothstep(1.,.95,c)*.6); alb *= mix(.42, 1., smoothstep(.12,.6,c)); } // graisse sous la peau, creux plus sombre
        if(vC > 1.5 && vC < 2.5) alb = mix(vec3(.5,.4,.27), vec3(.3,.018,.012), smoothstep(.35,.7,g)*.85); if(vC > 2.5 && vC < 3.5) alb = vec3(.13,.008,.006); // os et moelle
        if(dedans && vC < 0.) alb = vec3(.1,.006,.005);
        if(vC > 3.5) alb = gl_FrontFacing ? mix(uFur*.22, vec3(.2,.008,.006), .55) : alb*.8;
        float sg = smoothstep(.42, .62, gros*.6 + fin*.4); alb = mix(alb, mix(${v3(COULEURS.fin)}, ${v3(COULEURS.epais)}, .6), sg*.75); vec3 nb = bosse(vW, n, hb*.0035 + gros*.012 + fin*.003); if(dot(nb, nb) > .5) n = normalize(mix(n, nb, .25 + .6*net)); mouille = vC > 3.5 ? .3 : .62;`} } velours = vC > -.5 || dedans ? .04 : 1. - .93*mouille; }`,
  fin: coton ? '' : 'col += mouille*(reflets(vW, n, v, 70.)*.6 + pow(1. - max(dot(n,v),0.), 4.)*.1*(uSky*uProbe));',
});

export class Morceaux {
  constructor(level, chair, coton = false) {
    if (!FORMES) decoupe(); this.level = level; this.game = level.game; this.coton = coton; this.L = Array.from({ length: MAX }, () => null); this.mat = peluche({ greffe: GREFFE(chair, coton) }); this.mat.fragmentShader = this.mat.fragmentShader.replace('uniform vec3 uProbe;', '\n#define uProbe vPro\n'); this.mat.uniforms.uLid.value = 0.52; this.mat.uniforms.uCri.value = coton ? 0 : 0.6; this.corps = [];
    this.M = FORMES.geo.map((src) => { const g = new THREE.InstancedBufferGeometry(); g.index = src.index; for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); const I = {}; for (const [n, s] of [['iFur', 4], ['iSkin', 4], ['iPro', 4]]) { I[n] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * s), s); g.setAttribute(n, I[n]); } const m = new THREE.InstancedMesh(g, this.mat, MAX); m.frustumCulled = false; m.I = I; for (let i = 0; i < MAX; i++) m.setMatrixAt(i, NUL); m.count = 0; m.visible = false; level.root.add(m); return m; });
  }
  // réserve une place pour un doudou (look : pelage, motif) ; le plus ancien laisse la sienne s'il n'y en a plus
  alloue(look) {
    let k = this.L.indexOf(null); if (k < 0) { k = 0; for (let i = 1; i < MAX; i++) if (this.L[i].t < this.L[k].t) k = i; this.libere(k); } const c = new THREE.Color(), o = this.L[k] = { k, t: this.game.time, masque: 0, vivant: true, forme: Array(10).fill(true) }; 
    for (const m of this.M) { c.set(look.fur || '#a8683c'); m.I.iFur.setXYZW(k, c.r, c.g, c.b, motifN(look.motif)); c.set(look.skin || 0xf3dcc0); m.I.iSkin.setXYZW(k, c.r, c.g, c.b, 0); m.I.iPro.setXYZW(k, 0.6, 0.6, 0.6, 0); for (const a of Object.values(m.I)) a.needsUpdate = true; m.count = MAX; m.visible = true; } return o;
  }
  libere(k) { const o = this.L[k]; if (!o) return; this.corps = this.corps.filter((c) => c.o !== o); for (const m of this.M) { m.setMatrixAt(k, NUL); m.instanceMatrix.needsUpdate = true; } this.L[k] = null; }
  // tant qu'un morceau tient encore au corps, il suit les os de l'avatar
  suitOs(o, av, mise = true) { for (let f = 0; f < 10; f++) if (o.forme[f]) { this.M[f].setMatrixAt(o.k, av.bones[OS[f]].matrixWorld); if (mise) this.M[f].instanceMatrix.needsUpdate = true; } }
  cache(o, f) { o.forme[f] = false; this.M[f].setMatrixAt(o.k, NUL); this.M[f].instanceMatrix.needsUpdate = true; }
  lumiere(o, c) { for (const m of this.M) { m.I.iPro.setXYZ(o.k, c.r, c.g, c.b); m.I.iPro.needsUpdate = true; } }
  saigne(o, k) { for (const m of this.M) { m.I.iPro.setW(o.k, k); m.I.iPro.needsUpdate = true; } }
  ouvre(o, j) { o.masque |= 1 << j; for (const f of LIENS[j]) { this.M[f].I.iSkin.setW(o.k, o.masque); this.M[f].I.iSkin.needsUpdate = true; } }
  // endroit et direction d'une coupure. cote 0 : sur le corps ; 1 : sur le morceau arraché
  plaie(o, j, cote, p, n) { const f = LIENS[j][cote], c = FORMES.coupes[j][f]; this.M[f].getMatrixAt(o.k, _m); p.copy(c.p).applyMatrix4(_m); n.copy(c.n).transformDirection(_m); return c.r; }
  // arrache tout ce qui est au bout de la jointure j ; v : vitesse donnée au morceau
  arrache(o, j, v, tour = null) { this.ouvre(o, j); const L = { [J.cou]: [F.tete], [J.taille]: [F.bassin, F.queue], [J.epauleG]: [F.brasG, F.avantG, F.mainG], [J.epauleD]: [F.brasD, F.avantD, F.mainD], [J.coudeG]: [F.avantG, F.mainG], [J.coudeD]: [F.avantD, F.mainD], [J.queue]: [F.queue] }[j].filter((f) => o.forme[f]); return this.detache(o, L, v, tour, j); }
  detache(o, L, v, tour, j = -1) {
    if (!L.length) return null; for (const f of L) o.forme[f] = false; const M0 = new THREE.Matrix4(); this.M[L[0]].getMatrixAt(o.k, M0); const p = V(), q = new THREE.Quaternion(), s = V(); M0.decompose(p, q, s); M0.compose(p, q, s.set(1, 1, 1)); const inv = M0.clone().invert(), rel = L.map((f) => { const m = new THREE.Matrix4(); this.M[f].getMatrixAt(o.k, m); return { f, m: m.premultiply(inv) }; });
    // bâton à deux boules : il tombe, roule et se couche tout seul
    const T = { [F.tete]: [V(0, 0.03, 0.12), V(0, -0.02, -0.03), 0.125], [F.buste]: [V(0, 0.06, 0), V(0, -0.09, 0), 0.125], [F.bassin]: [V(-0.06, -0.19, 0), V(0.06, -0.19, 0.0), 0.1], [F.brasG]: [V(0, 0.04, 0), V(0, 0.22, 0), 0.05], [F.brasD]: [V(0, 0.04, 0), V(0, 0.22, 0), 0.05], [F.avantG]: [V(0, 0.02, 0), V(0, 0.25, 0), 0.052], [F.avantD]: [V(0, 0.02, 0), V(0, 0.25, 0), 0.052], [F.queue]: [V(0, 0, 0.02), V(0, 0, 0.17), 0.028] }[L[0]], a = T[0].clone(), b = T[1].clone(); if (L.length > 1 && (L[0] === F.brasG || L[0] === F.brasD)) { const e = rel[rel.length - 1]; b.setFromMatrixPosition(e.m); }
    const ax = b.clone().sub(a), lg = ax.length(); a.applyMatrix4(M0); b.applyMatrix4(M0); const w = tour || V((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9), c = { o, L: rel, a, b, va: v.clone(), vb: v.clone(), r: T[2], lg, la: T[0], ax: ax.normalize(), q, t: 0, calme: 0, dort: false, j, coule: 0 }; _a.copy(b).sub(a); _b.crossVectors(w, _a).multiplyScalar(0.5); c.va.sub(_b); c.vb.add(_b); this.corps.push(c); return c;
  }
  // tout ce qui reste tombe au sol
  tombe(o, v) { const R = []; if (o.forme[F.buste]) R.push([F.buste, F.brasG, F.avantG, F.mainG, F.brasD, F.avantD, F.mainD, F.tete].filter((f) => o.forme[f] && !(f === F.tete && o.masque & 1 << J.cou))); if (o.forme[F.bassin]) { if (o.masque & 1 << J.taille) R.push([F.bassin, F.queue].filter((f) => o.forme[f])); else if (R[0]) R[0].push(...[F.bassin, F.queue].filter((f) => o.forme[f])); } o.vivant = false; return R.map((L) => this.detache(o, L, v.clone().multiplyScalar(0.7 + Math.random() * 0.5), null, -1)).filter(Boolean); }
  boule(p, v, r, dt) { v.y -= 9.8 * dt; v.multiplyScalar(Math.exp(-0.15 * dt)); _d.copy(v).multiplyScalar(dt); const W = this.game.world; let choc = 0; for (let k = 0; k < 2 && _d.lengthSq() > 1e-10; k++) { if (!W.sweep(p, _d, r, _h)) { p.copy(_h.end); return choc; } const vn = v.dot(_h.normal); _c.copy(p).add(_d).sub(_h.end); p.copy(_h.end); if (vn < 0) { choc = Math.max(choc, -vn); v.addScaledVector(_h.normal, -vn * 1.22); v.multiplyScalar(0.8); } _d.copy(_c).addScaledVector(_h.normal, -_c.dot(_h.normal)); this.sol = _h.normal.y > 0.5; } return choc; }
  update(dt) {
    const S = this.level.sang, g = this.game; for (const c of this.corps) {
      if (c.dort) continue; c.t += dt; const pas = Math.min(2, Math.ceil(dt / 0.02)), h = dt / pas; let choc = 0; for (let i = 0; i < pas; i++) { choc = Math.max(choc, this.boule(c.a, c.va, c.r, h), this.boule(c.b, c.vb, c.r, h)); _a.copy(c.b).sub(c.a); const l = _a.length() || 1e-4, e = (l - c.lg) / l * 0.5; c.a.addScaledVector(_a, e); c.b.addScaledVector(_a, -e); _b.copy(c.vb).sub(c.va); const k = _b.dot(_a) / (l * l) * 0.5; c.va.addScaledVector(_a, k); c.vb.addScaledVector(_a, -k); }
      // l'orientation suit le bâton
      _n.copy(c.b).sub(c.a).normalize(); _a.copy(c.ax).applyQuaternion(c.q); _q.setFromUnitVectors(_a, _n); c.q.premultiply(_q).normalize(); _a.copy(c.la).applyQuaternion(c.q); _b.copy(c.a).sub(_a); _m2.compose(_b, c.q, _s.set(1, 1, 1)); for (const e of c.L) { this.M[e.f].setMatrixAt(c.o.k, _m.multiplyMatrices(_m2, e.m)); this.M[e.f].instanceMatrix.needsUpdate = true; }
      const vit = Math.max(c.va.length(), c.vb.length()); if (choc > 1.1) { _a.copy(c.a).add(c.b).multiplyScalar(0.5); g.audio.play('chair_sol', { pos: _a, vol: Math.min(1, choc * 0.22), max: 14 }); if (S && c.n !== 0) { S.eclabousse(_a, HAUT, Math.min(14, 3 + choc * 3 | 0), { vit: 1 + choc * 0.35, cone: 1.1, taille: 0.008 }); S.tache(_h.point, _h.normal, { r: 0.12 + 0.05 * choc, cell: 4 + (Math.random() * 4 | 0), prof: 0.14 }); } }
      if (S && c.t - c.coule > 0.09 && c.t < 1.3 && vit > 0.8) { c.coule = c.t; S.eclabousse(c.a, _n.negate(), 2, { vit: 0.7, cone: 0.6, taille: 0.009, trace: 0.5 }); }
      c.calme = vit < 0.35 ? c.calme + dt : 0; if (c.calme > 0.4 || c.t > 7) { c.dort = true; const gros = c.L.some((e) => e.f === F.buste || e.f === F.bassin); if (S) { S.flaque(c.a, gros ? 0.62 + Math.random() * 0.25 : 0.26 + Math.random() * 0.12, gros ? 14 : 8); if (gros) S.flaque(c.b, 0.5, 18); } }
      if (c.a.y < g.world.killY) c.dort = true; g.world.lightAt(_a.copy(c.a).setY(c.a.y + 0.05), this.col ??= new THREE.Color()); for (const e of c.L) { this.M[e.f].I.iPro.setXYZ(c.o.k, this.col.r, this.col.g, this.col.b); this.M[e.f].I.iPro.needsUpdate = true; }
    }
  }
  // un morceau reçoit un coup (main qui balaie)
  pousse(p, v, r = 0.16) { for (const c of this.corps) { const d = Math.min(c.a.distanceTo(p), c.b.distanceTo(p)); if (d < r + c.r) { c.dort = false; c.calme = 0; c.t = Math.min(c.t, 4); (c.a.distanceTo(p) < c.b.distanceTo(p) ? c.va : c.vb).addScaledVector(v, 0.5).clampLength(0, 5); } } }
  dispose() { for (const m of this.M) { m.removeFromParent(); m.dispose(); } this.mat.dispose(); }
}
