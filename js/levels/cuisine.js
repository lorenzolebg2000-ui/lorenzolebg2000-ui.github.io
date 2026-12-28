// « Patate chaude » : une vraie bombe sort de la marmite (ou du volcan, ou du canon). Celui qui l'a court toucher quelqu'un, ou la lui lance, avant qu'elle explose. Le dernier singe gagne.
// Trois cartes : la cuisine géante, la salle de classe et le bateau pirate (voir entities/arenes.js) ; on vote avant chaque partie.
// On joue contre des singes ordinateurs, et avec ses amis quand on est dans un salon.
import * as THREE from 'three';
import { Level } from '../core/level.js';
import { json } from '../core/fichiers.js';
import { G, glow } from '../core/materials.js';
import { objets } from '../core/cosmetiques.js';
import { newHit } from '../core/world.js';
import { ciel } from '../core/sky.js';
import { Dessin, Bouton, panneau, police, rond, COUL, TITRE, TEXTE, FORT } from '../core/ui3d.js';
import { Grains } from '../entities/grains.js';
import { Lancables } from '../entities/lancables.js';
import { tourbillon } from '../entities/portes.js';
import { Graphe } from '../entities/graphe.js';
import { Bot, BOTS } from '../entities/bot.js';
import { Peur } from '../entities/ia.js';
import { Explosions } from '../entities/explosion.js';
import { Bombe, Fleche, Taches, tomate } from '../entities/bombe.js';
import { lieu, MODES } from '../entities/arenes.js';
import { Mer } from '../entities/mer.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _v = V(), _w = V(), _d = V(), _m = V(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q = new THREE.Quaternion(), _h = newHit(), al = Math.random, h2 = () => al() * 2 - 1, borne = (x, a, b) => Math.min(b, Math.max(a, x)), lisse = (u) => u * u * (3 - 2 * u), mix = (a, b, k) => a + (b - a) * k, r2 = (x) => Math.round(x * 100) / 100;
// PAUSE : entre deux bombes ; RENDU : on ne peut pas la rendre tout de suite à celui qui vient de la donner ; PRISE : le temps de comprendre qu'on l'a
const TOTAL = 6, ATTENTE = 10, FIN = 10, PAUSE = 3.2, RENDU = 2, PRISE = 0.42, ARRIVE = 1.35, SURSIS = 1.1, VITE = 11, ROUGE = '#ff6a52', CUIT = { fur: '#2b2523', motif: 'uni' }, CUIT_N = { fur: '#2b2523', motif: 0 };
const icone = (c, x, y, r) => { c.save(); c.fillStyle = '#0c0f10'; c.strokeStyle = 'rgba(250,246,232,.9)'; c.lineWidth = r * 0.16; c.beginPath(); c.arc(x, y + r * 0.12, r * 0.74, 0, 7); c.fill(); c.stroke(); c.lineCap = 'round'; c.strokeStyle = '#ffd27a'; c.beginPath(); c.moveTo(x + r * 0.4, y - r * 0.52); c.quadraticCurveTo(x + r * 0.62, y - r * 1.05, x + r, y - r * 0.86); c.stroke(); c.fillStyle = '#ff7a2a'; c.beginPath(); c.arc(x + r * 1.05, y - r * 0.88, r * 0.24, 0, 7); c.fill(); c.restore(); };
export default class Cuisine extends Level {
  async load() {
    const K = this.K = lieu(this.id), Z = this.Z = K.patate; this.fichier = K.f; await Promise.all([this.decor({ echelle: 3, ...K.decor }), objets(), json(`assets/niveaux/${K.f}.json`).then((j) => { this.j = j; })]);
    const g = this.game; this.mark.depart = this.mark.naissance0; this.ambiance({ ...K.ambiance, ...Z.ambiance }); this.root.add(ciel(K.ciel)); if (K.mer) this.mer = new Mer(this, K.mer, Z.eau);
    this.graphe = new Graphe(this.j); this.bots = []; this.en = new Map(); this.ordre = []; this.bombes = []; this.prems = []; this.ph = 0; this.t = ATTENTE; this.parti = false; this.nt = 0; this.nb = 0; this.gagnant = -1; this.sec = -1; this.etaitChef = null; this.age = 0; this.garde_ = -1; this.repris = 0; this.legs = null; this.force = 0.85; this.alea = 0.4; this.marge = 1.55; this.tj = 4; this.fumees = []; this.mb = 1; this.serre = 0; this.fois = 0; this.ecl = 0; this.k = 0; this.dem = {}; this.tb = 1; this.lumiere();
    this.peur = new Peur(g, 0xff2a10); this.boules = this.actif(new Explosions(this)); this.taches = this.actif(new Taches(this)); this.stock = [0, 1].map(() => ({ o: new Bombe(this), f: new Fleche(this), pris: false })); this.pot = this.at('marmite').p; g.audio.prepare('splat', 'alarme', 'passe');
    this.prise = { position: V(), quaternion: new THREE.Quaternion(), bas: 0.17, pris: () => {}, lache: () => {} }; /* à l'écran, le bras tient la bombe devant soi */
    this.grains = this.actif(await new Grains(this, 4).prepare()); this.lancables = this.actif(new Lancables(this)); for (let i = 0; this.mark['munition' + i]; i++) { const o = this.lancables.ajoute(this.at('munition' + i).p, 'tomate', { r: 0.1, fait: tomate() }); o.son = 'splat'; }
    this.pieds = V(); this.lancables.cible({ position: this.pieds, rayon: 0.32, haut: 0.7, touche: (o) => this.recoitTomate(o) });
    const m = this.at('retour'), p = this.porte = tourbillon(0x3a5bc0, 0xcfe0ff, m.s.x, m.s.y); this.pose(p, 'retour', 0, 0, 0.1); this.inv_ = new THREE.Matrix4().compose(m.p, m.q, new THREE.Vector3(1, 1, 1)).invert(); this.pose(panneau('Retour au lobby', { w: 2, h: 0.5, px: 512 }), 'affiche_retour');
    const b = new Bouton(g, { w: 0.95, h: 0.28, texte: 'Retour au lobby', portee: 3.6, presse: () => g.rentrer(), aide: 'Quitter le jeu' }); b.position.set(...K.loge.bouton); b.rotation.y = Math.PI; this.root.add(b); // dans le coin des cuits
    const e = this.at('ecran').s; this.tv = new Dessin({ w: e.x - 0.06, h: e.y - 0.05, px: 900, transparent: false, intensity: 0.92 }); this.pose(this.tv, 'ecran', 0, 0, 0.012); this.tableau();
    const y = this.at('gyrophare').p; /* la lampe rouge qui tourne */ this.gyro = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 10, 0, 6.2832, Math.PI / 2, Math.PI / 2), glow({ color: 0xff2a14, transparent: false })); this.gyro.position.copy(y).y += 0.01; this.root.add(this.gyro);
  }
  start() { this.game.audio.reverb(1.1, 0.12, 0.5); }
  entre() { const g = this.game; this.force = borne((g.save.d.force || 0.85) * (g.vr ? 0.88 : 1), 0.55, 1.15); g.save.d.vuPatate = true; g.save.write(); g.audio.playMusic('chambre2'); g.audio.playAmb('chambre', 0.5); g.audio.play('depart'); g.hud.dit('Patate chaude', { titre: true, dur: 2.2 }); g.hud.dit(`Une bombe va sortir ${this.Z.de}. Si tu l’as, passe-la vite à un autre singe avant qu’elle explose !`, { dur: 5.5 }); this.sec = -1; }

  // --- qui joue ? ---
  liste() { const L = this.game.net.cibles().map((c) => ({ id: c.id, nom: c.local ? this.game.save.d.nom : c.nom, head: c.head, v: c.v, c })); for (const b of this.bots) L.push({ id: b.id, nom: b.nom, head: b.av.head, v: b.av.vel, bot: b }); return L; }
  qui(id) { return this.J?.find((q) => q.id === id); }
  nomDe(id) { return this.qui(id)?.nom || 'Quelqu’un'; }
  debout() { return this.J.filter((q) => this.en.get(q.id) > 0); }
  get vivant() { return this.en.get(this.game.net.moi.id) > 0; }
  get mienne() { const id = this.game.net.moi.id; return this.bombes.find((x) => x.id === id); }
  estPris(id) { return this.bombes.some((x) => x.id === id); }
  // a-t-on le droit de lui donner la bombe x ?
  peut(x, id) { return id !== x.id && this.en.get(id) > 0 && !this.estPris(id) && !(id === x.av && this.game.time < x.dq); }
  menaces(b) { const L = []; for (const x of this.bombes) if (x.id !== b.id) { const q = this.qui(x.id); if (q) L.push(q.head); } return L; }
  proies(b) { const x = this.bombes.find((a) => a.id === b.id); return x ? this.J.filter((q) => this.peut(x, q.id)) : []; }
  visee(id) { let n = 0; for (const b of this.bots) if (b.proie === id && this.estPris(b.id)) n++; return n; }

  // --- la partie (menée par le chef) ---
  peuple() { const veut = borne(TOTAL - this.game.net.cibles().length, 0, BOTS.length); while (this.bots.length > veut) this.retire(this.bots[this.bots.length - 1]); for (let i = 0; this.bots.length < veut && i < BOTS.length; i++) if (!this.bots.some((b) => b.i === i)) this.pose_(this.nouveau(i)); }
  nouveau(i) {
    const b = new Bot(this, i); this.bots.push(b); b.zone = this.lancables.cible({ position: b.p, rayon: 0.34, haut: 0.7, touche: (o) => { if (!o.visible) return false; this.game.audio.play('etourdi', { pos: b.av.head }); if (this.chef) this.pousse(b, o.v.x, o.v.z); else this.game.net.evt('choc', { i, x: r2(o.v.x), z: r2(o.v.z) }); this.ecrase(o); return false; } });
    b.gestes = (k, s, a, q, c) => { if (!(b.joie > 0)) return; a.copy(b.av.head).addScaledVector(c, s * 0.3); a.y += 0.3 + Math.sin(this.game.time * 13 + k * 2) * 0.12; q.setFromEuler(new THREE.Euler(1.2, 0, 0)); }; return b;
  }
  retire(b) { this.bots.splice(this.bots.indexOf(b), 1); this.lancables.cibles.splice(this.lancables.cibles.indexOf(b.zone), 1); b.dispose(); }
  pose_(b, nom = 'naissance') { const m = this.at(nom + (9 - b.i)); b.mort_ = nom === 'loge'; b.proie = null; b.regard = null; b.naît(m.p, m.yaw); }
  // les amis qui ont voté avec nous et qui chargent encore la carte : on les attend un peu
  get manque() { const n = this.game.net, L = this.opt?.joueurs; return this.age < 25 && Array.isArray(L) && L.some((id) => { const j = id !== n.moi.id && n.J.get(id); return j && (!j.niveau || j.niveau === MODES.patate.vote); }); }
  lance() { this.peuple(); this.J = this.liste(); this.en = new Map(this.J.map((q) => [q.id, 1])); this.prems = []; this.t = 2.4; this.commence(); }
  mene() {
    for (const id of [...this.en.keys()]) if (id < 100 && !this.qui(id)) this.en.delete(id); /* parti : il perd sa place */ const D = this.debout(); if (D.length <= 1) return this.finit(D[0]?.id ?? this.ordre[this.ordre.length - 1] ?? -1); this.rapide = !D.some((q) => !q.bot); // plus aucun joueur : on n'attend pas les ordinateurs
    for (const x of [...this.bombes]) if (!(this.en.get(x.id) > 0)) { const L = D.filter((q) => !this.estPris(q.id)); if (L.length) this.donne(x, L[al() * L.length | 0].id); else this.ote(x); } else if (x.t <= 0 && !x.etat && x.k >= 1) { this.boum(this.qui(x.id), x); this.t = this.rapide ? 1.2 : PAUSE; if (this.debout().length <= 1) return; }
    if (!this.bombes.length && this.t <= 0) this.tour(D);
  }
  // une nouvelle bombe (deux quand on est nombreux), pour quelqu'un tiré au sort ; elle dure de moins en moins longtemps, et personne ne sait combien
  tour(D) { let L = D.filter((q) => !this.prems.includes(q.id)); const n = D.length >= 6 ? 2 : 1, k = Math.max(0.62, 1 - this.nt * 0.08); if (L.length < n) L = D; this.prems = []; this.nt++; for (let i = 0; i < n; i++) { const q = L.splice(al() * L.length | 0, 1)[0], T = this.rapide ? 6 + al() * 5 : (15 + al() * 14) * k; this.prems.push(q.id); this.nait(++this.nb, q.id, T); } }
  finit(id) { this.ph = 2; this.t = FIN; this.gagnant = id; this.bilan(); }

  // --- la bombe : t secondes avant l'explosion ; id : qui l'a ; etat : 0 dans une main, 1 en l'air ; k : son trajet vers la main (0 à 1) ---
  nait(n, id, t, a = 0) {
    const s = this.stock.find((y) => !y.pris), g = this.game; if (!s) return null; s.pris = true; const x = { n, id, t, s, o: s.o, f: s.f, etat: 0, a, k: borne(a / ARRIVE, 0, 1), K: ARRIVE, h: 2.1, de: this.pot.clone(), p: V(), v: V(), tv: 0, ch: 0, av: -1, dq: 0, libre: g.time + ARRIVE - a + PRISE, sur: 3, jete: -9 }; this.bombes.push(x); x.o.chaud = 0; x.o.position.copy(this.pot); x.o.montre(true); this.serre = 0;
    if (a < 0.6) { const w = this.Z.eau; g.audio.play(w ? 'plouf' : 'boum', { pos: this.pot, vol: w ? 0.9 : 0.45, rate: w ? 0.8 : 1.5, ref: 5 }); g.audio.play('plop', { pos: this.pot, vol: 1, ref: 6 }); g.fx.gerbe(this.pot, 22, { sorte: 0, vit: 1.5, haut: 3.2, taille: 0.13, couleur: w ? [0xffffff, 0xe8f4ff] : [0x6a625c, 0x8f857c, 0xff9a3c], gravite: 5, vie: 0.9 }); g.fx.gerbe(this.pot, 14, { sorte: 4, vit: 2, haut: 5, taille: 0.05, couleur: 0xffb040, gravite: 8, vie: 0.8 }); }
    this.annonce(x); return x;
  }
  ote(x) { x.o.montre(false); x.f.visible = false; x.s.pris = false; this.bombes.splice(this.bombes.indexOf(x), 1); this.sec = -1; this.tableau(); }
  // elle change de main : tout le monde la voit passer
  donne(x, id) {
    const g = this.game, moi = g.net.moi.id, av = x.id, b = this.bots.find((y) => y.id === id), q = this.qui(id); x.av = av; x.id = id; x.etat = 0; x.de.copy(x.o.position); x.k = 0; x.K = 0.17; x.h = 0.1; x.libre = g.time + x.K + PRISE; x.dq = g.time + (this.debout().length > 2 ? RENDU : 1.1); if (b) b.fige = 0.3; if (this.chef && x.t < SURSIS && x.sur > 0) { const s = Math.min(x.sur, SURSIS - x.t); x.sur -= s; x.t += s; } /* celui qui la reçoit au dernier moment a le temps de réagir */
    if (q) { g.audio.play('touche_joueur', { pos: id === moi || av === moi ? null : q.head, vol: 0.9 }); g.fx.gerbe(q.head, 9, { sorte: 1, vit: 1.4, haut: 1.4, taille: 0.07, couleur: 0xffe27a }); const A = id === moi ? null : q.bot ? q.bot.av : q.c?.avatar; if (A) A.material.uniforms.uFlash.value = 0.5; }
    if (av === moi && this.vivant) { const n = g.save.gain(4); g.butin += n; for (const i of [0, 1]) g.haptique(i, 0.7, 90); g.hud.vide(); g.hud.dit(`Ouf ! ${this.nomDe(id)} a la bombe. +${n}`, { dur: 1.6, couleur: COUL.or }); } this.annonce(x);
  }
  annonce(x) {
    const g = this.game; this.sec = -1; this.tableau(); if (x.id !== g.net.moi.id) return; g.audio.play('alarme', { vol: 0.55 }); for (const i of [0, 1]) g.haptique(i, 0.9, 220); g.hud.vide(); g.hud.dit('Tu as la bombe !', { titre: true, dur: 1.3, couleur: ROUGE }); if (this.fois++ < 3) g.hud.dit(`Touche un singe pour la lui donner, ou ${g.vr ? 'serre la main et lance-la' : g.tactile ? 'appuie sur Lancer' : 'clique pour la lancer'} !`, { dur: 3 }); if (!g.player.flat) { const H = g.player.hands; this.mb = H[0].last.distanceTo(x.o.position) < H[1].last.distanceTo(x.o.position) ? 0 : 1; }
  }
  // elle part en l'air ; dis : c'est cet ordinateur qui l'a lancée, il prévient les autres
  jet(x, p, v, dis = false) { const g = this.game; x.etat = 1; x.p.copy(p); x.v.copy(v).clampLength(0, 15); x.tv = 0; x.ch = 0; x.jete = g.time; this.serre = 0; g.audio.play('lance', { pos: x.p, vol: 1, rate: 0.8, ref: 3 }); if (dis) g.net.evt('jet', { n: x.n, p: x.p.toArray().map(r2), v: x.v.toArray().map(r2) }); }
  // raté : elle revient toute seule dans la main de celui qui l'a lancée
  revient(x) { const g = this.game; x.etat = 0; x.de.copy(x.p); x.k = 0; x.K = 0.4; x.h = 0.45; x.libre = g.time + 0.65; if (x.id === g.net.moi.id) { g.audio.play('erreur', { vol: 0.5 }); g.hud.dit('Raté ! Elle revient.', { dur: 0.9, couleur: ROUGE }); } }
  vole(x, dt) {
    const g = this.game, W = g.world, n = Math.max(1, Math.ceil(x.v.length() * dt / 0.18)), h = dt / n; x.tv += dt;
    for (let i = 0; i < n; i++) {
      x.v.y -= 9.8 * h; _d.copy(x.v).multiplyScalar(h); const c = W.sweep(x.p, _d, 0.12, _h); x.p.copy(_h.end); if (c) { const vn = x.v.dot(_h.normal); if (vn < 0) { x.v.addScaledVector(_h.normal, -vn * 1.5).multiplyScalar(0.72); if (vn < -1) { x.ch++; g.audio.play('metal', { pos: x.p, vol: 0.7, rate: 0.8 }); g.fx.gerbe(x.p, 5, { sorte: 4, vit: 1.6, haut: 1.6, taille: 0.035, couleur: 0xffc060, gravite: 7, vie: 0.35 }); } } }
      if (this.chef) for (const q of this.J) if (this.peut(x, q.id) && this.corps(x.p, q.head) < (q.bot ? 0.56 : 0.47)) return this.donne(x, q.id);
    }
    if (this.chef ? x.ch > 1 || x.tv > 1.7 || x.p.y < W.killY + 0.3 : x.tv > 3) this.revient(x);
  }
  // là où elle doit être quand elle est dans la main de quelqu'un
  main(q, o) { const g = this.game, P = g.player; if (q.id === g.net.moi.id) { o.copy(P.hands[P.flat ? 1 : this.mb].last); o.y += 0.17; return o; } const A = q.bot ? q.bot.av : q.c?.avatar; if (!A) return o.copy(q.head); o.copy(A.hands[1].p); o.y += 0.17; return o; }
  porte_(x, dt) {
    const g = this.game, q = this.qui(x.id), moi = x.id === g.net.moi.id, O = x.o; x.t -= dt; x.a += dt; if (x.etat) { this.vole(x, dt); if (x.etat) O.position.copy(x.p); } if (!x.etat && q) { this.main(q, _m); if (x.k < 1) { x.k = Math.min(1, x.k + dt / x.K); O.position.lerpVectors(x.de, _m, lisse(x.k)); O.position.y += x.h * 4 * x.k * (1 - x.k); } else O.position.copy(_m); }
    if (x.etat || x.k < 1 && x.K > 0.3) O.rotateOnAxis(_v.set(0.8, 0.3, 0.52).normalize(), dt * 9); else if (q) { const A = moi ? null : q.bot ? q.bot.av : q.c?.avatar; _e.setFromQuaternion(moi ? g.player.headWorldQuat : A ? A.quat : _q.identity()); O.quaternion.slerp(_q.setFromEuler(_e.set(0, _e.y + (moi ? 0 : Math.PI), 0)), Math.min(1, dt * 12)); }
    O.scale.setScalar(moi && !x.etat && g.player.flat ? 1 - 0.2 * x.k : 1); O.vit(dt, x.t, moi && !x.etat, !!x.etat || x.k < 1); if (q && !moi) x.f.suit(q.head); else x.f.visible = false;
  }

  // --- passer la bombe : toucher quelqu'un, ou la lancer ---
  corps(p, h) { const y = borne(p.y, h.y - 0.45, h.y + 0.08); return Math.hypot(p.x - h.x, p.y - y, p.z - h.z); }
  contacts() {
    const g = this.game, P = g.player, moi = g.net.moi.id, C = (p, h) => this.corps(p, h); for (const x of [...this.bombes]) {
      if (x.etat || x.k < 1 || g.time < x.libre) continue; const q = this.qui(x.id), b = q?.bot; if (b && this.chef && !(b.etourdi > 0)) { const c = this.J.find((y) => this.peut(x, y.id) && (C(b.av.head, y.head) < 0.46 || C(x.o.position, y.head) < 0.36 || b.av.hands.some((h) => C(h.p, y.head) < 0.24))); if (c) this.donne(x, c.id); }
      else if (x.id === moi && !g.occupe && !this.transit) for (const y of this.J) { if (!this.peut(x, y.id)) continue; if (!(P.flat ? C(P.head, y.head) < 0.85 || P.hands.some((h) => C(h.last, y.head) < 0.32) : P.hands.some((h) => h.tracked && C(h.last, y.head) < 0.26) || C(x.o.position, y.head) < 0.3 || C(P.head, y.head) < 0.34)) continue; if (this.chef) { this.donne(x, y.id); break; } else if (g.time - (this.dem[y.id] || -9) > 0.4) { this.dem[y.id] = g.time; g.net.evt('passe', { n: x.n, id: y.id }); } }
    }
  }
  // la vitesse qu'il faut pour tomber sur un point
  arc(p, but, vit) { const v = V().copy(but).sub(p), d = v.length(), T = Math.max(0.12, d / vit); v.multiplyScalar(1 / T); v.y += 4.9 * T; return v; }
  // celui que l'on vise : dans la direction f, à k près
  cible(x, o, f, k, max = 11) { let c = null; for (const q of this.J) if (this.peut(x, q.id)) { _w.copy(q.head); _w.y -= 0.2; const l = _w.sub(o).length(), s = _w.dot(f) / Math.max(0.01, l); if (l < max && s > k && this.game.world.lineClear(o, q.head)) { k = s; c = q; } } return c; }
  pret(x) { return x && !x.etat && x.k >= 1 && this.game.time >= x.libre; }
  // à l'écran : elle part vers ce que l'on regarde
  jette() {
    const g = this.game, P = g.player, x = this.mienne; if (!x || this.ph !== 1) return false; if (!this.pret(x) || g.occupe) return true; const f = _v.set(0, 0, -1).applyQuaternion(P.headWorldQuat), but = V().copy(P.head).addScaledVector(f, Math.min(9, g.world.ray(P.head, f, 9, _h))), c = this.cible(x, P.head, f, 0.93); if (c) { but.copy(c.head).addScaledVector(c.v, but.copy(c.head).distanceTo(P.head) / VITE * 0.7); but.y -= 0.2; }
    const p = V().copy(x.o.position); if (!g.world.lineClear(P.head, p)) p.copy(P.head); this.jet(x, p, this.arc(p, but, VITE), true); g.flat.reach = 0.25; g.flat.reachP.set(0, 0, -0.9).applyQuaternion(P.headQuat); return true;
  }
  pouvoir() { return this.jette(); }
  clic(i, o, d) { return this.jette() || super.clic(i, o, d); }
  visable(o, d) { return this.mienne ? !!this.cible(this.mienne, o, d, 0.96) : super.visable(o, d); }
  // dans le casque : on serre la main, on lance, on ouvre la main ; l'autre main peut aussi la prendre
  mainsVR() {
    const g = this.game, P = g.player, x = this.mienne; if (P.flat || !this.pret(x)) { this.serre = 0; return; } const h = P.hands[this.mb], a = P.hands[1 - this.mb]; if (a.grip > 0.6 && !this.autre && a.last.distanceTo(x.o.position) < 0.27) { this.mb = 1 - this.mb; this.serre = g.time; g.haptique(this.mb, 0.5, 50); } this.autre = a.grip > 0.6;
    if (h.grip > 0.6) { if (!this.serre) this.serre = g.time; } else if (h.grip < 0.35 && this.serre) { const t = g.time - this.serre; this.serre = 0; P.elan(this.mb, _d); if (t < 0.07 || _d.length() < 1.6 || h.grab) return; const p = V().copy(x.o.position), v = V().copy(_d).multiplyScalar(1.3); if (!g.world.lineClear(P.head, p)) p.copy(P.head); const c = this.cible(x, p, _v.copy(v).normalize(), 0.9, 8); if (c) v.lerp(this.arc(p, _m.copy(c.head).addScaledVector(c.v, 0.25).setY(c.head.y - 0.15), Math.max(6.5, v.length())), 0.65); this.jet(x, p, v, true); g.haptique(this.mb, 0.8, 90); }
  }

  // --- ce que tout le monde voit et entend ---
  commence() { const g = this.game; this.ph = 1; this.nt = 0; this.ordre = []; this.gagnant = -1; this.sec = -1; this.horsJeu = !this.en.has(g.net.moi.id); for (const q of this.grains.L) q.on = true; g.audio.playMusic('poursuite'); g.audio.duck(0.5); g.audio.play('ding', { vol: 0.8 }); if (this.horsJeu) this.versLoge(); this.tableau(); }
  remet() {
    const g = this.game; this.en.clear(); this.ordre = []; this.gagnant = -1; this.sec = -1; for (const x of [...this.bombes]) this.ote(x); this.boules.nettoie(); for (const b of this.bots) b.habille(b.look); for (const q of g.net.cibles()) if (!q.local) { const j = g.net.J.get(q.id); if (j) j.singe?.habille(j.look); } if (this.essai) { this.essai = null; g.look(); }
    const l = this.dansLoge || this.horsJeu; this.horsJeu = false; if (l) this.placeA('naissance'); this.tableau();
  }
  // la bombe explose : celui qui l'avait est cuit
  boum(q, x) {
    const g = this.game, P = g.player, moi = q.id === g.net.moi.id, p = V().copy(x ? x.o.position : q.head), d = P.head.distanceTo(p), av = moi ? g.me : q.bot ? q.bot.av : q.c?.avatar, ok = this.vivant; this.en.set(q.id, 0); this.ordre.push(q.id); if (x) this.ote(x);
    g.audio.play('boum', { pos: moi ? null : p, vol: moi ? 0.85 : 1, ref: 10, max: 100 }); this.boules.feu(_w.copy(p).setY(p.y - 0.4)); g.fx.gerbe(p, 26, { sorte: 3, vit: 4.6, haut: 6.5, taille: 0.075, couleur: [0xffd24a, 0xffc228, 0xf2a01e], gravite: 9, vie: 1.7, frein: 0.4 }); /* des frites partout */ this.fumees.push({ q, t: 3 }); if (av) av.material.uniforms.uFlash.value = 1; for (const b of this.bots) if (b.mort_) b.joie = 1.8;
    if (moi) { this.essai = CUIT; g.look(); } else av?.setLook(CUIT_N); if (q.bot && this.chef) this.pose_(q.bot, 'loge'); const n = this.debout().length;
    if (moi) { g.haptique(0, 1, 500); g.haptique(1, 1, 500); g.audio.play('etourdi'); g.audio.play('perdu', { vol: 0.6 }); g.hud.vide(); g.hud.dit('BOUM !', { titre: true, dur: 1.2, couleur: ROUGE }); g.hud.dit(`Tu es cuit ! Tu finis ${n + 1}e sur ${this.en.size}. Lance des tomates sur les autres !`, { dur: 4, couleur: COUL.rouge }); if (n > this.en.size * 0.6) g.save.d.force = borne((g.save.d.force || 0.85) - 0.05, 0.6, 1.15); this.versLoge(); }
    else { const k = borne(1 - d / 5, 0, 1); for (const i of [0, 1]) g.haptique(i, 0.3 + 0.7 * k, 180 + 200 * k); if (k > 0 && !g.occupe && ok) { _v.copy(P.head).sub(p).setY(0).normalize(); P.v.addScaledVector(_v, 6 * k); P.v.y += 3.6 * k; if (!P.flat) P.bounceSkip = P.time + 0.3; } if (ok && n > 1) { const s = g.save.gain(6); g.butin += s; g.hud.vide(); g.hud.dit(`BOUM ! ${q.nom} est cuit. Encore ${n} singes. +${s}`, { dur: 2.2, couleur: COUL.or }); } else if (n > 1) g.hud.dit(`BOUM ! ${q.nom} est cuit.`, { dur: 1.6 }); }
    this.sec = -1; this.tableau();
  }
  bilan() {
    const g = this.game, d = g.save.d, id = this.gagnant, moi = g.net.moi.id, q = this.qui(id); this.sec = -1; for (const x of [...this.bombes]) this.ote(x); g.audio.duck(1); g.audio.playMusic('chambre2'); for (const b of this.bots) b.joie = 5; g.hud.vide();
    if (id === moi) { d.gagne.cuisine = (d.gagne.cuisine || 0) + 1; d.force = borne((d.force || 0.85) + 0.05, 0.6, 1.15); const n = g.save.gain(60); g.save.point(60); g.butin += n; g.hud.dit(`Tu es le dernier singe : tu as gagné !\n+${n} grains de sable${g.save.mention}`, { dur: 4, couleur: COUL.or }); g.fx.confettis(_v.copy(g.player.head).addScaledVector(g.net.moi.regard, 1.2)); g.audio.play('gagne'); }
    else { if (q) g.fx.confettis(_v.copy(q.head)); g.audio.play('cadeau', { vol: 0.7 }); g.hud.dit(q ? `${q.nom} gagne la partie !` : 'Tout le monde est cuit !', { dur: 4, couleur: COUL.or }); } this.force = borne(d.force * (g.vr ? 0.88 : 1), 0.55, 1.15); this.tableau();
  }
  surLook(j) { if (this.ph && this.en.get(j.id) === 0) j.singe?.av.setLook(CUIT_N); }
  // ceux qui sont cuits regardent d'en haut
  versLoge() { this.dansLoge = true; this.placeA('loge', 0xff9a3c); }
  async placeA(nom, couleur = 0x0b0a1e) { const g = this.game, n = this.va_ = (this.va_ || 0) + 1; this.transit = true; if (nom !== 'loge') this.dansLoge = false; await g.voile.vers(1, 0.28, couleur); if (this.mort) return; if (n === this.va_) { g.debut(nom + g.net.moi.id % 10); this.transit = false; } g.voile.vers(0, 0.5); }

  // --- l'ardoise et les messages ---
  tableau() {
    const J = this.J || this.liste(), jeu = this.ph > 0, K = 'rgba(250,246,232,.94)'; this.tv.refait((c, W, H) => {
      c.fillStyle = '#26423a'; c.fillRect(0, 0, W, H); for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(255,255,255,${0.012 + (i % 5) * 0.004})`; c.beginPath(); c.ellipse((i * 137) % W, (i * 71) % H, 110 + (i * 31) % 90, 24, (i % 7) * 0.3 - 1, 0, 7); c.fill(); }
      c.fillStyle = '#ffd98a'; c.font = police(TITRE, 62); c.fillText(this.ph === 2 ? this.gagnant >= 0 ? `${this.nomDe(this.gagnant)} gagne !` : 'Tout le monde est cuit !' : 'Patate chaude', W / 2, 56, W * 0.92); c.fillStyle = K; c.font = police(TEXTE, 32); const s = Math.max(0, Math.ceil(this.t)), n = jeu ? this.debout_(J) : 0; c.fillText(this.ph === 0 ? `La partie commence dans ${s}` : this.ph === 2 ? `Prochain vote dans ${s}` : this.bombes.length ? `Encore ${n} singes : passez la bombe !` : `Prochaine bombe dans ${s}`, W / 2, 112);
      J.slice(0, 8).forEach((q, i) => { const x = 30 + (i % 2) * (W / 2 - 14), y = 152 + (i / 2 | 0) * 76, w = W / 2 - 46, v = this.en.get(q.id), cuit = jeu && !(v > 0), b = this.estPris(q.id), g = this.ph === 2 && q.id === this.gagnant; c.strokeStyle = g ? '#ffd98a' : b ? '#ff8a6a' : 'rgba(250,246,232,.34)'; c.lineWidth = b || g ? 5 : 3; rond(c, x, y, w, 62, 16); c.stroke(); if (b) { c.fillStyle = 'rgba(255,90,60,.24)'; c.fill(); } c.textAlign = 'left'; c.font = police(FORT, 34); c.fillStyle = cuit && !g ? 'rgba(250,246,232,.42)' : q.bot ? K : '#ffd98a'; c.fillText(q.nom, x + 20, y + 33, w - 170); if (cuit && !g) { const l = Math.min(w - 170, c.measureText(q.nom).width); c.strokeStyle = 'rgba(255,140,110,.8)'; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 14, y + 36); c.lineTo(x + 26 + l, y + 28); c.stroke(); c.textAlign = 'right'; c.font = police(TEXTE, 28); c.fillText(v === undefined ? 'spectateur' : 'cuit', x + w - 20, y + 33); } else if (b) icone(c, x + w - 48, y + 32, 24); c.textAlign = 'center'; });
    });
  }
  debout_(J) { return J.filter((q) => this.en.get(q.id) > 0).length; }
  affiche(s) {
    const g = this.game, D = this.debout().length, B = this.bombes; let t;
    if (this.ph === 0) t = `La partie commence dans ${s} s`; else if (this.ph === 2) t = `Prochain vote dans ${s} s`; else if (!this.vivant) t = `${this.horsJeu ? 'Partie en cours' : 'Cuit'} : lance des tomates ! Encore ${D} singes`; else if (this.mienne) t = `Tu as la bombe ! Touche un singe, ou ${g.vr ? 'lance-la' : g.tactile ? 'appuie sur Lancer' : 'clique pour la lancer'}`; else if (B.length) t = `Fuis ! ${B.map((x) => this.nomDe(x.id)).join(' et ')} ${B.length > 1 ? 'ont une' : 'a la'} bombe. Encore ${D} singes`; else t = `${this.Z.attend} : prochaine bombe dans ${s} s`;
    g.hud.but(t); if (this.ph === 0 && s <= 3 && s > 0) g.audio.play('tic', { vol: 0.8 }); this.tableau();
  }

  // --- à chaque image ---
  update(dt) {
    super.update(dt); const g = this.game, P = g.player, chef = this.chef; this.age += dt;
    if (chef !== this.etaitChef) { if (chef) for (const b of this.bots) { b.reprend(); if (b.mort_) this.pose_(b, 'loge'); } else for (const b of this.bots) { b.sim = false; b.file.length = 0; } if (this.etaitChef === null && chef) this.peuple(); if (this.etaitChef === true && !chef) { this.garde_ = g.time + 1.5; g.net.evt('relais', this.etatReseau()); } this.etaitChef = chef; }
    if (this.legs) this.herite(); if (this.repris > 0 && (this.repris -= dt) <= 0 && chef) for (const b of this.bots) { b.reprend(); if (b.mort_) this.pose_(b, 'loge'); }
    this.J = this.liste(); if (this.ph !== 1 || !this.bombes.length) this.t -= dt; if (chef && !g.net.renoue) { if (this.ph === 0) { if (this.t < 3 && this.manque) this.t = 3; if (this.t <= 0) this.lance(); } else if (this.ph === 1) this.mene(); }
    if (this.ph === 2 && this.t <= 0 && !this.parti && !g.occupe && g.etat === 'jeu') { this.parti = true; g.va(MODES.patate.vote, { suite: true, couleur: 0xffc23c }); return; } // la partie est finie : on revote
    for (const b of this.bots) { b.joie = Math.max(0, (b.joie || 0) - dt); b.vigueur = this.estPris(b.id) ? this.force * 1.27 : 0; b.update(dt); }
    for (const x of [...this.bombes]) this.porte_(x, dt); this.tient_(); if (this.ph === 1 && !g.net.renoue) { this.contacts(); this.mainsVR(); if (chef) this.lanceBots(dt); }
    this.lancables.interdit = !this.dansLoge; this.pieds.copy(P.head).y -= P.corps.yeux; if (g.etat === 'jeu' && !g.occupe) { this.garde(); _v.copy(P.head).applyMatrix4(this.inv_); if (Math.abs(_v.x) < 0.8 && Math.abs(_v.y) < 1.4 && _v.z < 0.34 && _v.z > -1) g.rentrer(); } this.tomates(dt); if (chef) this.bombarde(dt);
    const s = this.ph === 1 && this.bombes.length ? 0 : Math.max(0, Math.ceil(this.t)); if (s !== this.sec) { this.sec = s; this.affiche(s); } this.vie(dt);
  }
  // celui qui a la bombe court plus vite ; à l'écran, son bras la tient devant lui
  tient_() { const g = this.game, P = g.player, x = this.mienne, on = !!x && this.ph === 1, t = P.flat && on && !x.etat && !g.occupe; if (on !== !!this.presse) { this.presse = on; P.setSpeed(on); } if (t && g.tenus[1] !== this.prise) { if (g.tenus[1]) g.lache(1); g.tenus[1] = this.prise; } else if (!t && g.tenus[1] === this.prise) g.tenus[1] = null; }
  // on n'entre dans le coin des cuits que quand on a perdu, et on y reste
  garde() {
    const g = this.game, P = g.player, h = P.head, l = this.K.loge, ici = h.z > l.z && h.y > l.y && Math.abs(h.x) < l.x; if (this.transit || P.vole) return; if (this.dansLoge && this.ph > 0) { if (!ici) this.placeA('loge'); } else if (ici && this.ph === 1) { P.v.set(P.v.x * 0.5, 1, -5); }
  }

  // --- les tomates de ceux qui sont cuits ---
  ecrase(o) { const g = this.game; if (!o.visible) return; this.taches.pose(o.position); g.fx.gerbe(o.position, 14, { sorte: 0, vit: 1.7, haut: 1.8, taille: 0.055, couleur: [0xe02a1c, 0xf0563a, 0xffd070], gravite: 7, vie: 0.6 }); g.audio.play('splat', { pos: o.position, vol: 0.9 }); o.etat = 'ailleurs'; o.par = null; o.visible = false; o.revient = g.time + 2.2; this.lancables.ombre(o, null); }
  bruit(p, v, S, objet) { if (!objet || v < 2) return; const o = this.lancables.items.find((i) => i.position === p); if (o) this.ecrase(o); }
  recoitTomate(o) { const g = this.game, P = g.player; if (o.moi || !o.visible || !this.vivant || this.ph !== 1 || g.occupe) return false; P.v.multiplyScalar(0.25).addScaledVector(_w.copy(o.v).setY(0).clampLength(0, 5), 0.5); P.v.y += 1.6; if (!P.flat) P.bounceSkip = P.time + 0.25; g.flat.climb = 0; this.ecl = 1; for (const i of [0, 1]) g.haptique(i, 0.8, 120); g.hud.dit('Splatch ! Une tomate !', { dur: 0.9 }); this.ecrase(o); return false; }
  tomates(dt) { for (const o of this.lancables.items) { if (o.revient) { if (this.game.time > o.revient) { o.revient = 0; this.rend(o); } } else if (o.etat === 'pose' && o.position.distanceToSquared(o.origine) > 9 && (o.tp = (o.tp || 0) + dt) > 4) this.rend(o); else if (o.etat !== 'pose' || o.position.distanceToSquared(o.origine) < 9) o.tp = 0; } }
  rend(o) { o.tp = 0; o.visible = true; o.position.copy(o.origine).y += 0.3; o.v.set(0, 0, 0); o.t = 0; o.etat = 'vol'; o.moi = false; }

  // --- les singes ordinateurs ---
  decide(b) { if (!b.mort_) return false; b.dir.set(0, 0, -1); b.pause(0.5 + al()); return true; }
  but() { const L = this.grains.L.filter((q) => q.on && q.p.y < 3), q = L[al() * L.length | 0]; return q && al() < 0.35 ? this.graphe.proche(q.p) : undefined; }
  // celui qui a la bombe la lance parfois sur quelqu'un qu'il voit
  lanceBots(dt) {
    for (const x of this.bombes) {
      const b = this.bots.find((y) => y.id === x.id); if (!b || !this.pret(x) || b.etourdi > 0) continue; if ((b.tl = (b.tl ?? 1.5) - dt) > 0) continue; b.tl = 0.5 + al(); if (al() > 0.6) continue; let c = null, m = 6.5; for (const q of this.J) if (this.peut(x, q.id)) { const d = q.head.distanceTo(b.av.head); if (d > 1.6 && d < m && this.game.world.lineClear(b.av.head, q.head)) { m = d; c = q; } } if (!c) continue;
      const p = V().copy(x.o.position), e = (1.25 - this.force) * m * 0.13; if (!this.game.world.lineClear(b.av.head, p)) p.copy(b.av.head); _m.copy(c.head).addScaledVector(c.v, m / 9.5 * 0.6); _m.x += h2() * e; _m.y += h2() * e * 0.5 - 0.15; _m.z += h2() * e; b.tl += 1.5; this.jet(x, p, this.arc(p, _m, 9.5), true);
    }
  }
  // une tomate en pleine tête : il est poussé et voit des étoiles
  pousse(b, x, z) { if (b.mort_) { b.joie = 1; return; } const l = Math.hypot(x, z) || 1, W = this.game.world; _w.set(x / l, 0, z / l); _v.copy(b.p).y += 0.4; const d = Math.min(1.2, W.ray(_v, _w, 1.6, _h) - 0.35); b.etourdi = 0.9; b.suite_.length = 0; if (d < 0.3) return; b.saute(_d.copy(b.p).addScaledVector(_w, d), -1, 0.4); }
  bombarde(dt) {
    if (this.ph !== 1 || (this.tj -= dt) > 0) return; this.tj = 3 + al() * 5; const B = this.bots.filter((b) => b.mort_), I = this.lancables.items.filter((o) => o.etat === 'pose' && o.position.y > this.K.loge.perche), L = this.debout(); if (!B.length || !I.length || !L.length) return; const b = B[al() * B.length | 0], o = I[al() * I.length | 0], q = L[al() * L.length | 0];
    _v.copy(b.av.head).add(_w.set(0, 0.3, -0.42)); if (!this.game.world.lineClear(_v, q.head)) return; o.position.copy(_v); _d.copy(q.head).sub(_v); const T = Math.max(0.5, _d.length() / 11); _d.divideScalar(T); _d.y += 4.9 * T; _d.x += h2() * 0.7; _d.z += h2() * 0.7; o.lache(_d); o.moi = false; b.joie = 0.6;
  }

  // --- lumière, vapeur, peur ---
  lumiere() {
    const [a, b] = this.Z.amb, k = this.k * 0.75, S = (n, u) => u.value.set(mix(a[n][0], b[n][0], k), mix(a[n][1], b[n][1], k), mix(a[n][2], b[n][2], k)), M = (n, u) => u.value.lerpColors(a[n], b[n], k), r = (0.02 + this.k * (0.5 + 1.5 * (this.bat || 0))) * (this.Z.rouge ?? 1); S('l', G.uL0); S('n', G.uL1); G.uL2.value.set(r, r * 0.17, r * 0.05); M('fa', G.uFogA); M('fb', G.uFogB); M('ci', G.uSky); M('so', G.uGround); M('sl', G.uSun);
  }
  vie(dt) {
    const g = this.game, P = g.player, F = g.fx, x = this.mienne, Z = this.Z; this.mer?.update(dt); let c = 0, b = 0; for (const y of this.bombes) { c = Math.max(c, y.o.chaud); b = Math.max(b, y.o.bat * y.o.chaud); } this.k += (c - this.k) * Math.min(1, dt * 3); this.bat = b; this.lumiere(); this.gyro.material.uniforms.uI.value = 0.35 + 1.6 * b + 0.5 * this.k; const actif = this.bombes.length > 0; if (actif !== this.act) { this.act = actif; if (this.ph === 1) g.audio.duck(actif ? 1 : 0.5); }
    // le bord de l'écran : rouge quand j'ai la bombe, le cœur bat quand elle est tout près, tomate en pleine figure
    if (this.ecl > 0) { this.ecl = Math.max(0, this.ecl - dt * 0.8); g.voile.bord(0xd3281a, Math.min(1, this.ecl * 1.6) * 0.85); } else if (x) { this.peur.k = 0; g.voile.bord(0xff2a10, 0.14 + 0.16 * x.o.chaud + 0.36 * x.o.bat * (0.3 + 0.7 * x.o.chaud)); } else { let d = 99; if (this.vivant && this.ph === 1) for (const y of this.bombes) d = Math.min(d, y.o.position.distanceTo(P.head)); this.peur.update(dt, d, 6); }
    for (const q of this.fumees) { q.t -= dt; if (al() < dt * 16) F.spawn(_v.copy(q.q.head).add(_w.set(h2() * 0.15, 0.1 + al() * 0.2, h2() * 0.15)), _w.set(0, 0.8, 0), { sorte: 0, vie: 1.1, taille: 0.1, couleur: al() < 0.5 ? 0x4a4440 : 0x7a716a }); } if (this.fumees.length && this.fumees[0].t <= 0) this.fumees.shift();
    // la marmite bout (le volcan ou le canon fument), de plus en plus fort avant la prochaine bombe
    const f = this.ph === 1 && !actif ? borne(1.4 - this.t * 0.35, 0.3, 1.4) : 0.3; if (al() < dt * (7 + 26 * f)) F.spawn(_v.copy(this.pot).add(_w.set(h2() * 0.5, 0, h2() * 0.5)), _w.set(h2() * 0.15, 0.7 + al() * 0.7 + f, h2() * 0.15), { sorte: 0, vie: 1.4 + al(), taille: 0.17 + 0.1 * f, couleur: Z.eau ? 0xffffff : al() < 0.2 * f ? 0xff8a3c : 0x8a827c, frein: 0.5 }); if ((this.tb -= dt) < 0) { this.tb = (0.5 + al()) / (0.4 + f); if (P.head.distanceToSquared(this.pot) < 90) g.audio.play(Z.eau ? 'bulle' : 'bulle_lave', { pos: this.pot, vol: 0.3 + 0.4 * f, rate: 0.7 + al() * 0.3, ref: 3 }); }
    if (Z.poussiere && al() < dt * 0.35) { const q = Z.poussiere; _v.set(q[0] + al() * q[3], q[1] + al() * q[4], q[2] + al() * q[5]); F.spawn(_v, _w.set(h2() * 0.1, 0.05, h2() * 0.1), { sorte: 0, vie: 4, taille: 0.02, couleur: 0xfff0c0 }); }
  }
  tombe() { this.mer?.plouf(this.game.player.head); this.dansLoge ? this.placeA('loge') : this.placeA('naissance'); return true; }

  // --- à plusieurs ---
  etatReseau() { return { ph: this.ph, t: r2(this.t), n: this.nt, v: [...this.en].slice(0, 16), p: this.bombes.map((x) => [x.n, x.id, r2(x.t), x.etat, r2(x.a)]), g: this.gagnant, b: this.bots.map((b) => [b.i, b.etatNet(), b.mort_ ? 1 : 0]) }; }
  renumerote(f) { this.en = new Map([...this.en].map(([i, n]) => [f(i), n]).filter(([i]) => i >= 0)); this.ordre = this.ordre.map(f).filter((i) => i >= 0); this.prems = this.prems.map(f); for (const x of this.bombes) { x.id = f(x.id); if (x.av >= 0) x.av = f(x.av); } if (this.gagnant >= 0) this.gagnant = f(this.gagnant); }
  recoit(d) {
    if (this.etaitChef === true && !this.chef) return; // on vient de céder la place : notre partie part d'abord chez le nouveau chef (« relais »)
    const N = Number.isFinite, g = this.game; if (![0, 1, 2].includes(d.ph) || !Array.isArray(d.v) || !Array.isArray(d.b) || !Array.isArray(d.p) || (d.ph === 0 && this.ph && g.time < this.garde_)) return; if (N(d.t)) this.t = borne(d.t, -1, 60); if (N(d.n)) this.nt = borne(d.n | 0, 0, 99);
    const la = new Set(); for (const e of d.b.slice(0, BOTS.length)) { if (!Array.isArray(e) || !BOTS[e[0]] || la.has(e[0])) continue; la.add(e[0]); const b = this.bots.find((x) => x.i === e[0]) || this.nouveau(e[0]); b.sim = false; b.mort_ = !!e[2]; b.recu(e[1]); b.p.copy(b.av.head).y -= 0.56; } for (const b of [...this.bots]) if (!la.has(b.i)) this.retire(b);
    this.J = this.liste(); const E = d.v.slice(0, 16).filter((e) => Array.isArray(e) && N(e[0]) && N(e[1])), av = this.ph;
    if (d.ph !== av) { this.sec = -1; if (d.ph === 0) { this.ph = 0; this.remet(); } else if (d.ph === 1) { if (this.essai || this.dansLoge) this.remet(); this.en = new Map(E); const n = this.nt; this.commence(); this.nt = n; for (const [id, k] of E) if (!k) { const q = this.qui(id); if (q && id !== g.net.moi.id) (q.bot ? q.bot.av : q.c?.avatar)?.setLook(CUIT_N); } } }
    const cuits = () => { for (const [id, n] of E) { const a = this.en.get(id); if (a > 0 && !n) { const q = this.qui(id), x = this.bombes.find((y) => y.id === id); if (q) this.boum(q, x); else this.en.set(id, 0); } else if (a === undefined || n > a) this.en.set(id, n); } };
    if (d.ph === 1) {
      cuits(); const B = d.p.slice(0, 2).filter((e) => Array.isArray(e) && e.length === 5 && e.every(N)); for (const x of [...this.bombes]) if (!B.some((e) => e[0] === x.n)) this.ote(x);
      for (const e of B) { let x = this.bombes.find((y) => y.n === e[0]); if (!x) { x = this.nait(e[0], e[1], e[2], Math.max(0, e[4])); if (!x) continue; } this.nb = Math.max(this.nb, e[0]); const k = e[2] - x.t; x.t += Math.abs(k) > 0.5 ? k : k * 0.2; if (e[1] !== x.id) this.donne(x, e[1]); else if (x.etat && !e[3] && g.time - x.jete > 0.45) this.revient(x); }
    } else if (d.ph === 2 && av !== 2) { if (av === 1) cuits(); this.gagnant = N(d.g) ? d.g : -1; this.ph = 2; if (av === 1) this.bilan(); else { for (const [id, n] of E) this.en.set(id, n); this.tableau(); } }
  }
  // celui qui menait la partie la confie au nouveau chef (l'hôte qui revient, par exemple) : elle continue
  herite() { const d = this.legs; this.legs = null; if (!this.chef || this.age > 7) return; for (const b of this.bots) b.file.length = 0; this.recoit(d); for (const b of this.bots) { b.vu = 1; b.sim = false; } this.repris = 0.35; }
  evenement(k, d, j) {
    if (k === 'relais') { this.legs = d; return; } const x = this.bombes.find((y) => y.n === d.n), N = Number.isFinite;
    if (k === 'passe') { if (!this.chef || this.ph !== 1 || !x || x.id !== j.id || x.etat || x.k < 1 || !this.peut(x, d.id)) return; const a = this.qui(j.id), b = this.qui(d.id); if (a && b && a.head.distanceTo(b.head) < 3.2) this.donne(x, d.id); }
    else if (k === 'jet') { if (!x || x.etat || !(x.id === j.id || (x.id >= 100 && j.id < this.game.net.id)) || !Array.isArray(d.p) || !Array.isArray(d.v) || d.p.length !== 3 || d.v.length !== 3 || ![...d.p, ...d.v].every(N)) return; const q = this.qui(x.id); _v.fromArray(d.p); if (!q || _v.distanceTo(q.head) > 3) return; this.jet(x, _v, _w.fromArray(d.v)); }
    else if (k === 'choc' && this.chef) { const b = this.bots.find((y) => y.i === d.i); if (b && N(d.x) && N(d.z)) this.pousse(b, d.x, d.z); }
  }
  dispose() { const g = this.game; for (const b of this.bots) b.dispose(); this.bots.length = 0; for (const s of this.stock) { s.o.dispose(); s.f.dispose(); } if (g.tenus[1] === this.prise) g.tenus[1] = null; if (this.essai) { this.essai = null; g.look(); } g.player.setSpeed(false); g.voile.bord(0, 0); g.audio.duck(1); super.dispose(); }
}
