// Mode chat : « Le Bois Dormant ». Un singe devient cauchemar et doit attraper tous les autres avant que le réveil sonne.
// On joue contre des singes ordinateurs, et avec ses amis quand on est dans un salon.
import * as THREE from 'three';
import { Level } from '../core/level.js';
import { json } from '../core/fichiers.js';
import { ciel } from '../core/sky.js';
import { G } from '../core/materials.js';
import { objets, objet } from '../core/cosmetiques.js';
import { Dessin, panneau, police, rond, COUL, TITRE, TEXTE, FORT } from '../core/ui3d.js';
import { herbes } from '../entities/herbes.js';
import { Grains } from '../entities/grains.js';
import { Lancables } from '../entities/lancables.js';
import { tourbillon } from '../entities/portes.js';
import { Peur } from '../entities/ia.js';
import { Graphe } from '../entities/graphe.js';
import { Bot, BOTS } from '../entities/bot.js';
const C = (h) => new THREE.Color(h), _v = new THREE.Vector3(), _w = new THREE.Vector3(), al = Math.random, borne = (x, a, b) => Math.min(b, Math.max(a, x));
// le soir, puis la nuit de cauchemar quand il ne reste presque plus personne
const HEURES = [
  { s: [0.62, 0.62, 0.98], c: [0.58, 0.49, 0.94], l: [1.9, 1.22, 0.62], fa: C(0x8f7fd6), fb: C(0x4a4596), h: C(0x171a4c), m: C(0x5a4a9c), b: C(0xe79ac0), t: C(0xc7a8e8), ci: C(0xbfb0f0), so: C(0x6a5c78), sl: C(0xdcd8ff), em: C(0xffc070) },
  { s: [0.42, 0.18, 0.40], c: [0.40, 0.15, 0.42], l: [1.9, 0.62, 0.70], fa: C(0x5a1f4e), fb: C(0x1d0c2c), h: C(0x0c0616), m: C(0x35103c), b: C(0xa8305c), t: C(0x6a2450), ci: C(0xc080b0), so: C(0x4a2c48), sl: C(0xffb0c8), em: C(0xff6a5a) }];
const DUREE = 150, ATTENTE = 12, FIN = 9, TOTAL = 6, CAUCHEMAR = { motif: 'cauchemar' };
export default class Foret extends Level {
  async load() {
    await Promise.all([this.decor({ echelle: 3, emis: { lampe: 0xffc070, lueur: 0x9fe8ff } }), objets(), json('assets/niveaux/foret.json').then((j) => { this.j = j; })]); const g = this.game;
    this.ambiance({ dens: 0.016, max: 0.9, dir: [0.42, 0.72, 0.55], expo: 1.05, sat: 1.1 }); this.cl = ciel({ nuages: 0.6, etoiles: 1 }); this.root.add(this.cl); this.heure(0); this.lune();
    const j = this.j, S = (x, z) => { const n = j.n, u = Math.min(n - 1.001, Math.max(0, (x - j.o) / j.pas)), v = Math.min(n - 1.001, Math.max(0, (z - j.o) / j.pas)), i = u | 0, k = v | 0, a = u - i, b = v - k, H = this.H_, q = k * n + i; return ((H[q] * (1 - a) + H[q + 1] * a) * (1 - b) + (H[q + n] * (1 - a) + H[q + n + 1] * a) * b) / 100; }; { const b = atob(j.sol), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); this.H_ = new Int16Array(u.buffer); }
    const tire = (marge) => (p) => { const a = al() * 6.283, r = 20.5 * Math.sqrt(al()); p.set(Math.sin(a) * r, 0, Math.cos(a) * r); for (const o of j.obstacles) if (Math.hypot(p.x - o[0], p.z - o[1]) < o[2] + marge) return false; p.y = S(p.x, p.z); return true; };
    herbes(this, { n: 2600, tire: tire(0), bas: 0x2f7a4c, haut: 0x7cc98a, taille: 1.3 }); herbes(this, { n: 420, tire: tire(0.2), bas: 0x2f7a4c, fleurs: [0xbfe6ff, 0xffb3d3, 0xcdb8ff], taille: 1.4 });
    this.graphe = new Graphe(j); this.bots = []; this.inf = new Set(); this.pts = new Map(); this.ph = 0; this.t = ATTENTE; this.manche = 0; this.dernier = -1; this.prep = 0; this.alea = al(); this.zz = 1; this.k = 0; this.sec = -1; this.etaitChef = null; this.age = 0; this.garde_ = -1; this.repris = 0; this.legs = null; this.peur = new Peur(g, 0x2a0618); this.force = 0.85;
    this.grains = this.actif(await new Grains(this, 5).prepare()); this.lancables = this.actif(new Lancables(this)); for (const [x, y, z] of [[-1.3, 2.4, -2.8], [1.4, 2.4, -2.7], [3.2, S(3.2, 13.6) + 0.4, 13.6], [-9, S(-9, 9.4) + 0.4, 9.4], [13, S(13, -4) + 0.4, -4], [-11, S(-11, -12) + 0.4, -12]]) this.lancables.ajoute(new THREE.Vector3(x, y, z));
    const m = this.at('retour'), o = this.porte = tourbillon(0x3a5bc0, 0xcfe0ff, m.s.x, m.s.y); this.pose(o, 'retour'); this.inv = new THREE.Matrix4().compose(m.p, m.q, new THREE.Vector3(1, 1, 1)).invert(); this.pose(panneau('Retour au lobby', { w: 2, h: 0.5, px: 512 }), 'affiche_retour');
    this.tab = new Dessin({ w: 2, h: 1.5, px: 640, transparent: false, intensity: 0.92 }); this.pose(this.tab, 'tableau', 0, 0, 0.02); this.dodos = Object.keys(this.mark).filter((k) => k.startsWith('dodo')).map((k) => this.mark[k]); this.dodos.push(this.mark.ours); this.tableau();
  }
  lune() { const l = this.lun = objet('lune', { rim: 0.35, emissive: 0x4a4028 }); l.mesh.material.uniforms.uProbe.value.set(1.5, 1.45, 1.3); l.mesh.material.uniforms.uFogMax = { value: 0 }; l.scale.setScalar(7); l.position.set(0.42, 0.42, 0.55).normalize().multiplyScalar(90); l.lookAt(0, 0, 0); this.root.add(l); }
  heure(k) {
    this.k = k; const [a, b] = HEURES, L = (n, o) => o.value.set(a[n][0] + (b[n][0] - a[n][0]) * k, a[n][1] + (b[n][1] - a[n][1]) * k, a[n][2] + (b[n][2] - a[n][2]) * k), M = (n, o) => o.value.lerpColors(a[n], b[n], k), u = this.cl.material.uniforms;
    L('s', G.uL0); L('c', G.uL1); L('l', G.uL2); M('fa', G.uFogA); M('fb', G.uFogB); M('h', u.uH); M('m', u.uM); M('b', u.uB); M('t', u.uTn); M('ci', G.uSky); M('so', G.uGround); M('sl', G.uSun); if (this.mats.lampe) M('em', this.mats.lampe.uniforms.uEmi);
  }
  start() { this.game.audio.reverb(0.9, 0.06, 0.65); }
  entre() { const g = this.game; this.force = borne((g.save.d.force || 0.85) * (g.vr ? 0.88 : 1), 0.55, 1.15); g.audio.playMusic('foret'); g.audio.playAmb('foret', 0.9); g.audio.play('depart'); g.hud.dit('Le Bois Dormant', { titre: true, dur: 2.4 }); g.hud.dit('Un singe va devenir un cauchemar. Ne le laisse pas te toucher !', { dur: 4 }); this.sec = -1; }

  // --- qui joue ? ---
  liste() { const L = this.game.net.cibles().map((c) => ({ id: c.id, nom: c.local ? this.game.save.d.nom : c.nom, head: c.head, v: c.v, c })); for (const b of this.bots) L.push({ id: b.id, nom: b.nom, head: b.av.head, v: b.av.vel, bot: b }); return L; }
  estPris(id) { return this.inf.has(id); }
  menaces(b) { void b; const L = []; for (const q of this.T) if (this.inf.has(q.id)) L.push(q.head); return L; }
  proies(b) { return this.T.filter((q) => !this.inf.has(q.id) && (!q.cache || q.head.distanceTo(b.av.head) < 2.6)); }
  visee(id) { let n = 0; for (const b of this.bots) if (b.proie === id && this.inf.has(b.id)) n++; return n; }
  nomDe(id) { return this.T.find((q) => q.id === id)?.nom || 'Quelqu’un'; }

  // --- la partie (menée par le chef) ---
  peuple() { const n = this.game.net.cibles().length, veut = borne(TOTAL - n, 0, BOTS.length); while (this.bots.length > veut) this.retire(this.bots[this.bots.length - 1]); for (let i = 0; this.bots.length < veut && i < BOTS.length; i++) if (!this.bots.some((b) => b.i === i)) { const b = this.nouveau(i), m = this.at('naissance' + ((i * 2 + (this.deca ??= al() * 10 | 0)) % 10)); b.naît(m.p, m.yaw); } }
  nouveau(i) { const b = new Bot(this, i); this.bots.push(b); b.zone = this.lancables.cible({ position: b.p, rayon: 0.34, haut: 0.7, touche: () => { if (this.chef) b.etourdi = 3.2; else this.game.net.evt('etourdi', { i }); this.game.audio.play('etourdi', { pos: b.av.head }); return true; } }); return b; }
  retire(b) { this.bots.splice(this.bots.indexOf(b), 1); this.lancables.cibles.splice(this.lancables.cibles.indexOf(b.zone), 1); b.dispose(); }
  prepare() { this.ph = 0; this.t = ATTENTE; this.guerit(); this.peuple(); }
  lance() {
    this.peuple(); this.T = this.liste(); this.manche++; this.ph = 1; this.t = DUREE; this.dernier = -1; const L = this.T.filter((q) => q.id !== this.premier), q = L[al() * L.length | 0] || this.T[0]; this.premier = q.id; this.prep = 4; if (q.bot) q.bot.fige = 4; this.par = -1; this.infecte(q.id, -1);
  }
  finit() { this.ph = 2; this.t = FIN; this.sec = -1; this.bilan(); }
  touche(par, id) { if (!this.chef || this.ph !== 1 || this.inf.has(id) || !this.inf.has(par) || this.prep > 0) return; this.pts.set(par, (this.pts.get(par) || 0) + 1); if (this.T.filter((q) => !this.inf.has(q.id)).length === 1) this.dernier = id; const b = this.bots.find((x) => x.id === id); if (b) b.fige = 1.3; this.par = par; this.infecte(id, par); if (this.dernier >= 0) this.finit(); }

  // --- ce que tout le monde voit et entend ---
  infecte(id, par) {
    if (this.inf.has(id)) return; this.inf.add(id); const g = this.game, q = this.T?.find((x) => x.id === id), moi = id === g.net.moi.id; if (q) { g.audio.play('infecte', { pos: moi ? null : q.head, vol: 1 }); g.fx.gerbe(q.head, 26, { sorte: 0, vit: 1.6, haut: 1.8, taille: 0.11, couleur: [0x8a2be2, 0xff3060, 0x30103c], gravite: 1.2, vie: 1.1 }); const av = moi ? g.me : q.bot ? q.bot.av : q.c?.avatar; if (av) { av.material.uniforms.uFlash.value = 1; if (!moi) av.setLook(CAUCHEMAR_N); } }
    if (moi) { this.essai = CAUCHEMAR; g.look(); g.player.setSpeed(true); this.bord = 1; for (const i of [0, 1]) g.haptique(i, 1, 300); g.hud.vide(); g.hud.dit(par < 0 ? 'Tu es le premier cauchemar ! Attrape tous les autres.' : `${this.nomDe(par)} t’a eu ! Tu es un cauchemar : attrape les autres.`, { dur: 3.6, couleur: COUL.rouge }); if (par >= 0) this.quand = DUREE - this.t; }
    else if (par === g.net.moi.id) { g.save.gain(8); this.eus = (this.eus || 0) + 1; g.audio.play('touche_joueur'); g.haptique(0, 0.8, 120); g.haptique(1, 0.8, 120); g.hud.dit(`Tu as eu ${this.nomDe(id)} !`, { dur: 1.8, couleur: COUL.or }); } else if (par < 0) g.hud.dit(`${this.nomDe(id)} devient un cauchemar. Fuis !`, { dur: 3, couleur: COUL.rouge }); this.sec = -1; this.tableau();
  }
  surLook(j) { if (this.inf.has(j.id)) j.singe?.av.setLook(CAUCHEMAR_N); }
  guerit() { const g = this.game, moi = this.inf.has(g.net.moi.id); this.inf.clear(); for (const b of this.bots) b.habille(b.look); for (const q of g.net.cibles()) if (!q.local) { const j = g.net.J.get(q.id); if (j) j.singe?.habille(j.look); } if (moi) { this.essai = null; g.look(); g.player.setSpeed(false); } this.bord = 0; this.eus = 0; this.quand = 0; this.dernier = -1; this.sec = -1; this.tableau(); }
  bilan() { // récompenses, et des singes plus ou moins forts la prochaine fois
    const g = this.game, d = g.save.d, id = g.net.moi.id, pris = this.inf.has(id); g.audio.play('reveil', { vol: 0.8 }); let n = 0, t = ''; if (!pris) { n = 60; t = 'Le réveil sonne : tu as échappé au cauchemar !'; d.gagne.foret = (d.gagne.foret || 0) + 1; d.force = borne((d.force || 0.85) + 0.05, 0.6, 1.15); g.fx.confettis(_v.copy(g.player.head).addScaledVector(g.net.moi.regard, 1.2)); g.audio.play('gagne'); g.save.point(60); }
    else if (this.dernier === id) { n = 40; t = 'Tu as été le dernier à te faire prendre. Bravo !'; } else if (this.premier === id && this.dernier >= 0) { n = 40; t = 'Tu as attrapé tout le monde !'; g.audio.play('gagne'); } else { n = 10; t = this.dernier >= 0 ? `Tout le monde est pris. Dernier debout : ${this.nomDe(this.dernier)}.` : 'Le réveil sonne ! Certains ont échappé au cauchemar.'; g.audio.play('perdu', { vol: 0.6 }); } if (pris && this.quand > 0 && this.quand < 40 && this.premier !== id) d.force = borne((d.force || 0.85) - 0.07, 0.6, 1.15); this.force = borne(d.force * (g.vr ? 0.88 : 1), 0.55, 1.15);
    n = g.save.gain(n); g.hud.vide(); g.hud.dit(`${t}\n+${n} grains de sable${g.save.mention}`, { dur: 5, couleur: COUL.or }); this.tableau();
  }
  tableau() { // le panneau des joueurs, près de la porte du retour
    const T = this.T || this.liste(); this.tab.refait((c, W, H) => {
      c.fillStyle = '#24224d'; c.fillRect(0, 0, W, H); c.fillStyle = COUL.or; c.font = police(TITRE, 52); c.fillText('Le Bois Dormant', W / 2, 48); c.font = police(TEXTE, 27); c.fillStyle = COUL.lavande; c.fillText(this.ph === 1 ? 'Partie en cours' : this.ph ? 'Partie finie' : 'La partie va commencer', W / 2, 92);
      T.slice(0, 8).forEach((q, i) => { const y = 142 + i * 42, p = this.inf.has(q.id); c.fillStyle = p ? 'rgba(200,40,110,.34)' : 'rgba(255,255,255,.07)'; rond(c, 34, y - 19, W - 68, 37, 12); c.fill(); c.textAlign = 'left'; c.font = police(FORT, 26); c.fillStyle = q.bot ? COUL.creme : COUL.or; c.fillText(q.nom, 54, y + 1); c.textAlign = 'right'; c.font = police(TEXTE, 24); c.fillStyle = p ? COUL.rose : COUL.vert; const n = this.pts.get(q.id) || 0; c.fillText((p ? 'cauchemar' : 'endormi') + (n ? `   ${n} touché${n > 1 ? 's' : ''}` : ''), W - 54, y + 1); c.textAlign = 'center'; });
    });
  }
  affiche() { const g = this.game, s = Math.max(0, Math.ceil(this.t)), T = this.T, n = T.length - this.inf.size, m = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (this.ph === 0) g.hud.but(`La partie commence dans ${s} s`); else if (this.ph === 1) g.hud.but(this.inf.has(g.net.moi.id) ? `Attrape les singes : ${n} encore libre${n > 1 ? 's' : ''} · ${m}` : `Échappe aux cauchemars : ${n} encore libre${n > 1 ? 's' : ''} · ${m}`); else g.hud.but(`Nouvelle partie dans ${s} s`); }

  // --- à chaque image ---
  update(dt) {
    super.update(dt); const g = this.game, P = g.player, moi = g.net.moi.id, chef = this.chef; this.age += dt;
    if (chef !== this.etaitChef) { if (chef) for (const b of this.bots) b.reprend(); else for (const b of this.bots) { b.sim = false; b.file.length = 0; } if (this.etaitChef === null && chef) this.peuple(); if (this.etaitChef === true && !chef) { this.garde_ = g.time + 1.5; g.net.evt('relais', this.etatReseau()); } this.etaitChef = chef; }
    if (this.legs) this.herite(); if (this.repris > 0 && (this.repris -= dt) <= 0 && chef) for (const b of this.bots) b.reprend();
    this.T = this.liste(); this.tf = (this.tf || 0) - dt; if (this.tf < 0) { this.tf = 0.2; this.feuilles(); } else for (const q of this.T) q.cache = this.caches?.has(q.id);
    this.t -= dt; if (this.prep > 0) this.prep -= dt; if (chef && !g.net.renoue) { if (this.ph === 0) { if (this.t <= 0) this.lance(); } else if (this.ph === 1) { if (this.t <= 0) this.finit(); else if (this.T.every((q) => this.inf.has(q.id))) this.finit(); else if (!this.T.some((q) => this.inf.has(q.id))) this.prepare(); } else if (this.t <= 0) this.prepare(); }
    for (const b of this.bots) b.update(dt); if (this.ph === 1 && this.prep <= 0) this.contacts(chef, moi);
    const s = Math.ceil(this.t); if (s !== this.sec) { this.sec = s; this.affiche(); if (this.ph === 0 && s <= 3 && s > 0) g.audio.play('tic', { vol: 0.8 }); if (this.ph === 1 && s === 30) { g.hud.dit('Plus que 30 secondes !', { dur: 2 }); g.audio.playMusic('poursuite'); } if (this.ph === 1 && s <= 5 && s > 0) g.audio.play('tic', { vol: 0.9, rate: 1.2 }); if (this.ph !== 1 && g.audio.musicName === 'poursuite') g.audio.playMusic('foret'); }
    // couleurs, peur, petites vies de la forêt
    const n = this.T.length, but = this.ph === 1 && n > 1 ? (this.inf.size - 1) / (n - 1) : 0; if (Math.abs(this.k - but) > 0.002) this.heure(this.k + Math.sign(but - this.k) * Math.min(Math.abs(but - this.k), dt * 0.12));
    if (this.ph === 1 && !this.inf.has(moi)) { let d = 99; for (const h of this.menaces()) d = Math.min(d, h.distanceTo(P.head)); this.peur.update(dt, d, 8); } else { this.bord = Math.max(this.inf.has(moi) ? 0.22 : 0, (this.bord || 0) - dt * 0.8); g.voile.bord(0x7a1fd0, this.bord); }
    for (const q of this.T) if (this.inf.has(q.id) && (q.id !== moi || al() < 0.25) && al() < dt * 14) g.fx.spawn(_v.copy(q.head).add(_w.set(al() - 0.5, -0.5 * al(), al() - 0.5).multiplyScalar(0.4)), _w.set(0, 0.35, 0), { sorte: 0, vie: 0.9, taille: 0.07, couleur: al() < 0.5 ? 0x7a1fd0 : 0x2a0c3a });
    if (al() < dt * 5) g.fx.spawn(_v.set(P.head.x + (al() - 0.5) * 18, 0.4 + al() * 3.4, P.head.z + (al() - 0.5) * 18), _w.set((al() - 0.5) * 0.4, (al() - 0.4) * 0.2, (al() - 0.5) * 0.4), { sorte: 0, vie: 3.5, taille: 0.035, couleur: 0xffe68a }); this.zz -= dt; if (this.zz < 0) { this.zz = 0.7 + al(); const m = this.dodos[al() * this.dodos.length | 0]; if (m && m.p.distanceTo(P.head) < 15) { g.fx.zzz(_v.copy(m.p)); if (al() < 0.3) g.audio.play('ronfle', { pos: m.p, vol: 0.5, rate: 0.75 }); } }
    if (g.etat === 'jeu' && !g.occupe) { _v.copy(P.head).applyMatrix4(this.inv); if (Math.abs(_v.x) < 0.8 && Math.abs(_v.y) < 1.4 && _v.z < 0.34 && _v.z > -1) g.rentrer(); }
  }
  // caché dans un feuillage ? les singes ordinateurs ne te voient plus, sauf de tout près
  feuilles() { this.caches = new Set(); const g = this.game, F = this.j.feuilles || []; for (const q of this.T) { const h = q.head; q.cache = F.some((f) => (h.x - f[0]) ** 2 + ((h.y - f[1]) * 1.25) ** 2 + (h.z - f[2]) ** 2 < f[3] * f[3]); if (q.cache) this.caches.add(q.id); } const c = this.caches.has(g.net.moi.id); if (c !== this.moiCache) { this.moiCache = c; const p = g.player; if (p.v.length() > 0.6) { g.audio.play('herbe', { vol: 0.9, rate: 0.9 }); g.fx.gerbe(p.head, 9, { sorte: 3, vit: 1.1, haut: 0.7, vie: 1.4, taille: 0.05, gravite: 1.6, frein: 1.4, couleur: [0x4c9a8c, 0x6f79cf, 0x8d5fc0] }); } if (c && !this.ditCache && !this.inf.has(g.net.moi.id)) { this.ditCache = true; g.hud.dit('Caché dans les feuilles, on te voit beaucoup moins !', { dur: 3 }); } } }
  contacts(chef, moi) {
    const g = this.game, P = g.player, corps = (p, h) => { const y = borne(p.y, h.y - 0.45, h.y + 0.08); return Math.hypot(p.x - h.x, p.y - y, p.z - h.z); };
    if (chef) for (const b of this.bots) { if (!this.inf.has(b.id) || b.etourdi > 0 || b.fige > 0) continue; for (const q of this.T) if (!this.inf.has(q.id) && (corps(b.av.head, q.head) < 0.46 || b.av.hands.some((h) => corps(h.p, q.head) < 0.24))) { this.touche(b.id, q.id); break; } }
    if (this.inf.has(moi) && !g.occupe) for (const q of this.T) { if (this.inf.has(q.id)) continue; const ok = P.flat ? corps(P.head, q.head) < 0.85 || P.hands.some((h) => corps(h.last, q.head) < 0.32) : P.hands.some((h) => h.tracked && corps(h.last, q.head) < 0.26) || corps(P.head, q.head) < 0.34; if (!ok) continue; if (chef) this.touche(moi, q.id); else if (g.time - (this.dem?.[q.id] || -9) > 0.5) { (this.dem ??= {})[q.id] = g.time; g.net.evt('touche', { id: q.id }); } }
  }
  tombe() { this.game.replace(); }

  // --- à plusieurs ---
  etatReseau() { return { ph: this.ph, t: Math.round(this.t * 10) / 10, i: [...this.inf], n: this.manche, d: this.dernier, u: this.premier ?? -1, a: this.par ?? -1, s: [...this.pts].slice(0, 16), b: this.bots.map((b) => [b.i, b.etatNet()]) }; }
  // l'hôte du salon est parti : les numéros des joueurs ont changé
  renumerote(f) { const I = [...this.inf].map(f), S = [...this.pts].map(([i, n]) => [f(i), n]); this.inf.clear(); this.pts.clear(); for (const i of I) if (i >= 0) this.inf.add(i); for (const [i, n] of S) if (i >= 0) this.pts.set(i, n); for (const k of ['premier', 'dernier', 'par']) if (this[k] >= 0) this[k] = f(this[k]); }
  recoit(d) {
    if (this.etaitChef === true && !this.chef) return; // on vient de céder la place : notre partie part d'abord chez le nouveau chef (« relais »)
    if (![0, 1, 2].includes(d.ph) || !Array.isArray(d.i) || !Array.isArray(d.b) || (d.ph === 0 && this.ph && this.game.time < this.garde_)) return; this.T = this.liste(); this.prep = 0; if (Number.isFinite(d.t)) this.t = borne(d.t, -1, 400); if (Array.isArray(d.s)) for (const e of d.s.slice(0, 16)) if (Array.isArray(e) && Number.isFinite(e[0]) && Number.isFinite(e[1])) this.pts.set(e[0], e[1]);
    const la = new Set(); for (const e of d.b.slice(0, BOTS.length)) { if (!Array.isArray(e) || !BOTS[e[0]] || la.has(e[0])) continue; la.add(e[0]); const b = this.bots.find((x) => x.i === e[0]) || this.nouveau(e[0]); b.sim = false; b.recu(e[1]); b.p.copy(b.av.head).y -= 0.56; } for (const b of [...this.bots]) if (!la.has(b.i)) this.retire(b);
    if (d.ph !== this.ph) { const av = this.ph; this.ph = d.ph; this.sec = -1; if (d.ph === 0 || (d.ph === 1 && av === 2)) this.guerit(); if (Number.isFinite(d.u)) this.premier = d.u; if (Number.isFinite(d.d)) this.dernier = d.d; if (d.ph === 2 && av === 1) { for (const id of d.i) if (Number.isFinite(id)) this.infecte(id, d.a); this.bilan(); } this.tableau(); }
    if (d.ph === 1) { this.T = this.liste(); for (const id of d.i.slice(0, 16)) if (Number.isFinite(id) && !this.inf.has(id)) this.infecte(id, d.i.length === 1 ? -1 : Number.isFinite(d.a) ? d.a : 99); }
  }
  // celui qui menait la partie la confie au nouveau chef (l'hôte qui revient, par exemple) : elle continue
  herite() { const d = this.legs; this.legs = null; if (!this.chef || this.age > 7) return; for (const b of this.bots) b.file.length = 0; this.recoit(d); for (const b of this.bots) { b.vu = 1; b.sim = false; b.fige = 0.4; } this.repris = 0.35; }
  evenement(k, d, j) { if (k === 'relais') { this.legs = d; return; } if (!this.chef) return; if (k === 'touche') { const a = this.T?.find((q) => q.id === j.id), b = this.T?.find((q) => q.id === d.id); if (a && b && a.head.distanceTo(b.head) < 3.2) this.touche(j.id, d.id); } else if (k === 'etourdi') { const b = this.bots.find((x) => x.i === d.i); if (b) b.etourdi = 3.2; } }
  dispose() { const g = this.game; for (const b of this.bots) b.dispose(); this.bots.length = 0; if (this.essai) { this.essai = null; g.look(); } g.player.setSpeed(false); g.voile.bord(0, 0); super.dispose(); }
}
const CAUCHEMAR_N = { motif: 8 };
