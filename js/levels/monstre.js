// « Be The Monster » : un joueur est la bête, les autres doivent tenir jusqu'à l'arrivée des secours.
// Une seule règle du jeu pour les quatre cartes (voir entities/cartes.js). On arrive ici depuis le monte-charge (levels/vote.js).
import * as THREE from 'three';
import { Level } from '../core/level.js';
import { json } from '../core/fichiers.js';
import { ciel } from '../core/sky.js';
import { G, glow } from '../core/materials.js';
import { objets } from '../core/cosmetiques.js';
import { newHit } from '../core/world.js';
import { COUL } from '../core/ui3d.js';
import { CARTES } from '../entities/cartes.js';
import { Sang, Giclures, LAMPES, DECOR } from '../entities/sang.js';
import { Morceaux } from '../entities/morceaux.js';
import { Bete, chargeBete, ECHELLE } from '../entities/bete.js';
import { Carnage } from '../entities/carnage.js';
import { Graphe } from '../entities/graphe.js';
import { Bot, BOTS } from '../entities/bot.js';
import { BotMonstre, ID_BETE } from '../entities/botmonstre.js';
import { Lancables } from '../entities/lancables.js';
import { ecrits, policesHorreur } from '../entities/ecrits.js';
import { Feu, pleineLune } from '../entities/nuit.js';
import { Grille3, Levier, projectile } from '../entities/machines.js';
import { Peur } from '../entities/ia.js';
import { Fins } from '../entities/fins.js';
import { Buches, RAYON } from '../entities/buche.js';
import { Manege } from '../entities/manege.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _c = V(), _d = V(), _k = new THREE.Color(), _h = newHit(), BAS = V(0, -1, 0), al = Math.random, borne = (x, a, b) => Math.min(b, Math.max(a, x));
const INTRO = 13, CHASSE = 165, FIN = 10, TOTAL = 6, LEVIER = 15, FLAIR = 12;
// la lampe frontale des survivants, ajoutée au décor
const LAMPE = { pars: 'uniform vec4 uFp; uniform vec3 uFd, uFc;', main: 'if(uFp.w > .01){ vec3 fv = vW - uFp.xyz; float fd = length(fv); fv /= max(fd, .001); float fk = smoothstep(.76, .97, dot(fv, uFd))*uFp.w/(1. + fd*fd*.05); li += uFc*fk*(.3 + .7*max(dot(normalize(vN), -fv), 0.)); }' };
// les ampoules des enseignes de la fête, qui courent les unes derrière les autres
const CHASSE_ = { pars: '', main: 'emi *= .22 + .78*step(.5, fract(floor(vW.x*3.1 + vW.y*2.3 + vW.z*2.7)*.37 + uTime*.9));' };
const REGLES = { bete: 'Attrape les survivants et déchiquette-les tous !', singe: 'Cache-toi, cours, tire les leviers : tiens jusqu’à l’arrivée des secours !' };
export default class Monstre extends Level {
  get horreur() { return true; }
  get marge() { return 3.6; } // les survivants gardent leurs distances (en secondes de course)
  async load() {
    const g = this.game, C = this.C = CARTES[this.id], O = this.opt ??= {}, moi = g.net.moi.id; this.coton = !(g.save.d.sang && g.save.d.avertiMonstre); this.graine = Number.isInteger(O.graine) ? O.graine : al() * 1e6 | 0; this.attendus = Array.isArray(O.joueurs) && O.joueurs.length ? O.joueurs : [moi]; this.bete = Number.isInteger(O.bete) ? O.bete : g.save.d.role === 'monstre' ? moi : ID_BETE;
    const [, , tex, atlas, , j] = await Promise.all([this.decor({ echelle: 3, emis: C.emis, chunks: { '*': LAMPE, chasse: CHASSE_ } }), objets(), chargeBete(), Sang.charge(), policesHorreur(), json(`assets/niveaux/${this.id}.json`), Promise.race([g.audio.horreur(), new Promise((ok) => setTimeout(ok, 4000))])]); this.j = j;
    this.uF = { uFp: { value: new THREE.Vector4(0, 0, 0, 0) }, uFd: { value: V(0, 0, -1) }, uFc: { value: new THREE.Color(1, 0.93, 0.8) } }; for (const m of Object.values(this.mats)) Object.assign(m.uniforms, this.uF);
    this.ambiance({ ...C.air, groupes: C.groupes }); this.base = C.groupes.map((x) => [...x]); this.emis0 = Object.fromEntries(Object.keys(C.emis).filter((k) => this.mats[k]).map((k) => [k, this.mats[k].uniforms.uEmi.value.clone()]));
    this.sang = new Sang(this, atlas, this.coton); this.giclures = new Giclures(this, atlas); this.morceaux = new Morceaux(this, tex.chair, this.coton); this.carnage = new Carnage(this); this.fins = new Fins(this); this.buches = new Buches(this, { cibles: () => this.vivants().map((q) => q.head), boum: (o, p) => this.souffle(o, p), dis: (k, d) => g.net.evt(k, d) }); await this.buches.pret; ecrits(this, j.textes, { coton: this.coton });
    this.graphe = new Graphe(j); this.grapheB = new Graphe(j, j.liensB || j.liens, j.monteesB || []); this.voisins(); if (this.mobile.manege) this.manege = this.actif(new Manege(this)); this.bots = []; this.morts = new Set(); this.revele = new Map(); this.taches = []; this.ph = 0; this.t = INTRO; this.gagnant = 0; this.leviers = 0; this.sec = -1; this.force = 0.9; this.alea = al(); this.etaitChef = null; this.age = 0; this.kills = 0; this.T = []; this.pied = V(0, -50, 0); this.sonne = 0; this.assomT = -9; this.flairT = 5; this.absent = 0; this.vac = 0; this.vacT = 3 + al() * 5; this.lum = 1; this.poursuite = 0; this.fantome = false;
    j.departs?.forEach(([x, y, z, yaw], i) => { this.mark['naissance' + i] = { p: V(x, y, z), q: new THREE.Quaternion().setFromAxisAngle(_a.set(0, 1, 0), yaw), s: V(1, 1, 1), yaw, d: {} }; }); { const m = this.at('monstre'), q = this.at('grille').p; m.yaw = Math.atan2(-(q.x - m.p.x), -(q.z - m.p.z)); } this.peur = new Peur(g, 0x2a0000); this.grille = this.actif(new Grille3(this)); this.L = []; for (let i = 0; this.mark['levier' + i]; i++) this.L.push(this.actif(new Levier(this, i))); this.nLevier = this.L.map((l) => this.graphe.proche(_a.copy(l.pied)));
    this.lancables = this.actif(new Lancables(this)); for (let i = 0; this.mark['objet' + i]; i++) { const m = this.mark['objet' + i], o = projectile(i); this.lancables.ajoute(_a.copy(m.p).setY(m.p.y + o.r + 0.02).clone(), 'coussin', { fait: o, r: o.r }); } this.lancables.cible({ position: this.pied, rayon: 0.42, haut: 1.15, touche: (o) => { if (o.moi && !this.fantome && this.ph === 1) this.assomme(); return true; } });
    if (C.dehors) { this.root.add(ciel({ haut: 0x02040a, milieu: 0x0a1424, bas: 0x16232f, etoiles: 1, nuages: 0.5, tn: 0x1d2a3a })); pleineLune(this, C.air.dir); if (C.foyer) this.feu = this.actif(new Feu(this, V(0, this.solEn(0, 0) + 0.12, 0), { r: 0.62, h: 1.5 })); } else if (this.mark.feu) this.feu = this.actif(new Feu(this, this.mark.feu.p, { r: 0.4, h: 0.8 }));
    this.root.traverse((o) => { if (o.isMesh && o.visible && !o.isInstancedMesh && ![this.sang.mesh, this.sang.film, this.sang.vol, this.giclures.o].includes(o)) o.layers.enable(DECOR); }); this.vieux(); this.halos();
  }
  solEn(x, z) { const d = this.game.world.ray(_a.set(x, 6, z), BAS, 12, _h); return d < 12 ? _h.point.y : 0; }
  // pour chaque endroit où la bête ne peut pas aller : d'où elle peut frapper (griffe tendue, ou bond) ; calculé par tools/passages.mjs
  voisins() { const A = this.graphe, Q = this.j.postes || {}; this.DB = new Float64Array(A.n).fill(14); this.td = -9; this.postes = A.P.map((p, i) => Q[i] || null); }
  // vieilles taches de sang, au même endroit chez tous les joueurs
  vieux() { if (this.coton) return; let s = this.graine % 2147483646 + 1; const rnd = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * (s / 2147483647); }, N = this.j.noeuds.filter((n) => !n[3] && n[1] > -50); for (let i = 0; i < 16 && N.length; i++) { const n = N[rnd(0, N.length) | 0]; _a.set(n[0], n[1] + 0.4, n[2]); if (this.game.world.ray(_a, BAS, 1.2, _h) > 1.2) continue; const p = _h.point.clone(), no = _h.normal.clone(), a = rnd(0, 6.28); this.sang.tache(p, no, { r: rnd(0.35, 0.85), cell: rnd(0, 4) | 0, age: 900, duree: 0.01, prof: 0.2, mini: 0.5 }); if (rnd() < 0.55) { _b.copy(p); for (let k = 0; k < 4; k++) { _c.copy(_b).add(_d.set(Math.cos(a + k * 0.16) * 0.55, 0, Math.sin(a + k * 0.16) * 0.55)); if (!this.game.world.lineClear(_a.copy(_b).setY(p.y + 0.2), _d.copy(_c).setY(p.y + 0.2))) break; const l = this.sang.sousPieds(_d.copy(_c).setY(p.y + 0.25), 0.6); if (!l) break; this.sang.tache(l.point.clone(), l.normal.clone(), { r: 0.2, h: 0.34, cell: 12, dir: V(Math.cos(a + k * 0.16), 0, Math.sin(a + k * 0.16)), age: 900, duree: 0.01, ep: 0.6 - k * 0.1, prof: 0.16, mini: 0.6 }); _b.copy(_c); } } if (rnd() < 0.6) { _d.set(Math.cos(a), 0, Math.sin(a)); if (this.game.world.ray(_a.setY(p.y + rnd(0.5, 1.2)), _d, 2.6, _h) < 2.6 && Math.abs(_h.normal.y) < 0.4) this.sang.tache(_h.point.clone(), _h.normal.clone(), { r: rnd(0.2, 0.5), h: rnd(0.3, 0.6), cell: rnd() < 0.35 ? 13 + (rnd() * 2 | 0) : 4 + (rnd() * 4 | 0), dir: BAS.clone(), age: 900, duree: 0.01, prof: 0.14 }); } } }
  // battements de cœur que la bête voit à travers les murs quand elle flaire
  halos() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), k = x.createRadialGradient(64, 64, 4, 64, 64, 62); k.addColorStop(0, 'rgba(255,240,220,1)'); k.addColorStop(0.16, 'rgba(255,70,40,.9)'); k.addColorStop(0.5, 'rgba(200,0,0,.28)'); k.addColorStop(1, 'rgba(120,0,0,0)'); x.fillStyle = k; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; this.jetables.push(t); this.coeurs = Array.from({ length: 8 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glow({ map: t, additive: true, depthTest: false, opacity: 0 })); m.material.uniforms.uFogD = { value: 0 }; m.renderOrder = 60; m.visible = false; this.root.add(m); return m; }); }

  start() {
    const g = this.game, C = this.C; g.audio.reverb(...C.echo); this.jeSuis(this.bete === g.net.moi.id); if (this.bete === ID_BETE && this.chef) this.creeBete();
  }
  // le joueur devient la bête, ou un survivant
  jeSuis(bete) {
    const g = this.game, P = g.player; this.moiBete = bete; bouton(bete); if (bete) { const b = new Bete(g, { local: true, peau: g.peau() }); g.costume(b); P.taille(ECHELLE, { vit: b.X.vit || 5.9, saut: 6.9, griffes: true }); P.maxJump = 7.7; P.jumpMul = 1; this.reprise = 'monstre'; } else { P.taille(1); const L = this.attendus.filter((i) => i !== this.bete), i = Math.max(0, L.indexOf(g.net.moi.id)); this.reprise = 'naissance' + ((i * 3 + this.graine) % 10); if (!this.mark[this.reprise]) this.reprise = 'depart'; } g.debut(this.reprise); this.lancables.interdit = bete;
  }
  entre() {
    const g = this.game, C = this.C, b = this.moiBete; g.audio.playMusic(null); g.audio.playAmb(C.amb, 1); const bu = b && this.buches.aMoi; g.hud.dit(bu ? 'TU ES LE BÛCHERON' : b ? 'TU ES LE MONSTRE' : C.nom, { titre: true, dur: 2.6, couleur: b ? '#ff3a2a' : COUL.creme }); g.hud.dit(b ? REGLES.bete : REGLES.singe, { dur: 4.4 }); if (bu) g.hud.dit(g.vr ? 'Garde A ou X appuyé : une bûche explosive arrive dans ta main. Lance-la en lâchant !' : g.tactile ? 'Bouton Bûche : lancer une bûche explosive !' : 'Touche R ou clic droit : lancer une bûche explosive !', { dur: 4.4, couleur: '#7dffd0' }); if (b && g.bete?.scie) g.hud.dit(g.vr ? 'Bouton A ou X : foncer, tronçonneuse en avant !' : g.tactile ? 'Bouton Foncer : tronçonneuse en avant !' : 'Touche R : foncer, tronçonneuse en avant !', { dur: 4, couleur: '#ffb02e' }); if (b) g.hud.dit(g.vr ? 'Bouton Y ou B : flairer les survivants à travers les murs' : g.tactile ? 'Bouton Flairer : sentir les survivants à travers les murs' : 'Touche F : flairer les survivants à travers les murs', { dur: 4 }); if (b) g.hud.dit(g.vr ? 'Attrape avec tes griffes, puis tire la partie que tu veux arracher' : g.tactile ? 'Attrape un survivant, puis touche la partie à arracher' : 'Attrape un survivant, puis choisis la partie à arracher : touches 1 à 4', { dur: 4 }); g.audio.play('porte_fer', { vol: 0.9 }); this.sec = -1;
  }

  // --- qui joue ? ---
  liste() { const L = this.game.net.cibles().map((c) => ({ id: c.id, nom: c.local ? this.game.save.d.nom : c.nom, head: c.head, v: c.v, c })); for (const b of this.bots) L.push({ id: b.id, nom: b.nom, head: b.av.head, v: b.av.vel, bot: b }); return L; }
  chassable(q) { return q.id !== this.bete && !this.morts.has(q.id); }
  vivants() { return this.T.filter((q) => this.chassable(q)); }
  labete() { return this.T.find((q) => q.id === this.bete); }
  corpsBete() { const q = this.labete(); return !q ? null : q.bot ? q.bot.bete : q.c.local ? this.game.bete : q.c.singe?.bete; }
  estPris(id) { return id === this.bete; }
  nomDe(id) { return this.T.find((q) => q.id === id)?.nom || 'Quelqu’un'; }
  menaces(b) { if (this.ph !== 1) return []; const q = this.labete(); if (!q) return []; const d = q.head.distanceTo(b.av.head), t = this.game.time; if (!(b.tVoit > t)) { b.tVoit = t + 0.35 + al() * 0.2; b.voit = d < 17 && this.game.world.lineClear(b.av.head, q.head); } return d < 6.5 || b.voit ? [q.head] : []; }
  proies() { return []; } visee() { return 0; }
  // temps que met la bête pour atteindre chaque point
  danger(T) { if (!T.length) return null; const t = this.game.time; if (t - this.td > 0.2) { this.td = t; const A = this.graphe, B = this.grapheB, q = this.labete(), D = B.temps([[B.proche(_a.copy(q.head).setY(q.head.y - 0.86)), 0]], false, 1, 16); for (let i = 0; i < B.n; i++) { const v = this.postes[i]; const p = A.P[i], e = Math.hypot(p.x - q.head.x, (p.y + 0.56 - q.head.y) * 1.4, p.z - q.head.z), d = D[i] < 1e8 ? D[i] : v && D[v[0]] < 1e8 ? D[v[0]] + (v[1] ? 1.1 : 0.8) : 13; this.DB[i] = e < 7 ? Math.min(d, 0.3 + e / 3.4) : d; /* tout près d'elle, aucun endroit n'est sûr */ } } return this.DB; }
  // où va un survivant ordinateur : loin de la cage au début, puis de temps en temps vers un levier
  but(b) { const g = this.graphe; if (this.ph === 0) { const m = this.at('monstre').p; for (let e = 0; e < 12; e++) { const i = al() * g.n | 0; if (g.L[i].length && g.R[i].length && g.P[i].distanceTo(m) > 9) return i; } } if (this.ph === 1 && al() < 0.2) { const L = this.nLevier.filter((n, i) => !(this.leviers >> i & 1)); if (L.length) return L[al() * L.length | 0]; } void b; return null; }
  arrive(b) { const i = this.nLevier.indexOf(b.n); if (i < 0 || this.leviers >> i & 1 || this.ph !== 1 || b.tire) return false; b.tire = true; b.regard = this.L[i].o.position; b.pause(2.4); this.L[i].bouge = 2.4; this.plusTard(2.4, () => { b.tire = false; b.regard = null; if (!this.morts.has(b.id) && b.sim && b.av.head.distanceTo(this.L[i].o.position) < 2.4) this.tireLevier(i, b.id); }); return true; }
  plusTard(s, f) { this.taches.push({ t: s, f }); }

  // --- bots et bête de l'ordinateur ---
  nouveau(i) { const b = i === 9 ? new BotMonstre(this) : new Bot(this, i); this.bots.push(b); if (i !== 9) b.vigueur = 1; return b; }
  retire(b) { this.bots.splice(this.bots.indexOf(b), 1); b.dispose(); }
  creeBete(p = null) { if (this.bots.some((b) => b.i === 9)) return; const g = this.game, b = this.nouveau(9), m = this.at('monstre'); b.vigueur = borne(g.save.d.forceBete, 0.6, 1.1) * (g.vr ? 0.88 : 1); b.naît(p || m.p, m.yaw); }
  peuple() { const h = this.attendus.length, n = borne((this.bete === ID_BETE ? TOTAL - 1 : TOTAL) - h, 0, BOTS.length); for (let i = 0; i < n; i++) if (!this.bots.some((b) => b.i === i)) { const b = this.nouveau(i), m = this.at('naissance' + (((h + i) * 3 + this.graine) % 10)); b.naît(m.p, m.yaw); } if (this.bete === ID_BETE) this.creeBete(); }

  // --- la partie (menée par le chef) ---
  chasse() { this.ph = 1; this.t = CHASSE; this.sec = -1; this.ouvre(); }
  ouvre() { // la grille saute
    const g = this.game, q = this.labete(), B = this.corpsBete(); this.grille.saute(); const p = this.grille.centre; g.audio.play('grille', { pos: p, vol: 1, ref: 7, max: 90 }); this.cri('rugit', { pos: q && !this.moiBete ? q.head : null, vol: 1, ref: 9, max: 120, delay: 0.25 }); B?.gronde(2, 1); this.vac = 1.6; if (this.moiBete) { g.hud.vide(); g.hud.dit('LA CHASSE COMMENCE', { titre: true, dur: 1.8, couleur: '#ff3a2a' }); for (const i of [0, 1]) g.haptique(i, 1, 400); } else g.hud.dit(B?.X.modele ? 'Le Bûcheron est sorti ! Attention à ses bûches explosives !' : 'La bête est sortie !', { dur: B?.X.modele ? 3.6 : 2.6, couleur: '#ff5a3a' });
  }
  finit(gagnant) { this.ph = 2; this.t = FIN; this.gagnant = gagnant; this.sec = -1; this.bilan(); }
  mene(dt) { // chef : temps, fin de manche, bête absente
    const q = this.labete(); if (this.bete !== ID_BETE && this.ph < 2) { this.absent = q ? 0 : this.absent + dt; if (this.absent > (this.ph ? 1.5 : 11)) { this.absent = 0; this.nouvelleBete(ID_BETE); this.creeBete(this.ph === 1 && this.vuBete ? this.vuBete : null); } } if (q) (this.vuBete ??= V()).copy(q.head).setY(q.head.y - 0.86);
    if (this.ph === 0) { if (this.t <= 0) { if (q) this.chasse(); else this.t = 0.4; } } else if (this.ph === 1) { const L = this.vivants(), libre = !this.carnage.enCours; if (this.age > 4 && !L.length && libre) this.finit(2); else if (this.t <= 0 && libre) this.finit(1); else if (this.bete === ID_BETE && !L.some((x) => x.c) && libre && !this.pressee) { this.pressee = true; this.t = Math.min(this.t, 5); this.perdu = true; } if (this.perdu && this.t <= 0.05 && libre && this.ph === 1) this.finit(2); }
  }
  nouvelleBete(id) { const g = this.game, avant = this.bete; if (avant === id) return; this.bete = id; for (const j of g.net.J.values()) if (j.singe?.bete && j.id !== id) j.singe.costume(null); if (this.moiBete && id !== g.net.moi.id) { g.costume(null); this.jeSuis(false); } g.hud.dit('La bête a changé de peau…', { dur: 3, couleur: '#ff5a3a' }); }

  // --- attraper ---
  prise(id, main) { this.game.net.evt('prise', { id, m: main }); this.tue(id, main, true); }
  tue(id, main, maitre) {
    if (this.morts.has(id) || this.ph !== 1) return; const g = this.game, q = this.T.find((x) => x.id === id), B = this.labete(), b = this.corpsBete(); this.morts.add(id); this.kills++; this.sec = -1; if (!q || !B || !b) { if (q) this.efface(q); return; } const moi = id === g.net.moi.id, look = moi ? g.save.d : q.bot ? q.bot.look : q.c.singe.look;
    this.carnage.lance({ id, nom: q.nom, look: { fur: look.fur, motif: look.motif, tete: look.tete, visage: look.visage, dos: look.dos }, av: moi ? g.doudou : q.bot ? q.bot.av : q.c.singe.av, local: moi }, b, { local: this.moiBete, bot: B.bot || null, singe: B.c && !B.c.local ? B.c.singe : null, main: main ? 1 : 0, maitre }); this.efface(q); if (B.bot) { B.bot.fige = 5.4; /* le temps de se nourrir */ B.bot.regard = q.head.clone().setY(q.head.y - 0.62); B.bot.mem.clear(); } if (moi) { g.lache(0); g.lache(1); this.lancables.interdit = true; g.hud.vide(); this.quand = CHASSE - this.t; }
    else { const n = this.vivants().length; if (this.moiBete) g.hud.dit(`Tu déchiquettes ${q.nom} !`, { dur: 1.8, couleur: '#ff3a2a' }); else g.hud.dit(`${q.nom} s’est fait déchiqueter… Encore ${n} en vie`, { dur: 2.6, couleur: '#ff5a3a' }); }
  }
  efface(q) { if (q.bot) { q.bot.cache = true; q.bot.montre(false); q.bot.mort = true; } else if (q.c?.singe) { q.c.singe.cache = true; q.c.singe.montre(false); } }
  apresMort(s, coupe) { const g = this.game; if (this.mort) return; if (s.local && !coupe) { g.save.gain(15); this.repos = 0.35; } if (s.vic.local && !coupe) { g.voile.vers(1, 0.05, 0x100000).then(() => { if (this.mort || g.level !== this) return; this.devientFantome(); g.voile.vers(0, 1.1); }); } }
  // les morts regardent la suite en fantômes : personne ne les voit, sauf les autres fantômes
  devientFantome() { const g = this.game, P = g.player; this.fantome = g.fantome = true; P.frozen = false; P.setSpeed(true); spectre(g.doudou.material, true); g.doudou.root.visible = true; g.doudou.mesh.visible = true; g.monOmbre.visible = false; this.uF.uFp.value.w = 0; g.voile.bord(0x31506a, 0.32); g.hud.vide(); g.hud.dit('Tu es mort…', { titre: true, dur: 2.2, couleur: '#ff3a2a' }); g.hud.dit('Tu es un fantôme : va où tu veux et regarde la suite.', { dur: 3.4 }); for (const j of g.net.J.values()) if (this.morts.has(j.id) && j.singe) { spectre(j.singe.av.material, true); j.singe.cache = false; } }
  muette(j) { return this.morts.has(j.id) && !this.fantome && this.ph === 1; } // les vivants n'entendent pas les morts
  assomme() { const t = this.game.time; if (t - this.assomT < 5) return; this.assomT = t; this.game.net.evt('assomme', { a: 1 }); this.sonneBete(); this.game.hud.dit('Touché ! La bête est sonnée', { dur: 1.6, couleur: COUL.or }); }
  sonneBete() { const q = this.labete(), g = this.game, b = this.corpsBete(); if (!q || this.carnage.enCours) return; this.cri('grogne', { pos: this.moiBete ? null : q.head, vol: 1, rate: 1.25, ref: 3 }); b?.gronde(0.5, 0.8); if (q.bot && this.chef) q.bot.etourdi = 1.25; if (this.moiBete) { this.sonne = 1.1; g.voile.bord(0xfff0d0, 0.6); g.hud.dit('Sonné !', { dur: 1 }); for (const i of [0, 1]) g.haptique(i, 1, 350); } }
  // --- la bête flaire : elle hurle, et sent les cœurs battre à travers les murs ---
  pouvoir() { if (!this.moiBete) return this.fantome; if (this.ph === 1 && this.flairT <= 0 && !this.carnage.enCours) { this.flairT = FLAIR; this.flaire(this.bete); this.game.net.evt('flair', { a: 1 }); } else if (this.ph === 1 && this.flairT > 0) this.game.hud.dit(`Flair dans ${Math.ceil(this.flairT)} s`, { dur: 0.8 }); return true; }
  flaire(id) { const q = this.labete(), g = this.game, t = g.time; if (!q || id !== this.bete) return; if (q.bot && this.chef) g.net.evt('flair', { a: 1 }); this.cri('rugit', { pos: this.moiBete ? null : q.head, vol: 1, ref: 8, max: 120 }); this.corpsBete()?.gronde(1.7, 1); for (const x of this.vivants()) if (x.head.distanceTo(q.head) < 32) this.revele.set(x.id, t + 2.8); if (!this.moiBete && !this.fantome && q.head.distanceTo(g.player.head) < 32) { this.vac = Math.max(this.vac, 0.8); this.peur.k = Math.max(this.peur.k, 0.55); } }
  bouton(i, k) { if (!this.moiBete) return; if (k === 'a' && this.game.bete?.scie) { if (this.peutBuche()) this.game.bete.scie.fonce(); } else if (k === 'a' && this.buches.aMoi) { if (this.peutBuche()) this.buches.prend(i); } else if (k === 'b' || k === 'a') this.pouvoir(); }
  // --- la bûche explosive du Bûcheron ---
  get droit() { return this.moiBete && this.buches.aMoi; } // clic droit : la bûche
  peutBuche() { if (this.ph === 0) this.game.hud.dit('Attends que la grille s’ouvre !', { dur: 0.9 }); return this.ph === 1 && !this.carnage.enCours && this.sonne <= 0; }
  buche() { if (this.moiBete && this.game.bete?.scie) { if (this.peutBuche()) this.game.bete.scie.fonce(); return true; } if (!this.droit) return false; if (this.peutBuche()) this.buches.jette(); return true; }
  // la bûche que mène cet ordinateur explose : qui était trop près, sans rien pour se protéger ?
  souffle(o, p) { const W = this.game.world, L = [], h = _b.copy(p).setY(p.y + 0.18).clone(); for (const q of this.vivants()) { const c = _a.copy(q.head).setY(q.head.y - 0.3), d = c.distanceTo(p); if (d < RAYON && (d < 0.75 || W.lineClear(h, q.head) || W.lineClear(h, c))) L.push(q.id); } this.game.net.evt('boum', { n: o.n, p: p.toArray().map(r2), q: L }); this.saute(p, L); }
  saute(p, L) {
    const g = this.game, P = g.player; for (const id of L) this.explosee(id, p); this.vac = Math.max(this.vac, 0.9); if (L.length > 1 && this.moiBete) g.hud.dit(L.length > 2 ? 'QUEL CARNAGE !' : 'DOUBLE !', { dur: 1.2, titre: true, couleur: '#7dffd0' }); for (const b of this.bots) if (b.i !== 9 && !b.mort && b.av.head.distanceTo(p) < 4) b.etourdi = Math.max(b.etourdi, 0.7);
    if (!this.moiBete && !this.fantome && !this.morts.has(g.net.moi.id)) { const c = _a.copy(P.head).setY(P.head.y - 0.3), d = c.distanceTo(p); if (d < 4.6 && g.world.lineClear(_b.copy(p).setY(p.y + 0.18), P.head)) { _d.copy(c).sub(p).setY(0).normalize().multiplyScalar(5.6 - d); _d.y = 2.4; P.v.add(_d); g.voile.bord(0xff8a2a, 0.55); this.plusTard(0.35, () => { if (this.ph === 1) g.voile.bord(0, 0); }); this.peur.k = Math.max(this.peur.k, 0.6); } }
  }
  explosee(id, p) { // il ne reste que des morceaux
    if (this.morts.has(id) || this.ph !== 1) return; const g = this.game, q = this.T.find((x) => x.id === id); this.morts.add(id); this.kills++; this.sec = -1; if (!q) return; const moi = id === g.net.moi.id, s = q.bot || q.c?.singe, look = moi ? g.save.d : s.look, av = moi ? g.doudou : s.av, v = _d.copy(q.head).sub(p).setY(0); if (v.lengthSq() < 0.01) v.set(al() - 0.5, 0, al() - 0.5); v.normalize().multiplyScalar(6).setY(3.5);
    this.fins.eclate({ look: { fur: look.fur, motif: look.motif, tete: look.tete, visage: look.visage, dos: look.dos }, av, perso: !q.bot }, v.clone(), 1.25); this.efface(q); if (this.moiBete) g.save.gain(15);
    if (moi) { g.lache(0); g.lache(1); this.lancables.interdit = true; g.player.frozen = true; g.player.v.set(0, 0, 0); g.doudou.root.visible = false; this.giclures.lance(6, 1.2); g.audio.play('sursaut', { vol: 1 }); g.voile.bord(0xff3a10, 0.85); for (const i of [0, 1]) g.haptique(i, 1, 400); g.hud.vide(); this.quand = CHASSE - this.t; this.plusTard(0.55, () => this.apresMort({ vic: { local: true } }, false)); }
    else { const n = this.vivants().length; if (this.moiBete) g.hud.dit(`${q.nom} a explosé !`, { dur: 1.6, couleur: '#7dffd0' }); else g.hud.dit(`${q.nom} a sauté sur une bûche… Encore ${n} en vie`, { dur: 2.6, couleur: '#ff5a3a' }); }
  }
  // la bête de l'ordinateur en lance aussi
  jetteBot(b, but) { const p = b.av.hands[1].p, g = this.game; if (!this.chef || this.ph !== 1) return; const s = g.world.lineClear(b.av.head, p) ? p.clone() : b.av.head.clone(); this.buches.lance(s, this.buches.arc(s, but, 11), { moi: true }); b.bete.sansBuche(12); b.bete.gronde(0.6, 0.9); }
  // la voix du monstre : plus grave et boisée pour Le Bûcheron
  cri(nom, o = {}) { const v = this.corpsBete()?.X.voix || 1; this.game.audio.play(nom, { ...o, rate: (o.rate || 1) * v }); if (v < 1 && nom !== 'souffle_bete') this.game.audio.play('grince', { ...o, vol: (o.vol ?? 1) * 0.55, rate: 0.5 }); }
  // --- leviers ---
  tireLevier(i, qui) { if (this.leviers >> i & 1 || this.ph !== 1) return; this.game.net.evt('levier', { i, q: qui }); this.levierTire(i, qui); }
  levierTire(i, qui) { if (this.leviers >> i & 1 || !this.L[i]) return; this.leviers |= 1 << i; const g = this.game, l = this.L[i]; l.tire(); if (this.chef) this.t = Math.max(3, this.t - LEVIER); this.sec = -1; g.audio.play('levier', { pos: l.o.position, vol: 1, ref: 6, max: 90 }); this.vac = Math.max(this.vac, 0.7); if (qui === g.net.moi.id) { g.save.gain(12); g.hud.dit(`Levier tiré : les secours gagnent ${LEVIER} secondes !`, { dur: 2.4, couleur: COUL.vert }); } else g.hud.dit(this.moiBete ? 'Quelqu’un a tiré un levier…' : `${this.nomDe(qui)} a tiré un levier : ${LEVIER} secondes de moins !`, { dur: 2.4, couleur: this.moiBete ? '#ff5a3a' : COUL.vert }); if (this.moiBete) this.levierVu = g.time + 3.5; for (const b of this.bots) if (b.i === 9 && b.mem) b.mem.set('levier', { t: g.time, p: l.pied.clone().setY(l.pied.y + 0.56) }); }

  // --- fin de manche ---
  bilan() {
    const g = this.game, d = g.save.d, moi = g.net.moi.id, mort = this.morts.has(moi); let n, t, c = COUL.or; for (const b of this.bots) if (b.i === 9) { b.etourdi = 30; } g.audio.playMusic(null, 1);
    if (this.moiBete) { const tot = this.morts.size; if (this.gagnant === 2) { n = 60; t = 'Il ne reste plus personne… Tu as tout dévoré !'; } else { n = 10; t = `${this.C.reveil}… Tu as eu ${tot} survivant${tot > 1 ? 's' : ''}.`; c = '#ff5a3a'; } d.forceBete = d.forceBete; }
    else if (!mort) { n = 60; t = `${this.C.reveil} : tu as survécu !`; d.gagne.monstre = (d.gagne.monstre || 0) + 1; if (this.bete === ID_BETE) d.forceBete = borne(d.forceBete + 0.05, 0.6, 1.12); } else { n = 8 + Math.round(Math.min(24, (this.quand || 0) / 7)); t = this.gagnant === 2 ? 'La bête a gagné. Il ne reste que des morceaux…' : `${this.C.reveil}, mais trop tard pour toi.`; c = '#ff5a3a'; if (this.bete === ID_BETE && (this.quand || 0) < 60) d.forceBete = borne(d.forceBete - 0.06, 0.6, 1.12); }
    if (n === 60) g.save.point(60); n = g.save.gain(n); g.hud.vide(); g.hud.dit(`${t}\n+${n} grains de sable${g.save.mention}`, { dur: 6, couleur: c }); g.audio.play(this.gagnant === 2 ? 'rugit' : 'sirene', { vol: 0.9 }); if (this.gagnant === 1) { g.audio.play('gagne', { vol: 0.5, delay: 0.8 }); this.jour = 0; } this.poursuite = 0;
  }
  affiche() {
    const g = this.game, s = Math.max(0, Math.ceil(this.t)), n = this.vivants().length, m = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, r = this.L.length - bits(this.leviers); if (this.ph === 0) g.hud.but(this.moiBete ? `La grille s’ouvre dans ${s} s` : `La bête sort dans ${s} s : cache-toi !`); else if (this.ph === 1) g.hud.but(this.moiBete ? `Encore ${n} à dévorer · ${m}` : this.fantome ? `Fantôme · ${n} en vie · ${m}` : `Secours dans ${m} · ${n} en vie · leviers ${r}`); else g.hud.but(`Retour au vote dans ${s} s`);
  }

  // --- à chaque image ---
  update(dt) {
    super.update(dt); const g = this.game, P = g.player, chef = this.chef; this.age += dt;
    if (chef !== this.etaitChef) { if (chef) { for (const b of this.bots) if (!b.mort) b.reprend(); } else for (const b of this.bots) { b.sim = false; b.file.length = 0; } if (this.etaitChef === true && !chef) g.net.evt('relais', this.etatReseau()); if (this.etaitChef === null && chef) this.peuple(); this.etaitChef = chef; }
    this.T = this.liste(); this.habits(); this.t -= dt; if (chef && !g.net.renoue) this.mene(dt); for (let i = this.taches.length - 1; i >= 0; i--) if ((this.taches[i].t -= dt) <= 0) this.taches.splice(i, 1)[0].f();
    for (const b of this.bots) if (!b.mort) b.update(dt); const q = this.labete(); if (q) this.pied.copy(q.head).setY(q.head.y - 0.86 - 0.05); this.carnage.update(dt); this.buches.update(dt); this.fins.update(dt); this.sang.update(dt); this.giclures.update(); this.morceaux.update(dt); if (this.ph === 1) this.contacts(dt, chef, q);
    const s = Math.ceil(this.t); if (s !== this.sec) { const a = this.sec; this.sec = s; this.affiche(); if (this.ph === 0 && s <= 3 && s > 0 && a !== -1) g.audio.play('tic', { vol: 0.8, rate: 0.8 }); if (this.ph === 1 && s === 30 && !this.dit30) { this.dit30 = true; g.hud.dit(this.moiBete ? 'Plus que 30 secondes, dépêche-toi !' : 'Encore 30 secondes, tiens bon !', { dur: 2.4 }); } }
    if (this.ph === 2 && this.t <= 0 && !this.parti && !g.occupe && g.etat === 'jeu') { this.parti = true; g.va('vote', { suite: true }); }
    this.lumieres(dt); this.frissons(dt, q); this.pousse();
  }
  // chacun porte le bon corps ; les noms ne trahissent personne
  habits() { const g = this.game; for (const q of this.T) { const s = q.bot || q.c?.singe; if (!s) continue; if (q.c && q.id === this.bete && !s.bete) s.costume(new Bete(g, { peau: g.net.J.get(q.id)?.peau })); const mort = this.morts.has(q.id); if (mort && !q.bot && !this.carnage.enCours) { if (this.fantome) { if (s.cache) { s.cache = false; spectre(s.av.material, true); } } else if (!s.cache) { s.cache = true; s.montre(false); } } s.sansNom = q.id === this.bete || this.moiBete || mort && !this.fantome; } }
  contacts(dt, chef, B) {
    const g = this.game, P = g.player, W = g.world; if (this.sonne > 0) { this.sonne -= dt; P.v.multiplyScalar(Math.exp(-9 * dt)); if (this.sonne <= 0) g.voile.bord(0, 0); return; } this.repos = Math.max(0, (this.repos || 0) - dt); this.flairT = Math.max(0, this.flairT - dt); if (!B || this.carnage.enCours || this.repos > 0) return;
    const vue = (B, h) => W.lineClear(B, _a.copy(h).setY(h.y - 0.12)) || W.lineClear(_b.copy(B).setY(B.y - 0.48), _a.copy(h).setY(h.y - 0.3)), corps = (p, h) => { const y = borne(p.y, h.y - 0.5, h.y + 0.1); return Math.hypot(p.x - h.x, p.y - y, p.z - h.z); };
    if (this.moiBete && !g.occupe) { _d.set(0, 0, -1).applyQuaternion(P.headWorldQuat); for (const q of this.vivants()) { const h = q.head, d = corps(P.head, h); if (d > 3) continue; let m = -1; if (P.flat) { _a.copy(h).sub(P.head).normalize(); if (d < 1.22 && _a.dot(_d) > 0.15 || corps(P.hands[1].last, h) < 0.45) m = 1; } else for (const i of [0, 1]) { const H = P.hands[i]; if (H.tracked && corps(H.last, h) < 0.36) m = i; } if (m >= 0 && vue(P.flat ? P.head : P.hands[m].last, h)) { this.prise(q.id, m); return; } } }
    else if (chef && B.bot && !(B.bot.etourdi > 0) && !(B.bot.fige > 0)) { const av = B.bot.av; for (const q of this.vivants()) { const h = q.head; let m = -1; for (const i of [0, 1]) if (corps(av.hands[i].p, h) < 0.36) m = i; if (m < 0 && corps(av.head, h) < 0.7) m = 1; if (m >= 0 && vue(av.head, h)) { this.prise(q.id, m); return; } } }
  }
  lumieres(dt) {
    const g = this.game, P = g.player, b = this.moiBete, C = this.C; this.vacT -= dt; if (this.vacT < 0) { this.vacT = 4 + al() * 11; this.vac = Math.max(this.vac, 0.15 + al() * 0.5 * C.vacille); } this.vac = Math.max(0, this.vac - dt); const v = this.vac > 0 ? (Math.sin(this.age * 47) * Math.sin(this.age * 31.7) > -0.1 ? 1 : 0.22) : 1; this.lum += (v - this.lum) * Math.min(1, dt * 40); if (this.ph === 2 && this.gagnant === 1) this.jour = Math.min(1, (this.jour || 0) + dt * 0.5);
    const j = 1 + (this.jour || 0) * 0.9, k = (b ? 1.32 : this.fantome ? 1.2 : 1) * j, B = this.base, f = this.lum * k, r = C.foyer ? this.feu.k : 1; G.uL0.value.set(B[0][0] * f, B[0][1] * f * (b ? 0.86 : 1), B[0][2] * f * (b ? 0.7 : 1)); G.uL1.value.set(B[1][0] * k * (b ? 1.5 : 1), B[1][1] * k, B[1][2] * k * (b ? 0.75 : 1)); G.uL2.value.set(B[2][0] * r * k, B[2][1] * r * k, B[2][2] * r * k); for (const n of ['neon', 'ampoule', 'chasse', 'rose']) if (this.emis0[n]) this.mats[n].uniforms.uEmi.value.copy(this.emis0[n]).multiplyScalar(0.12 + 0.88 * this.lum); if (this.emis0.braise) this.mats.braise.uniforms.uEmi.value.copy(this.emis0.braise).multiplyScalar(this.feu ? this.feu.k : 0.9 + 0.1 * Math.sin(this.age * 7)); G.uFogD.value = C.air.dens * (b ? 0.72 : this.fantome ? 0.6 : 1); G.uGrade.value.y = this.fantome ? 0.35 : C.air.sat;
    // lampe frontale
    const F = this.uF, a = !b && !this.fantome ? 1 : 0, w = F.uFp.value; w.w += (a * (this.vac > 0 && al() < 0.2 ? 0.35 : 0.62) - w.w) * Math.min(1, dt * 14); w.x = P.head.x; w.y = P.head.y + 0.06; w.z = P.head.z; _a.set(0, -0.06, -1).normalize().applyQuaternion(P.headWorldQuat); F.uFd.value.lerp(_a, Math.min(1, dt * 14)).normalize();
    // les quatre lampes les plus proches se reflètent dans le sang
    this.tl = (this.tl || 0) - dt; if (this.tl < 0) { this.tl = 0.2; const L = this.j.lampes, D = this.dl ??= L.map((l) => ({ l, d: 0 })); for (const x of D) x.d = (x.l[0] - P.head.x) ** 2 + (x.l[1] - P.head.y) ** 2 + (x.l[2] - P.head.z) ** 2; D.sort((x, y) => x.d - y.d); this.pr = D.slice(0, a ? 3 : 4).map((x) => x.l); } const U = LAMPES.uLp.value, K = LAMPES.uLc.value; for (let i = 0; i < 4; i++) { const l = this.pr[i]; if (l) { U[i].set(l[0], l[1], l[2], Math.min(1.25, 0.55 + l[3] * 0.28) * (l[4] === 0 ? this.lum : 1)); K[i].setRGB(...C.lampes[l[4]]); } else if (i === 3 && a) { U[3].set(w.x, w.y + 0.05, w.z, w.w * 1.1); K[3].setRGB(1, 0.94, 0.82); } else U[i].w = 0; }
  }
  // la lampe frontale éclaire aussi les personnages ; la bête, elle, voit la chaleur des vivants
  lampe(o, c) { const w = this.uF.uFp.value; if (this.moiBete) { if (o.scale === 1) { c.r = Math.max(c.r, 0.42); c.g = Math.max(c.g, 0.24); c.b = Math.max(c.b, 0.2); } return c; } const p = o.head || o.position; if (w.w < 0.02 || !p || o === this.game.me) return c; _a.copy(p).sub(w); const d = _a.length(); if (d > 12) return c; const k = _a.dot(this.uF.uFd.value) / Math.max(d, 0.01); if (k < 0.74) return c; const t = this.game.time; if (!(o.tLampe > t)) { o.tLampe = t + 0.18; o.enVue = this.game.world.lineClear(this.game.player.head, p); } if (!o.enVue) return c; const s = THREE.MathUtils.smoothstep(k, 0.76, 0.97) * w.w / (1 + d * d * 0.05) * 0.75; c.r += s; c.g += s * 0.93; c.b += s * 0.8; return c; }
  frissons(dt, B) {
    const g = this.game, P = g.player, A = g.audio, t = g.time; if (this.moiBete) { if (!this.carnage.enCours && this.sonne <= 0) g.voile.bord(0x4a0000, 0.18); let i = 0; for (const q of this.vivants()) { const r = this.revele.get(q.id) || 0, c = this.coeurs[i]; if (r < t || !c) continue; i++; c.visible = true; c.position.copy(q.head); c.position.y -= 0.32; c.lookAt(P.head); const d = c.position.distanceTo(P.head); c.scale.setScalar((0.9 + d * 0.105) * (1 + 0.22 * Math.max(0, Math.sin(t * 9)))); c.material.uniforms.uOp.value = Math.min(1, (r - t) * 1.6) * 0.95; } if (this.levierVu > t && i < 8) { const c = this.coeurs[i++], l = this.L.filter((x) => x.fait).at(-1); if (l) { c.visible = true; c.position.copy(l.o.position); c.lookAt(P.head); c.scale.setScalar(1.2 + c.position.distanceTo(P.head) * 0.09); c.material.uniforms.uOp.value = 0.7; } } for (; i < 8; i++) this.coeurs[i].visible = false; }
    if (!B) return; const d = B.head.distanceTo(P.head), vivant = !this.moiBete && !this.fantome && !this.morts.has(g.net.moi.id);
    if (vivant && this.ph === 1) { this.peur.update(dt, d, 13); if (d < 8 && this.poursuite <= 0 || d < 13 && this.poursuite > 0) this.poursuite = 5; if (d < 6) this.vac = Math.max(this.vac, 0.1); } else if (vivant) g.voile.bord(0, 0);
    if (this.moiBete && this.ph === 1) for (const q of this.vivants()) if (q.head.distanceTo(P.head) < 7 && g.world.lineClear(P.head, q.head)) this.poursuite = 4; this.poursuite = Math.max(0, this.poursuite - dt); const m = this.ph === 1 && (this.poursuite > 0 || this.t < 30) ? 'traque' : null; if ((A.musicName || null) !== m && this.ph < 2 && A.ctx) A.playMusic(m, m ? 0.7 : 2.6);
    // souffle et grognements de la bête, qu'on entend venir
    this.tg = (this.tg ?? 3) - dt; if (this.tg < 0 && this.ph < 2) { this.tg = 2.6 + al() * 3.4; if (!this.carnage.enCours) this.cri(al() < 0.65 ? 'souffle_bete' : 'grogne', { pos: this.moiBete ? null : B.head, vol: this.moiBete ? 0.35 : 0.85, ref: 2.6, max: 40 }); }
    // petits bruits au loin
    this.tb = (this.tb ?? 6) - dt; if (this.tb < 0) { this.tb = 6 + al() * 11; const a = al() * 6.283, r = 7 + al() * 9; A.play('lointain', { pos: _a.set(P.head.x + Math.cos(a) * r, P.head.y + al() * 2, P.head.z + Math.sin(a) * r), vol: 0.35 + al() * 0.4, ref: 3 }); }
  }
  pousse() { const P = this.game.player; if (this.fantome) return; for (const h of P.hands) if (h.vel && h.last.y < P.head.y) { _a.copy(P.flat ? P.v : h.vel); if (_a.lengthSq() > 1.5) this.morceaux.pousse(h.last, _a.clampLength(0, 4), 0.14 * P.ech); } }
  // empreintes de mains dans le sang
  empreinte(cle, p, dir, gauche, taille = 0.085) { if (this.coton) return; const d = this.game.world.ray(_a.copy(p).setY(p.y + 0.12), BAS, 0.4, _h); if (d < 0.4) this.sang.pas(cle, _h.point.clone(), _h.normal.clone(), dir, gauche, taille); }
  bruit(p, v, S) { if (this.coton || this.fantome || !S) return; const P = this.game.player, i = P.hands[0].last.distanceToSquared(p) < P.hands[1].last.distanceToSquared(p) ? 0 : 1, n = P.hands[i].normal; if (P.flat || !n) { _b.set(0, 0, -1).applyQuaternion(P.headWorldQuat).setY(0).normalize(); this.empreinte('moi' + i, p, _b, i === 0, taillePas(P.ech)); } else { _b.set(0, 0, -1).applyQuaternion(P.hands[i].quat); _b.addScaledVector(n, -_b.dot(n)); if (_b.lengthSq() < 0.01) _b.set(0, 1, 0); this.sang.pas('moi' + i, p.clone().addScaledVector(n, -P.mainR), n.clone(), _b.normalize().clone(), i === 0, taillePas(P.ech)); } }
  contact(j, p) { const av = j.singe?.av; if (!av || this.morts.has(j.id)) return; const i = av.hands[0].p.distanceToSquared(p) < av.hands[1].p.distanceToSquared(p) ? 0 : 1; this.empreinte('j' + j.id + i, p, _b.set(0, 0, -1).applyQuaternion(av.quat).setY(0).normalize(), i === 0, taillePas(av.scale)); }
  tombe() { this.game.replace(); }
  clic(i, o, d) { return this.fantome || this.moiBete ? false : super.clic(i, o, d); }
  visable(o, d) { return !this.fantome && !this.moiBete && super.visable(o, d); }

  // --- à plusieurs ---
  etatReseau() { return { ph: this.ph, t: Math.round(this.t * 10) / 10, m: [...this.morts], l: this.leviers, g: this.gagnant, q: this.bete, ...(this.manege ? { a: Math.round(this.manege.a * 1000) / 1000 } : {}), b: this.bots.filter((b) => !b.mort).map((b) => [b.i, b.etatNet()]) }; }
  // l'hôte du salon est parti : les numéros des joueurs ont changé
  renumerote(f) { this.bete = f(this.bete); const M = [...this.morts].map(f); this.morts.clear(); for (const i of M) if (i >= 0) this.morts.add(i); }
  recoit(d) {
    if (this.etaitChef === true && !this.chef) return; // on vient de céder la place : notre partie part d'abord chez le nouveau chef (« relais »)
    if (![0, 1, 2].includes(d.ph) || !Array.isArray(d.m) || !Array.isArray(d.b)) return; this.manege?.recale(d.a); this.T = this.liste(); if (Number.isFinite(d.t)) this.t = borne(d.t, -1, 400); if (Number.isInteger(d.q) && d.q !== this.bete && (d.q === ID_BETE || this.T.some((q) => q.id === d.q))) this.nouvelleBete(d.q); if (Number.isInteger(d.l)) for (let i = 0; i < this.L.length; i++) if (d.l >> i & 1 && !(this.leviers >> i & 1)) this.levierTire(i, -1);
    const la = new Set(); for (const e of d.b.slice(0, BOTS.length + 1)) { if (!Array.isArray(e) || !(BOTS[e[0]] || e[0] === 9) || la.has(e[0])) continue; la.add(e[0]); const b = this.bots.find((x) => x.i === e[0]) || this.nouveau(e[0]); if (b.mort) continue; b.sim = false; b.recu(e[1]); b.p.copy(b.av.head).y -= b.yeux; }
    for (const id of d.m.slice(0, 16)) if (Number.isFinite(id) && !this.morts.has(id) && !this.carnage.enCours) { const q = this.T.find((x) => x.id === id); this.morts.add(id); if (q) this.efface(q); if (id === this.game.net.moi.id) this.devientFantome(); this.sec = -1; }
    if (d.ph !== this.ph) { const a = this.ph; if (d.ph === 1 && a === 0) { this.ph = 1; this.sec = -1; this.ouvre(); } else if (d.ph === 2) { this.gagnant = d.g === 2 ? 2 : 1; this.ph = 2; this.sec = -1; this.bilan(); } }
  }
  evenement(k, d, j) {
    if (k === 'relais') { if (this.chef && this.age < 7 && this.etaitChef !== null) { this.recoit(d); for (const b of this.bots) if (!b.mort) { b.vu = 1; b.sim = false; } this.plusTard(0.3, () => { if (this.chef) for (const b of this.bots) if (!b.mort) b.reprend(); }); } return; }
    if (k === 'prise') { const m = this.labete(), q = this.T.find((x) => x.id === d.id); if (!m || !q || (m.bot ? j.id > this.game.net.id && this.chef : j.id !== this.bete) || q.head.distanceTo(m.head) > 6) return; this.tue(d.id, d.m, false); }
    else if (k === 'arrache') this.carnage.recoit(d); else if (k === 'levier') { if (Number.isInteger(d.i) && d.i >= 0 && d.i < this.L.length) this.levierTire(d.i, d.q | 0); } else if (k === 'flair') { if (this.labete()?.bot ? !this.chef : j.id === this.bete) { const g = this.game, q = this.labete(); this.cri('rugit', { pos: q.head, vol: 1, ref: 8, max: 120 }); this.corpsBete()?.gronde(1.7, 1); if (!this.fantome && q.head.distanceTo(g.player.head) < 32) this.peur.k = Math.max(this.peur.k, 0.55); } } else if (k === 'assomme') this.sonneBete();
    else if (k === 'buche' || k === 'boum') { const m = this.labete(); if (!m || (m.bot ? this.chef : j.id !== this.bete)) return; if (k === 'buche') { this.buches.recoit(d); const b = this.corpsBete(); b?.sansBuche(9); b?.gronde(0.5, 0.7); } else { const p = this.buches.signal(d); if (p && Array.isArray(d.q)) this.saute(p, d.q.slice(0, 10).filter((i) => Number.isInteger(i) && this.T.some((q) => q.id === i && q.head.distanceTo(p) < 6))); } }
  }
  dispose() {
    const g = this.game; this.mort = true; this.buches.dispose(); this.fins.efface(); this.carnage.dispose(); for (const b of this.bots) b.dispose(); this.bots.length = 0; this.sang.dispose(); this.giclures.dispose(); this.morceaux.dispose(); spectre(g.doudou.material, false); g.doudou.mesh.visible = true; g.doudou.root.visible = g.etat === 'jeu'; g.doudou.lids = 0.3; g.fantome = false; bouton(false); g.flat.geste = null; g.flat.vise = null; for (const u of LAMPES.uLp.value) u.w = 0; g.voile.bord(0, 0); super.dispose();
  }
}
const taillePas = (e) => (e > 1 ? 0.2 : 0.085); // la patte du monstre est énorme
// téléphone : le bouton « Lancer » sert à flairer quand on est le monstre
function bouton(bete) { const b = document.getElementById('b-lance'); if (b) { b.textContent = bete ? 'Flairer' : 'Lancer'; b.setAttribute('aria-label', b.textContent); } }
// corps à moitié transparent des fantômes
export function spectre(m, on) { m.transparent = on; m.depthWrite = true; m.blending = on ? THREE.CustomBlending : THREE.NormalBlending; if (on) { m.blendSrc = THREE.ConstantAlphaFactor; m.blendDst = THREE.OneMinusConstantAlphaFactor; m.blendAlpha = 0.3; } m.needsUpdate = true; }
const r2 = (x) => Math.round(x * 100) / 100;
const bits = (n) => { let c = 0; for (; n; n &= n - 1) c++; return c; };
