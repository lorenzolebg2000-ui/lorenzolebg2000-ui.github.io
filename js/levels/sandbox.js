// « Le Bac à sable » : pas de but et pas de chrono. On appelle des bots, on les attrape, et on les jette dans les machines.
// On peut aussi prendre le corps d'un monstre. À plusieurs, chacun a ses trois bots, et tout le monde se sert des mêmes machines.
import * as THREE from 'three';
import { Level } from '../core/level.js';
import { adresse, json } from '../core/fichiers.js';
import { ciel } from '../core/sky.js';
import { objets } from '../core/cosmetiques.js';
import { newHit } from '../core/world.js';
import { poseSure } from '../core/singes.js';
import { Dessin, Bouton, panneau, police, rond, COUL, TITRE, TEXTE, FORT } from '../core/ui3d.js';
import { Sang, Giclures, LAMPES, DECOR } from '../entities/sang.js';
import { Morceaux } from '../entities/morceaux.js';
import { Bete, chargeBete, ECHELLE } from '../entities/bete.js';
import { Carnage } from '../entities/carnage.js';
import { Graphe } from '../entities/graphe.js';
import { Cobayes, MAX } from '../entities/cobaye.js';
import { ENGINS } from '../entities/engins.js';
import { ENGINS2, BRUITS } from '../entities/engins2.js';
import { Gadgets } from '../entities/gadgets.js';
import { Fins } from '../entities/fins.js';
import { Buches } from '../entities/buche.js';
import { Avis } from '../entities/avis.js';
import { policesHorreur } from '../entities/ecrits.js';
import { tourbillon } from '../entities/portes.js';
import { PEAUX, LISTE_PEAUX, possede } from '../entities/peaux.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _c = V(), _d = V(), _f = V(), _h = newHit(), BAS = V(0, -1, 0), al = Math.random, h2 = () => al() * 2 - 1, borne = (x, a, b) => Math.min(b, Math.max(a, x)), r2 = (x) => Math.round(x * 100) / 100, r3 = (x) => Math.round(x * 1000) / 1000;
const MOTS = { presse: ['SPLATCH !', '#ff5a3a'], broyeur: ['SCROUNCH !', '#ff8a2a'], scie: ['ZZZIIP !', '#8ae06a'], lave: ['PSCHHHH !', '#ff9a3a'], cible: ['EN PLEIN DANS LE MILLE !', '#ffd24a'], bete: ['DÉCHIQUETÉ !', '#ff3a2a'], griffe: ['DÉCHIQUETÉ !', '#ff3a2a'], robot: ['DÉCOUPÉ !', '#3fd0c4'], bombe: ['BOUM !', '#ffb030'], buche: ['BOUM !', '#7dffd0'],
  guillotine: ['TCHAC !', '#ff5a3a'], marteau: ['BONK !', '#c79bff'], plante: ['MIAM !', '#8ae06a'], mixeur: ['SMOOTHIE !', '#ff8a2a'], grillepain: ['DING ! TROP CUIT !', '#ffc44d'], fusee: ['FEU D’ARTIFICE !', '#ff7ab0'], tapette: ['CLAC !', '#ffd24a'], boule: ['STRIKE !', '#cfe0ff'], eclair: ['BZZZZZT !', '#7cc0ff'], rouleau: ['CRÊPE !', '#ffc44d'] };
const MOI = { presse: 'Tu t’es fait aplatir !', broyeur: 'Tu es passé au broyeur !', scie: 'Coupé en deux !', lave: 'Tu as fondu dans la lave !', cible: 'En plein dans la cible !', griffe: 'Un monstre t’a déchiqueté !', bombe: 'Boum ! Tu étais trop près de la bombe.', buche: 'Boum ! Une bûche explosive…',
  guillotine: 'Tu as perdu la tête !', marteau: 'BONK ! En plein sur la tête !', plante: 'La plante t’a mangé tout cru !', mixeur: 'Te voilà en smoothie !', grillepain: 'Ding ! Tu es trop cuit.', fusee: 'Tu as explosé dans le ciel !', tapette: 'Le fromage, c’était un piège !', boule: 'La boule t’a envoyé valser !', eclair: 'Tu as pris la foudre !', rouleau: 'Tu es plat comme une crêpe !' };
const DROLES = { mixeur: 'mixeur', plante: 'croc', eclair: 'eclair', rouleau: 'os', boule: 'choc', marteau: 'choc', tapette: 'clac', guillotine: 'lame', fusee: 'boum', grillepain: 'ding' }; // le bruit quand c'est nous qui y passons
const vec = (a, max = 60) => Array.isArray(a) && a.length === 3 && a.every((x) => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= max);
const image = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = adresse(src); });
export default class Sandbox extends Level {
  async load() {
    const g = this.game, d = g.save.d; this.coton = !(d.sang && d.avertiMonstre); g.save.d.vuSable = true;
    const [, , tex, atlas, , j, , ...im] = await Promise.all([this.decor({ echelle: 3, teintes: { sable_mouille: 0xd4c2ae }, side: { brins: THREE.DoubleSide } }), objets(), chargeBete(), Sang.charge(), policesHorreur(), json('assets/niveaux/sandbox.json'), Promise.race([g.audio.horreur(), new Promise((ok) => setTimeout(ok, 4000))]), ...['doudou', ...LISTE_PEAUX].map((p) => image(`assets/images/peau_${p}.webp`))]); this.im = im;
    this.ambiance({ brumeA: 0xcfe6ff, brumeB: 0x9fd0ff, dens: 0.006, max: 0.9, ciel: 0xffffff, sol: 0xd9b98a, soleil: 0xfff0d0, dir: [-0.5, 0.74, 0.46], sat: 1.05 }); this.root.add(ciel({ haut: 0x3f8fe0, milieu: 0x8cc8f6, bas: 0xdff0fb, etoiles: 0, nuages: 0.9, tn: 0xffffff }));
    this.graphe = new Graphe(j); this.nids = this.graphe.perches; this.ph = 1; this.force = 0.9; this.alea = 0.5; this.marge = 2.2; this.peurs = []; this.lieux = []; this.n = 0; this.tm = 0; this.repos = 0; this.peau = null; this.tir = null; this.dansCanon = false; this.corps_ = new Map(); this.vus = new WeakMap(); this.caches = new Map(); this.scene = -1; this.ecrit = ''; this.reprise = 'depart'; this.tr = 0; this.tMot = -9;
    this.sang = new Sang(this, atlas, this.coton); this.sang.uBrille.value = 0.16; this.sang.uVif.value = 1.7; /* en plein soleil, sur du sable : plus rouge et moins brillant */ this.giclures = new Giclures(this, atlas); this.MO = [new Morceaux(this, tex.chair, false), new Morceaux(this, tex.chair, true)]; this.morceaux = this.MO[this.coton ? 1 : 0]; this.carnage = new Carnage(this); this.fins = new Fins(this);
    this.gadgets = new Gadgets(this); this.cobayes = this.lancables = new Cobayes(this); this.engins = [...ENGINS, ...ENGINS2].map((E, i) => new E(this, i)); [this.presse, this.broyeur, , , this.canon] = this.engins; this.E = Object.fromEntries(this.engins.map((e) => [e.nom, e])); this.siege_ = null; this.slot_ = 0; this.td = 0; g.audio.prepare(...BRUITS);
    this.buches = new Buches(this, { boules: this.gadgets.boules, cibles: () => this.proies_().map((q) => q.h), dis: (k, d) => this.dis({ ...d, k: 'u' }), boum: (o, p) => { this.dis({ k: 'v', n: o.n, p: p.toArray().map(r2) }); this.gadgets.souffle(p, 'buche', true); } }); await this.buches.pret;
    this.modeles = ['lave', 'bucheron'].map((peau) => { const b = new Bete(g, { peau }); b.montre(false); return b; }); // jamais montrés : ils servent à préparer les pelages avant le premier déguisement
    this.console(); this.vestiaire(); const m = this.at('retour'), o = tourbillon(0x3a5bc0, 0xcfe0ff, m.s.x, m.s.y); this.pose(o, 'retour', 0, 0, 0.02); this.inv = new THREE.Matrix4().compose(m.p, m.q, V(1, 1, 1)).invert(); this.porte = m; const e = this.at('affiche_retour'); this.pose(panneau('Retour au lobby', { w: e.s.x, h: e.s.y, px: 512 }), 'affiche_retour', 0, 0, 0.01);
    this.root.traverse((x) => { if (x.isMesh && x.visible && !x.isInstancedMesh && ![this.sang.mesh, this.sang.film, this.sang.vol, this.giclures.o].includes(x)) x.layers.enable(DECOR); });
  }
  // la grande console, la même dans les deux bacs : appeler des bots, les enlever, tout nettoyer
  console() {
    const g = this.game; this.ecrans = []; this.bAppel = []; this.bRobot = []; this.bSang = []; ['console', 'console2'].forEach((nom, s) => {
      const m = this.at(nom), o = new THREE.Group(); o.position.copy(m.p); o.quaternion.copy(m.q); this.root.add(o); const e = new Dessin({ w: 2.2, h: 0.66, px: 900 }); e.position.set(0, 0.42, 0.012); o.add(e); this.ecrans.push(e);
      const B = (t, x, y, w, h, c, f, encre = COUL.nuit, size = 0.42) => { const b = new Bouton(g, { w, h, d: 0.07, texte: t, couleur: c, encre, presse: f, portee: 5, size, delai: 0.35 }); b.position.set(x, y, 0.06); o.add(b); return b; };
      this.bAppel.push(B('Appeler un bot', -0.63, -0.12, 0.93, 0.32, COUL.vert, () => this.cobayes.appelle(s), COUL.nuit, 0.37)); this.bRobot.push(B('Robot-scie', 0.21, -0.12, 0.63, 0.32, '#3fd0c4', () => this.gadgets.appelleRobot(s))); B('Bombe', 0.86, -0.12, 0.5, 0.32, COUL.or, (i) => this.gadgets.appelleBombe(i, s)); B('Enlever mes bots', -0.74, -0.52, 0.7, 0.24, COUL.rose, () => this.cobayes.enleve()); B('Tout nettoyer', 0, -0.52, 0.7, 0.24, COUL.bleu, () => { this.dis({ k: 'n' }); this.nettoie(); }); this.bSang.push(B('', 0.74, -0.52, 0.7, 0.24, '#c8202a', () => { if (this.avis) return; const d = g.save.d; d.sang = !d.sang; g.save.write(); this.regleSang(d.sang); }, COUL.creme));
    }); this.ecritSang();
  }
  ecritSang() { for (const b of this.bSang) b.texte(this.coton ? 'Sang : non' : 'Sang : oui', this.coton ? '#e8dcc4' : '#c8202a', this.coton ? COUL.nuit : COUL.creme); }
  // où l'on renaît : dans le même bac
  naissance(z) { return 'naissance' + (z < -15 ? 8 + (al() * 4 | 0) : al() * 8 | 0); }
  // les corps que l'on peut prendre
  vestiaire() {
    const g = this.game, m = this.at('vestiaire'), o = new THREE.Group(); o.position.copy(m.p); o.quaternion.copy(m.q); this.root.add(o); const t = panneau('CHOISIS TON CORPS', { w: 3.4, h: 0.34, px: 900, bg: null, fg: COUL.creme, size: 0.7 }); t.position.set(0, 0.7, 0.012); o.add(t);
    this.cartes = [null, ...LISTE_PEAUX].map((id, i) => { const n = LISTE_PEAUX.length + 1, pas = 5.016 / n, c = new Dessin({ w: pas * 0.945, h: 1.24, px: 420 }); c.position.set((i - (n - 1) / 2) * pas, -0.16, 0.014); o.add(c); c.id_ = id; g.interact.zone(c, V(pas * 0.48, 0.62, 0.05), () => this.devient(id), { aide: id ? PEAUX[id].nom : 'Redevenir un doudou', portee: 5.5 }); return c; }); this.dessineCartes();
  }
  dessineCartes() {
    const s = this.game.save; this.cartes.forEach((k, i) => { const id = k.id_, X = id ? PEAUX[id] : { nom: 'Doudou', couleur: COUL.or }, ok = !id || possede(s, id), porte = this.peau === id; k.refait((c, W, H) => {
      c.fillStyle = porte ? '#fff4dc' : '#2c2a5c'; rond(c, 5, 5, W - 10, H - 10, 34); c.fill(); c.lineWidth = porte ? 13 : 6; c.strokeStyle = X.couleur; c.stroke(); const im = this.im[i], h = H * 0.7; const f = c.createRadialGradient(W / 2, H * 0.4, 10, W / 2, H * 0.4, W * 0.5); f.addColorStop(0, porte ? '#ffe9b8' : '#5a56a8'); f.addColorStop(1, porte ? 'rgba(255,233,184,0)' : 'rgba(60,56,120,0)'); c.fillStyle = f; c.fillRect(12, 12, W - 24, H * 0.72); if (im) { const e = Math.min(W * 0.92 / im.width, h / im.height); if (!ok) c.globalAlpha = 0.55; c.drawImage(im, W / 2 - im.width * e / 2, H * 0.4 - im.height * e / 2, im.width * e, im.height * e); c.globalAlpha = 1; }
      c.fillStyle = porte ? COUL.nuit : COUL.creme; c.font = police(TITRE, 44); c.fillText(X.nom, W / 2, H * 0.83, W * 0.9); c.font = police(FORT, 30); c.fillStyle = porte ? '#2f8f3a' : ok ? COUL.lavande : COUL.or; c.fillText(porte ? 'C’est toi !' : ok ? 'Touche pour le porter' : `Niveau ${X.niveau} ou Exclusif`, W / 2, H * 0.92, W * 0.92);
      if (!ok) { const x = W / 2, y = H * 0.4; c.fillStyle = COUL.or; rond(c, x - 46, y - 8, 92, 74, 14); c.fill(); c.lineWidth = 15; c.strokeStyle = COUL.or; c.beginPath(); c.arc(x, y - 8, 30, Math.PI, 0); c.stroke(); c.fillStyle = COUL.nuit; c.beginPath(); c.arc(x, y + 22, 10, 0, 7); c.fill(); c.fillRect(x - 4, y + 22, 8, 22); } }); });
  }
  debloque() { this.dessineCartes(); }

  start() { const g = this.game; g.audio.reverb(1.4, 0.05, 0.5); if (!g.save.d.avertiMonstre) { const m = this.at('depart').p; this.avis = new Avis(this, { p: V(m.x, m.y + 0.86, m.z - 1.2), texte: 'Ici, les machines mettent les bots en morceaux : c’est très violent. C’est fait pour les grands. Si tu es petit ou si tu n’aimes pas le sang, joue sans.', suite: (s) => { this.avis = null; this.regleSang(s); this.affiche(true); this.conseils(); } }); } this.boutonTel(); this.affiche(true); }
  entre() { const g = this.game; g.audio.playMusic('moutons'); g.audio.playAmb('jour', 1); if (!this.avis) { g.hud.dit('LE BAC À SABLE', { titre: true, dur: 2, couleur: COUL.or }); this.conseils(); } this.affiche(true); }
  conseils() { const g = this.game; g.hud.dit('Appelle des bots avec la console bleue', { dur: 3 }); g.hud.dit(g.vr ? 'Serre la poignée pour attraper un bot, et jette-le dans une machine !' : g.tactile ? 'Touche un bot pour l’attraper, touche encore pour le lancer dans une machine !' : 'Clic : attraper un bot. Encore un clic : le lancer dans une machine !', { dur: 4 }); }
  // avec ou sans sang : ça change tout de suite
  regleSang(on) { const g = this.game, S = this.sang; if (this.carnage.enCours) this.carnage.finit(true); this.fins.efface(); this.coton = !on; S.coton = !on; S.mesh.visible = S.film.visible = S.vol.visible = on; this.morceaux = this.MO[on ? 0 : 1]; for (const b of [g.bete, ...[...g.net.J.values()].map((j) => j.singe?.bete)]) if (b) b.av.material.uniforms.uCoton.value = on ? 0 : 1; this.ecritSang(); }
  nettoie() { const g = this.game; this.fins.efface(); this.gadgets.nettoie(); this.buches.nettoie(); for (const e of this.engins) e.vide?.(); g.audio.play('vidange', { vol: 0.6, rate: 1.5 }); g.bete && (g.bete.sangV = 0.1); const z = g.player.head.z < -15 ? -25 : 0; for (let i = 0; i < 24; i++) g.fx.spawn(_a.set(h2() * 9, 0.4 + al(), z + h2() * 9), _b.set(h2() * 0.4, 0.8 + al(), h2() * 0.4), { sorte: 1, vie: 1.4, taille: 0.09, couleur: al() < 0.5 ? 0xbfe8ff : 0xffffff }); g.hud.dit('Tout est propre !', { dur: 1.2, couleur: COUL.bleu }); }

  // --- changer de corps ---
  devient(id) {
    const g = this.game, P = g.player, s = g.save; if (this.peau === id || !this.vivant() || this.repos > 0) return false; if (id && !possede(s, id)) { g.audio.play('erreur'); g.hud.dit(`${PEAUX[id].nom} : arrive au niveau ${PEAUX[id].niveau}, ou va au palais Exclusif, dans le lobby.`, { dur: 3.4, couleur: PEAUX[id].couleur }); return false; }
    const f = V().copy(P.head); f.y -= P.corps.yeux; const vole = P.vole; g.lache(0); g.lache(1); g.magie.taille = 0; if (id) { g.costume(new Bete(g, { local: true, peau: id })); P.taille(ECHELLE, { vit: PEAUX[id].vit || 5.9, saut: 6.9, griffes: true }); P.maxJump = 7.7; P.jumpMul = 1; s.d.peau = id; s.write(); } else { g.costume(null); P.taille(1); P.setSpeed(false); }
    P.teleport(f); P.vole = vole; this.peau = id; this.repos = 0.6; this.boutonTel(); this.dessineCartes(); this.dis({ k: 'f', p: id }); g.net.envoieLook(); g.audio.play(id ? 'rugit' : 'plop', { vol: id ? 0.8 : 1 }); g.bete?.gronde(1.4, 1); g.fx.gerbe(_a.copy(f).setY(f.y + 0.5), 22, { sorte: 0, vit: 2, haut: 1.6, taille: 0.2, couleur: id ? 0x4a3a44 : 0xffe9c8 });
    if (id) g.hud.vide(); if (id) g.hud.dit(g.vr ? 'Frappe un bot avec tes griffes pour le déchiqueter. Serre la poignée pour l’attraper.' : g.tactile ? 'Touche un bot : coup de griffe. Bouton Attraper : le prendre' : 'Clic : coup de griffe. F ou clic droit : attraper et lancer', { dur: 4, couleur: PEAUX[id].couleur }); if (this.buches.aMoi) { this.buches.attend = 0; g.hud.dit(g.vr ? 'Garde A ou X appuyé : une bûche explosive arrive dans ta main. Lance-la en lâchant !' : g.tactile ? 'Bouton Bûche : lancer une bûche explosive !' : 'Touche R : lancer une bûche explosive !', { dur: 4.4, couleur: PEAUX[id].couleur }); } if (g.bete?.scie) g.hud.dit(g.vr ? 'Bouton A ou X : foncer, tronçonneuse en avant !' : g.tactile ? 'Bouton Foncer : tronçonneuse en avant !' : 'Touche R : foncer, tronçonneuse en avant !', { dur: 4, couleur: PEAUX[id].couleur }); return true;
  }
  // téléphone : le bouton « Lancer » sert aussi à attraper
  boutonTel() { const b = document.getElementById('b-lance'), t = this.mort ? 'Lancer' : this.game.tenus[1] ? 'Lancer' : 'Attraper'; if (b && b.textContent !== t) { b.textContent = t; b.setAttribute('aria-label', t); } }
  // les autres joueurs portent le corps qu'ils ont choisi
  habits(dt) { const g = this.game; for (const j of g.net.J.values()) { const s = j.singe, p = this.corps_.get(j.id) || null; if (!s) continue; if ((s.bete?.peau || null) !== p) s.costume(p ? new Bete(g, { peau: p }) : null); const c = this.caches.get(j.id); if (c !== undefined) { if (c - dt <= 0) { this.caches.delete(j.id); s.cache = false; } else { this.caches.set(j.id, c - dt); if (!s.cache) { s.cache = true; s.montre(false); } } } } }

  // --- griffes ---
  corps(p, h) { const y = borne(p.y, h.y - 0.5, h.y + 0.1); return Math.hypot(p.x - h.x, p.y - y, p.z - h.z); }
  // bots et joueurs que l'on peut toucher
  proies_() { const L = []; for (const b of this.cobayes.L) if (!b.mort && b.etat !== 'fin' && b.av.root.visible) L.push({ h: b.av.head, b }); for (const j of this.game.net.J.values()) if (j.singe?.av.root.visible) L.push({ h: j.singe.av.head, j }); return L; }
  griffe(i = 1) {
    const g = this.game, P = g.player; if (!this.vivant() || this.carnage.s?.local || this.repos > 0) return; this.repos = 0.28; g.audio.play('griffe', { vol: 0.45, rate: 1.2 }); g.bete?.gronde(0.35, 0.6); _f.set(0, 0, -1).applyQuaternion(P.headWorldQuat); let m = null, bd = 2.3; for (const q of this.proies_()) { const d = this.corps(P.head, q.h); if (d > bd) continue; _a.copy(q.h).setY(q.h.y - 0.15).sub(P.head).normalize(); if (_a.dot(_f) < (d < 1.1 ? 0.25 : 0.62) || !this.vue(P.head, q.h)) continue; bd = d; m = q; } if (m) this.frappe(m, i);
  }
  vue(a, h) { const W = this.game.world; return W.lineClear(a, _c.copy(h).setY(h.y - 0.12)) || W.lineClear(_d.copy(a).setY(a.y - 0.48), _c.copy(h).setY(h.y - 0.3)); }
  frappe(q, i) { if (q.b) { this.cobayes.saisit(q.b); this.tue(q.b, 'bete', { m: i }); } else this.dis({ k: 'g', id: q.j.id }); }
  clic(i, o, d) { if (!this.peau) return this.cobayes.clic(i, o, d); if (this.game.tenus[i]) this.game.lanceObjet(i); else this.griffe(i); return true; }
  // F, clic droit ou bouton du téléphone : attraper, puis lancer
  pouvoir() { const g = this.game, P = g.player; if (g.tenus[1] || !this.vivant()) return false; this.cobayes.clic(1, P.head, _f.set(0, 0, -1).applyQuaternion(P.headWorldQuat)); return true; }

  // la bûche explosive du Bûcheron
  buche() { if (this.game.bete?.scie) { if (this.vivant()) this.game.bete.scie.fonce(); return true; } if (!this.buches.aMoi) return false; if (this.vivant()) this.buches.jette(); return true; }
  bouton(i, k) { if (k !== 'a' || !this.vivant()) return; if (this.game.bete?.scie) this.game.bete.scie.fonce(); else this.buches.prend(i); }

  // --- pour les bots ---
  estPris() { return false; } proies() { return []; } visee() { return 0; }
  but() { return al() < 0.3 && this.nids.length ? this.nids[al() * this.nids.length | 0] : null; }
  menaces(b) { const R = [], h = b.av.head; for (const p of this.peurs) { const d = p.distanceTo(h); if (d < 3 || d < 7 && this.game.world.lineClear(h, p)) R.push(p); } R.push(...this.gadgets.peurs(h)); return R; }
  bouches() { const L = []; for (const e of this.engins) { const c = e.bouche(); if (c) L.push(c); } return L; }
  surTapis(b) { const B = this.broyeur; if (B.v < 0.3 || !B.tapis(b.centre, 0.2)) return false; b.vb.addScaledVector(B.monte, 2.3 * B.v - b.vb.dot(B.monte)); return true; }
  retient(b) { return this.broyeur.dedans(b.centre) || this.E.mixeur.dedans(b.centre) || this.E.grillepain.dedans(b.centre); }
  assomme(b) { if (!b.lanceur) return 0.7; for (const e of this.engins) if (e.dessus?.(b.centre)) return 15; return 1.3; }

  // --- la mort d'un bot : c'est l'ordinateur qui l'anime qui décide ---
  tue(b, cause, d = {}) {
    if (!b.sim || b.mort || b.etat === 'fin') return; const e = { k: 'x', id: b.id, c: cause, a: b.etatNet() }; if (Math.abs(b.rot.w) < 0.9999) e.r = b.rot.toArray().map(r3); if (d.p) { e.p = d.p.toArray().map(r2); e.n = d.n.toArray().map(r2); } if (d.v) e.v = d.v.map(r2); if (d.m !== undefined) e.m = d.m; this.dis(e); this.meurt(b, cause, d, null);
    const g = this.game, [t, c] = MOTS[cause] || MOTS.griffe; this.n++; g.save.gain(1); if (g.time - this.tMot > 1.1) { this.tMot = g.time; g.hud.vide(); g.hud.dit(t, { dur: 0.9, couleur: c, titre: true }); }
  }
  meurt(b, cause, d, j) { // j : l'autre joueur qui animait ce bot (null : c'est moi)
    const g = this.game, F = this.fins, vic = { look: b.look, av: b.av }, c = b.centre.clone(); for (const k of [0, 1]) if (g.tenus[k] === b.prise) g.tenus[k] = null; this.lieux.push({ p: c, t: g.time }); if (cause === 'lave') return this.brule(b); this.fin(vic, cause, d, c, j, b); this.cobayes.ote(b);
  }
  fin(vic, cause, d, c, j, b = null) {
    const F = this.fins, y0 = (e) => e.o.position.y, g = this.game; if (!this.refl || this.refl.distanceTo(c) > 3) { this.refl = c.clone(); this.sang.reflet(c); }
    const E = this.E[cause]; if (E?.fin) E.fin(F, vic, d, c); else if (cause === 'presse') F.aplati(vic, () => y0(this.presse) + this.presse.y, y0(this.presse) + 0.5); else if (cause === 'broyeur') F.broie(vic, y0(this.broyeur) + 1.75, this.at('goulotte')); else if (cause === 'bombe' || cause === 'buche') F.eclate(vic, vec(d.v) ? V(...d.v).multiplyScalar(9) : V(), 1.5); else if (cause === 'scie' || cause === 'robot') F.scie(vic, vec(d.v) ? V(...d.v).normalize() : V(1, 0, 0)); else if (cause === 'cible') F.cible(vic, d.p, d.n);
    else { const bete = j ? j.singe?.bete : g.bete; if (cause === 'bete' && b && bete && !(this.carnage.enCours && j)) { this.scene = j ? j.id : -1; this.carnage.lance({ id: b.id, nom: b.nom, look: b.look, av: b.av, local: false }, bete, { local: !j, singe: j?.singe || null, main: d.m ? 1 : 0, maitre: !j }); } else F.eclate(vic, V()); }
  }
  brule(b) { const g = this.game, p = b.centre; b.fin = { t: 0, p: p.clone(), yaw: b.av.bodyYaw }; b.etat = 'fin'; b.sansNom = true; g.audio.play('plouf', { pos: p, vol: 0.9, rate: 0.5 }); g.audio.play('gresille', { pos: p, vol: 1, ref: 3 }); g.audio.play(this.coton ? 'couic' : 'cri', { pos: p, vol: 0.9, ref: 3 }); g.fx.gerbe(p, 18, { sorte: 0, vit: 1.6, haut: 2.6, gravite: 5, taille: 0.07, couleur: [0xffb02a, 0xff6a14, 0xffe07a] }); }
  flammes(b, dt) { if (al() < dt * 45) { _a.copy(b.centre).add(_b.set(h2() * 0.2, 0.05 + al() * 0.35, h2() * 0.2)); if (_a.y > this.engins[3].niv) this.game.fx.spawn(_a, _b.set(h2() * 0.3, 1.1 + al() * 1.1, h2() * 0.3), { sorte: 0, vie: 0.5 + al() * 0.5, taille: 0.09 + al() * 0.12, couleur: al() < 0.3 ? 0x40342e : al() < 0.6 ? 0xffa02a : 0xff5a10, frein: 0.8 }); } }

  // --- et la mienne ---
  vivant() { const g = this.game; return this.tm <= 0 && g.etat === 'jeu' && !g.occupe && !g.player.frozen; }
  // ici, le joueur ne peut plus mourir : une bulle le protège, et il repart en douceur un peu plus loin
  jeMeurs(cause) {
    if (this.tm > 0) return; const g = this.game, P = g.player; if (cause === 'griffe') { this.tm = 0.6; g.audio.play('rebond', { vol: 0.8 }); P.v.add(_a.set(h2() * 2, 2.6, h2() * 2)); this.bulle(P.head); return; }
    this.tm = 1.3; this.tir = null; this.dansCanon = false; this.siege_ = null; const bac = P.head.z; if (this.carnage.s?.local) this.carnage.finit(true); g.flat.vise = null; g.lache(0); g.lache(1); P.frozen = true; P.v.set(0, 0, 0); this.bulle(P.head); g.hud.vide(); for (const i of [0, 1]) g.haptique(i, 0.6, 160); g.audio.play('plop', { vol: 1 }); g.audio.play('rebond', { vol: 0.8, delay: 0.08 });
    g.hud.dit('Ta bulle t’a protégé !', { dur: 1.8, couleur: COUL.bleu }); g.voile.vers(1, 0.16, 0xdff4ff).then(() => { if (this.mort || g.level !== this) return; this.reprise = this.naissance(bac); g.debut(this.reprise); P.frozen = false; g.voile.vers(0, 0.5); });
  }
  bulle(p) { for (let i = 0; i < 26; i++) { _b.set(h2(), h2(), h2()).normalize(); this.game.fx.spawn(_a.copy(p).addScaledVector(_b, 0.5), _b.multiplyScalar(0.9), { sorte: 1, vie: 0.9, taille: 0.07, couleur: i % 2 ? 0xbfe8ff : 0xffffff }); } }
  tombe() { this.reprise = 'depart'; this.game.replace(); }

  // --- dans le canon ---
  monteCanon() { const g = this.game, P = g.player, C = this.canon; this.dansCanon = true; this.cr = 2.6; this.cs = 3; g.lache(0); g.lache(1); P.teleport(_a.copy(C.bouche_).addScaledVector(C.dir, 0.16).setY(C.bouche_.y + C.dir.y * 0.16 - P.corps.yeux - 0.02)); P.frozen = true; if (!g.vr) g.flat.vise = C.but; g.audio.play('plop', { vol: 0.8, rate: 0.6 }); g.hud.vide(); g.hud.dit('Te voilà dans le canon…', { dur: 1.2 }); }
  tireMoi() { const g = this.game, P = g.player; this.dansCanon = false; g.flat.vise = null; P.frozen = false; P.vole = 0; this.tir = { t: 0 }; g.audio.play('lance', { vol: 1, rate: 0.6 }); }
  // --- sur la fusée : attaché, compte à rebours, et décollage ! ---
  monteFusee(k) { const g = this.game, P = g.player, E = this.E.fusee; this.siege_ = E; this.slot_ = k; this.cr = 1.8; this.hf = 0; g.lache(0); g.lache(1); const p = E.place(k, _a), y = E.cap_(k); if (g.vr) P.teleport(_b.copy(p).setY(p.y + 0.2 - P.corps.yeux)); else { P.rig.position.copy(p).setY(p.y + 0.26); g.flat.yaw = y; g.flat.pitch = 0; g.flat.face?.(y); P.reset(); } P.frozen = true; g.audio.play('plop', { vol: 0.9, rate: 0.6 }); g.hud.vide(); g.hud.dit('Te voilà collé à la fusée !', { dur: 1.4 }); }
  avant(dt) {
    const g = this.game, P = g.player, C = this.canon; if (this.siege_) { const E = this.siege_; if (!E.marche && !E.boum) { if ((this.cr -= dt) <= 0) E.appuie(); } else { P.rig.position.y += E.h - this.hf; this.hf = E.h; } return; } if (this.dansCanon) { if (!C.marche) { this.cr -= dt; const s = Math.ceil(this.cr / 0.87); if (s !== this.cs && s > 0) { this.cs = s; g.audio.play('tic', { vol: 1, rate: 0.7 }); g.hud.dit(`${s}…`, { dur: 0.5, titre: true, couleur: COUL.or }); } if (this.cr <= 0) C.appuie(); } return; }
    if (this.tir) { const t = this.tir.t += dt; P.v.copy(C.v); P.v.y -= 9.8 * (t - dt); if (t > C.T - 0.05 || P.head.distanceTo(C.but) < 1 || t > 0.25 && P.grounded) this.jeMeurs('cible'); }
  }

  // --- à chaque image ---
  update(dt) {
    super.update(dt); const g = this.game, P = g.player, t = g.time; this.tm = Math.max(0, this.tm - dt); this.repos = Math.max(0, this.repos - dt); this.habits(dt); if (this.lieux.length) this.lieux = this.lieux.filter((l) => t - l.t < 4); this.peurs = this.lieux.map((l) => l.p); if (this.peau) this.peurs.push(P.head); for (const j of g.net.J.values()) if (j.singe?.bete) this.peurs.push(j.singe.av.head);
    if ((this.td -= dt) < 0) { this.td = 0.25; for (const e of this.engins) e.distance(P.head); }
    for (const e of this.engins) e.update(dt); if (!this.dansCanon && !this.siege_ && !this.tir && this.vivant() && !P.vole) { _a.copy(P.head).setY(P.head.y - P.corps.yeux * 0.4); if (this.canon.charge(_a, 0.62)) this.monteCanon(); else { const k = this.E.fusee.libre(_a, 0.6); if (k >= 0) this.monteFusee(k); } } this.cobayes.update(dt); this.gadgets.update(dt); if (this.gadgets.change) { this.gadgets.change = false; for (const b of this.bRobot) b.texte(this.gadgets.robot ? 'Ranger le robot' : 'Robot-scie', this.gadgets.robot ? '#a8e6e0' : '#3fd0c4'); } for (const b of this.cobayes.L) { b.sansNom = b.etat === 'fin' || b.av.head.distanceToSquared(P.head) > 90; if (b.etat === 'fin') this.flammes(b, dt); }
    this.buches.update(dt); this.fins.update(dt); this.carnage.update(dt); this.sang.update(dt); this.giclures.update(); this.morceaux.update(dt); this.griffesVR(); if (!g.vr && g.bete?.scie?.charge > 0) this.griffe(0); this.pousse(); this.curieux(dt); this.reflets(); this.arrivants(); this.boutonTel(); if (this.cobayes.change || this.n !== this.nv) this.affiche();
    _a.copy(P.head).applyMatrix4(this.inv); if (Math.abs(_a.x) < this.porte.s.x / 2 && Math.abs(_a.y) < 1.45 && _a.z < 0.34 && _a.z > -1 && !g.occupe && g.etat === 'jeu' && this.tm <= 0) g.rentrer();
  }
  // au casque : un coup de patte rapide, la main ouverte
  griffesVR() { const g = this.game, P = g.player; if (!this.peau || !g.vr || !this.vivant() || this.carnage.s?.local || this.repos > 0) return; for (const H of P.hands) { if (!H.tracked || H.grip > 0.45 || g.tenus[H.i] || H.vel.length() < 2.2) continue; for (const q of this.proies_()) if (this.corps(H.last, q.h) < 0.4 && this.vue(H.last, q.h)) { this.repos = 0.35; g.haptique(H.i, 1, 90); this.frappe(q, H.i); return; } } }
  // balayer les morceaux avec les mains
  pousse() { const P = this.game.player; for (const h of P.hands) if (h.vel && h.last.y < P.head.y) { _a.copy(P.flat ? P.v : h.vel); if (_a.lengthSq() > 1.5) this.morceaux.pousse(h.last, _a.clampLength(0, 4), 0.14 * P.ech); } }
  // les bots au repos regardent celui qui passe
  curieux(dt) { if ((this.tr -= dt) > 0) return; this.tr = 0.4; const C = this.game.net.cibles(); for (const b of this.cobayes.L) if (b.sim && b.etat === 'vie') { let m = null, bd = 16; for (const c of C) { const d = c.head.distanceToSquared(b.av.head); if (d < bd) { bd = d; m = c.head; } } b.regard = b.m?.s === 'pause' && m && !(b.etourdi > 0) ? m : null; } }
  // le soleil se reflète dans le sang frais
  reflets() { const h = this.game.player.head, U = LAMPES.uLp.value, K = LAMPES.uLc.value; U[0].set(h.x - 3.5, h.y + 5.2, h.z + 3.2, 3.2); K[0].setRGB(1, 0.95, 0.85); U[1].set(h.x + 2, h.y + 6, h.z - 3, 1.4); K[1].setRGB(0.7, 0.85, 1); U[2].w = U[3].w = 0; }
  affiche(force = false) { const g = this.game, k = this.cobayes.miens.length, n = this.n, s = `${k},${n},${this.cobayes.L.length}`; this.cobayes.change = false; this.nv = n; if (s === this.ecrit && !force) return; this.ecrit = s; g.hud.but(this.avis ? '' : `Mes bots : ${k}/${MAX}${n ? ` · Écrabouillés : ${n}` : ''}`);
    for (const e of this.ecrans) e.refait((c, W, H) => { c.fillStyle = COUL.creme; c.font = police(TITRE, 78); c.fillText('LES BOTS', W / 2, 46); for (let i = 0; i < MAX; i++) { const x = W / 2 + (i - 1) * 130, y = 154, on = i < k; c.fillStyle = on ? COUL.vert : 'rgba(255,255,255,.16)'; c.beginPath(); c.arc(x, y, 44, 0, 7); c.arc(x - 36, y - 32, 17, 0, 7); c.arc(x + 36, y - 32, 17, 0, 7); c.fill(); if (on) { c.fillStyle = COUL.nuit; for (const e of [-15, 15]) { c.beginPath(); c.arc(x + e, y - 5, 6.5, 0, 7); c.fill(); } c.lineWidth = 5; c.strokeStyle = COUL.nuit; c.beginPath(); c.arc(x, y + 6, 15, 0.3, 2.84); c.stroke(); } } c.fillStyle = COUL.lavande; c.font = police(TEXTE, 38); c.fillText(k < MAX ? `Encore ${MAX - k} à appeler` : 'Au complet : écrabouille-les !', W / 2, 242); }); for (const b of this.bAppel) b.texte('Appeler un bot', k < MAX ? COUL.vert : '#8a8f98'); }
  // traces de pattes dans le sang
  empreinte(cle, p, q, gauche, taille) { if (this.coton) return; const d = this.game.world.ray(_a.copy(p).setY(p.y + 0.12), BAS, 0.4, _h); if (d < 0.4) this.sang.pas(cle, _h.point.clone(), _h.normal.clone(), _b.set(0, 0, -1).applyQuaternion(q).setY(0).normalize().clone(), gauche, taille); }
  bruit(p, v, S) { if (!S) return; const P = this.game.player, i = P.hands[0].last.distanceToSquared(p) < P.hands[1].last.distanceToSquared(p) ? 0 : 1; this.empreinte('moi' + i, p, P.headWorldQuat, !i, P.ech > 1.2 ? 0.2 : 0.085); }
  contact(j, p) { const av = j.singe?.av; if (!av) return; const i = av.hands[0].p.distanceToSquared(p) < av.hands[1].p.distanceToSquared(p) ? 0 : 1; this.empreinte('j' + j.id + i, p, av.quat, !i, av.scale > 1.2 ? 0.2 : 0.085); }

  // --- à plusieurs ---
  dis(o) { this.game.net.evt('sb', o); }
  // quelqu'un arrive : chacun lui dit quels bots il a appelés et quel corps il porte ; le chef donne l'état des machines
  arrivants() {
    const g = this.game, N = g.net; if (!N.actif) return; for (const M of [this.corps_, this.caches]) for (const id of M.keys()) if (!N.J.get(id)?.singe) M.delete(id); for (const j of N.J.values()) { if (!j.singe) continue; const a = this.vus.get(j.singe); if (a === undefined) this.vus.set(j.singe, g.time); else if (a >= 0 && g.time - a > 0.8) { this.vus.set(j.singe, -1); this.dis({ k: '*', f: this.peau, b: this.cobayes.L.filter((b) => b.moi && b.etat !== 'fin').map((b) => [b.id, b.c, b.sim ? N.id : b.qui]), m: this.chef ? this.engins.map((e) => (e.marche ? r2(e.t) : -1)) : null }); } }
  }
  evenement(k, d, j) {
    if (k === 'arrache') { if (this.carnage.s && this.scene === j.id) this.carnage.recoit(d); return; } if (k !== 'sb') return; const C = this.cobayes, g = this.game, b = Number.isInteger(d.id) ? C.parId(d.id) : null;
    if (d.k === 'p') { C.poses(d.l, j); this.gadgets.recoit(d.r, j); } else if (d.k === 'b') { if (vec(d.p, 40) && vec(d.v, 15)) this.gadgets.bombe(_a.set(...d.p), _b.set(...d.v)); } else if (d.k === 'u') { this.buches.recoit(d); j.singe?.bete?.sansBuche(9); j.singe?.bete?.gronde(0.5, 0.7); } else if (d.k === 'v') { const p = this.buches.signal(d); if (p) this.gadgets.souffle(p, 'buche'); } else if (d.k === '+') C.arrive(d.id, d.c, j, j.id, true, d.s); else if (d.k === '-') { if (b && b.par === j.id) C.ote(b, true); } else if (d.k === 't') { if (b) C.distant(b, j); }
    else if (d.k === 'm') { const e = this.engins[d.m]; if (e) e.lance(false); } else if (d.k === 'n') this.nettoie(); else if (d.k === 'f') { this.corps_.set(j.id, PEAUX[d.p] ? d.p : null); if (j.singe) { g.audio.play(PEAUX[d.p] ? 'rugit' : 'plop', { pos: j.singe.av.head, vol: 0.8 }); g.fx.gerbe(j.singe.av.head, 14, { sorte: 0, vit: 1.6, haut: 1.4, taille: 0.18, couleur: 0x4a3a44 }); } }
    else if (d.k === 'x') { if (!b || b.sim || b.qui !== j.id || b.etat === 'fin' || !MOTS[d.c] || !poseSure(d.a)) return; const p = vec(d.p) && vec(d.n, 1.01); if (d.c === 'cible' && !p) return; b.fige_(d.a, d.r); this.meurt(b, d.c, { p: p ? V(...d.p) : null, n: p ? V(...d.n) : null, v: vec(d.v, 4) ? d.v : null, m: d.m ? 1 : 0 }, j); }
    else if (d.k === 'moi') this.autreMeurt(j, d.c); else if (d.k === 'g') { if (d.id === g.net.id && j.singe?.bete && this.vivant() && j.singe.av.head.distanceTo(g.player.head) < 4.5) this.jeMeurs('griffe'); }
    else if (d.k === '*') { if (d.f === null || PEAUX[d.f]) this.corps_.set(j.id, d.f || null); if (Array.isArray(d.b)) for (const e of d.b.slice(0, MAX)) if (Array.isArray(e)) C.arrive(e[0], e[1], j, Number.isInteger(e[2]) && (e[2] === j.id || g.net.J.has(e[2])) ? e[2] : j.id, false); if (Array.isArray(d.m) && j.id < g.net.id) d.m.slice(0, this.engins.length).forEach((t, i) => { if (typeof t === 'number' && t >= 0 && t < 30) this.engins[i].lance(false, t); }); }
  }
  // un autre joueur vient de passer dans une machine
  autreMeurt(j, cause) {
    const s = j.singe; if (!s || !MOI[cause] || this.caches.has(j.id)) return; const av = s.av, c = _d.copy(av.head).setY(av.head.y - 0.28 * av.scale).clone(), X = s.bete && PEAUX[s.bete.peau], look = X ? { fur: '#' + new THREE.Color(X.fur).getHexString(), motif: 'uni' } : s.look; if (cause === 'lave') { this.game.audio.play('gresille', { pos: c, vol: 1 }); this.game.fx.gerbe(c, 30, { sorte: 0, vit: 1.8, haut: 2.6, gravite: 4, taille: 0.12, couleur: [0xffb02a, 0xff6a14, 0x40342e] }); }
    else { const m = this.canon.but; this.fin({ look, av, perso: true }, cause, { v: [1, 0, 0], p: V(borne(c.x, m.x - 2, m.x + 2), borne(c.y, m.y - 2, m.y + 2), m.z + 0.03), n: V(0, 0, 1) }, c, j); } this.lieux.push({ p: c, t: this.game.time }); this.caches.set(j.id, 1.4); s.cache = true; s.montre(false);
  }
  dispose() {
    const g = this.game; this.mort = true; this.carnage.dispose(); this.cobayes.dispose(); this.buches.dispose(); this.gadgets.dispose(); this.sang.dispose(); this.giclures.dispose(); for (const m of this.MO) m.dispose(); for (const b of this.modeles) b.dispose(); for (const j of g.net.J.values()) if (j.singe) j.singe.cache = false; this.boutonTel(); g.flat.geste = null; g.flat.vise = null; for (const u of LAMPES.uLp.value) u.w = 0; g.voile.bord(0, 0); super.dispose();
  }
}
