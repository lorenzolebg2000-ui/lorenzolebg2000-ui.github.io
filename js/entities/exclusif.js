// Le palais Exclusif : les peaux de monstre sur un socle, Le Bûcheron sur l'autre, les packs VIP, OG, Youtuber et Flari, et la borne où l'on tape un code cadeau.
import * as THREE from 'three';
import { Bouton, Dessin, police, rond, lignes, COUL, TITRE, TEXTE, FORT } from '../core/ui3d.js';
import { Avatar } from '../core/avatar.js';
import { habille, TENUE_OG, TENUE_YT, TENUE_VIP, TENUE_FLARI, TENUE_SCP } from '../core/cosmetiques.js';
import { cadeau, donne, net, nomArticle } from '../core/cadeaux.js';
import { part, seuil } from '../core/progres.js';
import { VENTES, lienAchat } from '../ventes.js';
import { PEAUX, LISTE_PEAUX, possede, peauDe } from './peaux.js';
import { Bete, chargeBete, ECHELLE } from './bete.js';
import { Clavier } from './tele.js';
import { adresse } from '../core/fichiers.js';
import { dyn } from '../core/materials.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _v = V(), _d = V(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), UP = V(0, 1, 0), PI = Math.PI, ENTREE = 0, borne = (x, a, b) => Math.min(b, Math.max(a, x)), al = Math.random;
const fondNuit = (c, W, H, bord) => { const f = c.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#372a72'); f.addColorStop(1, '#1b1742'); c.fillStyle = f; rond(c, 6, 6, W - 12, H - 12, 36); c.fill(); if (bord) { c.lineWidth = 9; c.strokeStyle = bord; c.stroke(); } };
// texte ajusté à la largeur, sur une seule ligne
const ligne = (c, t, x, y, px, font, coul, max) => { do { c.font = police(font, px); px -= 2; } while (c.measureText(t).width > max && px > 12); c.fillStyle = coul; c.fillText(t, x, y); };
const PACKS = {
  og: { tenue: TENUE_OG, fur: '#a8683c', nom: 'OG', titre: 'PACK OG', fond: ['#2c2560', '#141030'], haut: ['#fff6b8', '#ffc42e', '#d98608'], puce: COUL.or, etincelle: 0xffe08a, liste: ['Casquette et lunettes OG', 'Grosse chaîne en or', 'Pelage noir et or', 'Badge OG à côté de ton pseudo', '500 grains de sable'] },
  yt: { tenue: TENUE_YT, fur: '#f2e4cf', nom: 'Youtuber', titre: 'PACK YOUTUBER', fond: ['#54102e', '#1d0a20'], haut: ['#ffe3e6', '#ff5468', '#d3122f'], puce: '#ff5468', etincelle: 0xff8a98, liste: ['Casque de gamer lumineux', 'Lunettes « Play / Pause »', 'Drone-caméra qui te suit', 'Sweat rouge à capuche', 'Badge YOUTUBER', '750 grains de sable'] },
  vip: { tenue: TENUE_VIP, fur: '#a8683c', nom: 'VIP', titre: 'PACK VIP', fond: ['#3b0f86', '#14062e'], haut: ['#fff6b8', '#ffc42e', '#d98608'], puce: '#ffd45a', etincelle: 0xffd45a, z: 0.94, liste: ['Sable gagné x2, pour toujours', 'XP gagnée x2, pour toujours', 'Couronne et lunettes VIP', 'Cape royale, pelage violet', 'Badge VIP à côté de ton pseudo', '1000 grains de sable'] },
  flari: { tenue: TENUE_FLARI, aussi: 'casque_vr', fur: '#6a03c1', nom: 'Flari', titre: 'PACK FLARI', sous: 'GAMER VR', image: 'assets/textures/flari.webp', fond: ['#5b14c4', '#1a0638'], haut: ['#fff3df', '#eebf8d', '#c4844a'], puce: '#eebf8d', etincelle: 0xb98cff, liste: ['Chapeau de paille', 'Lunettes pixel', 'Casque VR à écran', 'Sac de gamer VR', 'Pelage violet pixel', 'Badge FLARI', '750 grains de sable'] },
  scp: { tenue: TENUE_SCP, fur: '#8a5a3a', nom: 'SCP', titre: 'PACK SCP', fond: ['#3a3f46', '#101215'], haut: ['#ffffff', '#ffb27a', '#f0641e'], puce: '#ff8a3a', etincelle: 0xff9a4a, liste: ['Combinaison orange', 'Casque de garde à lampe', 'Masque à gaz', 'Bocal de confinement', 'Il contient… quelque chose !', '750 grains de sable'] },
};

// un socle où un monstre prend la pose. liste : ceux que l'on fait défiler ; cote : de quel côté se tient la fiche
class Socle {
  constructor(salle, cle, liste, cote) {
    const g = this.game = salle.game, L = this.level = salle.level, m = this.m = L.at('exclu_bete' + cle), t = L.at('exclu_table' + cle), G = this.o = new THREE.Group(), P = new THREE.Group(); this.liste = liste; this.i = liste.length - 1; this.p = m.p; this.r = 1.6; this.tG = 3 + al() * 3; this.t = al() * 20; this.bete = null; L.root.add(G);
    P.position.copy(t.p); P.quaternion.copy(t.q); P.rotateX(-(PI / 2 - 0.32)); G.add(P); const B = (o, x, y) => { const b = new Bouton(g, { d: 0.05, ...o }); b.position.set(x, y, 0.028); P.add(b); return b; };
    if (liste.length > 1) { B({ w: 0.27, h: 0.36, texte: '<', size: 0.6, couleur: COUL.lavande, presse: () => this.tourne(-1), aide: 'Monstre d’avant' }, -0.79, -0.01); B({ w: 0.27, h: 0.36, texte: '>', size: 0.6, couleur: COUL.lavande, presse: () => this.tourne(1), aide: 'Monstre suivant' }, 0.79, -0.01); }
    this.nom = new Dessin({ w: 1.2, h: 0.17, px: 720 }); this.nom.position.set(0, 0.105, 0.012); P.add(this.nom); this.bPeau = B({ w: 1.16, h: 0.18, texte: '…', size: 0.56, presse: () => this.prendre(salle) }, 0, -0.095);
    const f = this.fiche = new Dessin({ w: 1.3, h: 1.06, px: 820 }); f.position.set(1.78 * cote, 0, 0.35).applyQuaternion(m.q).add(m.p).setY(1.32); f.rotation.y = m.yaw - 0.42 * cote; G.add(f); // la fiche, debout à côté du socle
  }
  get id() { return this.liste[this.i]; }
  va(id) { const i = this.liste.indexOf(id); if (i < 0) return; this.i = i; this.montre(); this.gronde(0.8); }
  tourne(s) { this.i = (this.i + s + this.liste.length) % this.liste.length; this.montre(); this.game.audio.play('equipe', { pos: this.m.p, vol: 0.8 }); this.game.fx.gerbe(_v.copy(this.m.p).setY(this.m.p.y + 0.5), 18, { sorte: 1, vit: 1.6, haut: 1.8, taille: 0.07, couleur: PEAUX[this.id].couleur }); this.gronde(0.45); }
  montre() {
    const g = this.game, m = this.m; if (this.bete?.peau !== this.id) { this.bete?.dispose(); const b = this.bete = new Bete(g, { peau: this.id }); b.sangV = 0; b.av.material.uniforms.uSang.value = 0; b.av.head.copy(m.p).y += 0.6 * ECHELLE; b.av.bodyYaw = m.yaw + PI; b.montre(false); this.pose(); }
    this.maj();
  }
  gronde(vol) { const b = this.bete; if (!b) return; b.gronde(1.5, 0.85); this.game.audio.play('grogne', { pos: b.av.head, vol, rate: (0.95 + al() * 0.15) * (b.X.voix || 1), ref: 2.2, max: 12 }); }
  // la statue : campée sur ses poings, elle se tourne doucement de tous les côtés
  pose() {
    const b = this.bete, a = b.av, m = this.m, t = this.t, y = m.yaw + PI + Math.sin(t * 0.42) * 0.75, H = this.game.player.head; a.head.set(m.p.x, m.p.y + (0.6 + Math.sin(t * 1.3) * 0.012) * ECHELLE, m.p.z); _d.copy(H).sub(a.head); let r = Math.atan2(-_d.x, -_d.z) - y; r = borne(Math.atan2(Math.sin(r), Math.cos(r)), -0.6, 0.6) * (_d.lengthSq() < 20 ? 1 : 0); this.rot = (this.rot || 0) + (r - (this.rot || 0)) * 0.05; a.quat.setFromEuler(_e.set(0.02 + Math.sin(t * 0.9) * 0.04, y + this.rot, Math.sin(t * 0.7) * 0.04)); a.bodyYaw = y;
    for (const i of [0, 1]) { const s = i ? 1 : -1; a.hands[i].p.set(s * 0.37, -0.55, -0.24).multiplyScalar(ECHELLE).applyAxisAngle(UP, y).add(a.head).setY(m.p.y + 0.09); a.hands[i].q.setFromEuler(_e.set(-0.25, y - s * 0.12, 0)); a.hands[i].curl = 0.35; if (b.scie && !i) { a.hands[0].p.y += 0.42 + Math.sin(t * 1.3) * 0.03; a.hands[0].q.setFromEuler(_e.set(0.35, y + 0.25, 0)); a.hands[0].curl = 0.8; } }
  }
  // ce que fait le gros bouton : choisir, ou acheter
  prendre(salle) {
    const g = this.game, s = g.save, id = this.id, X = PEAUX[id]; if (!possede(s, id)) { if (VENTES[id]) return salle.achete(id); g.audio.play('erreur'); return g.hud.dit(`${X.nom} ne se vend pas : passe niveau ${X.niveau}, ou tape un code cadeau sur la borne !`, { dur: 4.2 }); }
    if (peauDe(s) === id) return g.hud.dit('Ce monstre est déjà le tien. Joue à Be The Monster ou au Bac à sable !');
    s.d.peau = id; s.write(); g.net.envoieLook(); g.audio.play('valide', { pos: this.m.p }); this.gronde(0.8); g.fx.confettis(_v.copy(this.m.p).setY(1.7)); g.hud.dit(`Tu seras « ${X.nom} » quand tu joueras le monstre !`); salle.maj();
  }
  maj() {
    const s = this.game.save, id = this.id, X = PEAUX[id], eu = possede(s, id), mis = peauDe(s) === id, n = s.rang, N = X.niveau, prix = VENTES[id]?.prix, ou = prix ? `${prix} ou niveau ${N}` : `Niveau ${N} ou code`;
    this.nom.refait((c, W, H) => { c.fillStyle = 'rgba(20,14,52,.92)'; rond(c, 3, 3, W - 6, H - 6, 26); c.fill(); ligne(c, X.nom, W / 2, H / 2 + 3, 68, TITRE, X.couleur, W * 0.9); });
    this.bPeau.texte(eu ? (mis ? 'C’est ton monstre' : 'Choisir ce monstre') : lienAchat(id) ? `Acheter : ${prix}` : ou, eu ? (mis ? COUL.vert : COUL.bleu) : COUL.or); this.bPeau.aide = eu ? '' : lienAchat(id) ? 'Acheter (vrai argent)' : 'Comment l’avoir ?';
    this.fiche.refait((c, W, H) => {
      fondNuit(c, W, H, X.exclu ? (X.modele ? X.couleur : COUL.or) : '#7a63c8'); ligne(c, X.nom, W / 2, H * 0.14, 86, TITRE, X.couleur, W * 0.88); ligne(c, X.sous, W / 2, H * 0.265, 40, TEXTE, COUL.creme, W * 0.88); const T = (t, y, px, col, font = FORT) => { c.font = police(font, px); c.fillStyle = col; const L = lignes(c, t, W * 0.86); L.forEach((l, i) => c.fillText(l, W / 2, y + i * px * 1.22)); return y + L.length * px * 1.22; };
      if (eu) { T(mis ? 'C’est ton monstre !' : 'Il est à toi', H * 0.42, 56, mis ? COUL.vert : COUL.or); T(X.scie ? 'Il fonce, tronçonneuse en avant ! Bouton A ou X dans le casque, touche R sur ordinateur, bouton Foncer sur téléphone.' : X.modele ? 'Il lance des bûches explosives ! Bouton A ou X dans le casque, touche R sur ordinateur, bouton Bûche sur téléphone.' : 'Tu le joues dans Be The Monster et dans le Bac à sable.', H * 0.57, 40, COUL.creme, TEXTE); return; }
      c.fillStyle = COUL.or; rond(c, W * 0.1, H * 0.345, W * 0.8, H * 0.15, 30); c.fill(); ligne(c, ou, W / 2, H * 0.425, 62, TITRE, COUL.nuit, W * 0.74);
      T(`Tu es niveau ${n}`, H * 0.585, 44, COUL.creme); const k = borne(s.d.xp / seuil(N), 0.015, 1), x = W * 0.1, w = W * 0.8, y = H * 0.65, h = H * 0.07; c.fillStyle = '#120f30'; rond(c, x, y, w, h, h / 2); c.fill(); c.save(); rond(c, x, y, w, h, h / 2); c.clip(); c.fillStyle = X.couleur; c.fillRect(x, y, w * k, h); c.restore(); T(X.scie ? 'Un casque de soudeur, une tronçonneuse, et il fonce sur les joueurs !' : X.modele ? 'Un autre corps, une autre voix, et une bûche explosive à lancer sur les joueurs !' : 'Chaque partie te fait monter de niveau. Tu as un code cadeau ? Tape-le sur la borne.', H * 0.81, 34, COUL.lavande, TEXTE);
    });
  }
  update(dt) { const b = this.bete, on = this.o.visible; this.t += dt; if (!b) return; b.montre(on); if (!on) return; this.pose(); b.update(dt); if (this.game.player.head.distanceTo(b.av.head) < 4.5 && (this.tG -= dt) < 0) { this.tG = 8 + al() * 9; this.gronde(0.5); } }
  dispose() { this.bete?.dispose(); this.bete = null; }
}

// un pack : un doudou qui porte la tenue, son tableau et son bouton
class Stand {
  constructor(salle, id) {
    const g = this.game = salle.game, L = this.level = salle.level, X = this.X = PACKS[id], G = this.o = new THREE.Group(), m = this.m = L.at('exclu_' + id), a = this.av = new Avatar({}), T = L.at(`exclu_${id}tab`); this.id = id; this.p = m.p; this.r = 1.1; this.t = al() * 9; L.root.add(G);
    habille(a, { fur: X.fur, ...X.tenue }); a.lids = 0.3; G.add(a.root); L.suit({ position: V(m.p.x, 1.0, m.p.z), probe: (k) => a.probe(k) }); a.bodyYaw = m.yaw + PI; a.head.copy(m.p).y += 0.59; for (const i of [0, 1]) a.hands[i].p.copy(a.head);
    const b = this.b = new Bouton(g, { w: 1.0, h: 0.27, d: 0.05, texte: '…', size: id === 'yt' ? 0.36 : id === 'flari' ? 0.38 : 0.42, presse: () => this.prend(salle) }); b.position.copy(m.p).add(_v.set(0, -0.1, X.z || 0.74).applyQuaternion(m.q)); b.quaternion.copy(m.q); b.rotateX(-0.62); G.add(b); this.tab = new Dessin({ w: 1.76, h: 1.36, px: 900, transparent: false }); this.tab.position.copy(T.p).add(_v.set(0, 0, 0.006).applyQuaternion(T.q)); this.tab.quaternion.copy(T.q); G.add(this.tab);
    if (X.image) { const i = new Image(); i.onload = () => { this.img = i; if (!L.mort && salle.pret) this.maj(); }; i.src = adresse(X.image); }
  }
  get mis() { const d = this.game.save.d; return Object.entries(this.X.tenue).every(([k, v]) => d[k] === v); }
  prend(salle) {
    const g = this.game, d = g.save.d; if (!g.save.a(this.id)) return salle.achete(this.id); this.level.essai = null; if (this.mis) { d.motif = 'uni'; d.tete = d.visage = d.dos = null; } else Object.assign(d, this.X.tenue); g.audio.play('equipe', { pos: this.m.p }); g.save.write(); g.look(); salle.maj();
  }
  maj() {
    const eu = this.game.save.a(this.id), X = this.X, v = VENTES[this.id]; this.b.texte(eu ? (this.mis ? `Enlever la tenue ${X.nom}` : `Mettre la tenue ${X.nom}`) : `${v.nom} : ${v.prix}`, eu ? (this.mis ? COUL.vert : COUL.bleu) : COUL.or); this.b.aide = eu ? '' : lienAchat(this.id) ? 'Acheter (vrai argent)' : 'Comment l’avoir ?';
    this.tab.refait((c, W, H) => {
      const f = c.createLinearGradient(0, 0, 0, H); X.fond.forEach((k, i) => f.addColorStop(i, k)); c.fillStyle = f; c.fillRect(0, 0, W, H); const o = c.createLinearGradient(0, H * 0.03, 0, H * 0.24); X.haut.forEach((k, i) => o.addColorStop(i / 2, k)); c.lineJoin = 'round'; const I = X.image, xt = I ? W * 0.33 : W / 2; let px = 138; do { c.font = police(TITRE, px); px -= 4; } while (c.measureText(X.titre).width > W * (I ? 0.58 : 0.9)); c.lineWidth = 16; c.strokeStyle = '#0b0820'; c.strokeText(X.titre, xt, H * (I ? 0.115 : 0.145)); c.fillStyle = o; c.fillText(X.titre, xt, H * (I ? 0.115 : 0.145));
      if (I) { ligne(c, X.sous, xt, H * 0.225, 50, FORT, '#7fe9ff', W * 0.5); const w = W * 0.31, h = w * 705 / 480, x = W * 0.645, y = H * 0.07; c.fillStyle = X.puce; rond(c, x - 11, y - 11, w + 22, h + 22, 52); c.fill(); c.save(); rond(c, x, y, w, h, 42); c.clip(); c.fillStyle = '#22054d'; c.fillRect(x, y, w, h); if (this.img) c.drawImage(this.img, x, y, w, h); c.restore(); } /* ton image, dans un cadre de paille */
      const pas = (I ? 0.53 : 0.5) / X.liste.length; c.textAlign = 'left'; X.liste.forEach((t, i) => { const y = H * ((I ? 0.325 : 0.31) + i * pas); c.fillStyle = X.puce; c.beginPath(); if (this.id === 'yt') { c.moveTo(W * 0.097, y - 19); c.lineTo(W * 0.097, y + 19); c.lineTo(W * 0.135, y); } else for (let k = 0; k < 10; k++) { const a = k * PI / 5 - PI / 2, r = k % 2 ? 9 : 21; c.lineTo(W * 0.115 + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); c.font = police(FORT, I ? 41 : 45); c.fillStyle = COUL.creme; c.fillText(t, W * 0.165, y + 2, W * (I ? 0.44 : 0.78)); }); c.textAlign = 'center';
      c.fillStyle = eu ? COUL.vert : COUL.or; rond(c, W * (I ? 0.655 : 0.25), H * 0.815, W * (I ? 0.29 : 0.5), H * 0.135, 32); c.fill(); ligne(c, eu ? 'Il est à toi !' : v.prix, W * (I ? 0.8 : 0.5), H * 0.887, eu ? 58 : 84, TITRE, COUL.nuit, W * (I ? 0.26 : 0.46));
    });
  }
  // OG se dandine ; le youtubeur salue sa caméra
  update(dt) {
    this.t += dt; if (!this.o.visible) return; const n = this.X.aussi && Math.floor(this.t / 6) % 2 ? this.X.aussi : this.X.tenue.visage; if (n !== this.mine) { if (this.mine) this.game.audio.play('equipe', { pos: this.m.p, vol: 0.25, rate: 1.3 }); this.mine = n; habille(this.av, { fur: this.X.fur, ...this.X.tenue, visage: n }); } const g = this.game, a = this.av, m = this.m, t = this.t, yt = this.id === 'yt', y = m.yaw + PI + Math.sin(t * 0.6) * (yt ? 0.35 : 0.5); a.head.copy(m.p); a.head.y += 0.59 + Math.abs(Math.sin(t * 2.6)) * 0.018; a.quat.setFromEuler(_e.set(Math.sin(t * 2.6) * 0.07, y - (yt ? 0.25 : 0), Math.sin(t * 1.3) * 0.08)); a.bodyYaw = y; const coucou = yt ? borne(Math.sin(t * 0.7) * 3, 0, 1) : 0;
    for (const i of [0, 1]) { const s = i ? 1 : -1, l = i ? 0.06 + 0.05 * Math.sin(t * 2.6) : 0; a.hands[i].p.set(s * 0.29, -0.5 + l, -0.13 - l); a.hands[i].q.setFromEuler(_e.set(-1.0, y, 0)); if (!i && coucou > 0) { a.hands[i].p.lerp(_d.set(-0.33 + 0.07 * Math.sin(t * 9), 0.05, -0.2), coucou); a.hands[i].q.slerp(_q.setFromEuler(_e.set(0.9, y, 0.35 * Math.sin(t * 9))), coucou); } a.hands[i].p.applyAxisAngle(UP, y).add(a.head); } a.update(dt);
    if (al() < dt * 1.6) g.fx.spawn(_v.set(m.p.x + (al() - 0.5) * 0.8, 0.5 + al() * 0.9, m.p.z + (al() - 0.5) * 0.6), _d.set(0, 0.12, 0), { sorte: 1, vie: 1, taille: 0.04, couleur: this.X.etincelle });
  }
  dispose() { this.av.dispose(); }
}
const _q = new THREE.Quaternion();

export class Exclusif {
  constructor(level) {
    this.mur = level.at('exclu_entree').p.z - 1.6; /* le mur de la façade */ this.place(level); this.level = level; this.game = level.game; this.code = ''; this.info = ''; this.S = [new Socle(this, '', LISTE_PEAUX.filter((id) => !PEAUX[id].modele), 1), new Socle(this, '2', LISTE_PEAUX.filter((id) => PEAUX[id].modele), -1)]; this.P = ['og', 'yt', 'vip', 'flari', 'scp'].map((id) => new Stand(this, id));
    this.borne_(); chargeBete().then(() => { if (level.mort) return; for (const s of this.S) s.montre(); this.pret = true; this.maj(); });
  }
  // la place du Pack SCP : contre le mur, à gauche de l'entrée quand on est dedans
  place(L) {
    const h = { point: V(), normal: V() }, x = -2.75, d = L.game.world.ray(V(x, 2, this.mur + 4), V(0, 0, -1), 6, h), z = d < 6 ? h.point.z : this.mur + 0.9, q = new THREE.Quaternion(), s = V(1, 1, 1); L.mark.exclu_scp = { p: V(x, 0.41, z + 1), q, s, yaw: 0, d: {} }; L.mark.exclu_scptab = { p: V(x, 2.05, z + 0.03), q, s: V(1.76, 1.36, 1), yaw: 0, d: {} };
    const m = [0x2b2e34, 0xff8a2a].map((c) => dyn({ color: c, gloss: 0.3 })), o = new THREE.Group(), g = [new THREE.CylinderGeometry(0.62, 0.7, 0.36, 30).translate(0, 0.2, 0), new THREE.CylinderGeometry(0.64, 0.64, 0.05, 30).translate(0, 0.385, 0)]; g.forEach((k, i) => o.add(new THREE.Mesh(k, m[i]))); const cadre = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.5, 0.05), m[0]); cadre.position.set(0, 2.05, -1.0); o.add(cadre); o.position.set(x, 0, z + 1); L.root.add(o); L.jetables.push(...m); L.game.world.addMover(new THREE.CylinderGeometry(0.64, 0.7, 0.41, 16).translate(0, 0.205, 0), o, 'bois'); L.suit({ position: V(x, 0.5, z + 1.2), probe: (c) => m.forEach((k) => k.uniforms.uProbe.value.set(c.r, c.g, c.b)) });
  }
  // un vrai achat : on prévient, puis on ouvre la page de paiement du créateur du jeu
  achete(id) {
    const g = this.game, v = VENTES[id], l = lienAchat(id), N = PEAUX[id]?.niveau; if (!l) { g.audio.play('erreur'); return g.hud.dit(N ? `La vente n’est pas encore ouverte. Passe niveau ${N} pour avoir ce monstre gratuitement !` : 'La vente n’est pas encore ouverte. Tu as un code cadeau ? Tape-le sur la borne !', { dur: 4.2 }); }
    if (g.vr) return g.hud.dit('Pour acheter, sors de la VR et reviens ici en jouant sur l’écran.', { dur: 4.5 }); g.saisie.achat({ titre: `${v.nom} : ${v.prix}`, texte: 'C’est du vrai argent. Si tu n’es pas majeur, demande d’abord à tes parents. Après le paiement, tu recevras un code cadeau : tape-le sur la borne du palais Exclusif.', lien: l });
  }

  // --- la borne à codes ---
  borne_() {
    const g = this.game, L = this.level, s = L.at('exclu_ecran'), k = L.at('exclu_clavier'), G = new THREE.Group(); this.B = { o: G, p: s.p, r: 1.2 }; L.root.add(G); this.ecran = new Dessin({ w: s.s.x, h: s.s.y, px: 820, transparent: false }); this.ecran.position.copy(s.p); this.ecran.quaternion.copy(s.q); this.ecran.translateZ(0.006); G.add(this.ecran);
    this.clavier = new Clavier(g, (t) => this.touche(t), false); this.clavier.position.copy(k.p); this.clavier.rotation.set(0.42, k.yaw, 0, 'YXZ'); this.clavier.translateY(0.012); G.add(this.clavier); L.suit({ position: V(k.p.x, 0.6, k.p.z), probe: (c) => this.clavier.mat.uniforms.uProbe.value.set(c.r, c.g, c.b) });
    g.interact.zone(this.ecran, V(s.s.x / 2, s.s.y / 2, 0.05), () => this.ecrit(), { aide: 'Écrire un code cadeau', portee: 5 });
  }
  touche(t) { if (this.attend) return; this.info = ''; if (t.length === 1 && t !== ' ' && t !== '-' && this.code.length < 12) this.code += t; else if (t === 'efface') this.code = this.code.slice(0, -1); else if (t === 'ok') return void this.verifie(); this.peint(); }
  async ecrit() { const g = this.game; if (g.vr || this.attend) return; const c = await g.saisie.demande({ titre: 'Code cadeau', texte: this.code, aide: '12 lettres et chiffres, avec ou sans les tirets.', max: 16, majuscules: true }); if (c === null || this.level.mort) return; this.code = net(c); this.peint(); return this.verifie(); }
  async verifie() {
    const g = this.game, dis = (t) => { this.info = t; this.peint(); }; if (this.attend) return; if (this.code.length < 12) { g.audio.play('erreur'); return dis('Un code a 12 lettres et chiffres.'); } this.attend = true; dis('Je vérifie…'); let id = null; try { id = await cadeau(this.code); } catch { /* navigateur trop vieux */ } if (!id) await new Promise((f) => setTimeout(f, 900)); this.attend = false; if (this.level.mort) return; this.code = ''; if (!id) { g.audio.play('erreur'); return dis('Ce code ne marche pas. Vérifie chaque lettre.'); }
    const nom = nomArticle(id); if (!donne(g, id)) { g.audio.play('valide'); return dis(`Tu as déjà « ${nom} ». Garde le code pour un ami !`); } g.audio.play('tresor'); g.audio.play('gagne', { vol: 0.6, delay: 0.5 }); g.fx.confettis(_v.copy(g.player.head).addScaledVector(_d.set(0, 0, -1).applyQuaternion(g.player.headWorldQuat), 1.2)); g.hud.dit(`« ${nom} » est à toi. Merci !`, { dur: 4, couleur: COUL.or }); for (const s of this.S) s.va(id); dis(`« ${nom} » est à toi !`);
  }

  // --- dessins ---
  maj() { if (!this.pret) return; this.sig = this.signe(); for (const x of this.S) x.maj(); for (const x of this.P) x.maj(); this.peint(); }
  peint() {
    this.ecran.refait((c, W, H) => {
      const f = c.createRadialGradient(W / 2, H / 2, H * 0.1, W / 2, H / 2, W * 0.7); f.addColorStop(0, '#3a2d78'); f.addColorStop(1, '#1b1742'); c.fillStyle = f; c.fillRect(0, 0, W, H); ligne(c, 'Code cadeau', W / 2, H * 0.15, 92, TITRE, COUL.or, W * 0.9); const T = (t, y, px, col, font) => { c.font = police(font, px); c.fillStyle = col; lignes(c, t, W * 0.86).forEach((l, i) => c.fillText(l, W / 2, y + i * px * 1.25)); };
      T('Tu as reçu un code ? Écris-le ici pour débloquer ton cadeau.', H * 0.3, 42, COUL.creme, TEXTE); c.fillStyle = '#120f30'; rond(c, W * 0.05, H * 0.45, W * 0.9, H * 0.17, 26); c.fill(); c.lineWidth = 5; c.strokeStyle = COUL.lavande; c.stroke(); ligne(c, (this.code + '_'.repeat(12 - this.code.length)).replace(/(.{4})(?=.)/g, '$1 - '), W / 2, H * 0.54, 62, FORT, COUL.creme, W * 0.84);
      T(this.info || (this.game.vr ? 'Écris sur le clavier, puis tape OK' : 'Clique sur l’écran pour écrire avec ton clavier'), H * 0.76, 42, this.info ? COUL.or : COUL.lavande, FORT);
    });
  }
  signe() { const s = this.game.save, d = s.d; return [d.peau, s.rang, Math.floor(part(d.xp) * 12), d.exclus.length, d.motif, d.tete, d.visage, d.dos, this.game.vr].join(); }

  // le mur cache presque tout : on ne dessine que ce qui se voit par l'entrée
  voit(p, r) { const H = this.game.player.head, MUR = this.mur; if (H.z > MUR - 0.4) return Math.abs(H.x - ENTREE) < 6.2 && H.z < MUR + 11; /* dedans ; sinon on est derrière un mur, comme au parc d’attractions */ if (p.distanceToSquared(H) > 1200) return false; const t = (MUR - H.z) / (p.z - H.z), x = H.x + (p.x - H.x) * t; return Math.abs(x - ENTREE) < 1 + r * (1 - t) + 0.25; }
  update(dt) {
    const g = this.game, jeu = g.etat === 'jeu'; for (const x of [...this.S, ...this.P, this.B]) x.o.visible = jeu && this.voit(x.p, x.r); for (const x of this.S) x.update(dt); for (const x of this.P) x.update(dt);
    this.clavier.update(dt); if ((this.tm = (this.tm || 0) - dt) < 0) { this.tm = 0.5; if (this.pret && this.sig !== this.signe()) this.maj(); }
  }
  dispose() { for (const x of [...this.S, ...this.P]) x.dispose(); }
}
