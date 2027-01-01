// Le panneau admin des Owners : voler, changer de taille, se donner des niveaux, faire apparaître des objets bizarres, s'occuper des joueurs.
// Les autres joueurs n'obéissent à ces messages que si la signature de l'Owner est vraie (voir core/createurs.js).
import * as THREE from 'three';
import { Bouton, Dessin, police, rond, COUL, TITRE, FORT, TEXTE } from '../core/ui3d.js';
import { newHit } from '../core/world.js';
import { ARTICLES } from '../core/cosmetiques.js';
import { lookSur, propre } from '../core/singes.js';
import { BIZARRES, LISTE_BIZARRE, cree } from './bizarre.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _v = V(), _w = V(), _f = V(), _d = V(), _h = newHit(), BAS = V(0, -1, 0), UP = V(0, 1, 0), MAX = 24, L = 1, H = 0.8;
export const TAILLES = [1, 0.4, 2.2], NOMS_T = ['normale', 'mini', 'géante'];
const PARTOUT = ['chambre', 'moutons', 'bains', 'hotel', 'foret', 'sandbox', 'salon', 'cuisine', 'vote_p', 'vote_l', 'classe_p', 'classe_l', 'bateau_p', 'bateau_l']; // les endroits où l'on peut rejoindre quelqu'un sans gêner une partie
const r2 = (x) => Math.round(x * 100) / 100, fini = (...a) => a.every((x) => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) < 1e5);
export class Magie {
  constructor(game) { this.game = game; this.choses = []; this.vus = new WeakMap(); this.onglet = 0; this.pan = null; this.B = []; this.i = 0; this.taille = 0; this.lourd = false; }
  get P() { return this.game.player; }
  get droit() { return this.game.createur.actif; }
  get ech() { return this.droit ? TAILLES[this.taille] : 1; }

  // --- ce qui se passe quand on change de rêve ---
  vide() { this.ferme(); for (const c of this.choses) this.jette(c); this.choses.length = 0; this.vus = new WeakMap(); const P = this.P; P.vole = 0; P.traverse = false; P.boost = 1; P.gravity = 9.8; this.taille = 0; this.lourd = false; }
  arrive() { this.vus = new WeakMap(); }
  jette(c) { c.d.annule = true; c.o?.dispose(); c.o = null; }

  // --- pouvoirs ---
  vole(on) { const P = this.P, g = this.game; if (on && P.frozen) return; P.vole = on ? 1 : 0; if (!on) P.traverse = false; P.v.set(0, on ? 1.5 : 0, 0); g.audio.play(on ? 'portail' : 'pose', { vol: 0.5, rate: 1.4 }); g.hud.dit(on ? g.vr ? 'Tu voles ! Joystick gauche : avancer, joystick droit : monter et descendre' : g.tactile ? 'Tu voles ! Avance en regardant où tu veux aller, Saut pour monter' : 'Tu voles ! Avance en regardant où tu veux aller, Espace pour monter, Maj pour aller vite' : 'Tu ne voles plus', { dur: on ? 3 : 1.2 }); this.peint(); }
  // au casque, ce sont les joysticks qui font voler
  avant(dt) { const g = this.game, P = this.P; if (!P.vole || P.flat || P.frozen) return; const [A, B] = g.xr.sticks, z = (x) => (Math.abs(x) < 0.15 ? 0 : x), sp = 6.5 * P.boost; _f.set(0, 0, -1).applyQuaternion(P.headWorldQuat); _d.crossVectors(_f, UP).normalize(); _v.set(0, -z(B.y), 0).addScaledVector(_f, -z(A.y)).addScaledVector(_d, z(A.x)).multiplyScalar(sp); P.v.lerp(_v, 1 - Math.exp(-6 * dt)); }
  grandir(k) {
    const g = this.game, P = this.P; if (g.bete) return g.hud.dit('Pas avec le corps du monstre !'); this.taille = k; const e = TAILLES[k]; _v.copy(P.head); _v.y -= P.corps.yeux; P.taille(e); const v = P.vole; P.teleport(_v); P.vole = v; g.me.scale = e; g.me.first = true; g.monOmbre.r = 0.3 * e; g.audio.play('plop', { rate: k === 1 ? 1.6 : k === 2 ? 0.6 : 1 }); g.fx.gerbe(_v, 16, { sorte: 1, vit: 1.6 * e, haut: 2 * e, taille: 0.08 * e, couleur: 0xffe08a }); g.net.envoieLook();
    if (this.pan) { this.ferme(); this.ouvre(); }
  }
  // un joueur géant ou minuscule, vu par les autres
  mesure(j) { const s = j.singe; if (s && !s.bete) { const e = j.createur && TAILLES.includes(j.ech) ? j.ech : 1; if (s.av.scale !== e) { s.av.scale = e; s.ombre.r = 0.3 * e; } } }
  fete(p, dire = true) { const g = this.game; for (let i = 0; i < 3; i++) setTimeout(() => { if (g.etat === 'jeu') g.fx.confettis(_v.copy(p).add(_w.set((Math.random() - 0.5) * 3, 0.5 + Math.random(), (Math.random() - 0.5) * 3))); }, i * 260); g.audio.play('gagne', { vol: 0.7 }); if (dire) g.net.evt('magie', { t: 'fete', p: p.toArray().map(r2) }); }

  // --- objets bizarres ---
  // une place libre devant soi, au sol
  devant(r) { const P = this.P, W = this.game.world; _f.set(0, 0, -1).applyQuaternion(P.headWorldQuat).setY(0); if (_f.lengthSq() < 0.01) _f.set(0, 0, -1).applyQuaternion(P.rig.quaternion); _f.normalize(); const veut = (r + 1.7) * Math.max(1, P.ech * 0.8), l = W.ray(P.head, _f, veut + r, _h), d = Math.max(0.3, Math.min(veut, l === Infinity ? veut : l - r)); _v.copy(P.head).addScaledVector(_f, d); _v.y += 0.2; const s = W.ray(_v, BAS, 40, _h); return s < 40 ? _h.point.clone() : _v.clone().setY(P.head.y - P.corps.yeux); }
  fais(n) { const g = this.game, T = BIZARRES[n], p = this.devant(T.r), d = { n, id: Math.floor(Math.random() * 1e9), p: p.toArray().map(r2), y: r2(Math.atan2(this.P.head.x - p.x, this.P.head.z - p.z)), g: Math.floor(Math.random() * 1e6) }; if (T.look) { const s = g.save.d; d.l = { fur: s.fur, tete: s.tete, visage: s.visage, dos: s.dos }; d.nom = s.nom; } this.pose(d, true); g.net.evt('magie', { t: '+', ...d }); }
  pose(d, moi = false) {
    if (this.choses.some((c) => c.d.id === d.id)) return; while (this.choses.length >= MAX) this.jette(this.choses.shift()); const c = { d, o: null, moi, t: d.age || 0 }, g = this.game, L = g.level; this.choses.push(c); if (!(d.age > 1)) { _v.set(...d.p); g.audio.play('plop', { pos: _v, ref: 4, rate: 0.8 }); g.fx.gerbe(_v.setY(_v.y + 0.3), 14, { sorte: 1, vit: 2, haut: 2, taille: 0.09, couleur: [0xffc44d, 0xff9fc4, 0x7cc0ff] }); }
    cree(this, d).then((o) => { if (!o) return; if (d.annule || g.level !== L) o.dispose(); else c.o = o; }).catch((e) => { console.warn('objet', d.n, e); d.annule = true; }); this.peint();
  }
  enleveTout(dire = true) { const g = this.game; for (const c of this.choses) { if (c.o) g.fx.gerbe(_v.copy(c.o.p).setY(c.o.p.y + 0.6), 8, { sorte: 0, vit: 1.4, haut: 1, taille: 0.14, couleur: 0xe9e2ff }); this.jette(c); } if (this.choses.length) g.audio.play('plop', { rate: 0.7 }); this.choses.length = 0; if (dire) g.net.evt('magie', { t: '0' }); this.peint(); }

  // --- messages d'un autre Owner ---
  recoit(d, j) {
    if (!j?.createur || !d || typeof d !== 'object') return; const g = this.game;
    if (d.t === '+') { const c = this.sur(d); if (c) this.pose(c); } else if (d.t === '*' && Array.isArray(d.l)) { for (const x of d.l.slice(0, MAX)) { const c = this.sur(x); if (c) this.pose(c); } } else if (d.t === '0') this.enleveTout(false);
    else if (d.t === 'fete' && Array.isArray(d.p) && d.p.length === 3 && fini(...d.p)) this.fete(V(...d.p), false);
    else if (d.t === 'ici' && d.id === g.net.id && Array.isArray(d.p) && d.p.length === 3 && fini(...d.p)) { if (this.P.frozen || g.pris || g.bete || g.fantome || g.level?.horreur) return; g.hud.dit(`${j.nom} t’appelle !`, { dur: 1.6 }); this.saute(V(...d.p)); }
  }
  // on ne garde que ce qui a la bonne forme
  sur(d) { if (!d || !BIZARRES[d.n] || !Array.isArray(d.p) || d.p.length !== 3 || !fini(...d.p, d.y, d.g, d.id)) return null; const o = { n: d.n, id: d.id, p: d.p.map((x) => Math.max(-400, Math.min(400, x))), y: d.y, g: d.g | 0, age: fini(d.age) ? Math.max(0, d.age) : 0 }; if (BIZARRES[d.n].bref && o.age > BIZARRES[d.n].bref - 2) return null; if (BIZARRES[d.n].look) { o.l = lookSur(d.l); o.nom = propre(d.nom); } return o; }

  // --- s'occuper des joueurs ---
  // arriver en douceur à un endroit (l'écran se ferme et se rouvre : pas de mal de cœur au casque)
  saute(p) { const g = this.game; g.voile.vers(1, 0.14).then(() => { const s = g.world.ray(_v.copy(p).setY(p.y + 0.3), BAS, 6, _h); if (s < 6) p.y = _h.point.y; this.P.teleport(p); g.me.first = true; g.audio.play('portail', { vol: 0.4, rate: 1.3 }); g.voile.vers(0, 0.3); }); }
  rejoins(j) { const g = this.game, h = j.singe?.av.head; if (!h) { if (PARTOUT.includes(j.niveau) && !g.level?.horreur) { this.ferme(); g.va(j.niveau); } else g.hud.dit(`${j.nom} est ${j.niveau ? 'dans une partie' : 'en route'} : attends un peu.`); return; } _v.copy(this.P.head).sub(h).setY(0); if (_v.lengthSq() < 0.1) _v.set(1, 0, 0); _v.normalize(); const l = g.world.ray(h, _v, 1.6, _h), d = Math.max(0.2, Math.min(1.2, l === Infinity ? 1.2 : l - 0.35)); this.saute(V().copy(h).addScaledVector(_v, d)); }
  appelle(j) { const g = this.game; if (!j.singe) return g.hud.dit(`${j.nom} n’est pas dans le même rêve que toi.`); const p = this.devant(0.4); g.net.evt('magie', { t: 'ici', id: j.id, p: p.toArray().map(r2) }); g.hud.dit(`${j.nom} arrive…`, { dur: 1.4 }); }

  // --- le panneau ---
  bascule() { const g = this.game; if (this.pan) return this.ferme(); if (!this.droit || g.etat !== 'jeu' || g.occupe || g.pris || g.siege) return; this.ouvre(); }
  ouvre() {
    const g = this.game, P = this.P, G = this.pan = new THREE.Group(), cam = g.camera; let d = 0.6, bas = -0.1; if (!g.vr) { const t = Math.tan(cam.fov * Math.PI / 360); d = Math.max(0.84, L / 2 / (t * cam.aspect) * 1.12); bas = -0.02; }
    // accroché au joueur : le panneau le suit, mais on peut tourner la tête librement
    _f.set(0, 0, -1).applyQuaternion(P.headQuat).setY(0); if (_f.lengthSq() < 0.01) _f.set(0, 0, -1); _f.normalize(); const inc = g.vr ? 0 : THREE.MathUtils.clamp(g.flat.pitch, -0.1, 0.75); /* à l'écran : dans l'axe du regard, mais jamais dans le sol */ G.position.copy(P.headLocal).addScaledVector(_f, d * Math.cos(inc)); G.position.y += bas + d * Math.sin(inc); G.rotation.set(g.vr ? -0.18 : inc, Math.atan2(-_f.x, -_f.z), 0, 'YXZ'); P.rig.add(G); this.vers = g.vr ? null : inc; g.hud.vide();
    this.fond = new Dessin({ w: L + 0.06, h: H + 0.06, px: 1024, fog: false }); this.fond.position.z = -0.045; this.fond.renderOrder = 30; G.add(this.fond); const m = this.mur = new THREE.Object3D(); Object.assign(m, { mur: true, actif: true, demi: new THREE.Vector3(L / 2 + 0.03, H / 2 + 0.03, 0.002), portee: 5, appuie: () => false }); m.position.z = -0.045; G.add(m); g.interact.add(m); this.fixes = [];
    [['Objets', 0], ['Pouvoirs', 1], ['Joueurs', 2]].forEach(([t, i]) => { const b = this.bouton(t, -0.35 + i * 0.252, 0.235, 0.24, 0.085, () => { this.onglet = i; this.page(); }, COUL.lavande); this.fixes.push(b); }); this.fixes.push(this.bouton('Fermer', 0.4, 0.235, 0.17, 0.085, () => this.ferme(), COUL.rose)); this.B = []; this.page(); g.audio.play('ouvre', { vol: 0.6 });
  }
  bouton(texte, x, y, w, h, presse, couleur = COUL.or) { const b = new Bouton(this.game, { w, h, d: 0.035, texte, couleur, presse, delai: 0.35, size: 0.5 }); b.position.set(x, y, 0); b.dans = [true, true]; b.marge = 0.004; this.pan.add(b); return b; }
  retire(b) { this.game.interact.remove(b); b.removeFromParent(); b.etiq?.dispose(); b.mat?.dispose(); b.geometry?.dispose?.(); b.t?.dispose?.(); b.material?.dispose?.(); }
  ferme() { if (!this.pan) return; for (const b of [...this.fixes, ...this.B]) this.retire(b); this.B = []; this.fixes = []; this.game.interact.remove(this.mur); this.fond.dispose(); this.pan.removeFromParent(); this.pan = null; this.game.audio.play('ferme', { vol: 0.5 }); }
  // les boutons de l'onglet choisi
  page() {
    for (const b of this.B) this.retire(b); this.B = []; const g = this.game, s = g.save, P = this.P; this.fixes.slice(0, 3).forEach((b, i) => b.texte(b.txt, i === this.onglet ? COUL.or : COUL.lavande)); const grille = (T) => T.forEach(([t, f, c, sur], i) => { const b = this.bouton(t, -0.366 + (i % 4) * 0.244, 0.112 - Math.floor(i / 4) * 0.122, 0.232, 0.108, () => { f(); this.peint(); }, c || COUL.bleu); b.etat = sur; this.B.push(b); });
    if (this.onglet === 0) { grille(LISTE_BIZARRE.map((n) => [BIZARRES[n].nom, () => this.fais(n), COUL.bleu])); this.B.push(this.bouton('Tout enlever', 0, -0.285, 0.5, 0.09, () => this.enleveTout(), COUL.rose)); }
    else if (this.onglet === 1) grille([
      ['Voler', () => this.vole(!P.vole), 0, () => [P.vole ? 'Voler : oui' : 'Voler : non', !!P.vole]], ['Murs', () => { P.traverse = !P.traverse; if (P.traverse && !P.vole) this.vole(true); }, 0, () => [P.traverse ? 'Passe-muraille : oui' : 'Passe-muraille : non', P.traverse]],
      ['Vitesse', () => { P.boost = P.boost % 3 + 1; }, 0, () => [`Vitesse x${P.boost}`, P.boost > 1]], ['Taille', () => this.grandir((this.taille + 1) % 3), 0, () => [`Taille ${NOMS_T[this.taille]}`, this.taille > 0]],
      ['Gravité', () => { this.lourd = !this.lourd; }, 0, () => [this.lourd ? 'Gravité : lune' : 'Gravité : normale', this.lourd]], ['Niveau +1', () => s.versRang(s.rang + 1), COUL.or], ['Niveau +10', () => s.versRang(s.rang + 10), COUL.or], ['Sable +1000', () => { s.d.sable += 1000; s.gain(0); g.audio.play('sable'); g.hud.gain(1000); g.level?.lookChange?.(); }, COUL.or],
      ['Fête pour tous', () => this.fete(this.P.head), COUL.vert], ['Tout débloquer', () => this.toutAvoir(), COUL.vert], ['Retour au lobby', () => { this.ferme(); g.rentrer(); }, COUL.rose], ['Revenir au départ', () => { this.ferme(); g.replace(); }, COUL.rose]]);
    else {
      const J = [...g.net.J.values()].sort((a, b) => a.id - b.id); J.slice(0, 7).forEach((j, i) => {
        const y = 0.13 - i * 0.075, n = new Dessin({ w: 0.44, h: 0.066, px: 512, fog: false, draw: (c, W, h) => { c.fillStyle = 'rgba(255,244,220,.1)'; rond(c, 2, 2, W - 4, h - 4, 22); c.fill(); c.textAlign = 'left'; c.font = police(FORT, 40); c.fillStyle = j.createur ? COUL.or : COUL.creme; c.fillText(j.nom, 22, h / 2 + 3); c.textAlign = 'right'; c.font = police(TEXTE, 32); c.fillStyle = COUL.lavande; c.fillText(j.createur ? 'Owner' : `Niv. ${j.rang}`, W - 20, h / 2 + 2); } }); n.position.set(-0.265, y, -0.03); n.renderOrder = 31; this.pan.add(n); this.B.push(n);
        this.B.push(this.bouton('Aller', 0.035, y, 0.14, 0.066, () => this.rejoins(j), COUL.bleu), this.bouton('Appeler', 0.193, y, 0.16, 0.066, () => this.appelle(j), COUL.vert)); if (j.createur) return;
        const x = this.bouton('Sortir', 0.375, y, 0.18, 0.066, () => { if (g.time - (x.sur ?? -9) < 3) { g.net.expulse(j.id); g.hud.dit(`${j.nom} sort du salon.`); } else { x.sur = g.time; x.texte('Sûr ?', COUL.rouge); setTimeout(() => { if (x.parent) x.texte('Sortir', COUL.rose); }, 3000); } }, COUL.rose); this.B.push(x);
      });
    } this.gens = this.signe(); this.peint();
  }
  toutAvoir() { const g = this.game, s = g.save; for (const a of ARTICLES) if (!s.d.achetes.includes(a.id)) s.d.achetes.push(a.id); for (const a of ['lave', 'og', 'bucheron', 'yt', 'vip', 'flari', 'scp', 'tronconneur']) if (s.debloque(a)) g.level?.debloque?.(a); s.write(); g.net.envoieLook(); g.level?.lookChange?.(); g.audio.play('tresor'); g.hud.dit('Tout est à toi : déguisements, monstres et packs !'); }
  signe() { return [...this.game.net.J.values()].map((j) => [j.id, j.nom, j.rang, j.createur].join()).join('|') + this.game.net.actif; }
  // fond du panneau et état des boutons
  peint() {
    if (!this.pan) return; for (const b of this.B) if (b.etat) { const [t, on] = b.etat(); b.texte(t, on ? COUL.vert : COUL.lavande); }
    const g = this.game, n = this.choses.length, seul = this.onglet === 2 && !g.net.J.size, bas = this.onglet === 0 ? `${n} objet${n > 1 ? 's' : ''} sur ${MAX}` : this.onglet === 1 ? `Niveau ${g.save.rang}   ·   ${g.save.d.sable} sable` : g.net.actif ? `Salon ${g.net.code}` : 'Tu joues seul'; const sig = [bas, seul, this.onglet].join(); if (sig === this.sig && this.fond.fait) return; this.sig = sig; this.fond.fait = true;
    this.fond.refait((c, W, h) => {
      const fd = c.createLinearGradient(0, 0, 0, h); fd.addColorStop(0, 'rgba(44,40,98,.97)'); fd.addColorStop(1, 'rgba(24,22,58,.97)'); c.fillStyle = fd; rond(c, 8, 8, W - 16, h - 16, 52); c.fill(); const arc = c.createLinearGradient(0, 0, W, 0); ['#ff5a5a', '#ffb13d', '#ffe95a', '#6fe07a', '#5ab8ff', '#a77bff', '#ff7bd0'].forEach((k, i) => arc.addColorStop(i / 6, k)); c.lineWidth = 9; c.strokeStyle = arc; c.stroke();
      c.font = police(TITRE, 62); c.fillStyle = arc; c.fillText('PANNEAU ADMIN', W / 2, 72); c.font = police(FORT, 34); c.fillStyle = COUL.lavande; c.fillText(bas, W / 2, h - 42); if (seul) { c.font = police(FORT, 44); c.fillStyle = COUL.creme; c.fillText('Personne d’autre ici.', W / 2, h * 0.52); c.font = police(TEXTE, 36); c.fillStyle = COUL.lavande; c.fillText('Ouvre un salon à l’ordinateur du lobby et donne le code.', W / 2, h * 0.6); }
    });
  }

  update(dt) {
    const g = this.game, P = this.P; if (this.pan && (!this.droit || P.frozen && g.pris)) this.ferme(); if (this.vers != null) { const e = this.vers - g.flat.pitch; g.flat.pitch += e * (1 - Math.exp(-13 * dt)); if (Math.abs(e) < 0.01 || !this.pan) this.vers = null; }
    for (let i = this.choses.length - 1; i >= 0; i--) { const c = this.choses[i]; c.t += dt; if (c.d.annule) { this.choses.splice(i, 1); continue; } c.o?.update(dt); if (c.o?.bref && c.o.t > c.o.bref) { this.jette(c); this.choses.splice(i, 1); this.peint(); } }
    // sous une lune, ou avec le pouvoir de l'Owner, on pèse beaucoup moins lourd
    const l = this.lourd || this.choses.some((c) => c.o?.lune && c.o.p.distanceToSquared(P.head) < 81); P.gravity = l ? 2.3 : 9.8;
    // quelqu'un arrive dans le rêve : on lui montre les objets déjà là
    if (g.net.actif) for (const j of g.net.J.values()) { if (!j.singe) continue; const a = this.vus.get(j.singe); if (a === undefined) this.vus.set(j.singe, g.time); else if (a >= 0 && g.time - a > 0.8) { this.vus.set(j.singe, -1); const M = this.choses.filter((c) => c.moi && !c.d.annule); if (this.droit && M.length) g.net.evt('magie', { t: '*', l: M.map((c) => ({ ...c.d, age: r2(c.t) })) }); } }
    if (this.pan && this.onglet === 2 && (this.tg = (this.tg || 0) - dt) < 0) { this.tg = 0.5; if (this.signe() !== this.gens) this.page(); }
  }
}
