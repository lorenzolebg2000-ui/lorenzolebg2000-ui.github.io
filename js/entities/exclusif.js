// La salle Exclusif : les peaux de monstre sur le grand socle, le pack OG, et la borne où l'on tape un code cadeau.
import * as THREE from 'three';
import { Bouton, Dessin, police, rond, lignes, COUL, TITRE, TEXTE, FORT } from '../core/ui3d.js';
import { Avatar } from '../core/avatar.js';
import { habille, TENUE_OG } from '../core/cosmetiques.js';
import { cadeau, donne, net } from '../core/cadeaux.js';
import { part, seuil } from '../core/progres.js';
import { VENTES, lienAchat } from '../ventes.js';
import { PEAUX, LISTE_PEAUX, possede, peauDe } from './peaux.js';
import { Bete, chargeBete, ECHELLE } from './bete.js';
import { Clavier } from './tele.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _v = V(), _d = V(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), UP = V(0, 1, 0), PI = Math.PI, NIVEAU = 20, MUR = -11, borne = (x, a, b) => Math.min(b, Math.max(a, x));
const fondNuit = (c, W, H, bord) => { const f = c.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#372a72'); f.addColorStop(1, '#1b1742'); c.fillStyle = f; rond(c, 6, 6, W - 12, H - 12, 36); c.fill(); if (bord) { c.lineWidth = 9; c.strokeStyle = bord; c.stroke(); } };
// texte ajusté à la largeur, sur une seule ligne
const ligne = (c, t, x, y, px, font, coul, max) => { do { c.font = police(font, px); px -= 2; } while (c.measureText(t).width > max && px > 12); c.fillStyle = coul; c.fillText(t, x, y); };

export class Exclusif {
  constructor(level) {
    this.level = level; this.game = level.game; this.t = 0; this.i = LISTE_PEAUX.indexOf('lave'); this.code = ''; this.info = ''; this.tG = 3; this.bete = null; this.G = {};
    const zone = (n, r) => { const o = new THREE.Group(); level.root.add(o); return (this.G[n] = { o, p: level.at('exclu_' + n).p, r }); }; zone('bete', 1.6); zone('og', 1.1); zone('ecran', 1.2);
    this.socle(); this.stand(); this.borne_(); chargeBete().then(() => { if (!level.mort) this.montre(); });
  }
  // --- le grand socle : choisir sa peau de monstre ---
  socle() {
    const g = this.game, G = this.G.bete.o, m = this.m = this.level.at('exclu_bete'), t = this.level.at('exclu_table'), P = new THREE.Group(); P.position.copy(t.p); P.quaternion.copy(t.q); P.rotateX(-(PI / 2 - 0.32)); G.add(P); const B = (o, x, y) => { const b = new Bouton(g, { d: 0.05, ...o }); b.position.set(x, y, 0.028); P.add(b); return b; };
    B({ w: 0.27, h: 0.36, texte: '<', size: 0.6, couleur: COUL.lavande, presse: () => this.tourne(-1), aide: 'Monstre d’avant' }, -0.79, -0.01); B({ w: 0.27, h: 0.36, texte: '>', size: 0.6, couleur: COUL.lavande, presse: () => this.tourne(1), aide: 'Monstre suivant' }, 0.79, -0.01);
    this.nom = new Dessin({ w: 1.2, h: 0.17, px: 720 }); this.nom.position.set(0, 0.105, 0.012); P.add(this.nom); this.bPeau = B({ w: 1.16, h: 0.18, texte: '…', size: 0.56, presse: () => this.prendre() }, 0, -0.095);
    // la fiche, debout à côté du socle
    const f = this.fiche = new Dessin({ w: 1.3, h: 1.06, px: 820 }); f.position.set(m.p.x + 0.35, 1.32, m.p.z + 1.72); f.rotation.y = PI / 2 + 0.5; G.add(f);
  }
  get id() { return LISTE_PEAUX[this.i]; }
  tourne(s) { this.i = (this.i + s + LISTE_PEAUX.length) % LISTE_PEAUX.length; this.montre(); this.game.audio.play('equipe', { pos: this.m.p, vol: 0.8 }); this.game.fx.gerbe(_v.copy(this.m.p).setY(this.m.p.y + 0.5), 18, { sorte: 1, vit: 1.6, haut: 1.8, taille: 0.07, couleur: PEAUX[this.id].couleur }); this.gronde(0.45); }
  montre() {
    const g = this.game, m = this.m; if (this.bete?.peau !== this.id) { this.bete?.dispose(); const b = this.bete = new Bete(g, { peau: this.id }); b.sangV = 0; b.av.material.uniforms.uSang.value = 0; b.av.head.copy(m.p).y += 0.6 * ECHELLE; b.av.bodyYaw = m.yaw + PI; b.montre(false); this.pose(); }
    this.maj();
  }
  gronde(vol) { const b = this.bete; if (!b) return; b.gronde(1.5, 0.85); this.game.audio.play('grogne', { pos: b.av.head, vol, rate: 0.95 + Math.random() * 0.15, ref: 2.2, max: 12 }); }
  // la statue : campée sur ses poings, elle se tourne doucement de tous les côtés
  pose() {
    const b = this.bete, a = b.av, m = this.m, t = this.t, y = m.yaw + PI + Math.sin(t * 0.42) * 0.75, H = this.game.player.head; a.head.set(m.p.x, m.p.y + (0.6 + Math.sin(t * 1.3) * 0.012) * ECHELLE, m.p.z); _d.copy(H).sub(a.head); let r = Math.atan2(-_d.x, -_d.z) - y; r = borne(Math.atan2(Math.sin(r), Math.cos(r)), -0.6, 0.6) * (_d.lengthSq() < 20 ? 1 : 0); this.r = (this.r || 0) + (r - (this.r || 0)) * 0.05; a.quat.setFromEuler(_e.set(0.02 + Math.sin(t * 0.9) * 0.04, y + this.r, Math.sin(t * 0.7) * 0.04)); a.bodyYaw = y;
    for (const i of [0, 1]) { const s = i ? 1 : -1; a.hands[i].p.set(s * 0.37, -0.55, -0.24).multiplyScalar(ECHELLE).applyAxisAngle(UP, y).add(a.head).setY(m.p.y + 0.09); a.hands[i].q.setFromEuler(_e.set(-0.25, y - s * 0.12, 0)); a.hands[i].curl = 0.35; }
  }
  // ce que fait le gros bouton : choisir, ou acheter
  prendre() {
    const g = this.game, s = g.save, id = this.id; if (!possede(s, id)) return this.achete(id); if (peauDe(s) === id) return g.hud.dit('Ce monstre est déjà le tien. Joue à Be The Monster ou au Bac à sable !');
    s.d.peau = id; s.write(); g.net.envoieLook(); g.audio.play('valide', { pos: this.m.p }); this.gronde(0.8); g.fx.confettis(_v.copy(this.m.p).setY(1.7)); g.hud.dit(`Tu seras « ${PEAUX[id].nom} » quand tu joueras le monstre !`); this.maj();
  }
  // un vrai achat : on prévient, puis on ouvre la page de paiement du créateur du jeu
  achete(id) {
    const g = this.game, v = VENTES[id], l = lienAchat(id); if (!l) { g.audio.play('erreur'); return g.hud.dit(id === 'lave' ? `La vente n’est pas encore ouverte. Passe niveau ${NIVEAU} pour avoir ce monstre gratuitement !` : 'La vente n’est pas encore ouverte. Reviens bientôt !', { dur: 4.2 }); }
    if (g.vr) return g.hud.dit('Pour acheter, sors de la VR et reviens ici en jouant sur l’écran.', { dur: 4.5 }); g.saisie.achat({ titre: `${v.nom} : ${v.prix}`, texte: 'C’est du vrai argent. Si tu n’es pas majeur, demande d’abord à tes parents. Après le paiement, tu recevras un code cadeau : tape-le sur la borne de la salle Exclusif.', lien: l });
  }

  // --- le pack OG ---
  stand() {
    const g = this.game, G = this.G.og.o, m = this.level.at('exclu_og'), a = this.og = new Avatar({}); this.mo = m; habille(a, { fur: '#a8683c', ...TENUE_OG }); a.lids = 0.3; G.add(a.root); this.level.suit({ position: V(m.p.x, 1.0, m.p.z), probe: (k) => a.probe(k) }); a.bodyYaw = m.yaw + PI; a.head.copy(m.p).y += 0.59; for (const i of [0, 1]) a.hands[i].p.copy(a.head);
    const b = this.bOG = new Bouton(g, { w: 0.94, h: 0.27, d: 0.05, texte: '…', size: 0.42, presse: () => this.prendOG() }); b.position.copy(m.p).add(_v.set(0, -0.1, 0.74)); b.rotation.x = -0.62; G.add(b); this.tab = new Dessin({ w: 1.76, h: 1.36, px: 900, transparent: false }); const T = this.level.at('exclu_ogtab'); this.tab.position.copy(T.p).add(_v.set(0, 0, 0.006)); this.tab.quaternion.copy(T.q); G.add(this.tab);
  }
  get enOG() { const d = this.game.save.d; return Object.entries(TENUE_OG).every(([k, v]) => d[k] === v); }
  prendOG() {
    const g = this.game, d = g.save.d; if (!g.save.a('og')) return this.achete('og'); this.level.essai = null; if (this.enOG) { d.motif = 'uni'; d.tete = d.visage = d.dos = null; } else Object.assign(d, TENUE_OG); g.audio.play('equipe', { pos: this.mo.p }); g.save.write(); g.look(); this.maj();
  }

  // --- la borne à codes ---
  borne_() {
    const g = this.game, G = this.G.ecran.o, L = this.level, s = L.at('exclu_ecran'), k = L.at('exclu_clavier'); this.ecran = new Dessin({ w: s.s.x, h: s.s.y, px: 820, transparent: false }); this.ecran.position.copy(s.p); this.ecran.quaternion.copy(s.q); this.ecran.translateZ(0.006); G.add(this.ecran);
    this.clavier = new Clavier(g, (t) => this.touche(t), false); this.clavier.position.copy(k.p); this.clavier.rotation.set(0.42, k.yaw, 0, 'YXZ'); this.clavier.translateY(0.012); G.add(this.clavier); L.suit({ position: V(k.p.x, 0.6, k.p.z), probe: (c) => this.clavier.mat.uniforms.uProbe.value.set(c.r, c.g, c.b) });
    g.interact.zone(this.ecran, V(s.s.x / 2, s.s.y / 2, 0.05), () => this.ecrit(), { aide: 'Écrire un code cadeau', portee: 5 });
  }
  touche(t) { if (this.attend) return; this.info = ''; if (t.length === 1 && t !== ' ' && t !== '-' && this.code.length < 12) this.code += t; else if (t === 'efface') this.code = this.code.slice(0, -1); else if (t === 'ok') return void this.verifie(); this.peint(); }
  async ecrit() { const g = this.game; if (g.vr || this.attend) return; const c = await g.saisie.demande({ titre: 'Code cadeau', texte: this.code, aide: '12 lettres et chiffres, avec ou sans les tirets.', max: 16, majuscules: true }); if (c === null || this.level.mort) return; this.code = net(c); this.peint(); return this.verifie(); }
  async verifie() {
    const g = this.game, dis = (t) => { this.info = t; this.peint(); }; if (this.attend) return; if (this.code.length < 12) { g.audio.play('erreur'); return dis('Un code a 12 lettres et chiffres.'); } this.attend = true; dis('Je vérifie…'); let id = null; try { id = await cadeau(this.code); } catch { /* navigateur trop vieux */ } if (!id) await new Promise((f) => setTimeout(f, 900)); this.attend = false; if (this.level.mort) return; this.code = ''; if (!id) { g.audio.play('erreur'); return dis('Ce code ne marche pas. Vérifie chaque lettre.'); }
    if (!donne(g, id)) { g.audio.play('valide'); return dis(`Tu as déjà « ${VENTES[id].nom} ». Garde le code pour un ami !`); } g.audio.play('tresor'); g.audio.play('gagne', { vol: 0.6, delay: 0.5 }); g.fx.confettis(_v.copy(g.player.head).addScaledVector(_d.set(0, 0, -1).applyQuaternion(g.player.headWorldQuat), 1.2)); g.hud.dit(`« ${VENTES[id].nom} » est à toi. Merci !`, { dur: 4, couleur: COUL.or }); if (id === 'lave') { this.i = LISTE_PEAUX.indexOf('lave'); this.montre(); } dis(`« ${VENTES[id].nom} » est à toi !`);
  }

  // --- dessins ---
  maj() {
    const s = this.game.save, id = this.id, X = PEAUX[id], eu = possede(s, id), mis = peauDe(s) === id, n = s.rang, prix = VENTES.lave.prix; this.sig = this.signe();
    this.nom.refait((c, W, H) => { c.fillStyle = 'rgba(20,14,52,.92)'; rond(c, 3, 3, W - 6, H - 6, 26); c.fill(); ligne(c, X.nom, W / 2, H / 2 + 3, 68, TITRE, X.couleur, W * 0.9); });
    this.bPeau.texte(eu ? (mis ? 'C’est ton monstre' : 'Choisir ce monstre') : lienAchat(id) ? `Acheter : ${prix}` : `${prix} ou niveau ${NIVEAU}`, eu ? (mis ? COUL.vert : COUL.bleu) : COUL.or); this.bPeau.aide = eu ? '' : lienAchat(id) ? 'Acheter (vrai argent)' : 'Comment l’avoir ?';
    this.fiche.refait((c, W, H) => {
      fondNuit(c, W, H, X.exclu ? COUL.or : '#7a63c8'); ligne(c, X.nom, W / 2, H * 0.14, 86, TITRE, X.couleur, W * 0.88); ligne(c, X.sous, W / 2, H * 0.265, 40, TEXTE, COUL.creme, W * 0.88); const T = (t, y, px, col, font = FORT) => { c.font = police(font, px); c.fillStyle = col; const L = lignes(c, t, W * 0.86); L.forEach((l, i) => c.fillText(l, W / 2, y + i * px * 1.22)); return y + L.length * px * 1.22; };
      if (eu) { T(mis ? 'C’est ton monstre !' : 'Il est à toi', H * 0.43, 56, mis ? COUL.vert : COUL.or); T('Tu le joues dans Be The Monster et dans le Bac à sable.', H * 0.6, 40, COUL.creme, TEXTE); return; }
      c.fillStyle = COUL.or; rond(c, W * 0.1, H * 0.345, W * 0.8, H * 0.15, 30); c.fill(); ligne(c, `${prix} ou niveau ${NIVEAU}`, W / 2, H * 0.425, 62, TITRE, COUL.nuit, W * 0.74);
      T(`Tu es niveau ${n}`, H * 0.585, 44, COUL.creme); const k = borne(s.d.xp / seuil(NIVEAU), 0.015, 1), x = W * 0.1, w = W * 0.8, y = H * 0.65, h = H * 0.07; c.fillStyle = '#120f30'; rond(c, x, y, w, h, h / 2); c.fill(); c.save(); rond(c, x, y, w, h, h / 2); c.clip(); c.fillStyle = X.couleur; c.fillRect(x, y, w * k, h); c.restore(); T('Chaque partie te fait monter de niveau. Tu as un code cadeau ? Tape-le sur la borne.', H * 0.81, 34, COUL.lavande, TEXTE);
    });
    const og = s.a('og'); this.bOG.texte(og ? (this.enOG ? 'Enlever la tenue OG' : 'Mettre la tenue OG') : `Pack OG : ${VENTES.og.prix}`, og ? (this.enOG ? COUL.vert : COUL.bleu) : COUL.or); this.bOG.aide = og ? '' : lienAchat('og') ? 'Acheter (vrai argent)' : 'Comment l’avoir ?';
    this.tab.refait((c, W, H) => {
      const f = c.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#2c2560'); f.addColorStop(1, '#141030'); c.fillStyle = f; c.fillRect(0, 0, W, H); const o = c.createLinearGradient(0, H * 0.03, 0, H * 0.24); o.addColorStop(0, '#fff6b8'); o.addColorStop(0.5, '#ffc42e'); o.addColorStop(1, '#d98608'); c.lineJoin = 'round'; c.font = police(TITRE, 138); c.lineWidth = 16; c.strokeStyle = '#0b0820'; c.strokeText('PACK OG', W / 2, H * 0.145); c.fillStyle = o; c.fillText('PACK OG', W / 2, H * 0.145);
      const L = ['Casquette et lunettes OG', 'Grosse chaîne en or', 'Pelage noir et or', 'Badge OG à côté de ton pseudo', '500 grains de sable']; c.textAlign = 'left'; L.forEach((t, i) => { const y = H * (0.315 + i * 0.1); c.fillStyle = COUL.or; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * PI / 5 - PI / 2, r = k % 2 ? 9 : 21; c.lineTo(W * 0.115 + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); c.font = police(FORT, 45); c.fillStyle = COUL.creme; c.fillText(t, W * 0.165, y + 2, W * 0.78); }); c.textAlign = 'center';
      c.fillStyle = og ? COUL.vert : COUL.or; rond(c, W * 0.25, H * 0.815, W * 0.5, H * 0.135, 32); c.fill(); ligne(c, og ? 'Il est à toi !' : VENTES.og.prix, W / 2, H * 0.887, og ? 58 : 84, TITRE, COUL.nuit, W * 0.46);
    }); this.peint();
  }
  peint() {
    this.ecran.refait((c, W, H) => {
      const f = c.createRadialGradient(W / 2, H / 2, H * 0.1, W / 2, H / 2, W * 0.7); f.addColorStop(0, '#3a2d78'); f.addColorStop(1, '#1b1742'); c.fillStyle = f; c.fillRect(0, 0, W, H); ligne(c, 'Code cadeau', W / 2, H * 0.15, 92, TITRE, COUL.or, W * 0.9); const T = (t, y, px, col, font) => { c.font = police(font, px); c.fillStyle = col; lignes(c, t, W * 0.86).forEach((l, i) => c.fillText(l, W / 2, y + i * px * 1.25)); };
      T('Tu as reçu un code ? Écris-le ici pour débloquer ton cadeau.', H * 0.3, 42, COUL.creme, TEXTE); c.fillStyle = '#120f30'; rond(c, W * 0.05, H * 0.45, W * 0.9, H * 0.17, 26); c.fill(); c.lineWidth = 5; c.strokeStyle = COUL.lavande; c.stroke(); ligne(c, (this.code + '_'.repeat(12 - this.code.length)).replace(/(.{4})(?=.)/g, '$1 - '), W / 2, H * 0.54, 62, FORT, COUL.creme, W * 0.84);
      T(this.info || (this.game.vr ? 'Écris sur le clavier, puis tape OK' : 'Clique sur l’écran pour écrire avec ton clavier'), H * 0.76, 42, this.info ? COUL.or : COUL.lavande, FORT);
    });
  }
  signe() { const s = this.game.save, d = s.d; return [d.peau, s.rang, Math.floor(part(d.xp) * 12), d.exclus.length, d.motif, d.tete, d.visage, d.dos, this.game.vr].join(); }

  // le mur cache presque tout : on ne dessine que ce qui se voit par l'entrée
  voit(p, r) { const H = this.game.player.head; if (H.x < MUR + 0.4) return H.x < MUR || p.distanceToSquared(H) < 900; const t = (MUR - H.x) / (p.x - H.x), z = H.z + (p.z - H.z) * t; return Math.abs(z - this.m.p.z) < 1 + r * (1 - t) + 0.25; }
  update(dt) {
    const g = this.game, jeu = g.etat === 'jeu'; this.t += dt; for (const x of Object.values(this.G)) x.o.visible = jeu && this.voit(x.p, x.r);
    const b = this.bete; if (b) { const on = this.G.bete.o.visible; b.montre(on); if (on) { this.pose(); b.update(dt); const d = g.player.head.distanceTo(b.av.head); if (d < 4.5 && (this.tG -= dt) < 0) { this.tG = 7 + Math.random() * 8; this.gronde(0.5); } } }
    if (this.G.og.o.visible) { const a = this.og, m = this.mo, y = m.yaw + PI + Math.sin(this.t * 0.6) * 0.5; a.head.copy(m.p); a.head.y += 0.59 + Math.abs(Math.sin(this.t * 2.6)) * 0.018; a.quat.setFromEuler(_e.set(Math.sin(this.t * 2.6) * 0.07, y, Math.sin(this.t * 1.3) * 0.08)); a.bodyYaw = y; for (const i of [0, 1]) { const s = i ? 1 : -1, l = i ? 0.06 + 0.05 * Math.sin(this.t * 2.6) : 0; a.hands[i].p.set(s * 0.29, -0.5 + l, -0.13 - l).applyAxisAngle(UP, y).add(a.head); a.hands[i].q.setFromEuler(_e.set(-1.0, y, 0)); } a.update(dt); if (Math.random() < dt * 1.6) g.fx.spawn(_v.set(m.p.x + (Math.random() - 0.5) * 0.8, 0.5 + Math.random() * 0.9, m.p.z + (Math.random() - 0.5) * 0.6), _d.set(0, 0.12, 0), { sorte: 1, vie: 1, taille: 0.04, couleur: 0xffe08a }); }
    this.clavier.update(dt); if ((this.tm = (this.tm || 0) - dt) < 0) { this.tm = 0.5; if (this.bete && this.sig !== this.signe()) this.maj(); }
  }
  dispose() { this.bete?.dispose(); this.bete = null; this.og.dispose(); }
}
