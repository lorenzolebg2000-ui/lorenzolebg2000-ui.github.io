// Les autres singes (amis et ordinateurs) : avatar, nom au-dessus de la tête, ombre, et mouvement lissé à partir des poses reçues.
import * as THREE from 'three';
import { Avatar } from './avatar.js';
import { habille, PAR_ID } from './cosmetiques.js';
import { MOTIFS } from './materials.js';
import { COUL } from './ui3d.js';
import { Etiquette } from './etiquette.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
const r = (x, k = 100) => Math.round(x * k) / k;
// tout ce qui vient d'un autre ordinateur est vérifié avant d'être utilisé
export const propre = (t, n = 14) => (typeof t === 'string' ? t : '').replace(/[^\p{L}\p{N} _'-]/gu, '').trim().slice(0, n) || 'Doudou';
export function lookSur(l) { const o = l && typeof l === 'object' ? l : {}, id = (k) => (typeof o[k] === 'string' && PAR_ID[o[k]]?.r === k ? o[k] : null); return { fur: /^#[0-9a-f]{6}$/i.test(o.fur) ? o.fur : '#a8683c', motif: MOTIFS.includes(o.motif) ? o.motif : 'uni', tete: id('tete'), visage: id('visage'), dos: id('dos') }; }
// une pose = tête (position, rotation) puis chaque main (position par rapport à la tête, rotation, doigts)
export function encode(head, quat, hands) { const a = [r(head.x), r(head.y), r(head.z), r(quat.x, 1000), r(quat.y, 1000), r(quat.z, 1000), r(quat.w, 1000)]; for (const h of hands) a.push(r(h.p.x - head.x), r(h.p.y - head.y), r(h.p.z - head.z), r(h.q.x), r(h.q.y), r(h.q.z), r(h.q.w), r(h.curl, 10)); return a; }
export function poseSure(a) { if (!Array.isArray(a) || a.length !== 23) return false; for (let i = 0; i < 23; i++) if (typeof a[i] !== 'number' || !Number.isFinite(a[i]) || Math.abs(a[i]) > (i < 3 ? 400 : 3)) return false; return true; }

// assis dans un manège : la même pose, vue de la place, puis le manège et la place
export const poseAssise = (a) => Array.isArray(a) && a.length === 25 && poseSure(a.slice(0, 23)) && Math.max(Math.abs(a[0]), Math.abs(a[1]), Math.abs(a[2])) <= 3;

export class Singe {
  constructor(game, { nom = 'Doudou', look = {}, couleur = COUL.creme, etiquette = true, rang = 0, vip = false, og = false, yt = false, fl = false, createur = false } = {}) {
    this.game = game; const av = this.av = new Avatar({}); game.scene.add(av.root); game.sonde(av); this.ombre = game.fx.ombre(0.3); this.nom = nom; this.look = look; habille(av, look); av.head.set(0, -50, 0);
    if (etiquette) { this.etiq = new Etiquette(); game.scene.add(this.etiq); this.decrit({ nom, couleur, rang, vip, og, yt, fl, createur }); } this.sonDt = 0;
    this.reflet = game.level?.miroir || null; this.reflet?.reflete(av);
  }
  // ce que montre l'étiquette : { nom, couleur, rang, vip, og, yt, fl, createur }
  decrit(i) { this.nom = i.nom; this.coul = i.couleur; this.etiq?.regle(i); }
  habille(look) { this.look = look; habille(this.doudou || this.av, look); }
  // change de corps (la bête du mode « Be The Monster ») ; costume(null) rend le doudou
  costume(bete) { const d = this.av; if (this.bete) { this.bete.dispose(); this.bete = null; this.av = this.doudou; } if (bete) { this.doudou = this.av; this.bete = bete; this.av = bete.av; } const a = this.av; if (a !== d) { a.head.copy(d.head); a.quat.copy(d.quat); for (const i of [0, 1]) { a.hands[i].p.copy(d.hands[i].p); a.hands[i].q.copy(d.hands[i].q); } a.root.visible = d.root.visible; d.root.visible = false; } a.first = true; this.ombre.r = 0.3 * a.scale; }
  // après avoir bougé la tête et les mains de l'avatar
  suite(dt) {
    this.surcharge?.(dt); const av = this.av, P = this.game.player; (this.bete || av).update(dt); this.game.fx.poseOmbre(this.ombre, av.head, 0.6 * av.scale); if (!av.root.visible || this.assis) this.ombre.visible = false; const e = this.etiq; if (e) { e.position.copy(av.head); e.position.y += (av.porte?.dos?.name === 'ballons' ? 1.04 : av.porte?.tete ? 0.66 : this.bete ? 0.6 : 0.42) * av.scale; const d = e.position.distanceTo(P.head); e.visible = av.root.visible && !this.sansNom && d < 24 && d > 0.7; if (e.visible) { e.lookAt(P.head); e.scale.setScalar(Math.min(2.6, Math.max(0.62, d * 0.2))); e.voix(this.mic ? this.sourd ? 2 : 1 : 0, av.mouth); } }
  }
  montre(on) { on &&= !this.cache; this.av.root.visible = on; if (this.etiq) this.etiq.visible = on && !this.sansNom; if (!on) this.ombre.visible = false; }
  dispose() { this.parti = true; this.reflet?.oublie(this.av); if (this.bete) { this.bete.dispose(); this.bete = null; this.av = this.doudou; } this.game.oteSonde(this.av); this.av.dispose(); this.ombre.removeFromParent(); if (this.etiq) { this.etiq.dispose(); } }
}
const RETARD = 130; // on regarde les autres avec un tout petit retard : leurs gestes restent fluides
export class Distant extends Singe {
  constructor(game, opt) { super(game, opt); this.file = []; this.vu = 0; this.montre(false); }
  recu(a) { if (!poseSure(a) && !(poseAssise(a) && this.game.level?.attractions?.bonne(a[23], a[24]))) return; const t = performance.now(), F = this.file, d = F[F.length - 1]; if (d && t - d[0] < 12) d[1] = a; else F.push([t, a]); if (F.length > 14) F.shift(); if (!this.vu) { this.av.first = true; this.montre(true); } this.vu = t; }
  suitReseau(dt) {
    const F = this.file, t = performance.now() - RETARD; if (!F.length) return false; while (F.length > 2 && F[1][0] <= t) F.shift(); let A = F[0]; const B = F[1] || A, z = B[1]; if (A[1][23] !== z[23] || A[1][24] !== z[24]) A = B; /* il vient de s'asseoir, ou de se lever */ const k = B === A ? 1 : Math.min(1, Math.max(0, (t - A[0]) / Math.max(1, B[0] - A[0]))), a = A[1], b = B[1], av = this.av;
    const p = (i, o) => o.set(a[i] + (b[i] - a[i]) * k, a[i + 1] + (b[i + 1] - a[i + 1]) * k, a[i + 2] + (b[i + 2] - a[i + 2]) * k), q = (i, o) => { _qa.fromArray(a, i); _qb.fromArray(b, i); if (_qa.lengthSq() < 0.01) _qa.identity(); if (_qb.lengthSq() < 0.01) _qb.copy(_qa); o.slerpQuaternions(_qa.normalize(), _qb.normalize(), k); };
    if (_a.fromArray(a).distanceToSquared(_b.fromArray(b)) > 9) { av.first = true; av.head.copy(_b); } else p(0, av.head); q(3, av.quat); for (const i of [0, 1]) { const H = av.hands[i], o = 7 + i * 8; p(o, H.p).add(av.head); q(o + 3, H.q); H.curl = a[o + 7] + (b[o + 7] - a[o + 7]) * k; } void dt; this.place(z[23], z[24]); return true;
  }
  // la pose reçue est celle d'un joueur assis : on la repose sur sa place, là où elle est en ce moment sur cet ordinateur
  place(i, k) {
    const av = this.av, S = this.assis; if (i === undefined) { if (S) { this.assis = null; av.siege = null; av.first = true; } return; } if (S?.[0] !== i || S[1] !== k) { this.assis = [i, k]; av.first = true; av.bodyYaw = 0; }
    const m = av.siege = this.game.level.attractions.matrice(i, k, this.mSiege ??= new THREE.Matrix4()); _qa.setFromRotationMatrix(m); av.head.applyMatrix4(m); av.quat.premultiply(_qa); for (const H of av.hands) { H.p.applyMatrix4(m); H.q.premultiply(_qa); }
  }
  update(dt) { if (!this.suitReseau(dt)) return; this.suite(dt); }
}
