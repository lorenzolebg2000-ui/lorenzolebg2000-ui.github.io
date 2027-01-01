// La mise à mort : la bête tient le doudou d'une main et le déchiquette de l'autre. Celui qui joue la bête mène la scène, les autres la suivent.
// Vu par la victime, c'est la bête qui vient se placer devant ses yeux (on ne tourne jamais la vue dans le casque).
import * as THREE from 'three';
import { Avatar, B } from '../core/avatar.js';
import { habille } from '../core/cosmetiques.js';
import { F, J } from './morceaux.js';
import { Choix } from './choix.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _c = V(), _d = V(), _p = V(), _n = V(), _o = V(), _w = V(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _m = new THREE.Matrix4(), HAUT = V(0, 1, 0), al = Math.random, borne = (x, a, b) => Math.min(b, Math.max(a, x)), doux = (x) => { x = borne(x, 0, 1); return x * x * (3 - 2 * x); };
// [début du geste, prise, arrachement] : premier bras, second bras, taille ; puis la tête d'un coup de dents, et la fin
const TEMPS = [[0.1, 0.38, 0.7], [0.84, 1.08, 1.36], [1.48, 1.7, 1.98]], MORDRE = 2.46, FIN = 3.0, LENT = 1.5, HESITE = 4, /* sans choix pendant ce temps, le monstre choisit tout seul */ PRISE = V(0, -0.21, -0.09);
// au casque : où la main touche chaque partie, depuis la tête de la victime
const PARTIES = [[J.epauleG, -0.34, -0.2], [J.epauleD, 0.34, -0.2], [J.taille, 0, -0.58], [J.cou, 0, 0.06]];
export class Carnage {
  constructor(level) { this.level = level; this.game = level.game; this.s = null; const p = this.pantin = new Avatar({}); p.root.visible = false; level.root.add(p.root); this.game.sonde(p); this.vh = [V(), V()]; this.ph = [V(), V()]; this.chapeaux = []; this.menu = new Choix(level.game, (j) => this.choisit(j)); }
  // l'instant de la scène qui règle les gestes : il avance tout seul, ou attend le choix du joueur-monstre (g : le geste en cours)
  temps(s) { return s.choix ? (s.g ? s.g.b + s.g.t : 0.04) : s.t / s.lent; }
  // le joueur-monstre choisit ce qu'il arrache : un bras, l'autre, le bas du corps ou la tête
  choisit(j, dire = true) {
    const s = this.s; if (!s?.choix || s.g || s.fait.has(j) || ![J.cou, J.taille, J.epauleG, J.epauleD].includes(j) || dire && !s.maitre) return false; const bras = j === J.epauleD ? 1 : j === J.epauleG ? 0 : -1;
    if (bras >= 0 && !s.fait.has(J.epauleG) && !s.fait.has(J.epauleD)) s.k1 = bras; const n = bras < 0 ? 2 : bras === s.k1 ? 0 : 1; s.g = j === J.cou ? { j, n: 3, b: MORDRE - 0.5, fin: MORDRE, t: 0 } : { j, n, b: TEMPS[n][0], fin: TEMPS[n][2], t: 0 };
    s.attend = 0; if (dire) this.game.net.evt('arrache', { g: j }); if (s.local) this.menu.maj(s.fait, j); if (s.bete.scie) s.bete.scie.rugit(1.1); return true;
  }
  get enCours() { return !!this.s; }
  // vic : { id, nom, look, av (avatar au moment de la prise), local } ; bete : objet Bete ; o : { local (je suis la bête), bot, main, maitre }
  lance(vic, bete, { local = false, bot = null, singe = null, main = 1, maitre = false } = {}) {
    if (this.s) this.finit(true); const g = this.game, L = this.level, s = this.s = { vic, bete, local, bot, singe, main, maitre, t: 0, fait: new Set(), suite: 0, dernier: -9, ferme: false, o: L.morceaux.alloue(vic.look), lent: local && g.vr ? LENT : 1, k1: main ? 1 : 0, tire: 0, vit: V(), tete: V(), vus: 0 };
    const T = bete.av.head, P = s.vic.local ? g.player.head : vic.av.head; s.dir = vic.local ? g.cote(T).clone() : _a.copy(T).sub(P).setY(0).lengthSq() > 1e-4 ? _a.normalize().clone() : V(0, 0, 1); s.yaw = Math.atan2(-s.dir.x, -s.dir.z);
    if (!vic.local) { const p = this.pantin; habille(p, vic.look); p.head.copy(vic.av.head); p.quat.copy(vic.av.quat); p.bodyYaw = vic.av.bodyYaw; for (const i of [0, 1]) { p.hands[i].p.copy(vic.av.hands[i].p); p.hands[i].q.copy(vic.av.hands[i].q); } p.first = true; p.vel.set(0, 0, 0); p.lids = 0; p.mouth = 1; p.cri = 1; p.root.visible = true; p.mesh.visible = true; s.de = vic.av.head.clone(); s.av = p; } else { s.av = g.doudou; s.av.lids = 0; g.player.frozen = true; g.player.v.set(0, 0, 0); s.oeil = T.clone(); if (!g.vr) g.flat.vise = s.oeil; for (const i of [0, 1]) g.haptique(i, 1, 500); }
    if (local && !g.vr) { g.player.frozen = true; g.player.v.set(0, 0, 0); g.flat.vise = s.tete; } if ((local || vic.local) && !g.vr) g.flat.geste = (h, a, q) => this.geste(h, a, q);
    const app = bot || singe; if (app && (bot || vic.local)) app.surcharge = (dt) => this.place(dt);
    L.sang.reflet(P);
    // les griffes entrent
    _p.copy(P).addScaledVector(HAUT, -0.3).addScaledVector(s.dir, 0.12); L.sang.eclabousse(_p, _n.copy(s.dir).setY(0.35).normalize(), 26, { vit: 2.8, cone: 0.9, taille: 0.012, trace: 0.5 }); g.audio.play('griffe', { pos: vic.local ? null : _p, vol: 1 }); g.audio.play('cri', { pos: vic.local ? null : P, vol: 1, ref: 3.5 }); if (local || vic.local) L.giclures?.lance(2, 0.8); bete.gronde(2.2, 1); g.audio.play('grogne', { pos: local ? null : T, vol: 0.9, ref: 3 }); bete.tache(0.12);
    if (local && maitre) { s.choix = true; s.attend = 0; g.net.evt('arrache', { c: 1 }); this.menu.ouvre(); if (g.vr && (g.conseilChoix = (g.conseilChoix || 0) + 1) < 3) g.hud.dit('Choisis : tire un bras ou le bas du corps, ou mords la tête', { dur: 2.6 }); }
  }
  // --- où est quoi ---
  ecart(t) { return 0.8 - 0.42 * doux((t - (MORDRE - 0.36)) / 0.32) + 0.03 * Math.sin(t * 21) * (t < 2 ? 1 : 0); } // de la gueule au visage de la victime
  repere(s) { _e.set(0, s.yaw, 0); return _q.setFromEuler(_e); } // la victime regarde la bête : -z va vers elle
  // main de la bête dans la scène : poing qui tient, ou griffe qui arrache
  mainScene(s, i, o) {
    const t = this.temps(s), P = s.tete; if (i === s.main) return (s.vic.local ? o.set(i ? -0.28 : 0.28, -0.24, -0.3) : o.copy(PRISE)).applyQuaternion(this.repere(s)).add(P); // la victime voit la griffe sur son épaule, et la gueule en entier
    const n = TEMPS.findIndex((x) => t < x[2] + 0.1), repos = _w.set((s.main ? 1 : -1) * 0.42, -0.2, -0.5).applyQuaternion(this.repere(s)).add(P); if (n < 0) return o.copy(repos); const [a, b, c] = TEMPS[n]; this.cible(s, n, _c, _d); if (t < a) return o.copy(repos); if (t < b) return o.lerpVectors(repos, _c, doux((t - a) / (b - a))); const u = Math.min(1.35, (t - b) / (c - b)); return o.copy(_c).addScaledVector(_d, 0.05 + 0.5 * u * u);
  }
  // endroit saisi et direction où l'on tire, pour l'étape n
  cible(s, n, p, d) { const R = this.repere(s), k = n === 0 ? s.k1 : 1 - s.k1, x = k ? 1 : -1; if (n < 2) { p.set(x * 0.4, -0.12, -0.12); d.set(x, 0.12, -0.35); } else { p.set(0, -0.52, -0.12); d.set(s.main ? 0.5 : -0.5, -0.9, -0.4); } p.applyQuaternion(R).add(s.tete); d.applyQuaternion(R).normalize(); }
  // bête menée par l'ordinateur, ou vue par sa victime : on place sa tête et ses mains
  place() {
    const s = this.s; if (!s) return; const av = s.bete.av, t = this.temps(s), R = this.repere(s), k = doux(s.t / 0.22); if (s.vic.local) { _a.copy(this.game.player.head).addScaledVector(s.dir, this.ecart(t)); _a.y += 0.03 + 0.02 * Math.sin(t * 17); av.head.lerpVectors(s.de0 ??= av.head.clone(), _a, k); }
    _b.copy(s.tete).sub(av.head); _e.set(Math.atan2(_b.y, Math.hypot(_b.x, _b.z)) + (s.vic.local ? 0.13 + 0.33 * doux((t - MORDRE + 0.5) / 0.4) : 0), Math.atan2(-_b.x, -_b.z), 0.1 * Math.sin(t * 9)); av.quat.slerp(_q.setFromEuler(_e), s.vic.local ? k : 0.35); for (const i of [0, 1]) {
      const H = av.hands[i]; this.mainScene(s, i, _o); let m = null; if (s.singe || s.vic.local) { m = (s.mp ??= [])[i] ??= { p: H.p.clone(), q: H.q.clone(), c: H.curl || 0 }; H.p.copy(m.p); H.q.copy(m.q); H.curl = m.c; } // on oublie sa vraie main le temps de la scène
      H.p.lerp(_o, s.vic.local ? Math.max(0.35, k * 0.8) : 0.45); this.oriente(s, i, H.q, 0.4); H.curl += ((i === s.main ? 0.75 : 0.55) - H.curl) * 0.3; if (m) { m.p.copy(H.p); m.q.copy(H.q); m.c = H.curl; }
    } void R;
  }
  oriente(s, i, q, k) { _a.copy(s.tete).sub(s.bete.av.head); const y = Math.atan2(-_a.x, -_a.z); const v = s.vic.local && i === s.main, x = i ? 1 : -1; q.slerp(_q.setFromEuler(v ? _e.set(0.1, y, -x) : _e.set(0.5, y + 0.5 * x, -0.9 * x)), k); }
  // joueur à l'écran : ses mains suivent la scène (s'il est la bête), ou se débattent (s'il est la victime)
  geste(h, a, q) { const s = this.s; if (!s) return false; if (s.local) { this.mainScene(s, h.i, a); this.oriente(s, h.i, q, 1); return true; } this.debat(s, h.i, a); q.setFromEuler(_e.set(0.4, s.yaw, h.i ? -0.5 : 0.5)); return true; }
  // bras de la victime : tiré par la griffe, sinon il se débat
  debat(s, k, o) { const t = s.t, x = k ? 1 : -1, L = s.bete.av.hands[1 - s.main].p; _a.set(x * (0.3 + 0.08 * Math.sin(t * 17 + k * 2)), -0.2 + 0.15 * Math.sin(t * 13 + k * 3), -0.3 + 0.1 * Math.sin(t * 19 + k)).applyQuaternion(this.repere(s)).add(s.tete); const n = k === s.k1 ? 0 : 1, T = TEMPS[n], u = this.temps(s); const pris = !s.fait.has(k ? J.epauleD : J.epauleG) && (u > T[1] - 0.04 && u < T[2] + 0.6 && !s.vrMain || L.distanceTo(_a) < 0.22); return o.copy(pris ? L : _a); }
  // --- à chaque image ---
  update(dt) {
    const g = this.game; for (const c of this.chapeaux) { this.level.morceaux.M[F.tete].getMatrixAt(c.o.k, _m); if (c.o === this.level.morceaux.L[c.o.k]) { c.g.matrix.copy(_m); c.g.matrixWorldNeedsUpdate = true; } else { c.g.visible = false; } }
    const s = this.s; if (!s) return; s.t += dt; if (s.choix) { s.attend += dt; if (s.g) s.g.t += dt; } const t = this.temps(s), H = s.bete.av.hands, v = s.vic; s.vrMain = s.local && g.vr;
    // la victime pend au poing de la bête (vue par elle-même : elle ne bouge pas)
    if (v.local) { s.tete.copy(g.player.head); s.oeil.copy(s.bete.av.head); }
    else {
      if (s.bot) { _a.copy(s.bot.av.head); _a.addScaledVector(s.dir, -this.ecart(t)); _a.y -= 0.03; s.tete.copy(s.de).lerp(_a, doux(s.t / 0.2)); }
      else if (s.local && !g.vr) { const P = g.player; this.descend(P, dt); _a.copy(P.head).addScaledVector(s.dir, -this.ecart(t)); _a.y -= 0.03; s.tete.copy(s.de).lerp(_a, doux(s.t / 0.2)); }
      else { _b.copy(s.bete.av.head).sub(H[s.main].p).setY(0); if (_b.lengthSq() > 0.01) { const y = Math.atan2(-_b.x, -_b.z), d = Math.atan2(Math.sin(y - s.yaw), Math.cos(y - s.yaw)); s.yaw += d * Math.min(1, dt * 9); s.dir.copy(_b.normalize()); } _a.copy(PRISE).negate().applyQuaternion(this.repere(s)).add(H[s.main].p); s.tete.copy(s.de).lerp(_a, doux(s.t / 0.16)); } // casque, ou joueur distant : on suit sa vraie main
      const p = this.pantin; p.head.copy(s.tete); const a = s.fait.has(J.cou) ? 0 : 1; p.quat.setFromEuler(_e.set(0.32 * a + 0.12 * Math.sin(s.t * 19) * a, s.yaw + 0.16 * Math.sin(s.t * 23) * a, 0.14 * Math.sin(s.t * 15) * a)); p.bodyYaw = s.yaw; for (const k of [0, 1]) { this.debat(s, k, _o); const M = p.hands[k]; M.p.lerp(_o, Math.min(1, dt * 24)); M.q.setFromEuler(_e.set(0.5, s.yaw, k ? -0.6 : 0.6)); M.curl = 0.5 + 0.4 * Math.sin(s.t * 21 + k); } p.cri = s.fait.has(J.cou) ? 0.55 : Math.max(0.35, 0.8 + 0.2 * Math.sin(s.t * 31) - (s.fait.size > 2 ? 0.35 : 0)); p.lids = s.fait.size > 2 ? 0.45 : 0; p.update(dt);
    }
    if (s.fait.size) this.level.morceaux.suitOs(s.o, s.av); if (s.o) this.level.morceaux.lumiere(s.o, s.av.lum || { r: 0.6, g: 0.6, b: 0.6 }); this.level.morceaux.saigne(s.o, Math.min(1, 0.25 + s.fait.size * 0.25));
    // celui qui mène décide des moments ; les autres attendent ses messages, avec un filet de sécurité
    if (s.choix) { if (this.scene(s)) return; } else {
    const retard = s.maitre ? 0 : 1.1, ordre = [s.k1 ? J.epauleD : J.epauleG, s.k1 ? J.epauleG : J.epauleD, J.taille]; for (let n = 0; n < 3; n++) if (t > TEMPS[n][2] + retard && !s.fait.has(ordre[n]) && s.t - s.dernier > 0.3) { this.cible(s, n, _c, _d); this.dit(ordre[n], _d.multiplyScalar(3.4).add(_b.set(0, 1.1, 0))); } if (t > MORDRE - 0.1 + retard && !s.mordu) { s.mordu = true; s.bete.mord(); } if (t > MORDRE + retard && !s.fait.has(J.cou)) this.dit(J.cou, _d.set((al() - 0.5) * 2, 2.1, (al() - 0.5) * 2).addScaledVector(s.dir, -0.9)); if (t > FIN + retard) return this.finit(); }
    if (s.vrMain) this.tireVR(s, dt); if (v.local) { g.voile.bord(0x5c0000, Math.min(0.6, 0.18 + s.fait.size * 0.12)); if (t > MORDRE && !s.noir) { s.noir = true; g.voile.vers(1, 0.1, 0x100000); } } else if (s.local) g.voile.bord(0x4a0000, Math.max(0.16, 0.4 - (s.t - s.dernier) * 1.2));
  }
  // la scène au choix : le geste demandé va jusqu'au bout ; vrai quand tout est fini
  scene(s) {
    const g = s.g; if (g) { const t = g.b + g.t; if (g.j === J.cou && t > MORDRE - 0.1 && !s.mordu) { s.mordu = true; s.bete.mord(); } if (s.maitre && t > g.fin && !s.fait.has(g.j)) { if (g.j === J.cou) _d.set((al() - 0.5) * 2, 2.1, (al() - 0.5) * 2).addScaledVector(s.dir, -0.9); else { this.cible(s, g.n, _c, _d); _d.multiplyScalar(3.4).add(_b.set(0, 1.1, 0)); } this.dit(g.j, _d); } if (t > g.fin + 0.22) { s.g = null; s.attend = 0; if (s.local) this.menu.maj(s.fait); } }
    if (s.fait.has(J.cou) && s.t - s.dernier > 0.5) { this.finit(); return true; } if (!s.maitre) { if (s.attend > HESITE + 5 || s.singe?.parti) { this.finit(); return true; } return false; }
    if (!s.g && (s.attend > HESITE || s.t > 18)) { const L = [J.epauleD, J.epauleG, J.taille].filter((j) => !s.fait.has(j)); this.choisit(L.length ? L[al() * L.length | 0] : J.cou); } return false;
  }
  // la bête à l'écran attrape en plein saut : elle redescend au sol au lieu de rester en l'air
  descend(P, dt) { const d = P.world.ray(P.head, _b.set(0, -1, 0), 8, this.h_ ??= { point: V(), normal: V() }), b = d - P.corps.yeux; if (d < 8 && b > 0.02) P.rig.position.y -= Math.min(b, dt * 5); }
  // au casque : tirer franchement avec l'autre main arrache tout de suite ce qui est dessous ; porter la proie à sa bouche la mord
  tireVR(s, dt) {
    if (s.choix) return this.choixVR(s);
    const g = this.game, P = g.player, i = 1 - s.main, h = P.hands[i], l = h.last; s.lance2 ??= l.clone(); const rel = _a.copy(l).sub(s.tete), pres = _b.copy(s.tete).addScaledVector(HAUT, -0.28).distanceTo(l) < 0.62; if (pres && !s.saisi) { s.saisi = l.clone().sub(s.tete); } if (s.saisi) { _c.copy(rel).sub(s.saisi); if (_c.length() > 0.3 && s.t - s.dernier > 0.28 && s.t > 0.3) { const C = [[J.epauleG, -0.3, -0.18], [J.epauleD, 0.3, -0.18], [J.taille, 0, -0.55], [J.cou, 0, 0.02]].filter(([j]) => !s.fait.has(j) && (j !== J.cou || s.fait.size > 0)); let b = null, bd = 9; for (const [j, x, y] of C) { const d = _d.set(x, y, -0.05).applyQuaternion(this.repere(s)).distanceTo(s.saisi); if (d < bd) { bd = d; b = j; } } if (b !== null) this.dit(b, _c.normalize().multiplyScalar(borne(h.vel.length(), 2, 5)).add(_b.set(0, 0.6, 0))); s.saisi = null; } else if (!pres && _c.length() < 0.3) s.saisi = null; }
    if (h.grip > 0.6 || P.hands[s.main].grip > 0.6) s.ferme ||= P.hands[s.main].grip > 0.6; if (s.ferme && P.hands[s.main].grip < 0.25 && s.t > 0.8) return this.finit(); if (s.fait.size && !s.fait.has(J.cou) && s.t > 0.9 && _b.copy(P.head).addScaledVector(HAUT, -0.12).distanceTo(s.tete) < 0.42) { s.bete.mord(); this.dit(J.cou, _d.set(0, 1.6, 0).addScaledVector(s.dir, -1)); } void dt;
  }
  // le joueur-monstre choisit avec sa main libre : elle touche une partie (petite vibration), puis la tire d'un coup sec, ou en la serrant. Porter la proie à sa bouche mord la tête
  choixVR(s) {
    const g = this.game, P = g.player, i = 1 - s.main, h = P.hands[i], l = h.last, serre = h.grip > 0.5, deja = s.fait.size > 0; let b = null, bd = 0.27, dv = 0; s.vise ??= null;
    for (const [j, x, y] of PARTIES) { if (s.fait.has(j)) continue; const d = _d.set(x, y, -0.06).applyQuaternion(this.repere(s)).add(s.tete).distanceTo(l); if (j === s.vise) dv = d; if (d < bd) { bd = d; b = j; } } if (s.fait.has(s.vise)) s.vise = null;
    if (b !== null && b !== s.vise && !(serre && s.vise !== null)) { s.vise = b; s.attend = 0; g.haptique(i, 0.45, 45); }
    else if (s.vise !== null && dv > (serre ? 0.42 : 0.5)) { const j = s.vise; s.vise = null; if ((serre || h.vel.length() > 1.6) && s.t > 0.3 && s.t - s.dernier > 0.25) { _c.copy(l).sub(s.tete).normalize().multiplyScalar(borne(h.vel.length(), 2, 5)).add(_b.set(0, 0.6, 0)); this.dit(j, _c); } }
    if (P.hands[s.main].grip > 0.6) s.ferme = true; if (s.ferme && P.hands[s.main].grip < 0.25 && s.t > 0.8 && deja) return this.finit();
    if (!s.fait.has(J.cou) && s.t > (deja ? 0.9 : 0.7) && _b.copy(P.head).addScaledVector(HAUT, -0.12).distanceTo(s.tete) < (deja ? 0.42 : 0.34)) { s.bete.mord(); this.dit(J.cou, _d.set(0, 1.6, 0).addScaledVector(s.dir, -1)); }
  }
  dit(j, v) { const s = this.s; if (s.maitre) this.game.net.evt('arrache', { j, v: v.toArray().map((x) => Math.round(x * 10) / 10) }); this.arrache(j, v.clone()); }
  recoit(d) { const s = this.s; if (!s || s.maitre) return; if (d.fin) return this.finit(); if (d.c) { s.choix = true; s.attend = 0; return; } if (Number.isInteger(d.g)) { this.choisit(d.g, false); return; } if (Number.isInteger(d.j) && d.j >= 0 && d.j < 4 && Array.isArray(d.v) && d.v.length === 3 && d.v.every(Number.isFinite)) this.arrache(d.j, V(...d.v).clampLength(0, 8)); }
  // --- on arrache ---
  arrache(j, v) {
    const s = this.s, g = this.game, L = this.level, M = L.morceaux, S = L.sang, o = s.o; if (!s || s.fait.has(j) || M.L[o.k] !== o) return; if (!s.fait.size) { M.suitOs(o, s.av); s.av.mesh.visible = false; if (s.vic.local) { M.cache(o, F.tete); s.av.root.visible = false; } } if (s.vic.local && j === J.cou) { s.fait.add(j); g.audio.play('dechire', { vol: 1 }); g.audio.play('os', { vol: 1 }); return; }
    M.suitOs(o, s.av); s.fait.add(j); s.dernier = s.t; s.attend = 0; if (s.choix && s.local) this.menu.maj(s.fait); const c = M.arrache(o, j, v); M.plaie(o, j, 0, _p, _n); const p = _p.clone(), n = _n.clone(), cou = j === J.cou, taille = j === J.taille;
    S.eclabousse(p, n, taille ? 46 : 34, { vit: 3.3, cone: 0.75, taille: 0.0135, trace: 0.5, gros: 1.2 }); S.eclabousse(p, _d.copy(n).negate().add(v.clone().multiplyScalar(0.2)).normalize(), 18, { vit: 2.6, cone: 0.6, taille: 0.012, trace: 0.5 });
    S.jet((a, d) => { if (M.L[o.k] !== o) return false; M.plaie(o, j, 0, a, d); return true; }, cou ? 2.6 : 2.0, { debit: cou ? 170 : 120, vit: cou ? 3.7 : 2.9, taille: 0.0125, cone: 0.16 }); if (c) S.jet((a, d) => { if (M.L[o.k] !== o || c.dort) return false; M.plaie(o, j, 1, a, d); return true; }, 1.2, { debit: 70, vit: 1.7, taille: 0.011, cone: 0.25 });
    S.flaque(p, taille ? 0.85 : cou ? 0.6 : 0.42, taille ? 9 : 7); s.bete.tache(0.17); s.bete.gronde(0.5, 1); const pos = s.vic.local || s.local ? null : p; g.audio.play('dechire', { pos, vol: 1, ref: 2.6 }); g.audio.play('os', { pos, vol: taille || cou ? 1 : 0.8, ref: 2.6, delay: 0.03 }); if (taille || cou) g.audio.play('chair_sol', { pos, vol: 0.8, delay: 0.12, rate: 0.8 }); if (!cou && s.fait.size < 3) g.audio.play('cri', { pos: s.vic.local ? null : s.tete, vol: 0.9, ref: 3.5, rate: 1.06 }); if (s.local || s.vic.local) { for (const i of [0, 1]) g.haptique(i, 1, 140); L.giclures?.lance(taille || cou ? 5 : 3, taille || cou ? 1.25 : 1); }
    if (cou) this.coiffe(s);
    for (const i of [0, 1]) S.salit((s.local ? 'moi' : s.bot ? 'b' : 'j') + i, 1);
  }
  // le chapeau et les lunettes suivent la tête coupée
  coiffe(s) { const h = s.av.porte; if (!h || s.vic.local) return; for (const k of ['tete', 'visage']) { const x = h[k]; if (!x) continue; const G_ = new THREE.Group(); G_.matrixAutoUpdate = false; h[k] = null; x.removeFromParent(); G_.add(x); this.level.root.add(G_); this.chapeaux.push({ g: G_, o: s.o }); } }
  // elle lâche ce qui reste
  finit(coupe = false) {
    const s = this.s; if (!s) return; this.s = null; this.menu.ferme(); const g = this.game, M = this.level.morceaux; if (s.maitre && !coupe) g.net.evt('arrache', { fin: 1 }); if (M.L[s.o.k] === s.o) { if (!s.fait.size) { M.suitOs(s.o, s.av); if (s.vic.local) M.cache(s.o, F.tete); s.av.mesh.visible = false; } if (!coupe) this.coiffe(s); M.ouvre(s.o, J.cou); M.tombe(s.o, _a.copy(s.dir).multiplyScalar(-0.7).setY(0.2)); }
    this.pantin.root.visible = false; for (const k of ['tete', 'visage', 'dos']) { const x = this.pantin.porte?.[k]; if (x) { x.removeFromParent(); this.pantin.porte[k] = null; } } const app = s.bot || s.singe; if (app) app.surcharge = null; if (!g.vr) { g.flat.geste = null; g.flat.vise = null; } if (s.local) { g.voile.bord(0, 0); if (!coupe) g.player.frozen = false; } if (s.vic.local) { s.av.mesh.visible = true; s.av.lids = 0.3; } s.apres?.(); this.level.apresMort?.(s, coupe);
  }
  dispose() { if (this.s) this.finit(true); this.menu.dispose(); this.game.oteSonde(this.pantin); this.pantin.dispose(); for (const c of this.chapeaux) c.g.removeFromParent(); this.chapeaux.length = 0; }
}
void B;
