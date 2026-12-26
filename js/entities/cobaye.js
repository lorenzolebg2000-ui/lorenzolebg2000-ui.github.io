// Les bots du Bac à sable : ils se promènent, fuient les monstres, et on peut les attraper, les porter et les lancer dans les machines.
// Celui qui a touché un bot en dernier l'anime sur son ordinateur et envoie ses gestes aux autres joueurs.
import * as THREE from 'three';
import { Bot, BOTS } from './bot.js';
import { newHit, SURFACES } from '../core/world.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _c = V(), _d = V(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _m = new THREE.Matrix4(), _h = newHit(), BAS = V(0, -1, 0), al = Math.random, borne = (x, a, b) => Math.min(b, Math.max(a, x));
export const MAX = 3, CARACTERES = [...BOTS,
  { nom: 'Cornichon', vit: 0.84, look: { fur: '#7fae4c', motif: 'uni', tete: 'cactus' } }, { nom: 'Zigoto', vit: 0.9, look: { fur: '#e8743b', motif: 'zebre', visage: 'nez_clown' } }, { nom: 'Patapouf', vit: 0.74, look: { fur: '#8fb6e0', motif: 'nuages', dos: 'oreiller' } }, { nom: 'Biscotte', vit: 0.82, look: { fur: '#d8a860', motif: 'uni', tete: 'hotdog' } },
  { nom: 'Moustik', vit: 0.94, look: { fur: '#5a4a8a', motif: 'etoiles', visage: 'lunettes_soleil' } }, { nom: 'Croûton', vit: 0.8, look: { fur: '#b5651d', motif: 'uni', tete: 'burger' } }, { nom: 'Flocon', vit: 0.86, look: { fur: '#f0eee8', motif: 'uni', visage: 'masque_sommeil' } }, { nom: 'Radis', vit: 0.88, look: { fur: '#d9486e', motif: 'uni', tete: 'champignon' } }];
const TUYAUX = ['sortie_bot', 'sortie_bot2'], RAYON = 0.2, COU = 0.26; // boule qui sert de corps pendant un vol ; du milieu du corps à la tête
const r3 = (x) => Math.round(x * 1000) / 1000;

export class Cobaye extends Bot {
  // etat : vie (il se promène), tenu (dans une main), vol (lancé), leve (il se relève), canon (chargé), fin (il est en train d'y passer)
  constructor(level, id, c, moi, par) {
    super(level, c, CARACTERES[c]); this.id = id; this.c = c; this.moi = moi; this.par = par; this.qui = par; this.sim = moi; this.etat = 'vie'; this.vigueur = 0.8; this.centre = V(0, -50, 0); this.vb = V(); this.tour = V(); this.rot = new THREE.Quaternion(); this.rotBut = null; this.pivot = V(); this.suivi = V(); this.calme = 0; this.tv = 0; this.tPris = -9; this.lanceur = false; this.obus = false; this.ph_ = al() * 9;
    const av = this.av, u = av.update.bind(av); av.update = (dt) => { u(dt); this.penche(); };
    this.prise = { position: V(), quaternion: new THREE.Quaternion(), bot: this, bas: 0.17, pris: (i) => level.cobayes.pris(this, i), lache: (v, i) => level.cobayes.lache(this, v, i) };
  }
  // tout le corps bascule autour d'un point (pendu à une main, ou en plein vol plané)
  penche() { const r = this.rot, c = this.pivot; if (Math.abs(r.w) > 0.9999) return; _m.makeRotationFromQuaternion(r); _a.copy(c).applyMatrix4(_m); _m.setPosition(c.x - _a.x, c.y - _a.y, c.z - _a.z); for (const b of this.av.bones) b.matrixWorld.premultiply(_m); for (const a of Object.values(this.av.anchor)) { a.matrix.premultiply(_m); a.matrixWorldNeedsUpdate = true; } }
  // il sort du tuyau vert (s : 0 dans le premier bac, 1 dans le deuxième)
  sort(s = 0) { const m = this.level.at(TUYAUX[s] || TUYAUX[0]); this.siege = null; this.centre.copy(m.p); this.tombe(_a.set((al() - 0.5) * 2.6, -1.2, 1.1 + al() * 1.9).applyQuaternion(m.q)); this.av.first = true; this.av.bodyYaw = m.yaw + Math.PI; this.montre(true); this.vu = 1; }
  tombe(v) { this.etat = 'vol'; this.siege = null; this.m = null; this.suite_.length = 0; this.vb.copy(v); this.tv = 0; this.calme = 0; this.obus = false; this.mou = false; this.tour.set(v.z, 0, -v.x).multiplyScalar(0.9); if (v.lengthSq() < 4) this.tour.set(al() - 0.5, 0, al() - 0.5).multiplyScalar(3); }
  reprend() { if (this.sim) return; this.sim = true; this.file.length = 0; this.rotBut = null; this.centre.copy(this.av.head); this.centre.y -= COU; this.montre(true); this.tombe(_a.set(0, 0, 0)); }

  update(dt) {
    if (this.mort) return; if (this.etat === 'fin') return this.finit(dt);
    if (!this.sim) { if (!this.suitReseau(dt)) return; const av = this.av; if (this.rotBut) this.rot.slerp(this.rotBut, 1 - Math.exp(-16 * dt)); this.centre.copy(av.head); this.centre.y -= COU; this.p.copy(av.head).y -= this.yeux; this.pivot.copy(this.centre); const c = Math.abs(this.rot.w) < 0.97 ? 0.8 : 0; av.cri = c; av.lids = c ? 0 : 0.3; this.suite(dt); return; }
    if (this.etat === 'vie') { this.av.cri = 0; this.av.lids = 0.3; this.simule(dt); this.centre.copy(this.p); this.centre.y += 0.27; } else if (this.etat === 'vol') this.vole(dt); else if (this.etat === 'leve') this.seLeve(dt); else this.pend(dt);
  }
  // bras qui s'agitent dans tous les sens
  gigote(dt, yaw, k = 1) { const av = this.av, t = this.game.time + this.ph_; av.quat.slerp(_q.setFromEuler(_e.set(0.1 * Math.sin(t * 7), yaw + 0.3 * k * Math.sin(t * 5.3), 0.12 * k * Math.sin(t * 8.1))), Math.min(1, dt * 12)); for (const i of [0, 1]) { const s = i ? 1 : -1, H = av.hands[i]; _a.set(s * (0.34 + 0.08 * k * Math.sin(t * 15 + i * 2)), -0.14 + 0.2 * k * Math.sin(t * 12.7 + i * 2.6), -0.2 + 0.12 * k * Math.sin(t * 17 + i)).applyQuaternion(_q.setFromEuler(_e.set(0, yaw, 0))).add(av.head); H.p.lerp(_a, 1 - Math.exp(-24 * dt)); if (H.p.distanceTo(av.head) > 0.8) H.p.copy(_a); H.q.slerp(_q.setFromEuler(_e.set(0.6, yaw, s * 0.4)), Math.min(1, dt * 10)); H.curl += (0.35 + 0.3 * Math.sin(t * 9 + i) - H.curl) * Math.min(1, dt * 12); } av.cri = 0.85 * k; av.lids = 0; }
  // dans une main : il pend, se balance et se débat ; dans le canon : seule sa tête dépasse ; sur la fusée : attaché, dos contre elle
  pend(dt) {
    const av = this.av; if (this.etat === 'canon' && this.siege) { const E = this.siege; this.centre.copy(E.place(this.slot)); this.rot.identity(); av.head.copy(this.centre); av.head.y += COU; this.pivot.copy(this.centre); av.bodyYaw = E.cap_(this.slot); this.gigote(dt, av.bodyYaw, E.marche ? 1 : 0.5); av.cri = E.marche ? 0.95 : 0.3; return this.suite(dt); }
    if (this.etat === 'canon') { const C = this.level.canon; this.centre.copy(C.bouche_).addScaledVector(C.dir, -0.12); this.rot.setFromUnitVectors(_b.set(0, 1, 0), C.dir); av.head.copy(this.centre); av.head.y += COU; this.pivot.copy(this.centre); this.gigote(dt, C.m.yaw + Math.PI, 0.5); av.cri = C.marche ? 0.95 : 0.35; return this.suite(dt); }
    const h = this.prise, P = this.game.player, p = h.position; if (this.suivi.distanceToSquared(p) > 2) this.suivi.copy(p); this.suivi.lerp(p, 1 - Math.exp(-8 * dt)); _b.copy(this.suivi).sub(p).clampLength(0, 0.4); this.rot.slerp(_q.setFromUnitVectors(BAS, _c.set(_b.x * 2.4, -1, _b.z * 2.4).normalize()), 1 - Math.exp(-14 * dt)); this.pivot.copy(p); av.head.copy(p); av.head.y += 0.07; this.centre.copy(av.head); this.centre.y -= COU; const yaw = Math.atan2(-(P.head.x - p.x), -(P.head.z - p.z)) + (this.main ? -0.7 : 0.7); this.gigote(dt, yaw, this.game.time - this.tPris < 2.5 ? 1 : 0.45); this.suite(dt);
  }
  // lancé : une boule qui rebondit, et le corps qui tournoie avec elle
  vole(dt) {
    const W = this.game.world, c = this.centre, v = this.vb, L = this.level, av = this.av, n = Math.min(4, Math.ceil(dt / 0.017)), h = dt / n; let sol = false; this.tv += dt;
    for (let i = 0; i < n; i++) {
      v.y -= 9.8 * h; if (!this.obus) v.multiplyScalar(Math.exp(-0.1 * h)); _d.copy(v).multiplyScalar(h);
      for (let k = 0; k < 3 && _d.lengthSq() > 1e-9; k++) { if (!W.sweep(c, _d, RAYON, _h)) { c.copy(_h.end); break; } const vn = v.dot(_h.normal); _b.copy(c).add(_d).sub(_h.end); c.copy(_h.end); if (this.obus && v.length() > 6) { L.tue(this, 'cible', { p: _h.point.clone(), n: _h.normal.clone() }); return; } if (vn < 0) { if (vn < -1.6) { this.game.audio.play(SURFACES[_h.surf].son, { pos: c, vol: Math.min(0.8, -vn * 0.12) }); this.game.audio.play('tissu', { pos: c, vol: Math.min(1, -vn * 0.14) }); if (vn < -4) { this.game.audio.play('couic', { pos: c, vol: 0.5, rate: 0.8 + al() * 0.4 }); this.game.fx.poussiere(_h.point, _h.normal, -vn); } } const doux = this.mou && _h.normal.y > 0.55; v.addScaledVector(_h.normal, -vn * (doux ? 1.05 : 1.3)); v.multiplyScalar(doux ? 0.3 : 0.74); this.tour.multiplyScalar(doux ? 0.3 : 0.62); } if (_h.normal.y > 0.55) sol = true; _b.addScaledVector(_h.normal, -_b.dot(_h.normal)); _d.copy(_b); }
    }
    const porte = L.surTapis?.(this), l = this.tour.length(); if (porte) this.calme = 0; if (l > 0.01) this.rot.premultiply(_q.setFromAxisAngle(_b.copy(this.tour).divideScalar(l), l * dt)).normalize(); this.pivot.copy(c); av.head.copy(c); av.head.y += COU; this.gigote(dt, av.bodyYaw, this.calme > 0.1 ? 0.35 : 1); this.suite(dt);
    this.calme = sol && v.length() < 0.7 && !porte ? this.calme + dt : 0; if (sol) this.tour.multiplyScalar(Math.exp(-5 * dt)); if (this.calme > 0.3 && !L.retient(this)) { this.etat = 'leve'; this.tl = 0; }
    if (c.y < -4 || Math.abs(c.x) > 16 || c.z > 16 || c.z < -36 || this.tv > 40) this.revient();
  }
  revient() { const m = this.level.at(this.level.naissance(this.centre.z)); this.siege = null; this.rot.identity(); this.etat = 'vie'; this.naît(m.p, m.yaw); }
  seLeve(dt) { this.tl += dt; this.rot.slerp(_q.identity(), Math.min(1, dt * 11)); this.pivot.copy(this.centre); this.av.head.copy(this.centre); this.av.head.y += COU + 0.1 * Math.min(1, this.tl * 3); this.gigote(dt, this.av.bodyYaw, 0.2); this.suite(dt); if (this.tl > 0.4) this.debout(); }
  debout() { const W = this.game.world, c = this.centre, d = W.ray(c, BAS, 1.2, _h); this.rot.identity(); this.p.copy(c); this.p.y = d < 1.2 ? _h.point.y : c.y - RAYON; this.etat = 'vie'; this.m = null; this.suite_.length = 0; this.but_ = undefined; this.n = this.g.proche(this.p); this.etourdi = this.level.assomme(this); this.lanceur = this.etourdi > 2 && this.lanceur; const y = this.av.bodyYaw; this.dir.set(-Math.sin(y), 0, -Math.cos(y)); for (const i of [0, 1]) this.plante[i].copy(this.av.hands[i].p); }
  // il coule dans la lave en agitant les bras
  finit(dt) { const f = this.fin, av = this.av, u = Math.min(1, (f.t += dt) / 1.9); this.rot.slerp(_q.identity(), Math.min(1, dt * 7)); this.centre.copy(f.p); this.centre.y -= 0.95 * u * u + 0.1 * u; this.pivot.copy(this.centre); av.head.copy(this.centre); av.head.y += COU; this.gigote(dt, f.yaw + u * 1.4, 1 - u * 0.4); for (const i of [0, 1]) av.hands[i].p.y += 0.32; const m = av.material.uniforms; m.uFur.value.lerp(NOIR, Math.min(1, dt * 1.5)); m.uSkin?.value.lerp(NOIR, Math.min(1, dt * 1.3)); this.suite(dt); if (u >= 1) this.level.cobayes.ote(this); }
  // chez les autres joueurs : la dernière pose avant la fin
  fige_(a, r) { this.file.length = 0; this.file.push([-1e9, a]); this.suitReseau(0.016); if (Array.isArray(r) && r.length === 4 && r.every(Number.isFinite) && Math.hypot(...r) > 0.5) this.rot.fromArray(r).normalize(); else this.rot.identity(); this.centre.copy(this.av.head); this.centre.y -= COU; this.pivot.copy(this.centre); this.av.update(0.016); }
  dispose() { this.mort = true; super.dispose(); }
}
const NOIR = new THREE.Color(0x0c0705);

// Tous les bots du niveau. Remplace les objets à lancer : mêmes fonctions (proche, clic, cibles).
export class Cobayes {
  constructor(level) { this.level = level; this.game = level.game; this.L = []; this.cibles = []; this.serre = [false, false]; this.tp = 0; this.tq = 0; }
  parId(id) { return this.L.find((b) => b.id === id && !b.mort); }
  get miens() { return this.L.filter((b) => b.moi && b.etat !== 'fin'); }
  cree(id, c, moi, par) { const b = new Cobaye(this.level, id, c, moi, par); this.L.push(b); this.change = true; return b; }
  appelle(s = 0) {
    const g = this.game; if (this.miens.length >= MAX) { g.audio.play('erreur'); g.hud.dit(`${MAX} bots maximum par joueur ! Écrabouille-les d’abord…`, { dur: 2.2 }); return; }
    const libres = CARACTERES.map((_, i) => i).filter((i) => !this.L.some((b) => b.c === i)), c = libres.length ? libres[al() * libres.length | 0] : al() * CARACTERES.length | 0, b = this.cree(1 + Math.floor(al() * 2e9), c, true, -1); b.sort(s); this.plop(s); this.level.dis({ k: '+', id: b.id, c, s });
  }
  plop(s = 0) { const p = this.level.at(TUYAUX[s] || TUYAUX[0]).p, g = this.game; g.audio.play('plop', { pos: p, vol: 1, rate: 0.8, ref: 4 }); g.audio.play('couic', { pos: p, vol: 0.5, delay: 0.15 }); g.fx.gerbe(p, 12, { sorte: 1, vit: 1.4, haut: 0.8, taille: 0.08, couleur: [0x93dd8a, 0xffc44d, 0xfff4dc] }); }
  // un bot appelé par un autre joueur
  arrive(id, c, j, qui, neuf, s = 0) { if (!Number.isInteger(id) || !CARACTERES[c] || this.parId(id) || this.L.filter((b) => b.par === j.id && !b.moi).length > MAX) return; const b = this.cree(id, c, false, j.id); b.qui = qui; if (neuf) this.plop(s ? 1 : 0); }
  ote(b, fumee = false) { const i = this.L.indexOf(b); if (i < 0) return; this.L.splice(i, 1); for (const k of [0, 1]) if (this.game.tenus[k] === b.prise) this.game.tenus[k] = null; if (fumee && b.av.root.visible) { this.game.fx.gerbe(_a.copy(b.centre), 10, { sorte: 0, vit: 1, haut: 1, taille: 0.13, couleur: 0xe9e2ff }); this.game.audio.play('plop', { pos: _a, rate: 1.3, vol: 0.6 }); } b.dispose(); this.change = true; }
  enleve() { const M = this.miens; if (!M.length) this.game.hud.dit('Tu n’as pas de bot ici.', { dur: 1.4 }); for (const b of M) { this.level.dis({ k: '-', id: b.id }); this.ote(b, true); } }

  // --- attraper et lancer ---
  // le bot que l'on vise
  proche(o, d, max = 3.4) { let m = null, bd = 0.93; for (const b of [...this.L, ...this.level.gadgets.libres]) { if (b.mort || b.etat === 'fin' || b.etat === 'tenu' || b.av && !b.av.root.visible) continue; _d.copy(b.centre).sub(o); _d.y += 0.1; const l = _d.length(); if (l > max) continue; const k = _d.dot(d) / l + 0.07 / Math.max(0.5, l); if (k > bd) { bd = k; m = b; } } return m; }
  prend(b, i) { b.prise.position.copy(b.centre); this.game.prend(b.prise, i); }
  clic(i, o, d) { const g = this.game; if (g.tenus[i]) { g.lanceObjet(i); return true; } const b = this.proche(o, d, 3.4 * g.player.ech); if (b) { this.prend(b, i); return true; } return false; }
  // le monstre l'attrape d'un coup de griffe : c'est maintenant à moi de l'animer
  saisit(b) { if (b.sim) return; b.sim = true; b.qui = -1; b.file.length = 0; b.rotBut = null; b.tPris = this.game.time; this.level.dis({ k: 't', id: b.id }); }
  pris(b, i) { b.sim = true; b.qui = -1; b.file.length = 0; b.rotBut = null; b.etat = 'tenu'; b.siege = null; b.main = i; b.tPris = this.game.time; b.m = null; b.suivi.copy(b.prise.position); b.lanceur = true; b.obus = false; this.game.audio.play('couic', { pos: b.centre, vol: 0.8, rate: 0.95 + al() * 0.25 }); this.level.dis({ k: 't', id: b.id }); this.level.aPris?.(b); }
  lache(b, v, i) { const g = this.game; if (b.mort || b.etat !== 'tenu') return; void i; const m = this.vise(b, v, _c); b.tombe(_c.clampLength(0, 14)); b.mou = !!m?.doux; if (_c.length() > 2.5) { g.audio.play('lance', { pos: b.centre }); g.audio.play('couic', { pos: b.centre, vol: 0.6, rate: 1.3 }); } }
  // un lancer qui part à peu près vers une machine tombe dedans
  vise(b, v, o) {
    o.copy(v); const P = this.game.player, s = v.length(); if (s < 2) return null; let m = null, bs = 1; _d.set(0, 0, -1).applyQuaternion(P.headWorldQuat);
    for (const x of this.level.bouches()) { _a.copy(x.p).sub(b.centre); const d = Math.hypot(_a.x, _a.z); if (d < 0.5 || d > 10) continue; let e; if (P.flat) { _b.copy(x.p).sub(P.head); const l = _b.length(); e = Math.acos(borne(_b.dot(_d) / l, -1, 1)) * Math.min(l, 7) / (x.r + 1.1); } else { const dy = x.p.y - b.centre.y, q = v.y * v.y - 19.6 * dy, T = q > 0 ? (v.y + Math.sqrt(q)) / 9.8 : d / Math.max(1, Math.hypot(v.x, v.z)); e = Math.hypot(v.x * T - _a.x, v.z * T - _a.z) / (x.r + 0.9 + d * 0.12); } if (e < bs) { bs = e; m = x; } }
    if (m) { _a.copy(m.p).sub(b.centre); const T = borne(Math.sqrt(Math.max(0.1, _a.y + Math.hypot(_a.x, _a.z) * (m.pente || 0.85)) / 4.9), 0.5, 1.6); o.copy(_a).divideScalar(T); o.y += 4.9 * T; } return m;
  }
  // un autre joueur vient d'attraper ce bot
  distant(b, j) { const g = this.game; if (b.sim && g.time - b.tPris < 0.5 && g.net.id < j.id) return; for (const k of [0, 1]) if (g.tenus[k] === b.prise) g.tenus[k] = null; b.sim = false; b.etat = 'vie'; b.qui = j.id; b.file.length = 0; b.lanceur = false; g.audio.play('couic', { pos: b.centre, vol: 0.8 }); }

  update(dt) {
    const g = this.game, P = g.player, N = g.net;
    if (!P.flat && !P.frozen) for (const h of P.hands) { const s = h.grip > 0.6; if (s && !this.serre[h.i] && !g.tenus[h.i] && !h.grab) { let m = null, bd = 0.34 * Math.max(1, P.ech * 0.85); for (const b of [...this.L, ...this.level.gadgets.libres]) { if (b.mort || b.etat === 'fin' || b.etat === 'tenu') continue; const y = borne(h.last.y, b.centre.y - 0.2, b.centre.y + 0.34), d = Math.hypot(b.centre.x - h.last.x, y - h.last.y, b.centre.z - h.last.z); if (d < bd) { bd = d; m = b; } } if (m) this.prend(m, h.i); } this.serre[h.i] = s; }
    for (const b of [...this.L]) if (!b.mort) b.update(dt);
    if ((this.tq -= dt) < 0) { this.tq = 0.5; for (const b of [...this.L]) { const ici = (id) => !!N.J.get(id)?.singe; if (!b.moi && !ici(b.par)) this.ote(b, true); else if (!b.sim && b.qui !== b.par && !ici(b.qui)) { if (b.moi) b.reprend(); else b.qui = b.par; } else if (b.moi && !b.sim && !ici(b.qui)) b.reprend(); } }
    if (N.actif && (this.tp -= dt) < 0) { this.tp = 0.1; const l = []; for (const b of this.L) if (b.sim && !b.mort && b.etat !== 'fin') { const e = [b.id, b.etatNet()]; if (Math.abs(b.rot.w) < 0.9999) e.push(b.rot.toArray().map(r3)); l.push(e); } const r = this.level.gadgets.etat(); if (l.length || r) this.level.dis(r ? { k: 'p', l, r } : { k: 'p', l }); }
  }
  poses(l, j) { if (!Array.isArray(l)) return; for (const e of l.slice(0, 24)) { const b = Array.isArray(e) && this.parId(e[0]); if (!b || b.sim || b.qui !== j.id || b.etat === 'fin') continue; b.recu(e[1]); const r = e[2]; b.rotBut ??= new THREE.Quaternion(); if (Array.isArray(r) && r.length === 4 && r.every((x) => typeof x === 'number' && Math.abs(x) <= 1.001) && Math.hypot(...r) > 0.5) b.rotBut.fromArray(r).normalize(); else b.rotBut.identity(); } }
  dispose() { for (const b of [...this.L]) b.dispose(); this.L.length = 0; }
}
