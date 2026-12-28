// Le parc d'attractions du lobby : dix manèges. On monte dedans, et on les conduit soi-même ou on laisse faire le robot.
// tours.js dit comment chaque manège bouge ; ici : le dessin, les passagers, les robots, les commandes, la place du joueur, le son et le réseau.
import * as THREE from 'three';
import { TOURS, VIVES, borne, plie } from './tours.js';
import { json } from '../core/fichiers.js';
import { glb } from '../core/level.js';
import { dyn } from '../core/materials.js';
import { encode } from '../core/singes.js';
import { Bouton, Dessin, police, rond, COUL, TITRE, FORT } from '../core/ui3d.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), { min, max, abs, hypot, sin, cos } = Math, al = Math.random, r2 = (x) => Math.round(x * 100) / 100, $ = (id) => document.getElementById(id);
const _v = V(), _w = V(), _d = V(), _f = V(), _p = V(), _m = M4(), _n = M4(), _r = M4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _c = new THREE.Color(), HAUT = V(0, 1, 0);
export const NB = 10, TETE = 0.6; // la tête, au-dessus de l'assise
// sp : le bouton spécial ; x, y : ce que font gauche/droite et avant/arrière quand on conduit ; bord : où flotte le tableau de bord au casque ; cle : les touches qui font autre chose que la vitesse et le sens
export const INFOS = [
  { nom: 'Le Dragon des Nuages', sp: 'Rugir !', x: 'sens', y: 'vitesse' }, { nom: 'La Grande Roue', sp: 'Feu d’artifice', x: 'sens', y: 'vitesse', bord: [0, 0.35, -0.5] }, { nom: 'Le Carrousel', sp: 'Au galop !', x: 'sens', y: 'vitesse', bord: [0.4, 0.35, -0.31] },
  { nom: 'Les Autos tamponneuses', sp: 'Turbo !', x: 'volant', y: 'volant', cle: ['Z Q S D', 'Rouler'], bord: [0.4, 0.32, -0.34] }, { nom: 'Les Chaises volantes', sp: 'La vague !', x: 'sens', y: 'vitesse' }, { nom: 'Le Drakkar', sp: 'Looping !', y: 'vitesse' }, { nom: 'La Tour de chute', sp: 'Lâcher !', y: 'hauteur', cle: ['Z S', 'Monter, descendre'] },
  { nom: 'Les Tasses folles', sp: 'Toupie !', x: 'tasse', y: 'vitesse', cle: ['Q D', 'Tourner la tasse'], bord: [0, 0.37, -0.5] }, { nom: 'Les Fusées', sp: 'Boost !', y: 'hauteur', cle: ['Z S', 'Monter, descendre'], bord: [0, 0.4, -0.35] }, { nom: 'Le Petit Train', sp: 'Tchou tchou !', x: 'sens', y: 'vitesse', bord: [0, 0.4, -0.31] }];
// la couleur de chaque exemplaire : les points « magenta » du modèle la prennent (rouge = bleu = l'ombre douce)
const TEINTE = { vpars: 'attribute vec3 aCoul;', vert: 'if(color.g < .02 && abs(color.r - color.b) < .03 && color.r > .03) vCol = aCoul*color.r;' };

// les manèges sans barrière : là, un mur cache vraiment les places (les barrières des autres sont des murs invisibles, on vise au travers)
const OUVERTS = [0, 2, 3, 7, 9], BRUITS = ['petard', 'rugir', 'klaxon', 'tchou', 'vent', 'rails', 'fusee'];

let pieces = null;
// les modèles, remis en vraies mesures (ils sont rangés serrés dans le fichier)
async function modeles() {
  if (pieces) return pieces; const P = {}, G = await glb('modeles/attractions.glb'); G.scene.updateMatrixWorld(true); G.scene.traverse((o) => { if (!o.isMesh) return; const s = o.geometry, a = s.attributes.position, T = new Float32Array(a.count * 3), g = new THREE.BufferGeometry(); for (let i = 0; i < a.count; i++) _v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).toArray(T, i * 3); g.setAttribute('position', new THREE.BufferAttribute(T, 3)); for (const k of ['normal', 'color']) g.setAttribute(k, s.attributes[k]); g.setIndex(s.index); P[o.name] = g; }); return (pieces = P);
}
export async function charge() { const [plan, P] = await Promise.all([json('assets/niveaux/manege.json'), modeles()]); return { plan, P }; }

// Plusieurs exemplaires d'une pièce, dessinés d'un coup
class Lot {
  constructor(geo, n, mat, teintes, loin = null) {
    const c = new Float32Array(n * 3), copie = (q) => { const g = new THREE.BufferGeometry(); for (const k in q.attributes) g.setAttribute(k, q.attributes[k]); g.setIndex(q.index); return g; }, g = this.pres = copie(geo); this.C = Array.from({ length: n }, (_, i) => teintes ? teintes[i % teintes.length] : '#ffffff'); this.C.forEach((t, i) => _c.set(t).toArray(c, i * 3)); this.a = new THREE.InstancedBufferAttribute(c, 3); g.setAttribute('aCoul', this.a); this.loin = loin ? copie(loin).setAttribute('aCoul', this.a) : g;
    const m = this.mesh = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.T = m.instanceMatrix.array; this.n = n;
  }
  met(k, m, teinte = null) { m.toArray(this.T, k * 16); if (teinte && teinte !== this.C[k]) { this.C[k] = teinte; _c.set(teinte).toArray(this.a.array, k * 3); this.a.needsUpdate = true; } }
  cache(k) { this.T.fill(0, k * 16, k * 16 + 16); this.T[k * 16 + 15] = 1; }
  fin() { this.mesh.instanceMatrix.needsUpdate = true; }
}

// La place où le joueur est assis : elle l'emporte avec le manège
class Place {
  constructor(A, M, k) { this.A = A; this.g = A.game; this.M = M; this.i = M.i; this.k = k; this.m = M4(); this.t = 0; this.tr = 0; this.vit = 0; this.vy = 0; this.leve = 0; this.p0 = V(); this.h0 = V(); this.y0 = 0; this.pret = false; this.sx = this.sy = 0; this.tx = this.ty = 0; this.recentre(); }
  // au casque : là où l'on regarde maintenant devient « tout droit »
  recentre() { const P = this.g.player; if (!this.g.vr) { this.y0 = 0; this.h0.set(0, 0, 0); return; } _f.set(0, 0, -1).applyQuaternion(P.headQuat); if (hypot(_f.x, _f.z) < 0.25) _f.set(0, _f.y > 0 ? -1 : 1, 0).applyQuaternion(P.headQuat); this.y0 = Math.atan2(-_f.x, -_f.z); this.h0.copy(P.headLocal); }
  pose(dt) {
    const { M, m, g } = this, P = g.player, e = P.ech; M.siege(this.k, m); _p.setFromMatrixPosition(m); if (this.t > 0 && dt > 0) { const v = min(40, _p.distanceTo(this.p0) / dt), k = min(1, dt * 7); this.vit += (v - this.vit) * k; this.vy += ((_p.y - this.p0.y) / dt - this.vy) * k; } this.p0.copy(_p); this.t += dt;
    P.rig.quaternion.setFromRotationMatrix(m).multiply(_q.setFromAxisAngle(HAUT, -this.y0)); _v.set(0, TETE * e, 0).applyMatrix4(m); P.rig.position.copy(this.h0).multiplyScalar(-e).applyQuaternion(P.rig.quaternion).add(_v); this.leve += ((this.vy < -2.6 && M.haut > 3 ? 1 : 0) - this.leve) * min(1, dt * 5);
  }
  // à l'écran : les mains tiennent la barre, et se lèvent toutes seules dans les descentes
  mains(dt) {
    const P = this.g.player, k = this.tenu ? 1 - Math.exp(-12 * dt) : 1; this.tenu = true; for (const h of P.hands) { const s = h.i ? 1 : -1; this.M.prise(_v, s, this.k); _v.y -= TETE; _v.lerp(_w.set(s * 0.3, 0.16 + sin(this.g.time * 9 + h.i * 2) * 0.03, -0.34), this.leve); h.localPos.lerp(_v, k); _q.setFromEuler(_e.set(-0.5 + this.leve, 0, 0)); h.localQuat.slerp(_q, k); }
  }
  // avancer, reculer, gauche, droite. On relâche d'abord la touche qui servait à marcher
  pousse(x, y, dt) {
    const M = this.M, I = INFOS[this.i]; if (!this.pret) { if (abs(x) < 0.25 && abs(y) < 0.25) this.pret = true; else return; } const pris = M.manche(x, y, dt, this.k), cran = (v, a, t) => { const s = v > 0.6 ? 1 : v < -0.6 ? -1 : 0; if (s !== this[a]) { this[a] = s; this[t] = 0.6; return s; } if (s && (this[t] -= dt) < 0) { this[t] = 0.45; return s; } return 0; };
    if (!pris) { const s = cran(y, 'sy', 'ty'); if (s) this.A.vitesse(M, s); } else if (M.m && !M.on && y > 0.6 && this.i !== 6) this.A.ordre(M, 'on', 1); /* (la tour, elle, monte et descend sans ça) */ if (I.x === 'sens' && M.m) { const s = cran(x, 'sx', 'tx'); if (s && s !== M.d) this.A.ordre(M, 'd', s); }
  }
  action() { this.A.special(this.M, this.k); }
  bascule() { if (this.M.m) this.A.robot(this.M); else this.A.conduit(this.M); }
  marche() { this.A.presse('marche'); }
  descend() { this.A.descend(); }
  quitte() { this.A.quitte(); }
  // la pose du corps, vue de la place : les autres joueurs la reposent sur la leur
  encode() { const me = this.g.me; _m.copy(this.m).invert(); _q2.setFromRotationMatrix(this.m).invert(); _w.copy(me.head).applyMatrix4(_m); _v.copy(_w).clampLength(0, 2.5); _d.copy(_v).sub(_w); /* (qui se lève et marche dans sa chambre reste près de son siège) */ return [...encode(_v, _q.copy(_q2).multiply(me.quat), me.hands.map((h, i) => ({ p: MAINS[i].p.copy(h.p).applyMatrix4(_m).add(_d), q: MAINS[i].q.copy(_q2).multiply(h.q), curl: h.curl }))), this.i, this.k]; }
}
const MAINS = [0, 1].map(() => ({ p: V(), q: new THREE.Quaternion() }));

// Un tableau de boutons en relief : celui du pupitre, et le tableau de bord au casque
class Tableau {
  constructor(A, L, { portee = 3.4, titre, fond }) { // L : { bouton: [x, y, largeur, hauteur, taille du texte] } ; fond : la plaque qui cache les boutons peints du pupitre
    const g = A.game; this.A = A; this.o = new THREE.Group(); this.o.visible = false; A.level.root.add(this.o); this.B = {}; this.sig = ''; if (fond) { const f = new THREE.Mesh(new THREE.PlaneGeometry(...fond), new THREE.MeshBasicMaterial({ color: COUL.nuit })); f.position.z = -0.022; this.o.add(f); }
    for (const k in L) { const [x, y, w, h, s = 0.5] = L[k], b = this.B[k] = new Bouton(g, { w, h, d: min(0.05, h * 0.4), texte: '', size: s, presse: () => A.presse(k), delai: 0.3, portee }); b.position.set(x, y, 0); this.o.add(b); if (w < 0.2) b.marge = 0.006; }
    const [x, y, w, h] = titre; this.titre = new Dessin({ w, h, px: w > 0.8 ? 1024 : 768 }); this.titre.position.set(x, y, 0.002); this.o.add(this.titre);
  }
  maj(M) {
    const A = this.A, a = A.etat(M), sig = `${M.i}${JSON.stringify(a)}`; if (sig === this.sig) return; this.sig = sig; for (const k in this.B) { const b = this.B[k], [t, c, on = true] = a.B[k] || ['', COUL.or, false]; b.visible = b.actif = on; if (on) { b.texte(t, c); b.aide = a.aides[k] || t; } }
    this.titre.refait((c, w, h) => { c.fillStyle = 'rgba(36,34,77,.92)'; rond(c, 2, 2, w - 4, h - 4, h * 0.24); c.fill(); let px = h * 0.46; do { c.font = police(TITRE, px); px -= 2; } while (c.measureText(a.nom).width > w * 0.9); c.fillStyle = COUL.or; c.fillText(a.nom, w / 2, h * 0.31); c.font = police(FORT, h * 0.26); c.textAlign = 'left'; const l = c.measureText(a.dit).width, r = h * 0.075, tout = l + r * 16; let x = (w - tout) / 2; c.fillStyle = COUL.creme; c.fillText(a.dit, x, h * 0.75); x += l + r * 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(x + i * r * 2.9, h * 0.75, r, 0, 7); c.fillStyle = i < a.v ? COUL.or : 'rgba(255,244,220,.25)'; c.fill(); } c.textAlign = 'center'; });
  }
}

export class Attractions {
  constructor(level, { plan, P }) {
    const L = this.level = level, g = this.game = level.game, W = g.world, f = plan.ile.f * Math.PI / 180; this.plan = plan; this.pieces = P; this.ile = M4().makeRotationY(-f).setPosition(plan.ile.r * sin(f), 0, -plan.ile.r * cos(f)); this.inv = this.ile.clone().invert(); this.c = V().setFromMatrixPosition(this.ile); this.tous = []; this.S = null; this.occupe_ = false; this.tick = 0; this.te = -99; this.tu = 0; this.dedans = false; this.dit = false; this.pup = -1; this.gens = new Map();
    this.mats = Array.from({ length: NB + 1 }, () => dyn({ vertexColors: true, gloss: 0.12, rim: 0.2, chunk: TEINTE })); this.M = TOURS.map((T, i) => new T(this, i)); this.passagers = this.M.map((M, i) => this.lot('passager', M.places, i, ['#a8683c'], 'passager_loin'));
    const n = NB; this.rob = { corps: this.lot('robot', n, NB, VIVES), tete: this.lot('robot_tete', n, NB, VIVES), bras: this.lot('robot_bras', 2 * n, NB, VIVES.flatMap((c) => [c, c])) }; this.robots = this.M.map((M, i) => { const m = L.at('robot' + i); return { p: m.p, y0: m.yaw, y: m.yaw, v: 0, pi: 0, coucou: 0, z: al() * 2, t: al() * 9 }; }); this.pupitres = this.M.map((M, i) => { const m = L.at('pupitre' + i); return { p: m.p, yaw: m.yaw }; });
    this.M.forEach((M, i) => { M.on0 = M.on; M.tc = -9; M.seul = 0; M.np = M.phase().length; M.dist = 99; M.son_ = 0; this.lumiere(this.mats[i], i === 0 ? L.at('sortie2').p : i === 3 ? _v.copy(M.centre).setY(1) : L.at('sortie' + i).p); }); this.lumiere(this.mats[NB], L.at('sortie2').p);
    const O = this.ombre = new THREE.InstancedMesh(g.fx.ombreG, g.fx.ombreM, 48); O.frustumCulled = false; O.renderOrder = 1; O.visible = false; L.root.add(O); this.solides(); this.zone();
    this.pupitre = new Tableau(this, { monter: [-0.3, 0.075, 0.6, 0.185, 0.42], robot: [0.165, 0.075, 0.28, 0.185, 0.4], moi: [0.465, 0.075, 0.28, 0.185, 0.4], moins: [-0.5, -0.125, 0.2, 0.165, 0.6], plus: [-0.1, -0.125, 0.2, 0.165, 0.6], marche: [0.165, -0.125, 0.28, 0.165, 0.36], sens: [0.465, -0.125, 0.28, 0.165, 0.34], special: [0, -0.305, 1.2, 0.145, 0.56] }, { titre: [0, 0.272, 1.22, 0.175], fond: [1.31, 0.79] });
    this.bord = new Tableau(this, { robot: [-0.2, 0.046, 0.125, 0.08, 0.36], moi: [-0.067, 0.046, 0.125, 0.08, 0.36], moins: [0.067, 0.046, 0.125, 0.08, 0.6], plus: [0.2, 0.046, 0.125, 0.08, 0.6], special: [-0.2, -0.046, 0.125, 0.08, 0.36], marche: [-0.067, -0.046, 0.125, 0.08, 0.36], sens: [0.067, -0.046, 0.125, 0.08, 0.36], descendre: [0.2, -0.046, 0.125, 0.08, 0.34] }, { portee: 1.4, titre: [0, 0.137, 0.53, 0.084] }); this.ecran();
    this.vites = ['embarque0', 'embarque1'].filter((n) => L.mark[n]).map((n) => { const m = L.at(n), b = new Bouton(g, { w: 1.42, h: 0.36, d: 0.06, texte: 'Monter à bord !', couleur: COUL.vert, size: 0.5, presse: () => this.monte(0), delai: 0.6, portee: 5 }); b.position.copy(m.p); b.rotation.y = m.yaw; b.aide = `Monter : ${INFOS[0].nom}`; b.visible = false; L.root.add(b); return b; }); // dans le passage, sous la gare
  }
  lot(nom, n, i, teintes, loin) { const g = this.pieces[nom]; if (!g) console.warn('pièce absente', nom); const l = new Lot(g || new THREE.BoxGeometry(0.1, 0.1, 0.1), n, this.mats[i], teintes, this.pieces[loin]); this.level.root.add(l.mesh); this.level.jetables.push(this.mats[i], l.pres, l.loin); this.tous.push(l); return l; }
  // la lumière cuite du sol, une fois pour toutes : rien ne change d'éclairage ici
  lumiere(mat, p) { const c = this.game.world.lightAt(_v.copy(p).setY(p.y + 0.4), _c), m = max(c.r, c.g, c.b, 0.001), s = borne(m, 0.24, 1.5); mat.uniforms.uProbe.value.set(c.r / m * s * 0.65 + s * 0.35, c.g / m * s * 0.65 + s * 0.35, c.b / m * s * 0.65 + s * 0.35); }

  // --- qui est où ---
  get chef() { return this.level.chef; }
  get moi() { return this.game.net.id; }
  qui(i, k) { const S = this.S; if (S && S.i === i && S.k === k) return this.moi; for (const j of this.game.net.J.values()) { const a = j.singe?.assis; if (a && a[0] === i && a[1] === k) return j.id; } return -1; }
  occupe(i, k) { return this.qui(i, k) >= 0; }
  // une tasse a plusieurs places : c'est le plus petit numéro qui la fait tourner
  maitre(i, t) { let q = -1; for (let k = t * 3; k < t * 3 + 3; k++) { const a = this.qui(i, k); if (a >= 0 && (q < 0 || a < q)) q = a; } return q; }
  assis(i) { if (this.S?.i === i) return true; for (const j of this.game.net.J.values()) if (j.singe?.assis?.[0] === i) return true; return false; }
  // la place d'un autre joueur, pour son avatar
  matrice(i, k, m) { return this.M[i]?.siege(k, m) || null; }
  bonne(i, k) { return Number.isInteger(i) && Number.isInteger(k) && i >= 0 && i < NB && k >= 0 && k < this.M[i].places; }
  // y a-t-il quelqu'un sur la voie du petit train ?
  devant(M) { const R = M.c.R, a = M.d > 0 ? M.a : M.a - M.c.pas * M.c.n / R; for (const c of this.game.net.cibles()) { if (c.local ? this.S : c.singe?.assis) continue; _v.copy(c.head).applyMatrix4(this.inv); if (_v.y > 3 || _v.y < -0.5 || abs(hypot(_v.x, _v.z) - R) > 1) continue; const d = plie(Math.atan2(_v.x, _v.z) - a) * R * M.d; if (d > 0.3 && d < 3.8) return true; } return false; }

  // --- les commandes ---
  // un ordre : m (1 : moi, 0 : le robot), on, v (1 à 5), d (le sens), sp (le bouton spécial)
  ordre(M, k, v = 0, dire = true) {
    M.tc = this.game.time; M.seul = 0; if (k === 'm') { M.m = v ? 1 : 0; if (!M.m) { M.v = 3; M.d = 1; M.t = M.on ? min(max(M.t, 14), M.dure) : 3; } } else if (k === 'on') M.on = v ? 1 : 0; else if (k === 'v') M.v = borne(v | 0, 1, 5); else if (k === 'd') M.d = v < 0 ? -1 : 1; else if (k === 'sp') { M.special(v); this.effet(M, v); } else return; if (dire) this.game.net.evt('ma', [M.i, k, v]);
  }
  conduit(M, on = 1) { if (!M.m) { this.ordre(M, 'm', 1); if (on !== null && M.on !== on) this.ordre(M, 'on', on); if (this.S) this.game.hud.vide(); this.game.hud.dit('C’est toi qui conduis !', { dur: 1.8, couleur: COUL.or }); this.game.audio.play('valide', { vol: 0.5 }); } }
  robot(M) { if (!M.m) return; this.ordre(M, 'm', 0); if (this.S) this.game.hud.vide(); this.game.hud.dit('Le robot reprend les commandes.', { dur: 1.8 }); this.robots[M.i].coucou = 2; }
  vitesse(M, s) { if (!M.m) { if (s > 0) this.conduit(M); return; } if (s > 0) { if (!M.on) this.ordre(M, 'on', 1); else if (M.v < 5) this.ordre(M, 'v', M.v + 1); else return; } else if (M.v > 1) this.ordre(M, 'v', M.v - 1); else if (M.on) this.ordre(M, 'on', 0); else return; this.game.audio.play('tic', { vol: 0.6, rate: 0.8 + M.v * 0.12 }); }
  special(M, k = -1) { const t = this.game.time; if (t - (M.ts || -9) < 1.2) return; M.ts = t; this.ordre(M, 'sp', k); }
  // un bouton du pupitre, du tableau de bord ou de l'écran
  presse(k) {
    const M = this.S ? this.S.M : this.M[this.pup]; if (!M) return;
    if (k === 'monter') this.monte(M.i); else if (k === 'descendre') this.descend(); else if (k === 'robot') this.robot(M); else if (k === 'moi') this.conduit(M); else if (k === 'plus') this.vitesse(M, 1); else if (k === 'moins') { if (M.m) this.vitesse(M, -1); else { this.conduit(M, null); this.ordre(M, 'v', M.v - 1); } } else if (k === 'marche') { const on = M.on ? 0 : 1; if (M.m) this.ordre(M, 'on', on); else this.conduit(M, on); } else if (k === 'sens') { const d = -M.d; this.conduit(M); this.ordre(M, 'd', d); } else if (k === 'special') this.special(M, this.S ? this.S.k : -1);
  }
  // ce que montrent les tableaux : [texte, couleur, visible]
  etat(M) {
    const I = INFOS[M.i], m = M.m, S = this.S, marche = M.i === 6 ? M.on ? 'En bas' : 'En haut' : M.on ? 'Arrêter' : 'Démarrer';
    return { nom: I.nom, v: M.v, dit: m ? M.on ? S ? 'Tu conduis' : this.assis(M.i) ? 'Un joueur conduit' : 'Conduit à la main' : 'À l’arrêt' : M.on ? 'Le robot conduit' : 'On embarque !', B: { monter: ['Monter à bord', COUL.vert], descendre: ['Descendre', COUL.rose], robot: ['Robot', m ? COUL.lavande : COUL.or], moi: ['Moi', m ? COUL.or : COUL.lavande], moins: ['−', COUL.bleu], plus: ['+', COUL.bleu], marche: [marche, M.on ? COUL.rouge : COUL.vert], sens: [M.d > 0 ? 'Sens' : 'Sens inverse', COUL.lavande, I.x === 'sens' || I.x === 'tasse' || M.i === 8], special: [I.sp, COUL.rose] }, aides: { robot: 'Laisser le robot conduire', moi: 'Conduire toi-même', moins: 'Moins vite', plus: 'Plus vite', sens: 'Changer de sens' } };
  }
  // les boutons à plat, sur l'écran : on les touche du doigt, et au clavier ils montrent la touche
  ecran() {
    const E = this.dom = $('bord'); if (!E) return; this.vieux = ''; E.hidden = true; E.innerHTML = '<b></b><div></div>'; this.btn = {}; for (const [k, t] of [['robot', 'E'], ['moi', 'E'], ['cle', ''], ['moins', 'S'], ['jauge', ''], ['plus', 'Z'], ['marche', 'R'], ['sens', 'Q D'], ['special', 'F'], ['descendre', 'Espace']]) { const vue = k === 'jauge' || k === 'cle', b = this.btn[k] = document.createElement(vue ? 'span' : 'button'); b.className = 'b-' + k; if (!vue) { b.type = 'button'; b.innerHTML = `<span></span>${t ? `<kbd>${t}</kbd>` : ''}`; let vu = 0; const f = (e) => { e.preventDefault(); e.stopPropagation(); if (performance.now() - vu < 250) return; vu = performance.now(); this.presse(k); }; b.addEventListener('touchstart', f, { passive: false }); b.addEventListener('click', f); } E.lastChild.append(b); }
  }
  ecranMaj(M) {
    if (!this.dom) return; const on = !!this.S && !this.game.vr; if (this.dom.hidden === on) { this.dom.hidden = !on; document.body.classList.toggle('bord', on); document.body.classList.toggle('bas', on && !this.game.tactile); this.dom.classList.toggle('doigt', !!this.game.tactile); const s = $('b-saut'); if (s) s.textContent = on ? 'Descendre' : 'Saut'; } if (!on) { this.vieux = ''; return; } const I = INFOS[M.i], clic = this.game.tactile || !!this.game.flat.sansVerrou, touche = clic || I.y === 'vitesse', a = this.etat(M), sig = JSON.stringify([M.i, a, clic]); if (sig === this.vieux) return; this.vieux = sig; /* (souris prise par le jeu : on ne montre que ce qui a une touche) */
    this.dom.firstChild.textContent = `${a.nom} : ${a.dit.charAt(0).toLowerCase()}${a.dit.slice(1)}`; for (const k in this.btn) { const b = this.btn[k]; if (k === 'cle') { b.hidden = !I.cle || clic; if (I.cle) b.innerHTML = `<kbd>${I.cle[0]}</kbd> ${I.cle[1]}`; continue; } if (k === 'jauge') { b.hidden = !touche; b.innerHTML = [1, 2, 3, 4, 5].map((i) => `<i${i <= a.v ? ' class="on"' : ''}></i>`).join(''); continue; } const [t, c, vu = true] = a.B[k]; b.hidden = !vu || ((k === 'plus' || k === 'moins') && !touche) || (k === 'sens' && !clic && I.x !== 'sens'); b.firstChild.textContent = t; b.style.background = c; const q = b.querySelector('kbd'); if (q && k === 'sens') q.hidden = I.x !== 'sens'; if (q && (k === 'plus' || k === 'moins')) q.hidden = I.y !== 'vitesse'; if (q && (k === 'robot' || k === 'moi')) q.hidden = (k === 'moi') === !!M.m; b.title = a.aides[k] || t; }
  }

  // --- monter et descendre ---
  monte(i, k = -1) {
    const g = this.game, P = g.player, M = this.M[i]; if (this.S || this.occupe_ || P.frozen || g.occupe || g.etat !== 'jeu') return; if (g.bete || P.ech !== 1) return g.hud.dit('Reprends d’abord ta taille normale pour monter !'); if (k < 0 || !M.libre(k)) k = M.mieux(P.head); if (k < 0) return g.hud.dit('Il n’y a plus de place : attends un peu !');
    this.occupe_ = true; g.audio.play('portail', { vol: 0.35, rate: 1.4 }); g.voile.vers(1, 0.18).then(() => { this.occupe_ = false; if (g.level !== this.level || g.etat !== 'jeu') return; this.assieds(M, M.libre(k) ? k : M.mieux(P.head)); g.voile.vers(0, 0.35); });
  }
  assieds(M, k) {
    const g = this.game, P = g.player; if (k < 0) return; g.lache(0); g.lache(1); g.magie.ferme(); if (P.vole) g.magie.vole(false); P.traverse = false; P.frozen = true; P.v.set(0, 0, 0); P.water = 0; P.grounded = true; P.airTime = 0; g.flat.vise = null; g.flat.relache(); if (!g.vr) { g.flat.yaw = g.flat.pitch = 0; g.flat.pose(); } this.S = g.siege = new Place(this, M, k); this.S.pose(0); P.sync(); for (const h of P.hands) h.last.copy(h.target); g.me.siege = this.S.m; g.me.first = true; g.me.bodyYaw = 0; M.bienvenue(); M.seul = 0; this.bord.sig = ''; g.hud.vide();
    const vr = g.vr, I = INFOS[M.i], bas = vr ? 'bouton A pour descendre' : g.tactile ? '«\u00a0Descendre\u00a0» pour sortir' : 'Espace pour descendre'; g.audio.play('ding', { vol: 0.5 }); g.hud.dit(M.i === 3 ? `Conduis ta voiture ! (${bas})` : M.i === 8 ? `Avance et recule pour monter et descendre ta fusée ! (${bas})` : M.m ? `Tu conduis ${I.nom.replace(/^Le /, 'le ').replace(/^La /, 'la ').replace(/^Les /, 'les ')} ! (${bas})` : vr ? 'Le robot conduit. Pousse le joystick en avant pour conduire toi-même, bouton A pour descendre.' : g.tactile ? 'Le robot conduit. Avance pour conduire toi-même, «\u00a0Descendre\u00a0» pour sortir.' : 'Le robot conduit. Avance pour conduire toi-même, Espace pour descendre.', { dur: 5 }); this.but(); this.ecranMaj(M);
  }
  descend() { const g = this.game, S = this.S; if (!S || this.occupe_ || S.t < 0.5) return; this.occupe_ = true; g.audio.play('portail', { vol: 0.3, rate: 1.7 }); g.voile.vers(1, 0.18).then(() => { this.occupe_ = false; if (g.level !== this.level || this.S !== S) return; g.debut('sortie' + S.i); g.voile.vers(0, 0.35); }); }
  // on n'est plus assis (on descend, on revient au départ, on change de rêve…)
  quitte() { const g = this.game, S = this.S; if (!S) return; this.S = g.siege = null; g.me.siege = null; g.me.first = true; g.player.frozen = false; g.flat.pitch = 0; g.hud.vide(); S.M.seul = 0; this.bord.o.visible = false; this.ecranMaj(S.M); this.but(); }
  bouton(i, k) { const S = this.S; if (!S) return; if (k === 'a') this.descend(); else if (k === 'b') S.action(); else if (k === 'stick') S.bascule(); }
  // deux joueurs sur la même place : celui qui a le plus petit numéro la garde
  dispute() { const S = this.S; if (!S) return; for (const j of this.game.net.J.values()) { const a = j.singe?.assis; if (!a || j.id > this.moi || a[0] !== S.i || a[1] !== S.k) continue; const k = S.M.mieux(this.game.player.head); if (k < 0) return this.descend(); S.k = k; S.t = 0; this.game.me.first = true; return; } }

  // --- avant la physique : les manèges avancent, et le joueur assis avec eux ---
  avant(dt) {
    const g = this.game, t = g.time, chef = this.chef || t - this.te > 3; for (const M of this.M) {
      M.tn += dt; M.sp = max(0, M.sp - dt); if (M.m) { if (this.assis(M.i) || _v.copy(this.pupitres[M.i].p).distanceTo(g.player.head) < 5) M.seul = 0; else if ((M.seul += dt) > 25 && this.chef) this.ordre(M, 'm', 0); } else if (chef) M.robot(dt); M.pas(dt); if (M.on !== M.on0) { M.on0 = M.on; if (M.on) this.depart(M); }
    }
    this.dispute(); const S = this.S, B = this.bord.o; B.visible = !!S && g.vr; if (!S) return; if (g.vr) { const [a, b] = g.xr.sticks, z = (x) => (abs(x) < 0.15 ? 0 : x); S.pousse(z(abs(a.x) > abs(b.x) ? a.x : b.x), -z(abs(a.y) > abs(b.y) ? a.y : b.y), dt); } S.pose(dt);
    if (g.vr) { const [x, y, z] = INFOS[S.i].bord || [0, 0.3, -0.5]; _n.lookAt(_w.set(0, TETE, 0.06), _v.set(x, y, z), HAUT); _n.setPosition(x, y, z).premultiply(S.m); _n.decompose(B.position, B.quaternion, _v); }
  }

  // --- à chaque image ---
  update(dt) {
    const g = this.game, P = g.player, h = P.head; if (g.etat !== 'jeu') { if (this.vus) { this.vus = false; for (const l of this.tous) l.mesh.visible = false; this.ombre.visible = false; this.pupitre.o.visible = this.bord.o.visible = false; } return; } this.vus = true; _f.set(0, 0, -1).applyQuaternion(P.headWorldQuat); this.no = 0; const F = V_f.copy(_f);
    this.M.forEach((M, i) => { const c = M.foyer(_w), r = M.vue, d = this.vu(M, c, r, F); M.dist = d; const vu = M.vu, pres = vu && d < 48; if (vu) { M.pose(); if (pres) { M.gens(this.passagers[i]); if (d < 60) M.ombres?.((m) => this.ombrePose(m)); } } for (const l of M.L) l.mesh.visible = vu; const G = this.passagers[i]; G.mesh.visible = pres; G.mesh.geometry = d > 20 ? G.loin : G.pres; });
    const O = this.ombre; O.visible = this.no > 0; O.count = this.no; O.instanceMatrix.needsUpdate = this.no > 0; this.lesRobots(dt, F); this.murs(); this.reseau(dt); this.effets(dt); this.ambiance(dt);
    const d = hypot(h.x - this.c.x, h.z - this.c.z), dans = d < 32; if (dans !== this.dedans) { this.dedans = dans; if (dans && !this.dit && !this.level.tuto) { this.dit = true; g.hud.dit('Parc d’attractions', { titre: true, dur: 2.2 }); if (g.save.d.mans.length < NB) g.hud.dit('10 manèges ! Va au pupitre d’un manège et appuie sur « Monter à bord ».', { dur: 4.6 }); } if (!this.S) this.but(); }
    this.vise(F); this.tableaux(); const S = this.S; if (S) { this.ecranMaj(S.M); if (S.M.elan > 0.12) { S.tr += dt; if (S.tr > 5 && S.tr - dt <= 5) this.essaye(S.i); } }
  }
  // le manège est-il dans le champ de vision ? Rend la distance de la tête
  vu(M, c, r, f) { _d.copy(c).sub(this.game.player.head); const d = _d.length(); M.vu = d < r + 5 || (d < 130 && Math.acos(borne(_d.dot(f) / d, -1, 1)) - Math.asin(min(1, r / d)) < 1.2); return d; }
  ombrePose(m) { if (this.no < 48) this.ombre.setMatrixAt(this.no++, m); }
  but() { const g = this.game, S = this.S, n = g.save.d.mans.length; if (this.level.tuto) return; if (S) g.hud.but(g.vr ? INFOS[S.i].nom : ''); else if (this.dedans) g.hud.but(n && n < NB ? `Attractions essayées : ${n} sur ${NB}` : ''); else this.level.parc.but(); }
  essaye(i) {
    const g = this.game, d = g.save.d; if (d.mans.includes(i)) return; d.mans.push(i); const n = d.mans.length, r = g.save.gain(n === NB ? 100 : 10); g.save.write(); g.audio.play('etape', { vol: 0.6 }); if (n === NB) { g.hud.dit('Les 10 attractions ! Quelle journée !', { titre: true, dur: 3.4, couleur: COUL.or }); g.hud.dit(`Bravo ! Voilà ${r} grains de sable.${g.save.mention}`, { dur: 3 }); g.audio.play('gagne', { vol: 0.7 }); } else g.hud.dit(`Attraction ${n} sur ${NB} : +${r} sable${g.save.mention}`, { dur: 2.4 });
  }

  // --- les robots qui conduisent : ils te regardent, disent coucou au départ, et dorment quand c'est toi qui conduis ---
  lesRobots(dt, f) {
    const g = this.game, { corps, tete, bras } = this.rob, C = g.net.cibles(); let vu = false; this.robots.forEach((R, i) => {
      const M = this.M[i], d = R.p.distanceTo(g.player.head), on = d < 40 && (d < 6 || _d.copy(R.p).sub(g.player.head).dot(f) > 0); if (!on) { corps.cache(i); tete.cache(i); bras.cache(2 * i); bras.cache(2 * i + 1); return; } vu = true; R.t += dt; const dort = M.m && !(R.coucou > 0); R.coucou = max(0, R.coucou - dt); let b = null, bd = 7; for (const c of C) { const e = c.head.distanceTo(R.p); if (e < bd) { bd = e; b = c; } }
      // (son avant est -z : il regarde son manège, ou le joueur le plus proche)
      const but = b && !dort ? Math.atan2(-(b.head.x - R.p.x), -(b.head.z - R.p.z)) : R.y0 + sin(R.t * 0.4) * 0.5, k = min(1, dt * 4); R.y += plie(but - R.y) * k; R.pi += ((dort ? -0.5 : b ? borne(Math.atan2(b.head.y - R.p.y - 0.85, max(0.5, bd)), -0.3, 0.6) : 0) - R.pi) * k; const haut = 0.012 * sin(R.t * (dort ? 1.4 : 3));
      _m.makeRotationY(R.y).setPosition(R.p.x, R.p.y + haut, R.p.z); corps.met(i, _m); _n.copy(_m).multiply(_r.makeTranslation(0, 0.7, 0)).multiply(_r.makeRotationFromEuler(_e.set(R.pi, dort ? 0 : sin(R.t * 0.8) * 0.08, dort ? 0.12 : sin(R.t * 1.3) * 0.05))); tete.met(i, _n);
      for (const s of [0, 1]) { const g1 = R.coucou > 0 && s === 1, rx = g1 ? 1.35 : dort ? -1.35 : -0.35 + sin(R.t * 2.6 + s * 2.4) * 0.22 * (M.on ? 1 : 0.35), rz = g1 ? sin(R.t * 13) * 0.45 : 0; _n.copy(_m).multiply(_r.makeTranslation(s ? 0.22 : -0.22, 0.52, 0)).multiply(_r.makeRotationZ(rz)).multiply(_r.makeRotationX(rx)); bras.met(2 * i + s, _n); }
      if (dort && d < 16 && (R.z -= dt) < 0) { R.z = 2.3 + al(); g.fx.zzz(_v.set(R.p.x, R.p.y + 1.25, R.p.z)); }
    }); for (const l of [corps, tete, bras]) { l.mesh.visible = vu; l.fin(); }
  }

  // --- ce que l'on touche : seulement autour du joueur ---
  solides() {
    const W = this.game.world, L = this.level; this.D = []; for (const M of this.M) for (const [geo, pose, porte, r] of M.durs?.() || []) { const o = new THREE.Object3D(); o.matrixAutoUpdate = false; const m = W.addMover(geo, o, 'plastique'); m.porte = !!porte; m.active = false; L.jetables.push(m.geo); geo.dispose(); this.D.push({ M, m, o, pose, r }); }
  }
  murs() { const h = this.game.player.head; for (const D of this.D) { const on = !this.S && D.pose(D.o.matrix) !== false && _v.setFromMatrixPosition(D.o.matrix).setY(h.y).distanceTo(h) < D.r + 4; D.o.matrixWorldNeedsUpdate = on; if (on && !D.m.active) { D.o.updateWorldMatrix(true, false); D.m.inv.copy(D.o.matrixWorld).invert(); } D.m.active = on; } }

  // --- monter en visant (écran) ou en attrapant (casque) une place libre ---
  zone() { const z = this.z = new THREE.Object3D(), g = this.game; z.visible = false; this.level.root.add(z); g.interact.zone(z, V(0.3, 0.42, 0.3), () => { if (g.vr) return false; this.monte(z.i, z.k); }, { portee: 7.5, tenir: () => { if (g.vr && !this.S) this.monte(z.i, z.k); } }); z.sansMur = true; /* « vise » a déjà regardé s'il y a un mur */ }
  vise(f) {
    const g = this.game, P = g.player, z = this.z; z.visible = false; if (this.S || !this.dedans || this.occupe_) return; let b = 1e9; for (const M of this.M) { if (M.elan > 0.22 && M.i !== 1 && M.i !== 9) continue; if (M.dist > M.vue + 8) continue; for (let k = 0; k < M.places; k++) {
      M.siege(k, _m); _p.setFromMatrixPosition(_m); _p.y += 0.28; if (g.vr) { for (const h of P.hands) { const d = h.last.distanceTo(_p); if (h.tracked && d < 0.8 && d < b && M.libre(k)) { b = d; this.zoneLa(M, k); } } continue; }
      _d.copy(_p).sub(P.head); const a = _d.dot(f); if (a < 0.3 || a > 7) continue; const e = _d.addScaledVector(f, -a).length(); if (e > 0.42 || a + e * 4 > b || !M.libre(k)) continue; if (OUVERTS.includes(M.i) && g.world.mur(P.head, _d.copy(_p).sub(P.head).normalize(), a - 0.7)) continue; b = a + e * 4; this.zoneLa(M, k); } }
  }
  zoneLa(M, k) { const z = this.z; if (this.game.vr) z.demi.setScalar(0.8); /* la main s'arrête sur la voiture ou la tasse : on attrape d'un peu plus loin */ else z.demi.set(0.3, 0.42, 0.3); z.i = M.i; z.k = k; z.position.copy(_p); z.quaternion.identity(); z.visible = true; z.updateMatrixWorld(); z.aide = `Monter : ${INFOS[M.i].nom}`; }

  // --- les tableaux : celui du pupitre le plus proche, et le tableau de bord au casque ---
  tableaux() {
    const g = this.game, h = g.player.head, S = this.S, T = this.pupitre, B = this.bord; let b = -1, bd = 9; if (!S && this.dedans) this.pupitres.forEach((p, i) => { const d = p.p.distanceTo(h) - (i === this.pup ? 0.6 : 0); if (d < bd) { bd = d; b = i; } }); if (S) b = -1; if (b !== this.pup) { this.pup = b; if (b >= 0) { const p = this.pupitres[b]; T.o.position.copy(p.p); T.o.rotation.set(-0.42, p.yaw, 0, 'YXZ'); T.o.position.add(_v.set(0, 0, 0.098).applyQuaternion(T.o.quaternion)); } } T.o.visible = b >= 0; if (b >= 0) T.maj(this.M[b]); for (const v of this.vites) v.visible = !S && v.position.distanceTo(h) < 18;
    if (S && B.o.visible) B.maj(S.M);
  }

  // --- à plusieurs : le chef envoie l'état des manèges ; chacun envoie l'engin qu'il conduit lui-même ---
  etatReseau() { const n = this.tick = (this.tick + 1) % 4, M = this.M[3]; if (n) { if (n !== 2 || M.p < 0.05 || ![...this.game.net.J.values()].some((j) => j.singe && j.singe.av.head.distanceTo(M.centre) < 30)) return null; return { c: M.etatVoitures() }; } return { a: this.M.map((M) => [M.m, M.on, M.v, M.d, M.n, r2(M.t), r2(M.sp), ...M.phase()]), c: M.p > 0.05 ? M.etatVoitures() : undefined }; }
  recoit(d) {
    const t = this.game.time, bon = (P, n) => Array.isArray(P) && P.length >= n && P.length < 80 && P.every((x) => typeof x === 'number' && Number.isFinite(x) && abs(x) < 1e4); this.te = t;
    if (Array.isArray(d.a) && d.a.length === NB) d.a.forEach((P, i) => { const M = this.M[i]; if (!bon(P, 7 + M.np)) return; if (t - M.tc > 0.9) { M.m = P[0] ? 1 : 0; M.on = P[1] ? 1 : 0; M.v = borne(P[2] | 0, 1, 5); M.d = P[3] < 0 ? -1 : 1; } if (M.n !== P[4] | 0) { M.n = P[4] | 0; M.tn = 0; } M.t = P[5]; M.sp = borne(P[6], 0, 12); M.recale(P.slice(7)); }); if (bon(d.c, 6)) this.M[3].recoitVoitures(d.c);
  }
  reseau(dt) { const S = this.S; if (!S || (this.tu -= dt) > 0 || !this.game.net.actif) return; this.tu = 0.12; const M = S.M; if (!M.unite || (M.i === 7 && this.maitre(7, S.k / 3 | 0) !== this.moi)) return; this.game.net.evt('mu', [M.i, S.k, ...M.unite(S.k)]); }
  evenement(k, d, j) {
    if (!Array.isArray(d) || d.length > 12) return; const M = this.M[d[0]]; if (!M) return; if (k === 'mu') { const a = j.singe?.assis; if (!a || a[0] !== d[0] || a[1] !== d[1] || !M.recoitUnite) return; const P = d.slice(2); if (P.length !== M.unite(d[1]).length || !P.every((x) => typeof x === 'number' && Number.isFinite(x) && abs(x) < 1e3)) return; M.recoitUnite(d[1], P); }
    else if (k === 'ma' && ['m', 'on', 'v', 'd', 'sp'].includes(d[1]) && Number.isFinite(d[2])) { if (d[1] === 'sp' && (d[2] < -1 || d[2] >= M.places)) return; this.ordre(M, d[1], d[2] | 0, false); }
  }

  // --- le bruit et les petites fêtes ---
  pres(M) { return M.dist < 46; }
  depart(M) { if (M.tc !== this.game.time && this.pres(M)) this.game.audio.play('cloche', { pos: M.centre, vol: 0.5, ref: 4, max: 60 }); this.robots[M.i].coucou = 2.4; }
  annonce(M, quoi) { const g = this.game; if (!this.pres(M)) return; if (quoi === 'chute') { g.audio.play('valve', { pos: M.foyer(_w), vol: 0.8, ref: 4 }); this.cris(M); } else if (quoi === 'arrive') g.audio.play('valve', { pos: M.foyer(_w), vol: 0.4, ref: 3, rate: 0.8 }); }
  // les passagers crient de joie
  cris(M, n = 3) { const g = this.game; if (!this.pres(M)) return; for (let i = 0; i < n; i++) g.audio.play('singe', { pos: M.foyer(_w), vol: 0.55, rate: 1.25 + al() * 0.4, ref: 4, max: 70, delay: i * 0.14 + al() * 0.1 }); }
  effet(M, k) { if (M.i === 1) M.tf = 0; }
  // deux autos se cognent
  tape(M, k, v, j) { const g = this.game, S = this.S, moi = S?.i === 3 && (S.k === k || S.k === j); if (g.time - (this.tt || 0) < 0.07 || (!moi && M.dist > 22)) return; this.tt = g.time; _p.setFromMatrixPosition(M.voiture(k, _m)); const f = min(1, v / 5); g.audio.play('rebond', { pos: moi ? null : _p, vol: 0.25 + 0.6 * f, rate: 0.75 + al() * 0.2, ref: 2.5 }); g.audio.play('plastique', { pos: moi ? null : _p, vol: 0.5 * f, rate: 0.6 }); if (moi) { g.haptique(0, 0.3 + 0.7 * f, 60); g.haptique(1, 0.3 + 0.7 * f, 60); } if (f > 0.3) g.fx.gerbe(_v.copy(_p).setY(_p.y + 0.5), 5, { sorte: 1, vit: 1.4, haut: 1.6, taille: 0.07, couleur: [0xffc44d, 0xfff4dc], gravite: 3 }); }
  artifice(p, coul) { const g = this.game; for (let i = 0; i < 34; i++) { const a = al() * 6.283, z = al() * 2 - 1, r = Math.sqrt(1 - z * z), v = 5.5 * (0.75 + al() * 0.35); g.fx.spawn(p, _d.set(r * cos(a) * v, z * v + 0.6, r * sin(a) * v), { sorte: i % 3 ? 4 : 1, vie: 1.3 + al() * 0.5, taille: i % 3 ? 0.13 : 0.2, couleur: coul, gravite: 1.6, frein: 1.5 }); } g.audio.play('petard', { pos: p, vol: 0.7, ref: 9, max: 120 }); }
  effets(dt) {
    const g = this.game, fx = g.fx, [dragon, roue, , , , , , tasses, fusees, train] = this.M;
    if (dragon.feu > 0 && dragon.dist < 90) { dragon.gueule(_p, _d); for (let i = 0; i < 3; i++) if (al() < dt * 60) fx.spawn(_v.copy(_p).addScaledVector(_d, 0.1), _w.copy(_d).multiplyScalar(5 + al() * 4).add(_v2.set(al() - 0.5, al() * 0.6, al() - 0.5)).addScaledVector(_d, max(0, dragon.vit)), { sorte: i ? 0 : 4, vie: 0.5 + al() * 0.35, taille: 0.16 + al() * 0.2, couleur: [0xff7a1a, 0xffc23a, 0xff4a1a][al() * 3 | 0], gravite: -1.5, frein: 2.2 }); }
    if (roue.sp > 0 && roue.dist < 110 && (roue.tf = (roue.tf || 0) - dt) < 0) { roue.tf = 0.42 + al() * 0.3; const a = al() * 6.283, r = 5 + al() * 11; _p.set(this.c.x + sin(a) * r, 14 + al() * 7, this.c.z + cos(a) * r); this.artifice(_p, [0xff5a5f, 0xffc42e, 0x3fa9f5, 0x38c98b, 0xb78bff, 0xff8ac0][al() * 6 | 0]); }
    if (fusees.sp > 0 && fusees.dist < 45) for (let k = 0; k < 8; k++) if (al() < dt * 22) { fusees.fusee(k, _m); fx.spawn(_v.set(0, -0.05, 1.05).applyMatrix4(_m), _d.set((al() - 0.5) * 0.6, (al() - 0.5) * 0.6, 3 + al()).transformDirection(_m).multiplyScalar(3), { sorte: 0, vie: 0.35, taille: 0.16, couleur: al() < 0.5 ? 0xffb13a : 0xff6a2a }); }
    if (abs(train.w) > 0.3 && train.dist < 45 && (train.fu = (train.fu || 0) - dt) < 0) { train.fu = train.fum > 0 ? 0.07 : 0.32; train.voie(train.a, _m); fx.spawn(_v.set(0, 1.86, -0.72).applyMatrix4(_m), _d.set((al() - 0.5) * 0.3, 0.9 + al() * 0.4, (al() - 0.5) * 0.3), { sorte: 0, vie: 1.6, taille: 0.16 + al() * 0.12, couleur: 0xffffff, frein: 0.8 }); } train.fum = max(0, (train.fum || 0) - dt);
    if (tasses.sp > 0 && tasses.dist < 30 && al() < dt * 20) { tasses.tasse(al() * 6 | 0, _m); fx.spawn(_v.set(0, 0.9, 0).applyMatrix4(_m), _d.set((al() - 0.5) * 2, 1.4 + al(), (al() - 0.5) * 2), { sorte: 1, vie: 0.9, taille: 0.07, couleur: [0xffc44d, 0xff9fc4, 0x7cc0ff][al() * 3 | 0], gravite: 2 }); }
  }
  // le vent dans les oreilles, le train sur ses rails, la musique du carrousel
  ambiance(dt) {
    const g = this.game, a = g.audio, S = this.S, [dragon, , car] = this.M, ok = a.ctx?.state === 'running'; if (!ok) return; if (this.dedans && (this.prets ??= 0) < BRUITS.length) a.prepare(BRUITS[this.prets++]); const v = S ? borne((S.vit - 2.5) / 11, 0, 1) : 0; if (v > 0 || this.vent) { this.vent ??= a.boucle('vent'); this.vent?.regle(v ** 1.3 * 0.75, 0.75 + v * 0.55); if (!S && this.vent) { this.vent.stop(); this.vent = null; } }
    const r = abs(dragon.vit) / 13, bruit = dragon.dist < 55 && r > 0.01; if (bruit || this.rails) { dragon.foyer(_w); this.rails ??= a.boucle('rails', { pos: _w, ref: 4, max: 90 }); this.rails?.regle(bruit ? min(1, 0.12 + r) * 0.8 : 0, 0.55 + r * 0.6, _w); if (!bruit && this.rails && (this.tra = (this.tra || 0) + dt) > 2) { this.rails.stop(); this.rails = null; } if (bruit) this.tra = 0; }
    // la chaîne qui remonte le train, clic, clic, clic ; et tout en haut, les cris
    const C = this.plan.circuit, u = dragon.s / C.L * C.n; if (dragon.dist < 50 && dragon.vit > 0.3 && u > 28 && u < C.haut) { const n = dragon.s / 0.42 | 0; if (n !== this.dent) { this.dent = n; a.play('tic', { pos: dragon.foyer(_w), vol: 0.5, rate: 0.62, ref: 4 }); } } const passe = u > C.haut + 5 && u < C.haut + 60; if (passe && !this.passe && dragon.vit > 0) this.cris(dragon, 4); this.passe = passe;
    if (abs(car.w) > 0.1 && car.dist < 40) { if ((this.air = (this.air ?? 0) - dt) <= 0) { a.morceau('comptine'); if (a.sons.comptine) { this.air = 28; this.chant = a.play('comptine', { pos: car.centre, vol: 0.7, vary: 0, rate: 1, ref: 4.5, max: 46 }); } else this.air = 0.6; } } else if (this.chant) { this.tais(this.chant); this.chant = null; this.air = 0.3; }
    const T = this.M[6], D = this.M[5]; if (T.dist < 30 && T.e === 1 && T.vy > 0.3) { const n = T.y / 0.5 | 0; if (n !== this.dentT) { this.dentT = n; a.play('tic', { pos: T.foyer(_w), vol: 0.35, rate: 0.8, ref: 3 }); } } const s = Math.sign(D.q); if (D.dist < 26 && s !== this.sD && abs(D.th) > 0.5) a.play('grince', { pos: D.centre, vol: 0.3, rate: 0.6 + al() * 0.15, ref: 4 }); this.sD = s;
  }
  tais(s) { try { s.g.gain.setTargetAtTime(0, s.g.context.currentTime, 0.25); s.s.stop(s.g.context.currentTime + 1.2); } catch { /* déjà fini */ } }
  dispose() { const g = this.game; if (this.S) { g.siege = null; g.me.siege = null; this.S = null; } if (this.dom) { this.dom.hidden = true; document.body.classList.remove('bord', 'bas'); const s = $('b-saut'); if (s) s.textContent = 'Saut'; } this.vent?.stop(); this.rails?.stop(); if (this.chant) this.tais(this.chant); this.vent = this.rails = this.chant = null; }
}
const V_f = V(), _v2 = V();
