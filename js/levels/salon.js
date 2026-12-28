// « Le sol est en lave » : la lave monte par vagues, chaque fois plus haut. Trois vies chacun, le dernier debout gagne.
// Trois cartes : le salon géant, la salle de classe et le bateau pirate (voir entities/arenes.js) ; on vote avant chaque partie.
// On joue contre des singes ordinateurs, et avec ses amis quand on est dans un salon.
import * as THREE from 'three';
import { Level } from '../core/level.js';
import { json } from '../core/fichiers.js';
import { G, dyn } from '../core/materials.js';
import { objets } from '../core/cosmetiques.js';
import { newHit } from '../core/world.js';
import { Dessin, Bouton, panneau, police, rond, COUL, TITRE, TEXTE, FORT } from '../core/ui3d.js';
import { Grains } from '../entities/grains.js';
import { Lancables } from '../entities/lancables.js';
import { tourbillon } from '../entities/portes.js';
import { Graphe, duree } from '../entities/graphe.js';
import { Bot, BOTS } from '../entities/bot.js';
import { Lave, LUEUR } from '../entities/lave.js';
import { Radeaux } from '../entities/radeaux.js';
import { peintures } from '../entities/peintures.js';
import { lieu, MODES } from '../entities/arenes.js';
import { Mer } from '../entities/mer.js';
import { ciel } from '../core/sky.js';
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _h = newHit(), al = Math.random, borne = (x, a, b) => Math.min(b, Math.max(a, x)), lisse = (u) => u * u * (3 - 2 * u), mix = (a, b, k) => a + (b - a) * k;
const VIES = 3, TOTAL = 6, ATTENTE = 10, FIN = 10, HAUT = 6.95, MONTE = 1.7, ETALE = 1.6, VIDE = 2.4;
// les vagues : hauteur, temps de calme avant, temps où la lave reste ; après la dernière, elle ne redescend plus
const VAGUES = [[0.45, 13, 7], [1.35, 12, 8], [2.35, 12, 9], [3.45, 13, 9], [4.6, 14, 6]], DER = VAGUES.length - 1;
// y0 : sa hauteur quand elle arrive (au ras du sol, ou au niveau de la mer)
function plan(y0) { let t = 0; return VAGUES.map(([h, calme, tient], v) => { const b = t + calme, m = b + ETALE + (h + 0.13 - y0) / MONTE, e = m + tient, f = v < DER ? e + VIDE : Infinity; t = f; return { v, h, calme, b, m, e, f }; }); }
const NOTES = [0, 2, 4, 5, 7, 9, 11], COULEUR = '#ff8a3a';
// les abat-jour sont allumés : la lumière traverse le tissu
const ABAT_JOUR = { pars: LUEUR.pars, main: `float ha = vW.z > 7.9 ? (vW.y - 2.46)/.95 : (vW.y - 3.19)/1.36; emi += alb*uL0*vec3(1.,.70,.40)*(1.25 - .95*abs(ha - .38)); ${LUEUR.main}` };
const coeur = (c, x, y, r, plein) => { c.beginPath(); c.moveTo(x, y + r * 0.95); c.bezierCurveTo(x - r * 1.55, y - r * 0.1, x - r * 0.85, y - r * 1.15, x, y - r * 0.38); c.bezierCurveTo(x + r * 0.85, y - r * 1.15, x + r * 1.55, y - r * 0.1, x, y + r * 0.95); c.fillStyle = plein ? '#ff4d5e' : 'rgba(255,255,255,.15)'; c.fill(); };
export default class Salon extends Level {
  async load() {
    const K = this.K = lieu(this.id), Z = this.Z = K.lave; this.fichier = K.f; await Promise.all([this.decor({ echelle: 3, ...K.decor, chunks: { '*': LUEUR, abat_jour: ABAT_JOUR } }), objets(), json(`assets/niveaux/${K.f}.json`).then((j) => { this.j = j; })]);
    const g = this.game; this.mark.depart = this.mark.naissance0; if (Z.dos) for (let i = 0; i < 10; i++) this.at('naissance' + i).yaw += Math.PI; this.ambiance({ ...K.ambiance, ...Z.ambiance }); if (Z.ciel) this.root.add(ciel(Z.ciel)); if (K.mer) this.mer = new Mer(this, K.mer, Z.eau); this.bas = Z.bas ?? -0.4; this.y0 = Z.depart ?? 0.13; this.large = Z.large || 1; this.plan = plan(this.y0);
    this.lave = new Lave(this, { foyer: Z.foyer, bas: this.bas, ...Z.mer }); for (const k in this.mats) Object.assign(this.mats[k].uniforms, this.lave.u); this.root.traverse((o) => { if (o.material && o.material === this.mats.fond_lave) o.visible = false; }); if (Z.mare) this.lave.mare(...Z.mare); if (this.mark.toile0) peintures(this, LUEUR, this.lave.u); this.kl = 0; this.lumiere();
    this.graphe = new Graphe(this.j); this.bots = []; this.vies = new Map(); this.ordre = []; this.ph = 0; this.t = ATTENTE; this.T = 0; this.parti = false; this.fin_ = null; this.manche = 0; this.gagnant = -1; this.inv = 0; this.sec = -1; this.etaitChef = null; this.age = 0; this.garde_ = -1; this.repris = 0; this.legs = null; this.force = 0.85; this.alea = 0; this.notes = [-1, -1, -1]; this.tj = 4; this.fumees = []; this.moment();
    this.grains = this.actif(await new Grains(this, 4).prepare()); this.radeaux = await new Radeaux(this).prepare();
    this.lancables = this.actif(new Lancables(this)); for (const k of ['coussin', 'munition']) for (let i = 0; this.mark[k + i]; i++) { const o = this.lancables.ajoute(this.mark[k + i].p); o.loge = k === 'munition'; }
    this.pieds = new THREE.Vector3(); this.lancables.cible({ position: this.pieds, rayon: 0.32, haut: 0.7, touche: (o) => this.recoitCoussin(o) });
    const m = this.at('retour'), p = this.porte = tourbillon(0x3a5bc0, 0xcfe0ff, m.s.x, m.s.y); this.pose(p, 'retour', 0, 0, 0.1); this.inv_ = new THREE.Matrix4().compose(m.p, m.q, new THREE.Vector3(1, 1, 1)).invert(); this.pose(panneau('Retour au lobby', { w: 2, h: 0.5, px: 512 }), 'affiche_retour');
    const b = new Bouton(g, { w: 0.95, h: 0.28, texte: 'Retour au lobby', portee: 3.6, presse: () => g.rentrer(), aide: 'Quitter le jeu' }); b.position.set(...K.loge.bouton); b.rotation.y = Math.PI; this.root.add(b); // dans la loge
    const e = this.at('ecran').s; this.tv = new Dessin({ w: e.x, h: e.y, px: 900, transparent: false, intensity: 0.95 }); this.pose(this.tv, 'ecran', 0, 0, 0.012); this.horloge(); this.tableau();
    if (K.loge.vitre) { const [x, y, z, w, h] = K.loge.vitre, v = dyn({ color: 0xbfe6f2, transparent: true, opacity: 0.16, gloss: 1, rim: 0.3, side: THREE.DoubleSide }), o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), v); o.position.set(x, y, z); o.renderOrder = 3; this.root.add(o); this.jetables.push(v); } /* la vitre de la loge */
  }
  // l'horloge : le secteur rouge montre le temps qu'il reste avant la lave
  horloge() {
    const s = this.mark.cadran?.s.x || 1; this.cadran = new Dessin({ w: 0.98 * s, h: 0.98 * s, px: 256 }); if (this.mark.cadran) this.pose(this.cadran, 'cadran', 0, 0, 0.006); this.aiguille(0); if (!this.mark.balancier) return; const m = dyn({ color: 0xffc44d, gloss: 0.7, rim: 0.4 }), b = this.bal = new THREE.Group(); b.add(new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.5, 0.02).translate(0, -0.75, 0), m), new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.045, 26).rotateX(Math.PI / 2).translate(0, -1.55, 0), m)); this.pose(b, 'balancier', 0, 0, 0.05); this.jetables.push(m);
    this.suit({ position: b.position, probe: (c) => m.uniforms.uProbe.value.set(c.r, c.g, c.b) });
  }
  aiguille(k) { this.cadran.refait((c, w) => { const r = w / 2, a = -Math.PI / 2, b = a + k * 6.283; if (k > 0.002) { c.fillStyle = 'rgba(255,72,30,.8)'; c.beginPath(); c.moveTo(r, r); c.arc(r, r, r * 0.8, a, b); c.fill(); } c.strokeStyle = '#23222b'; c.lineCap = 'round'; c.lineWidth = 11; c.beginPath(); c.moveTo(r, r); c.lineTo(r + Math.cos(b) * r * 0.76, r + Math.sin(b) * r * 0.76); c.stroke(); c.fillStyle = '#23222b'; c.beginPath(); c.arc(r, r, 13, 0, 7); c.fill(); }); }
  start() { this.game.audio.reverb(1.3, 0.14, 0.5); }
  entre() { const g = this.game; this.force = borne((g.save.d.force || 0.85) * (g.vr ? 0.88 : 1), 0.55, 1.15); g.save.d.vuLave = true; g.save.write(); g.audio.playMusic('chambre2'); g.audio.playAmb('chambre', 0.6); g.audio.play('depart'); g.hud.dit('Le sol est en lave', { titre: true, dur: 2.4 }); g.hud.dit(`Grimpe ${this.Z.sur} avant que la lave arrive. Le dernier debout gagne !`, { dur: 4.5 }); this.sec = -1; }

  // --- où en est la lave ? T : le temps de la partie ; c'est pareil sur tous les ordinateurs ---
  moment() {
    const T = this.T, F = this.fin_, B = this.bas, Q = this.large, p = this.plan.find((x) => T < x.f), o = this.mo ??= {}; o.v = p.v; o.h = p.h; o.calme = p.calme; o.reste = p.b - T; o.s = 0; o.y = B; o.front = 0;
    if (F && T >= F.t) { o.s = 4; o.v = DER; o.y = Math.min(HAUT, F.y + (T - F.t) * F.k); o.front = 40 * Q; o.h = Math.min(HAUT, o.y + F.k * 5 + 0.2); o.reste = 0; }
    else if (T >= p.e) { o.s = 3; o.y = p.f < 1e9 ? p.h - (p.h - B) * lisse((T - p.e) / VIDE) : p.h; o.front = 40 * Q; }
    else if (T >= p.m) { o.s = 2; o.y = p.h; o.front = 40 * Q; }
    else if (T >= p.b) { const u = T - p.b; o.s = 1; o.front = 27 * Q * Math.min(1, u / ETALE) ** 0.85; o.y = Math.min(p.h, this.y0 + Math.max(0, u - ETALE) * MONTE); }
    return o;
  }

  // --- qui joue ? ---
  liste() { const L = this.game.net.cibles().map((c) => ({ id: c.id, nom: c.local ? this.game.save.d.nom : c.nom, head: c.head, c })); for (const b of this.bots) L.push({ id: b.id, nom: b.nom, head: b.av.head, bot: b }); return L; }
  nomDe(id) { return this.J?.find((q) => q.id === id)?.nom || 'Quelqu’un'; }
  debout() { return this.J.filter((q) => (this.vies.get(q.id) || 0) > 0); }
  get vivant() { return (this.vies.get(this.game.net.moi.id) || 0) > 0; }
  estPris() { return false; }
  menaces() { return []; }

  // --- la partie (menée par le chef) ---
  peuple() { const veut = borne(TOTAL - this.game.net.cibles().length, 0, BOTS.length); while (this.bots.length > veut) this.retire(this.bots[this.bots.length - 1]); for (let i = 0; this.bots.length < veut && i < BOTS.length; i++) if (!this.bots.some((b) => b.i === i)) this.pose_(this.nouveau(i)); }
  nouveau(i) {
    const b = new Bot(this, i); this.bots.push(b); b.inv = 0; b.prudence = 1; b.zone = this.lancables.cible({ position: b.p, rayon: 0.34, haut: 0.7, touche: (o) => { this.game.audio.play('etourdi', { pos: b.av.head }); if (this.chef) this.pousse(b, o.v.x, o.v.z); else this.game.net.evt('choc', { i, x: r2(o.v.x), z: r2(o.v.z) }); return true; } });
    b.gestes = (k, s, a, q, c) => { if (!(b.joie > 0)) return; a.copy(b.av.head).addScaledVector(c, s * 0.3); a.y += 0.3 + Math.sin(this.game.time * 13 + k * 2) * 0.12; q.setFromEuler(new THREE.Euler(1.2, 0, 0)); }; return b;
  }
  retire(b) { this.bots.splice(this.bots.indexOf(b), 1); this.lancables.cibles.splice(this.lancables.cibles.indexOf(b.zone), 1); b.dispose(); }
  pose_(b, nom = 'naissance') { const m = this.at(nom + (9 - b.i)); b.mort_ = nom === 'loge'; b.naît(m.p, m.yaw); }
  // les amis qui ont voté avec nous et qui chargent encore la carte : on les attend un peu
  get manque() { const n = this.game.net, L = this.opt?.joueurs; return this.age < 25 && Array.isArray(L) && L.some((id) => { const j = id !== n.moi.id && n.J.get(id); return j && (!j.niveau || j.niveau === MODES.lave.vote); }); }
  lance() { this.peuple(); this.J = this.liste(); this.manche++; this.vies = new Map(this.J.map((q) => [q.id, VIES])); this.commence(); }
  juge() {
    const V = this.debout(), F = this.fin_, y = Math.max(0, this.lave.y); if (V.length <= 1) return this.finit(V[0]?.id ?? this.ordre[this.ordre.length - 1] ?? -1);
    if (!F && !V.some((q) => !q.bot)) this.fin_ = { t: this.T, y, k: (HAUT - y) / 15 }; /* plus aucun joueur : on n'attend pas les ordinateurs */ else if (!F && this.T >= this.plan[DER].e) this.fin_ = { t: this.T, y: this.plan[DER].h, k: (HAUT - this.plan[DER].h) / 36 };
  }
  finit(id) { this.ph = 2; this.t = FIN; this.gagnant = id; this.bilan(); }

  // --- ce que tout le monde voit et entend ---
  commence(suite = false) { const g = this.game; this.ph = 1; if (!suite) this.T = 0; this.fin_ = null; this.ordre = []; this.gagnant = -1; this.inv = 0; this.cle = -1; this.sec = -1; this.horsJeu = !this.vies.has(g.net.moi.id); g.audio.playMusic('poursuite'); g.audio.duck(0.5); g.audio.play('ding', { vol: 0.8 }); if (this.horsJeu) this.versLoge(); this.tableau(); }
  remet() { this.vies.clear(); this.ordre = []; this.fin_ = null; this.T = 0; this.gagnant = -1; this.sec = -1; this.cle = -1; const l = this.dansLoge || this.horsJeu; this.horsJeu = false; if (l) this.placeA('naissance'); this.tableau(); }
  // la lave change d'humeur : calme, elle arrive, elle reste, elle repart, elle ne repartira plus
  change(o) {
    const g = this.game, ok = this.vivant; if (o.s === 0) { for (const q of this.grains.L) q.on = true; for (const b of this.bots) b.prudence = (0.7 + al() * 1.2) * (0.35 + 0.75 * this.force); g.audio.duck(0.5); if (ok) g.hud.dit(o.v ? 'Ça redescend ! La prochaine montera jusqu’au trait orange.' : 'Vite, grimpe ! La lave montera jusqu’au trait orange.', { dur: 3.4, couleur: COULEUR }); }
    else if (o.s === 1) { g.audio.duck(1); g.audio.play('lointain', { vol: 1 }); g.audio.play('alarme', { vol: 0.7 }); g.hud.vide(); g.hud.dit('Le sol est en lave !', { titre: true, dur: 1.7, couleur: COULEUR }); for (const i of [0, 1]) g.haptique(i, 0.7, 350); }
    else if (o.s === 3 && o.v < DER) { g.audio.play('vidange', { vol: 0.7 }); if (ok) { const n = g.save.gain(6); g.butin += n; g.audio.play('valide', { vol: 0.7 }); g.hud.dit(`Vague ${o.v + 1} passée ! +${n} grains de sable`, { dur: 2, couleur: COUL.or }); } }
    else if (o.s === 4) { g.audio.duck(1); g.audio.play('lointain', { vol: 1 }); if (ok) g.hud.dit('La lave ne redescend plus. Monte tout en haut !', { dur: 3.4, couleur: COUL.rouge }); }
  }
  brule(q, n) { // quelqu'un a touché la lave ; n : les vies qui lui restent
    const g = this.game, moi = q.id === g.net.moi.id, h = q.head, av = moi ? g.me : q.bot ? q.bot.av : q.c?.avatar; this.vies.set(q.id, n); g.audio.play('meche', { pos: moi ? null : h, vol: moi ? 0.8 : 0.9 }); g.audio.play('rebond', { pos: moi ? null : h, vol: 0.8, rate: 1.25 }); if (av) av.material.uniforms.uFlash.value = 0.8;
    _v.copy(h).y -= 0.5; g.fx.gerbe(_v, 14, { sorte: 0, vit: 1.1, haut: 2, taille: 0.12, couleur: [0x2a2226, 0x55443e, 0xff7a20], gravite: -0.6, vie: 1.1 }); g.fx.gerbe(_v, 12, { sorte: 4, vit: 2.4, haut: 3.4, taille: 0.04, gravite: 7, couleur: 0xffa030 }); this.fumees.push({ q, t: 1.6 }); for (const b of this.bots) if (b.mort_ && b.id !== q.id) b.joie = 1.8;
    if (moi) { g.voile.bord(0xff5a10, 0.7); this.bord = 0.7; for (const i of [0, 1]) g.haptique(i, 1, 260); if (n > 0) { g.hud.vide(); g.hud.dit(n > 1 ? `Aïe ! Il te reste ${n} vies.` : 'Aïe ! Il ne te reste qu’une vie !', { dur: 1.8, couleur: COUL.rouge }); } }
    if (n <= 0 && !this.ordre.includes(q.id)) { this.ordre.push(q.id); const R = this.debout().length + 1, N = this.vies.size; g.audio.play('etourdi', { pos: moi ? null : h }); if (moi) { g.audio.play('perdu', { vol: 0.6 }); g.hud.vide(); g.hud.dit(`Grillé ! Tu finis ${R}e sur ${N}. Lance des coussins sur les autres !`, { dur: 4, couleur: COUL.rouge }); if (this.mo.v < 2 && this.mo.s < 4) g.save.d.force = borne((g.save.d.force || 0.85) - 0.05, 0.6, 1.15); this.versLoge(); } else if (this.vivant) g.hud.dit(`${q.nom} est grillé ! Encore ${R - 1} debout.`, { dur: 1.6 }); }
    this.sec = -1; this.tableau();
  }
  bilan() {
    const g = this.game, d = g.save.d, id = this.gagnant, moi = g.net.moi.id, q = this.J.find((x) => x.id === id); this.yf = this.lave.y; this.sec = -1; g.audio.duck(1); g.audio.playMusic('chambre2'); g.hud.vide(); for (const b of this.bots) b.joie = 5;
    if (id === moi) { d.gagne.salon = (d.gagne.salon || 0) + 1; d.force = borne((d.force || 0.85) + 0.05, 0.6, 1.15); const n = g.save.gain(60); g.save.point(60); g.butin += n; g.hud.dit(`Tu es le dernier debout : tu as gagné !\n+${n} grains de sable${g.save.mention}`, { dur: 4, couleur: COUL.or }); g.fx.confettis(_v.copy(g.player.head).addScaledVector(g.net.moi.regard, 1.2)); g.audio.play('gagne'); }
    else { if (q) g.fx.confettis(_v.copy(q.head)); g.audio.play('cadeau', { vol: 0.7 }); g.hud.dit(q ? `${q.nom} gagne la partie !` : 'Tout le monde est grillé !', { dur: 4, couleur: COUL.or }); } this.force = borne(d.force * (g.vr ? 0.88 : 1), 0.55, 1.15); this.tableau();
  }
  // ceux qui ont perdu regardent d'en haut
  versLoge() { this.dansLoge = true; this.placeA('loge', 0xff5a10); }
  async placeA(nom, couleur = 0x0b0a1e) { const g = this.game, n = this.va_ = (this.va_ || 0) + 1; this.transit = true; if (nom !== 'loge') this.dansLoge = false; await g.voile.vers(1, 0.28, couleur); if (this.mort) return; if (n === this.va_) { g.debut(nom + g.net.moi.id % 10); this.transit = false; } g.voile.vers(0, 0.5); }

  // --- la télé, les messages et l'horloge ---
  tableau() {
    const J = this.J || this.liste(), jeu = this.ph === 1, o = this.mo; this.tv.refait((c, W, H) => {
      const f = c.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#1d1540'); f.addColorStop(0.62, '#3a1230'); f.addColorStop(1, '#a8300c'); c.fillStyle = f; c.fillRect(0, 0, W, H); c.fillStyle = '#ff7a1e'; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 15) c.lineTo(x, H - 26 - Math.sin(x * 0.021) * 9 - Math.sin(x * 0.047) * 5); c.lineTo(W, H); c.fill();
      c.fillStyle = COUL.or; c.font = police(TITRE, 62); c.fillText(this.ph === 2 ? this.gagnant >= 0 ? `${this.nomDe(this.gagnant)} gagne !` : 'Tout le monde est grillé !' : 'Le sol est en lave', W / 2, 56, W * 0.92); c.fillStyle = COUL.creme; c.font = police(TEXTE, 33); const s = Math.max(0, Math.ceil(this.t)), r = Math.max(0, Math.ceil(o.reste)); c.fillText(this.ph === 0 ? `La partie commence dans ${s}` : this.ph === 2 ? `Prochain vote dans ${s}` : o.s === 4 ? 'Elle ne redescend plus !' : o.s === 0 ? `Vague ${o.v + 1} sur ${VAGUES.length} : la lave arrive dans ${r}` : `Vague ${o.v + 1} sur ${VAGUES.length}`, W / 2, 112);
      J.slice(0, 8).forEach((q, i) => { const x = 28 + (i % 2) * (W / 2 - 12), y = 160 + (i / 2 | 0) * 74, w = W / 2 - 44, n = this.vies.get(q.id), mort = this.ph > 0 && !(n > 0), g = this.ph === 2 && q.id === this.gagnant; c.fillStyle = g ? 'rgba(255,196,77,.4)' : mort ? 'rgba(0,0,0,.34)' : 'rgba(255,255,255,.1)'; rond(c, x, y, w, 62, 18); c.fill(); c.textAlign = 'left'; c.font = police(FORT, 34); c.fillStyle = mort && !g ? 'rgba(255,244,220,.45)' : q.bot ? COUL.creme : COUL.or; c.fillText(q.nom, x + 20, y + 33, w - 178); if (jeu || this.ph === 2) { if (mort && !g) { c.textAlign = 'right'; c.font = police(TEXTE, 28); c.fillText(n === undefined ? 'spectateur' : 'grillé', x + w - 20, y + 33); } else for (let k = 0; k < VIES; k++) coeur(c, x + w - 126 + k * 48, y + 31, 17, k < n); } c.textAlign = 'center'; });
    });
  }
  affiche(s) {
    const g = this.game, o = this.mo, n = this.vies.get(g.net.moi.id) || 0, D = this.ph === 1 ? this.debout().length : 0, c = '♥'.repeat(n);
    if (this.ph === 0) g.hud.but(`La partie commence dans ${s} s`); else if (this.ph === 2) g.hud.but(`Prochain vote dans ${s} s`); else if (!n) g.hud.but(`${this.horsJeu ? 'Partie en cours' : 'Grillé'} : lance des coussins ! Encore ${D} debout`); else g.hud.but(o.s === 0 ? `${c}  Grimpe ! La lave arrive dans ${s} s` : o.s === 4 ? `${c}  Monte tout en haut ! Encore ${D} debout` : `${c}  Ne touche pas la lave ! Encore ${D} debout`);
    if (this.ph === 0 && s <= 3 && s > 0) g.audio.play('tic', { vol: 0.8 }); if (this.ph === 1 && o.s === 0) { if (s === 5) g.audio.play('alarme', { vol: 0.5 }); if (s <= 5 && s > 0) g.audio.play('tic', { vol: 0.9, rate: 1 + (5 - s) * 0.08 }); } this.aiguille(this.ph === 1 ? o.s === 0 ? borne(o.reste / o.calme, 0, 1) : 0 : borne(this.t / (this.ph ? FIN : ATTENTE), 0, 1)); this.tableau();
  }

  // --- à chaque image ---
  update(dt) {
    super.update(dt); const g = this.game, P = g.player, chef = this.chef, L = this.lave; this.age += dt;
    if (chef !== this.etaitChef) { if (chef) for (const b of this.bots) { b.reprend(); if (b.mort_) this.pose_(b, 'loge'); } else for (const b of this.bots) { b.sim = false; b.file.length = 0; } if (this.etaitChef === null && chef) this.peuple(); if (this.etaitChef === true && !chef) { this.garde_ = g.time + 1.5; g.net.evt('relais', this.etatReseau()); } this.etaitChef = chef; }
    if (this.legs) this.herite(); if (this.repris > 0 && (this.repris -= dt) <= 0 && chef) for (const b of this.bots) { b.reprend(); if (b.mort_) this.pose_(b, 'loge'); }
    this.J = this.liste(); if (chef && this.ph === 1 && !g.net.renoue) for (const id of [...this.vies.keys()]) if (id < 100 && !this.J.some((q) => q.id === id)) this.vies.delete(id); /* parti : il perd sa place */ this.t -= dt; if (this.ph === 1) this.T += dt; const o = this.moment(), k = o.v * 10 + o.s; if (this.ph === 1 && k !== this.cle) { this.cle = k; this.change(o); this.sec = -1; }
    if (this.ph === 1) L.regle(o.y, o.front, 1, o.s === 0 ? o.h : -9, o.s === 0 ? borne((o.calme - o.reste) / 1.5, 0, 1) * (o.reste < 5 ? 0.7 + 0.3 * Math.sin(g.time * 10) : 0.85) : 0); else if (this.ph === 2) L.regle(this.yf - (this.yf - this.bas) * lisse(borne((FIN - this.t) / VIDE, 0, 1)), 40 * this.large, 1); else L.regle(this.bas, 0, 0);
    if (chef && !g.net.renoue) { if (this.ph === 0) { if (this.t < 3 && this.manque) this.t = 3; if (this.t <= 0) this.lance(); } else if (this.ph === 1) this.juge(); }
    if (this.ph === 2 && this.t <= 0 && !this.parti && !g.occupe && g.etat === 'jeu') { this.parti = true; g.va(MODES.lave.vote, { suite: true, couleur: 0xff7a1e }); return; } // la partie est finie : on revote
    for (const b of this.bots) { b.joie = Math.max(0, (b.joie || 0) - dt); b.update(dt); if (chef && this.ph === 1 && !b.mort_) { b.inv = Math.max(0, b.inv - dt); if (b.inv <= 0 && L.dans(b.p.x, b.p.y + 0.05, b.p.z)) this.grille(b); } }
    this.radeaux.avance(dt, L, this.J); this.pieds.copy(P.head).y -= P.corps.yeux; if (g.etat === 'jeu' && !g.occupe) { this.aie(dt); this.garde(); if (this.mark.clavier) this.piano(); _v.copy(P.head).applyMatrix4(this.inv_); if (Math.abs(_v.x) < 0.8 && Math.abs(_v.y) < 1.4 && _v.z < 0.34 && _v.z > -1) g.rentrer(); } this.coussins(dt); if (chef) this.bombarde(dt);
    const s = Math.ceil(this.ph === 1 ? o.s === 0 ? o.reste : 0 : this.t); if (s !== this.sec) { this.sec = s; this.affiche(s); } this.vie(dt);
  }
  // le joueur touche la lave : il rebondit et perd une vie
  aie(dt) {
    const g = this.game, P = g.player, L = this.lave; this.inv = Math.max(0, this.inv - dt); this.chaud(dt); if (L.dans(P.head.x, P.head.y, P.head.z)) G.uPlonge.value.set(1, 0.24, 0.02, 1.8); if (P.vole || this.transit || this.ph === 0 || !L.dans(this.pieds.x, this.pieds.y + 0.05, this.pieds.z)) return;
    P.v.y = Math.max(P.v.y, 7.4); if (!P.flat) P.bounceSkip = P.time + 0.3; else g.flat.climb = 0; if (this.ph !== 1 || !this.vivant || this.inv > 0) return; this.inv = 1.3; P.v.x *= 0.5; P.v.z *= 0.5; const n = this.vies.get(g.net.moi.id) - 1; g.net.evt('brule', { n }); this.brule(this.J[0], n);
  }
  // accroché plus haut que la dernière lave (un câble, le bout d'un mât) : il y fait trop chaud pour y rester
  chaud(dt) {
    const g = this.game, o = this.mo; if (!(this.ph === 1 && o?.s === 4 && o.y >= HAUT - 0.01 && this.vivant && !g.player.vole && !this.transit && this.pieds.y > HAUT)) { this.tc = 0; return; }
    if ((this.tc += dt) < 3.5) return; this.tc = 1; const n = this.vies.get(g.net.moi.id) - 1; g.net.evt('brule', { n }); this.brule(this.J[0], n); if (n > 0) g.hud.dit('Il fait trop chaud là-haut !', { dur: 1.6, couleur: COUL.rouge });
  }
  // on n'entre dans la loge que quand on a perdu, et on y reste
  garde() {
    const g = this.game, P = g.player, h = P.head, l = this.K.loge, ici = h.z > l.z && h.y > l.y && Math.abs(h.x) < l.x; if (this.transit || P.vole) return; if (this.dansLoge && this.ph > 0) { if (!ici) this.placeA('loge'); } else if (ici && this.ph === 1) { P.v.set(P.v.x * 0.5, 1, -5); }
  }
  recoitCoussin(o) { const g = this.game, P = g.player; if (o.moi || !this.vivant || this.ph !== 1 || g.occupe) return false; P.v.addScaledVector(_w.copy(o.v).setY(0).clampLength(0, 5), 0.9); P.v.y += 2.4; if (!P.flat) P.bounceSkip = P.time + 0.35; g.flat.climb = 0; for (const i of [0, 1]) g.haptique(i, 0.8, 120); g.audio.play('etourdi', { vol: 0.8 }); g.hud.dit('Un coussin !', { dur: 0.9 }); return true; }
  // un coussin qui tombe dans la lave brûle, puis revient à sa place ; ceux de la loge reviennent toujours
  coussins(dt) {
    const g = this.game, L = this.lave; for (const o of this.lancables.items) {
      if (o.brule) { if (o.etat !== 'ailleurs' || o.visible) o.brule = 0; else if (g.time > o.brule && !L.dans(o.origine.x, o.origine.y - 0.15, o.origine.z)) { o.brule = 0; this.rend(o); } continue; }
      if (o.etat !== 'pose' && o.etat !== 'vol') continue; if (L.dans(o.position.x, o.position.y - 0.05, o.position.z)) { o.etat = 'ailleurs'; o.par = null; o.visible = false; o.brule = g.time + 3; this.lancables.ombre(o, null); g.audio.play('meche', { pos: o.position, vol: 0.5, rate: 1.2 }); g.fx.gerbe(o.position, 9, { sorte: 0, vit: 0.7, haut: 1.6, taille: 0.1, couleur: [0xff7a20, 0x332828], gravite: -0.5, vie: 0.9 }); }
      else if (o.loge && o.position.distanceToSquared(o.origine) > 9 && (o.tp = (o.tp || 0) + dt) > 7) this.rend(o); else if (!o.loge || o.position.distanceToSquared(o.origine) < 9) o.tp = 0;
    }
  }
  rend(o) { o.tp = 0; o.visible = true; o.position.copy(o.origine).y += 0.3; o.v.set(0, 0, 0); o.t = 0; o.etat = 'vol'; o.moi = false; }
  // le piano : chaque touche joue sa note, avec les mains comme avec les pieds
  piano() { const P = this.game.player, m = this.clav ??= this.at('clavier').p; [P.hands[0].last, P.hands[1].last, this.pieds].forEach((p, i) => { const y = p.y - m.y, n = Math.abs(p.z - m.z) < 0.42 && y > -0.12 && y < (i < 2 ? 0.1 : 0.06) ? Math.floor((m.x + 1.75 - p.x) / 0.25) : -1; if (n === this.notes[i]) return; this.notes[i] = n; if (n >= 0 && n < 14) { this.note(n); this.game.net.evt('note', { k: n }); } }); }
  note(k) { const m = this.at('clavier').p; this.game.audio.play('cloche', { pos: _v.set(m.x + 1.625 - k * 0.25, m.y + 0.1, m.z), ref: 4, vol: 0.8, rate: 0.5 * 2 ** ((NOTES[k % 7] + 12 * (k / 7 | 0)) / 12), vary: 0 }); }

  // --- les singes ordinateurs ---
  // vrai quand la décision est prise ici ; sinon, il se promène
  decide(b) {
    const g = this.graphe, L = this.lave, o = this.mo; g.bas = -99; if (b.mort_) { b.dir.set(0, 0, -1); b.pause(0.5 + al()); return true; } if (this.ph !== 1) return false;
    if (L.on) g.bas = L.y + 0.05; const h = (o.s === 3 ? L.y : o.h) + 0.15, D = g.temps([[b.n, 0]], false, 0, 40), v = b.vit * this.force; let c = -1, cs = 1e9;
    for (let i = 0; i < g.n; i++) { const y = g.P[i].y; if (D[i] > 1e8 || y < h || !g.L[i].length) continue; let s = D[i] + al() * 1.6 + Math.max(0, y - h - 1.5) * 0.45; for (const q of this.J) if (q.bot !== b) { const d = q.bot?.cible >= 0 ? g.P[q.bot.cible].distanceToSquared(g.P[i]) : _v.copy(q.head).setY(q.head.y - 0.56).distanceToSquared(g.P[i]); if (d < 0.8) s += 3.5; } if (o.s === 4) s -= (y - h) * 1.2; if (s < cs) { cs = s; c = i; } }
    b.cible = c; if (o.s === 0 && c >= 0 && o.reste + 0.9 > D[c] / v * b.prudence) { b.cible = -1; return false; } // encore le temps de flâner
    if (c < 0) { let y = g.P[b.n].y; for (let i = 0; i < g.n; i++) if (D[i] < 9 && g.P[i].y > y + 0.2) { y = g.P[i].y; c = i; } } /* rien d'assez haut : au plus haut possible */ if (c < 0 || c === b.n) { b.pause(0.3 + al() * 0.8); return true; } b.suitLien(g.lien(b.n, g.etape(c))); return true;
  }
  but() { const G = this.grains.L.filter((q) => q.on && q.p.y < 1), q = G[al() * G.length | 0]; return q && al() < 0.6 ? this.graphe.proche(q.p) : undefined; }
  grille(b) { const n = (this.vies.get(b.id) || 1) - 1; b.inv = 1.3; this.brule({ id: b.id, nom: b.nom, head: b.av.head, bot: b }, n); b.suite_.length = 0; if (n <= 0) this.pose_(b, 'loge'); else this.rattrape(b); }
  // il rebondit sur la lave vers un meuble tout proche
  rattrape(b) { const g = this.graphe, y = this.lave.y + 0.25; let c = -1, cs = 1e9; for (let i = 0; i < g.n; i++) { const p = g.P[i], d = Math.hypot(p.x - b.p.x, p.z - b.p.z), dy = p.y - b.p.y; if (p.y < y || !g.L[i].length || d > 5.5 || dy > 3) continue; const s = d + Math.max(0, dy) * 0.8 + al() * 1.6; if (s < cs) { cs = s; c = i; } } if (c >= 0) b.saute(g.P[c], c, Math.max(0.8, duree(b.p, g.P[c]) * 1.3)); else b.saute(_d.copy(b.p).setY(this.lave.y), -1, 1.1); }
  // un coussin en pleine tête : il est poussé de son perchoir
  pousse(b, x, z) { if (b.mort_) { b.joie = 1; return; } const l = Math.hypot(x, z) || 1, W = this.game.world; _w.set(x / l, 0, z / l); _v.copy(b.p).y += 0.4; const d = Math.min(1.7, W.ray(_v, _w, 2, _h) - 0.35); b.etourdi = 0.9; b.suite_.length = 0; if (d < 0.3) return; b.saute(_d.copy(b.p).addScaledVector(_w, d), -1, 0.5); }
  // depuis la loge, les singes grillés lancent des coussins
  bombarde(dt) {
    if (this.ph !== 1 || (this.tj -= dt) > 0) return; this.tj = 3.5 + al() * 5; const B = this.bots.filter((b) => b.mort_), I = this.lancables.items.filter((o) => o.loge && o.etat === 'pose' && o.position.y > this.K.loge.perche), V = this.debout().filter((q) => q.head.y < 8); if (!B.length || !I.length || !V.length) return; const b = B[al() * B.length | 0], o = I[al() * I.length | 0], q = V[al() * V.length | 0];
    _v.copy(b.av.head).add(_w.set(0, 0.3, -0.42)); if (!this.game.world.lineClear(_v, q.head)) return; o.position.copy(_v); _d.copy(q.head).sub(_v); const T = Math.max(0.5, _d.length() / 11); _d.divideScalar(T); _d.y += 4.9 * T; _d.x += (al() - 0.5) * 1.3; _d.z += (al() - 0.5) * 1.3; o.lache(_d); o.moi = false; b.joie = 0.6;
  }

  // --- lumière, étincelles, bulles, tic-tac ---
  lumiere(dt = 0) {
    const [a, b] = this.Z.amb, t = this.game.time, on = this.lave?.on ? borne(this.lave.front / 14, 0, 1) : 0; this.kl += (on - this.kl) * Math.min(1, dt * 2.4); const k = this.kl, f = 0.93 + 0.05 * Math.sin(t * 7.1) + 0.04 * Math.sin(t * 12.7 + 1), S = (n, u, q = 1) => u.value.set(mix(a[n][0], b[n][0], k) * q, mix(a[n][1], b[n][1], k) * q, mix(a[n][2], b[n][2], k) * q), M = (n, u) => u.value.lerpColors(a[n], b[n], k);
    S('l', G.uL0); S('n', G.uL1); S('v', G.uL2, f); M('fa', G.uFogA); M('fb', G.uFogB); M('ci', G.uSky); M('so', G.uGround); M('sl', G.uSun); G.uFogD.value = mix(a.d, b.d, k);
  }
  vie(dt) {
    const g = this.game, P = g.player, L = this.lave, F = g.fx, t = g.time; this.lumiere(dt); this.mer?.update(dt); const w = Math.sin(t * Math.PI); if (this.bal) this.bal.rotation.z = w * 0.13; if (w > 0 !== this.tac) { this.tac = w > 0; if (this.bal && P.head.distanceToSquared(this.bal.position) < 40) g.audio.play('tic', { pos: this.bal.position, vol: 0.35, rate: this.tac ? 0.8 : 0.72 }); }
    if (this.bord > 0) { this.bord = Math.max(0, this.bord - dt * 1.1); g.voile.bord(0xff5a10, this.bord); } for (const q of this.fumees) { q.t -= dt; if (al() < dt * 22) F.spawn(_v.copy(q.q.head).add(_w.set((al() - 0.5) * 0.3, -0.35 + al() * 0.4, (al() - 0.5) * 0.3)), _w.set(0, 0.9, 0), { sorte: 0, vie: 0.9, taille: 0.09, couleur: al() < 0.3 ? 0xff7a20 : 0x3a3234 }); } if (this.fumees.length && this.fumees[0].t <= 0) this.fumees.shift();
    const M = this.Z.monde || [-11.8, 11.8, -9.3, 9.3], B = this.Z.braises, pt = () => { const x = borne(P.head.x + (al() - 0.5) * 16, M[0], M[1]), z = borne(P.head.z + (al() - 0.5) * 14, M[2], M[3]); return L.sous(x, z) ? _v.set(x, L.y + 0.03, z) : null; }; if (L.on) { if (al() < dt * 15 && pt()) F.spawn(_v, _w.set((al() - 0.5) * 0.5, 1.1 + al() * 1.8, (al() - 0.5) * 0.5), { sorte: 4, vie: 1.2 + al(), taille: 0.028, couleur: 0xffb040, gravite: 0.5 }); if (al() < dt * 2.2 && pt()) { F.gerbe(_v, 5, { sorte: 0, vit: 0.4, haut: 1, taille: 0.1, couleur: [0xff8a28, 0xffb648], gravite: 4, vie: 0.6 }); g.audio.play('bulle_lave', { pos: _v, vol: 0.55 }); } }
    else if (B && al() < dt * 3) F.spawn(_v.set(B[0] + (al() - 0.5) * B[3], B[1], B[2] + (al() - 0.5) * B[4]), _w.set(0, 0.7 + al(), 0.1), { sorte: 4, vie: 1, taille: 0.022, couleur: 0xffa030, gravite: 0.4 });
  }
  tombe() { this.mer?.plouf(this.game.player.head); this.dansLoge ? this.placeA('loge') : this.placeA('naissance'); return true; }

  // --- à plusieurs ---
  etatReseau() { const F = this.fin_; return { ph: this.ph, t: r2(this.t), T: r2(this.T), f: F ? [r2(F.t), r2(F.y), Math.round(F.k * 1e4) / 1e4] : 0, v: [...this.vies].slice(0, 16), g: this.gagnant, b: this.bots.map((b) => [b.i, b.etatNet(), b.mort_ ? 1 : 0]) }; }
  renumerote(f) { const V = [...this.vies].map(([i, n]) => [f(i), n]).filter(([i]) => i >= 0); this.vies = new Map(V); this.ordre = this.ordre.map(f).filter((i) => i >= 0); if (this.gagnant >= 0) this.gagnant = f(this.gagnant); }
  recoit(d) {
    if (this.etaitChef === true && !this.chef) return; // on vient de céder la place : notre partie part d'abord chez le nouveau chef (« relais »)
    const N = Number.isFinite; if (![0, 1, 2].includes(d.ph) || !Array.isArray(d.v) || !Array.isArray(d.b) || (d.ph === 0 && this.ph && this.game.time < this.garde_)) return; if (N(d.t)) this.t = borne(d.t, -1, 60);
    const la = new Set(); for (const e of d.b.slice(0, BOTS.length)) { if (!Array.isArray(e) || !BOTS[e[0]] || la.has(e[0])) continue; la.add(e[0]); const b = this.bots.find((x) => x.i === e[0]) || this.nouveau(e[0]); b.sim = false; b.mort_ = !!e[2]; b.recu(e[1]); b.p.copy(b.av.head).y -= 0.56; } for (const b of [...this.bots]) if (!la.has(b.i)) this.retire(b);
    this.J = this.liste(); const V = d.v.slice(0, 16).filter((e) => Array.isArray(e) && N(e[0]) && N(e[1])), F = Array.isArray(d.f) && d.f.length === 3 && d.f.every(N) ? { t: d.f[0], y: d.f[1], k: borne(d.f[2], 0, 2) } : null, av = this.ph;
    if (d.ph !== av) { this.sec = -1; if (d.ph === 0) { this.ph = 0; this.remet(); } else if (d.ph === 1) { this.T = N(d.T) ? borne(d.T, 0, 900) : 0; this.vies = new Map(V); this.commence(true); } }
    if (d.ph === 1) { if (N(d.T)) { const e = borne(d.T, 0, 900) - this.T; this.T += Math.abs(e) > 0.4 ? e : e * 0.15; } this.fin_ = F; const moi = this.game.net.moi.id; for (const [id, n] of V) { const a = this.vies.get(id); if (a === undefined) this.vies.set(id, n); else if (n < a && id !== moi) { const q = this.J.find((x) => x.id === id); if (q) this.brule(q, n); else this.vies.set(id, n); } } }
    else if (d.ph === 2 && av !== 2) { this.gagnant = N(d.g) ? d.g : -1; this.ph = 2; for (const [id, n] of V) this.vies.set(id, n); if (av === 1) this.bilan(); else { this.yf = this.bas; this.tableau(); } }
  }
  // celui qui menait la partie la confie au nouveau chef (l'hôte qui revient, par exemple) : elle continue
  herite() { const d = this.legs; this.legs = null; if (!this.chef || this.age > 7) return; for (const b of this.bots) b.file.length = 0; this.recoit(d); for (const b of this.bots) { b.vu = 1; b.sim = false; b.inv = 1.5; } this.repris = 0.35; }
  evenement(k, d, j) {
    if (k === 'relais') { this.legs = d; return; }
    if (k === 'brule') { const q = this.J?.find((x) => x.id === j.id), n = Math.max(0, d.n | 0); if (q && this.ph === 1 && n < (this.vies.get(j.id) ?? 0)) this.brule(q, n); } else if (k === 'note') this.note(borne(d.k | 0, 0, 13));
    else if (k === 'choc' && this.chef) { const b = this.bots.find((x) => x.i === d.i); if (b && Number.isFinite(d.x) && Number.isFinite(d.z)) this.pousse(b, d.x, d.z); }
  }
  dispose() { const g = this.game; for (const b of this.bots) b.dispose(); this.bots.length = 0; g.voile.bord(0, 0); g.audio.duck(1); super.dispose(); }
}
const r2 = (x) => Math.round(x * 100) / 100;
