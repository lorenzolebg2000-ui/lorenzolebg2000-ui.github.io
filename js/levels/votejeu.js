// La salle de vote de « Patate chaude » et du « Sol est en lave » : un plateau de jeu télévisé, avec une carte sur chacun des trois grands écrans.
import * as THREE from 'three';
import { Scrutin, image } from './scrutin.js';
import { G } from '../core/materials.js';
import { ciel } from '../core/sky.js';
import { Dessin, panneau, police, rond, lignes, COUL, TITRE, TEXTE, FORT } from '../core/ui3d.js';
import { MODES, lieu } from '../entities/arenes.js';
const _v = new THREE.Vector3(), al = Math.random;
// l'allure du plateau et les règles de chaque mode
const STYLE = {
  patate: { fond: ['#7a1420', '#3a0a1c'], vif: '#ffc23c', trait: '#ff6a3c', lum: [[1.05, 0.86, 0.62], [0.5, 0.42, 0.8], [1.1, 0.34, 0.16]], porte: 0xffc23c, rideau: 0xce4650, regles: [['LA BOMBE', '#ff8a5a', 'Elle sort et choisit un singe. S’il l’a encore quand elle explose, il est cuit !'], ['PASSE-LA', '#ffc23c', 'Touche un autre singe pour la lui donner, ou lance-la-lui.'], ['LES CUITS', '#9fd8ff', 'Ils regardent d’en haut et lancent des tomates. Le dernier singe gagne !']] },
  lave: { fond: ['#5a1a0c', '#24081c'], vif: '#ff9a3c', trait: '#ff5a1c', lum: [[1.0, 0.7, 0.44], [0.4, 0.36, 0.8], [1.5, 0.5, 0.1]], porte: 0xff7a1e, rideau: 0xd8602c, regles: [['LA LAVE', '#ff7a3a', 'Elle monte par vagues, chaque fois plus haut. Le trait orange montre jusqu’où.'], ['GRIMPE !', '#ffc23c', 'Monte plus haut que le trait avant qu’elle arrive. Tu as trois vies.'], ['LES GRILLÉS', '#9fd8ff', 'Ils regardent d’en haut et lancent des coussins. Le dernier debout gagne !']] } };
// une patte levée pour chaque vote
function patte(c, x, y, r, couleur) { c.fillStyle = couleur; c.beginPath(); c.ellipse(x, y + r * 0.2, r * 0.62, r * 0.66, 0, 0, 7); c.fill(); for (const [a, l] of [[-0.62, 1.0], [-0.22, 1.18], [0.18, 1.16], [0.56, 1.0]]) { c.beginPath(); c.ellipse(x + Math.sin(a) * r * l, y - Math.cos(a) * r * l * 0.92, r * 0.18, r * 0.4, a, 0, 7); c.fill(); } c.beginPath(); c.ellipse(x - r * 0.84, y + r * 0.1, r * 0.18, r * 0.36, -1.0, 0, 7); c.fill(); }
export default class VoteJeu extends Scrutin {
  async load() {
    const M = this.M = MODES[this.id === 'vote_p' ? 'patate' : 'lave'], S = this.S = STYLE[this.id === 'vote_p' ? 'patate' : 'lave']; this.fichier = 'plateau';
    const [, ...im] = await Promise.all([this.decor({ echelle: 3, emis: { ampoule: 0xffd08a, neon: S.trait }, teintes: { velours_rouge: S.rideau } }), ...M.cartes.map((id) => image(`assets/images/carte_${id}.webp`))]); this.im = im;
    this.ambiance({ brumeA: 0x2a1238, brumeB: 0x180a28, dens: 0.004, max: 0.6, ciel: 0xffe8d0, sol: 0x6a4a5a, soleil: 0xffe0b0, dir: [0.2, 0.9, 0.35], groupes: S.lum, expo: 1.06, sat: 1.08, doux: 0.5 }); this.root.add(ciel({ haut: 0x140a30, milieu: 0x2c1450, bas: 0x5a2468, etoiles: 0.8, nuages: 0.2, tn: 0x8a4aa0 }));
    this.ouvre({ ids: M.cartes, son: 'valide', voix: 0.9, places: [0, 1, 2, 3, 4].map((i) => { const m = this.at('place' + i); return [m.p.x, m.p.z, m.yaw, m.p.y]; }) }); this.k = 0; this.panneaux();
  }
  panneaux() {
    const g = this.game, S = this.S; this.cartes = this.ids.map((id, i) => { const m = this.at('carte' + i), d = new Dessin({ w: m.s.x, h: m.s.y, px: 720, transparent: false }); this.pose(d, 'carte' + i, 0, 0, 0.005); g.interact.zone(d, new THREE.Vector3(m.s.x / 2, m.s.y / 2, 0.05), () => this.vote(i), { aide: `Voter : ${lieu(id).nom}`, portee: 9 }); return d; });
    const k = this.at('chrono'), t = this.at('titre'), r = this.at('regles'), e = this.at('affiche_retour'); this.chrono = new Dessin({ w: k.s.x, h: k.s.y, px: 512, transparent: false }); this.pose(this.chrono, 'chrono', 0, 0, 0.005);
    this.pose(new Dessin({ w: t.s.x, h: t.s.y, px: 1024, transparent: false, draw: (c, W, H) => { const f = c.createLinearGradient(0, 0, 0, H); f.addColorStop(0, S.fond[0]); f.addColorStop(1, S.fond[1]); c.fillStyle = f; c.fillRect(0, 0, W, H); let s = H * 0.72; do { c.font = police(TITRE, s); s -= 3; } while (c.measureText(this.M.nom).width > W * 0.92); c.lineWidth = s * 0.16; c.strokeStyle = 'rgba(20,4,16,.75)'; c.strokeText(this.M.nom, W / 2, H * 0.53); c.fillStyle = S.vif; c.fillText(this.M.nom, W / 2, H * 0.53); } }), 'titre', 0, 0, 0.005);
    this.pose(new Dessin({ w: r.s.x, h: r.s.y, px: 1024, transparent: false, draw: (c, W, H) => { const f = c.createLinearGradient(0, 0, 0, H); f.addColorStop(0, S.fond[0]); f.addColorStop(1, S.fond[1]); c.fillStyle = f; c.fillRect(0, 0, W, H); c.fillStyle = COUL.creme; c.font = police(TITRE, 74); c.fillText('Comment on joue ?', W / 2, 74); let y = 168; c.textAlign = 'left'; for (const [a, h, x] of S.regles) { c.fillStyle = h; c.font = police(TITRE, 46); c.fillText(a, 62, y); y += 52; c.fillStyle = COUL.creme; c.font = police(TEXTE, 38); for (const l of lignes(c, x, W - 124)) { c.fillText(l, 62, y); y += 46; } y += 26; } c.textAlign = 'center'; } }), 'regles', 0, 0, 0.005);
    this.pose(panneau('Retour au lobby', { w: e.s.x, h: e.s.y, px: 512 }), 'affiche_retour', 0, 0, 0.01);
  }
  start() { this.game.audio.reverb(0.9, 0.12, 0.5); this.redessine(); }
  entre() { const g = this.game; g.audio.playMusic('chambre2'); g.audio.playAmb('chambre', 0.4); if (!this.opt?.suite) { g.audio.play('cadeau', { vol: 0.7 }); g.hud.dit(this.M.nom, { titre: true, dur: 2.2, couleur: this.S.vif }); } g.hud.dit('Touche l’écran de la carte que tu veux !', { dur: 2.8 }); this.sec = -1; }
  // une partie est déjà en cours ici : on y va comme spectateur, et on jouera la prochaine
  occupee(i) { const g = this.game; if (g.occupe) return false; g.hud.dit('Une partie est en cours : tu vas la regarder.', { dur: 2 }); g.va(this.ids[i], { couleur: this.S.porte }); return true; }
  annonce(d) { const g = this.game, L = lieu(this.ids[d.carte]); g.audio.play('gagne', { vol: 0.5 }); g.hud.dit(L.nom, { titre: true, dur: 2.4, couleur: this.S.vif }); g.hud.dit(L.sous, { dur: 2.2 }); g.fx.confettis(_v.copy(this.cartes[d.carte].position).addScaledVector(g.player.head, 0).setZ(this.cartes[d.carte].position.z + 0.6)); }
  emmene(c) { this.game.va(this.ids[c.carte], { joueurs: c.joueurs, vote: true, couleur: this.S.porte }); }

  redessine() {
    const moi = this.game.net.moi.id, V = [...this.V], q = this.moi(), S = this.S; this.sig = this.signature();
    this.cartes.forEach((d, i) => { const K = lieu(this.ids[i]), pris = this.enCours(i), la = V.filter(([, x]) => x.v === i), choisi = q.v === i, gagne = this.gagne === i, perdu = this.gagne >= 0 && !gagne; d.refait((c, W, H) => {
      const im = this.im[i], h = H * 0.62; c.fillStyle = S.fond[1]; c.fillRect(0, 0, W, H); if (im) { const k = Math.max(W / im.width, h / im.height); c.save(); c.beginPath(); c.rect(0, 0, W, h); c.clip(); c.drawImage(im, (W - im.width * k) / 2, (h - im.height * k) / 2, im.width * k, im.height * k); c.restore(); }
      const f = c.createLinearGradient(0, h, 0, H); f.addColorStop(0, S.fond[0]); f.addColorStop(1, S.fond[1]); c.fillStyle = f; c.fillRect(0, h, W, H - h); c.fillStyle = S.vif; c.fillRect(0, h - 5, W, 10);
      let s = 66; do { c.font = police(TITRE, s); s -= 2; } while (c.measureText(K.nom).width > W * 0.92); c.fillStyle = COUL.creme; c.fillText(K.nom, W / 2, h + H * 0.062); c.font = police(TEXTE, 29); c.fillStyle = 'rgba(255,241,214,.82)'; c.fillText(K.sous, W / 2, h + H * 0.125, W * 0.92);
      const p = Math.min(1, 5.6 / Math.max(1, la.length)), pas = Math.min(112, W * 0.92 / Math.max(1, la.length)); la.forEach(([id], a) => { const x = W / 2 + (a - (la.length - 1) / 2) * pas, y = h + H * 0.225; patte(c, x, y, 30 * p, id === moi ? S.vif : 'rgba(255,241,214,.8)'); c.font = police(FORT, 23 * p); c.fillStyle = id === moi ? S.vif : COUL.creme; c.fillText(this.nom(id), x, y + 52 * p, pas * 0.96); });
      if (!la.length && this.gagne < 0) { rond(c, W * 0.2, h + H * 0.195, W * 0.6, H * 0.105, 26); c.fillStyle = 'rgba(255,255,255,.13)'; c.fill(); c.font = police(FORT, 33); c.fillStyle = COUL.creme; c.fillText(pris ? 'Touche pour regarder' : 'Touche pour voter', W / 2, h + H * 0.25); }
      if (pris) { c.fillStyle = 'rgba(12,4,16,.6)'; c.fillRect(0, 0, W, h - 5); c.font = police(TITRE, 62); c.fillStyle = S.vif; c.fillText('Partie en cours', W / 2, h * 0.5); } if (perdu) { c.fillStyle = 'rgba(12,4,16,.7)'; c.fillRect(0, 0, W, H); } if (choisi || gagne) { c.lineWidth = 20; c.strokeStyle = gagne ? '#fff2b8' : S.vif; c.strokeRect(10, 10, W - 20, H - 20); } }); });
  }
  horloge(s) { const g = this.game, S = this.S; g.hud.but(this.moi().v < 0 ? `Vote pour une carte : ${s} s` : `Départ dans ${s} s`); this.chrono.refait((c, W, H) => { c.fillStyle = S.fond[1]; c.fillRect(0, 0, W, H); c.font = police(TITRE, H * 0.74); c.fillStyle = s <= 5 ? '#ff5a3c' : S.vif; c.fillText(s, W / 2, H * 0.55); }); }
  // les ampoules du plateau courent autour des écrans
  anime(dt) { this.k += dt * (this.ph ? 9 : 3); const f = 0.8 + 0.2 * Math.sin(this.k), L = this.S.lum; G.uL2.value.set(L[2][0] * f, L[2][1] * f, L[2][2] * f); const m = this.mats.ampoule; if (m) { this.e0 ??= m.uniforms.uEmi.value.clone(); m.uniforms.uEmi.value.copy(this.e0).multiplyScalar(0.72 + 0.28 * Math.sin(this.k * 2)); } if (this.ph && al() < dt * 20) this.game.fx.spawn(_v.set((al() - 0.5) * 9, 5, -3 + al() * 5), new THREE.Vector3(0, -0.8, 0), { sorte: 1, vie: 2.4, taille: 0.05, couleur: 0xffe08a }); }
}
