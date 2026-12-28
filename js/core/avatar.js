// Le singe-doudou que l'on incarne (et celui des amis et des bots), et les monstres du mode « Be The Monster » : même squelette, autres mesures.
// Les os sont calculés à la main à partir de la tête et des deux mains (cinématique inverse).
import * as THREE from 'three';
import { peluche } from './materials.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M = () => new THREE.Matrix4();
export const B = { tete: 0, corps: 1, brasG: 2, brasD: 3, avantG: 4, avantD: 5, mainG: 6, mainD: 7, doigtsG: 8, doigtsD: 9, pouceG: 10, pouceD: 11, queue1: 12, queue2: 13, machoire: 14 };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// mesures de chaque modèle, dans sa pose de repos (les mêmes que dans tools/singe.py, tools/monstre.py et tools/bucheron.py)
const MESURES = {
  singe: {
    SH: V(0.158, -0.205, 0.06), DIR: V(0.72, -0.62, -0.31).normalize(), L1: 0.27, L2: 0.27, cou: V(0, -0.1, 0.06), torse: V(0, -0.15, 0), poignet: 0.075, FING: V(0.002, 0, -0.034), POUCE: V(-0.004, 0.036, 0.02), Q1: V(0, -0.47, 0.17), Q2: V(0, -0.47, 0.35), penche: 0.055, os: 14,
    bras: (t, d) => 1 - ss(0.08, 0.11, d), nuque: (p) => ss(-0.2, -0.13, p.y) * 0.6, queue: (p) => ss(0.205, 0.25, p.z), queue2: (p) => ss(-0.47, -0.36, p.y), pouce: (p) => ss(0.056, 0.07, p.y) * ss(0.03, 0, p.z), doigts: (p) => ss(-0.028, -0.052, p.z),
  },
  monstre: {
    SH: V(0.235, -0.2, 0.13), DIR: V(0.66, -0.68, -0.32).normalize(), L1: 0.36, L2: 0.36, cou: V(0, -0.07, 0.12), torse: V(0, -0.17, 0.03), poignet: 0.115, FING: V(0.003, 0, -0.05), POUCE: V(-0.006, 0.06, 0.018), Q1: V(0, -0.58, 0.3), Q2: V(0.01, -0.59, 0.45), penche: 0.04, os: 15, gueule: V(0, -0.05, 0.1), oeil: V(0.061, 0.014, -0.14),
    bras: (t, d) => 1 - ss(0.11 + 0.12 * ss(0.08, 0.2, t), 0.15 + 0.15 * ss(0.08, 0.2, t), d), nuque: (p) => ss(-0.16, -0.05, p.y) * (1 - ss(0.17, 0.26, p.z)) * 0.6, queue: (p) => ss(0.3, 0.37, p.z) * ss(-0.5, -0.55, p.y), queue2: (p) => ss(0.4, 0.5, p.z), pouce: (p) => ss(0.084, 0.106, p.y) * ss(0.05, 0.01, p.z), doigts: (p) => ss(-0.04, -0.07, p.z),
  },
};
MESURES.bucheron = { ...MESURES.monstre, SH: V(0.25, -0.2, 0.13), gueule: V(0, -0.055, 0.11), fend: 0.55, oeil: V(0.058, 0.012, -0.125) };
for (const k of Object.values(MESURES)) k.CHEST = k.cou.clone().add(k.torse);

const _x = V(), _y = V(), _z = V();
function basis(out, origin, dir, pole, len = 1) { // repère dont l'axe Y suit « dir »
  _y.copy(dir); _x.crossVectors(pole, _y); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0).cross(_y); _x.normalize(); _z.crossVectors(_x, _y);
  return out.makeBasis(_x, _y.multiplyScalar(len), _z).setPosition(origin);
}
const side = (v, s) => V(v.x * s, v.y, v.z);
const POLE = V(0.5, -0.35, 0.8);

const MODELES = {}; // géométrie et pose de repos de chaque modèle
export function prepare(geo, nom = 'singe') {
  const K = MESURES[nom], { SH, DIR, L1, CHEST, FING, POUCE, Q1, Q2 } = K, P = geo.attributes.position, T = geo.attributes._part, n = P.count, SI = new Uint8Array(n * 4), SW = new Float32Array(n * 4), p = V(), r = V();
  const put = (i, list) => { let k = 0, t = 0; for (const [, w] of list) t += w; for (const [b, w] of list) if (w > 0.001 && k < 4) { SI[i * 4 + k] = b; SW[i * 4 + k] = w / t; k++; } };
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(P, i); const part = Math.round(T.getX(i));
    if (part >= 16) put(i, [[B.corps, 1]]); // ce que l'on porte sur le dos ne se tord pas
    else if (part === 7 || part === 9 || part === 13) put(i, [[K.gueule ? B.machoire : B.tete, 1]]);
    else if (part === 0 || (part > 3 && part !== 10 && part !== 11 && part !== 12)) put(i, [[B.tete, 1]]);
    else if (part === 1 || part === 12) {
      const s = p.x < 0 ? -1 : 1, D = side(DIR, s); r.copy(p).sub(side(SH, s)); const t = r.dot(D), d = Math.sqrt(Math.max(0, r.lengthSq() - t * t));
      const arm = ss(-0.02, 0.07, t) * K.bras(t, d), fore = ss(L1 - 0.05, L1 + 0.05, t), tail = K.queue(p), t2 = K.queue2(p), hd = K.nuque(p);
      if (tail > 0) put(i, [[B.corps, 1 - tail], [B.queue1, tail * (1 - t2)], [B.queue2, tail * t2]]);
      else put(i, [[B.corps, (1 - arm) * (1 - hd)], [B.tete, (1 - arm) * hd], [s < 0 ? B.brasG : B.brasD, arm * (1 - fore)], [s < 0 ? B.avantG : B.avantD, arm * fore]]);
    } else {
      const d = part === 3 || part === 11, th = K.pouce(p), f = K.doigts(p) * (1 - th);
      put(i, [[d ? B.mainD : B.mainG, 1 - th - f], [d ? B.doigtsD : B.doigtsG, f], [d ? B.pouceD : B.pouceG, th]]);
    }
  }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
  const rest = Array.from({ length: K.os }, M);
  rest[B.corps].makeTranslation(CHEST);
  for (const s of [-1, 1]) {
    const S = side(SH, s), D = side(DIR, s), pole = side(POLE, s), k = s < 0 ? 0 : 1;
    basis(rest[B.brasG + k], S, D, pole); basis(rest[B.avantG + k], S.clone().addScaledVector(D, L1), D, pole);
    rest[B.doigtsG + k].makeTranslation(FING.x * s, FING.y, FING.z); rest[B.pouceG + k].makeTranslation(POUCE.x * s, POUCE.y, POUCE.z);
  }
  rest[B.queue1].makeTranslation(Q1); rest[B.queue2].makeTranslation(Q2); if (K.gueule) rest[B.machoire].makeTranslation(K.gueule);
  MODELES[nom] = { geometry: geo, inverses: rest.map((m) => m.clone().invert()), K };
}
export const ready = (nom = 'singe') => !!MODELES[nom];
export const modele = (nom = 'singe') => MODELES[nom];

const _s = V(), _w = V(), _e = V(), _d = V(), _p = V(), _t = V(), _m = M(), _m2 = M(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _eu = new THREE.Euler(), ONE = V(1, 1, 1), UP = V(0, 1, 0);

export class Avatar {
  constructor({ fur = 0x9a6a45, skin = 0xf3dcc0, motif = 0, local = false, modele = 'singe', material = null } = {}) {
    const { geometry, inverses, K } = MODELES[modele]; this.K = K; this.modele = modele; this.material = material || peluche({ fur, fur2: skin, motif });
    this.bones = Array.from({ length: K.os }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; return b; });
    this.skeleton = new THREE.Skeleton(this.bones, inverses);
    this.mesh = new THREE.SkinnedMesh(geometry, this.material); this.mesh.bind(this.skeleton, M()); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false;
    this.root = new THREE.Group(); this.root.add(this.mesh);
    // points d'attache des cosmétiques
    this.anchor = { tete: new THREE.Group(), dos: new THREE.Group() };
    for (const a of Object.values(this.anchor)) { a.matrixAutoUpdate = false; this.root.add(a); }
    this.head = V(); this.quat = new THREE.Quaternion(); this.hands = [{ p: V(), q: new THREE.Quaternion(), curl: 0.2 }, { p: V(), q: new THREE.Quaternion(), curl: 0.2 }];
    this.bodyYaw = 0; this.bodyQuat = new THREE.Quaternion(); this.vel = V(); this.lean = V(); this.lastHead = V(); this.wag = 0;
    this.blinkAt = 1 + Math.random() * 4; this.t = Math.random() * 9; this.lids = 0.3; this.mouth = 0; this.cri = 0; this.gueule = 0; this.scale = 1; this.first = true;
    this.local = local; this.material.uniforms.uHideHead.value = local ? 1 : 0; if (local) this.anchor.tete.visible = false;
  }
  setLook({ fur, skin, motif }) { const u = this.material.uniforms; if (fur !== undefined) u.uFur.value.set(fur); if (skin !== undefined) u.uSkin.value.set(skin); if (motif !== undefined) u.uMotif.value = motif; }

  // assis dans un manège (siege : la place, une matrice) : le corps se calcule dans le repère de la place, puis on le pose dessus
  update(dt) {
    const S = this.siege; if (!S) return this.os(dt); const M = [this, this.hands[0], this.hands[1]], p = [this.head, M[1].p, M[2].p], q = [this.quat, M[1].q, M[2].q]; _m3.copy(S).invert(); _q3.setFromRotationMatrix(S).invert(); for (let i = 0; i < 3; i++) { GP[i].copy(p[i]); GQ[i].copy(q[i]); p[i].applyMatrix4(_m3); q[i].premultiply(_q3); }
    this.os(dt); for (const b of this.bones) b.matrixWorld.premultiply(S); for (const a of [this.anchor.tete, this.anchor.dos]) a.matrix.premultiply(S); for (let i = 0; i < 3; i++) { p[i].copy(GP[i]); q[i].copy(GQ[i]); }
  }
  os(dt) {
    const h = this.head, q = this.quat, sc = this.scale, { SH, L1, L2, CHEST, FING, POUCE, Q1, Q2 } = this.K; this.t += dt;
    if (this.first) { this.lastHead.copy(h); this.first = false; }
    // le corps suit le regard avec un peu de retard, et se penche avec la vitesse
    _d.set(0, 0, -1).applyQuaternion(q); _t.set(0, 1, 0).applyQuaternion(q);
    const fy = Math.atan2(-(_d.x + _t.x * Math.sign(-_d.y) * Math.abs(_d.y) * 0.6), -(_d.z + _t.z * Math.sign(-_d.y) * Math.abs(_d.y) * 0.6));
    let dy = fy - this.bodyYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.bodyYaw += dy * Math.min(1, dt * (Math.abs(dy) > 0.9 ? 12 : 5));
    if (dt > 0) { _p.copy(h).sub(this.lastHead).divideScalar(dt); if (_p.lengthSq() > 900) _p.set(0, 0, 0); this.vel.lerp(_p, Math.min(1, dt * 8)); } this.lastHead.copy(h);
    this.lean.lerp(_p.copy(this.vel).multiplyScalar(this.K.penche).clampLength(0, 0.42), Math.min(1, dt * 7));
    _q.setFromAxisAngle(UP, this.bodyYaw); _p.set(this.lean.z, 0, -this.lean.x); const a = _p.length(); if (a > 1e-4) { _q2.setFromAxisAngle(_p.divideScalar(a), a); _q.premultiply(_q2); }
    this.bodyQuat.copy(_q);
    _s.setScalar(sc);
    this.bones[B.tete].matrixWorld.compose(h, q, _s);
    // cou : un point sous la tête, pour que le corps pende naturellement
    const neck = V_neck.copy(this.K.cou).multiplyScalar(sc).applyQuaternion(q).add(h);
    const chest = V_ch.copy(this.K.torse).multiplyScalar(sc).applyQuaternion(_q).add(neck);
    const breath = 1 + Math.sin(this.t * 1.9) * 0.012; _s.set(sc, sc * breath, sc);
    const body = this.bones[B.corps].matrixWorld.compose(chest, _q, _s);
    for (const k of [0, 1]) {
      const s = k ? 1 : -1, H = this.hands[k];
      const S = V_s.set(SH.x * s, SH.y - CHEST.y, SH.z - CHEST.z).applyMatrix4(body);
      _w.set(0, 0, this.K.poignet * sc).applyQuaternion(H.q).add(H.p); _d.copy(_w).sub(S); let D = _d.length(); if (D < 0.02) { _d.set(s, -1, 0).normalize(); D = 0.02; } else _d.divideScalar(D);
      const l = Math.max(L1 * sc, D * 0.5005), hgt = Math.sqrt(Math.max(0, l * l - D * D * 0.25));
      _p.set(0.55 * s, -0.45, 0.75).applyQuaternion(_q); _p.addScaledVector(_d, -_p.dot(_d)).normalize();
      _e.copy(S).addScaledVector(_d, D * 0.5).addScaledVector(_p, hgt);
      const pole = _t.set(POLE.x * s, POLE.y, POLE.z).applyQuaternion(_q);
      _y2.copy(_e).sub(S).normalize(); scaled(basis(this.bones[B.brasG + k].matrixWorld, S, _y2, pole, l / (L1)), sc);
      _y2.copy(_w).sub(_e).normalize(); scaled(basis(this.bones[B.avantG + k].matrixWorld, _e, _y2, pole, l / (L2)), sc);
      _s.setScalar(sc); const hm = this.bones[B.mainG + k].matrixWorld.compose(H.p, H.q, _s);
      _q2.setFromAxisAngle(UP, H.curl * 1.35 * s); this.bones[B.doigtsG + k].matrixWorld.copy(hm).multiply(_m.compose(_p.set(FING.x * s, FING.y, FING.z), _q2, ONE));
      _q2.setFromEuler(_eu.set(-H.curl * 0.5, H.curl * 0.8 * s, 0)); this.bones[B.pouceG + k].matrixWorld.copy(hm).multiply(_m.compose(_p.set(POUCE.x * s, POUCE.y, POUCE.z), _q2, ONE));
    }
    // queue qui se balance
    const w1 = Math.sin(this.t * 2.3) * 0.18 + this.lean.x * 0.6, w2 = Math.sin(this.t * 2.3 - 0.9) * 0.28;
    _q2.setFromEuler(_eu.set(Math.min(0.5, this.vel.y * -0.06), w1, 0)); this.bones[B.queue1].matrixWorld.copy(body).multiply(_m.compose(_p.copy(Q1).sub(CHEST), _q2, ONE));
    _q2.setFromEuler(_eu.set(0, w2, w2 * 0.4)); this.bones[B.queue2].matrixWorld.copy(this.bones[B.queue1].matrixWorld).multiply(_m.compose(_p.copy(Q2).sub(Q1), _q2, ONE));
    if (this.K.gueule) {
      const G = this.K.gueule, f = this.K.fend, tete = this.bones[B.tete].matrixWorld; _q2.setFromEuler(_eu.set(-this.gueule * (f ? 0.3 : 1), 0, 0)); this.bones[B.machoire].matrixWorld.copy(tete).multiply(_m.compose(G, _q2, ONE));
      if (f) { _q2.setFromEuler(_eu.set(this.gueule * f, 0, 0)); tete.multiply(_m.compose(G, _q2, ONE)).multiply(_m.makeTranslation(-G.x, -G.y, -G.z)); } /* la souche se fend : c'est le haut du crâne qui se soulève */
    }
    // paupières de dormeur
    this.blinkAt -= dt; let lid = this.lids; if (this.blinkAt < 0.14) lid = 1; if (this.blinkAt < 0) this.blinkAt = 1.5 + Math.random() * 4.5;
    const u = this.material.uniforms; u.uLid.value += (lid - u.uLid.value) * Math.min(1, dt * 26); u.uMouth.value += (this.mouth - u.uMouth.value) * Math.min(1, dt * 18); if (u.uCri) u.uCri.value += (this.cri - u.uCri.value) * Math.min(1, dt * 16);
    if (u.uFlash.value > 0) u.uFlash.value = Math.max(0, u.uFlash.value - dt * 3);
    this.anchor.tete.matrix.copy(this.bones[B.tete].matrixWorld); this.anchor.dos.matrix.copy(body); this.anchor.tete.matrixWorldNeedsUpdate = this.anchor.dos.matrixWorldNeedsUpdate = true;
  }
  probe(c) { this.material.uniforms.uProbe.value.set(c.r, c.g, c.b); }
  dispose() { this.root.removeFromParent(); this.material.dispose(); this.skeleton.dispose(); }
}
const V_s = V(), V_neck = V(), V_ch = V(), _y2 = V(), _m3 = M(), _q3 = new THREE.Quaternion(), GP = [V(), V(), V()], GQ = [0, 1, 2].map(() => new THREE.Quaternion());
function scaled(m, s) { const e = m.elements; for (const c of [0, 8]) { e[c] *= s; e[c + 1] *= s; e[c + 2] *= s; } return m; } // épaisseur du bras à l'échelle
