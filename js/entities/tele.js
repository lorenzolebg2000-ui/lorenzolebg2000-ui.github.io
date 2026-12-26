// La télé-ordinateur du lobby : nom, amis, couleur, réglages. Un vrai clavier que l'on tape avec les mains.
import * as THREE from 'three';
import { Dessin, police, rond, lignes, COUL, FORT, TITRE, TEXTE } from '../core/ui3d.js';
import { dyn } from '../core/materials.js';
export const PAGES = [['nom', 'Nom'], ['amis', 'Amis'], ['couleur', 'Couleur'], ['reglages', 'Réglages'], ['scores', 'Scores'], ['credits', 'Crédits']];
export const COULEURS = ['#a8683c', '#6b3f26', '#e0b26a', '#f3e6d2', '#7d7f92', '#33313f', '#e0584f', '#f08a3c', '#f2c94c', '#6fbf73', '#3f9d8f', '#5b8fe0', '#3f4fb0', '#8c6bd6', '#e07ab8', '#f7a9c0'];
const CREDITS = ['Personnages et décors : KayKit (Kay Lousberg), Quaternius et Kenney', 'Musiques : Komiku et HoliznaCC0', 'Bruitages : sons libres du domaine public', 'Polices : DynaPuff, Nunito, Creepster et Nosifer', 'Moteur : three.js, three-mesh-bvh, PeerJS', 'Tout est libre de droits. Merci à ces artistes !'];
class Clavier extends THREE.Group {
  constructor(game, touche) {
    super(); this.game = game; this.touche = touche; this.p = [[-1, 0], [-1, 0]]; this.der = 0; const K = [], key = (id, l, x, z, w, h, c = COUL.creme) => K.push({ id, l, x, z, w, h, c });
    PAGES.forEach(([id, l], i) => key('page:' + id, l, -1.07 + i * 0.428, -0.305, 0.41, 0.135, COUL.lavande)); const R = ['1234567890', 'AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN-']; R.forEach((r, j) => [...r].forEach((c, i) => key(c, c, -1.2 + i * 0.172, -0.145 + j * 0.147, 0.158, 0.134))); key(' ', 'espace', -1.2 + 7.99 * 0.172 + 0.09, 0.296, 0.49, 0.134);
    key('haut', '▲', 0.86, -0.145, 0.2, 0.134, COUL.bleu); key('gauche', '◀', 0.64, 0.002, 0.2, 0.134, COUL.bleu); key('bas', '▼', 0.86, 0.002, 0.2, 0.134, COUL.bleu); key('droite', '▶', 1.08, 0.002, 0.2, 0.134, COUL.bleu); key('efface', 'Effacer', 0.7, 0.2225, 0.32, 0.28, COUL.rose); key('ok', 'OK', 1.06, 0.2225, 0.36, 0.28, COUL.vert); this.K = K;
    const W = 2.7, H = 0.82, cv = document.createElement('canvas'); cv.width = 1350; cv.height = 410; this.cv = cv; const c = cv.getContext('2d'); c.fillStyle = '#b8a98c'; c.fillRect(0, 0, 1350, 410); c.textAlign = 'center'; c.textBaseline = 'middle';
    const pos = [], uv = [], nor = [], idx = [], kk = [];
    K.forEach((k, i) => {
      const px = (k.x + W / 2) * 500, py = (k.z + H / 2) * 500; c.fillStyle = k.c; c.fillRect(px - k.w * 250 - 2, py - k.h * 250 - 2, k.w * 500 + 4, k.h * 500 + 4); c.fillStyle = COUL.nuit; let s = Math.min(k.h * 500 * 0.62, 60); do { c.font = police(FORT, s); s -= 2; } while (c.measureText(k.l).width > k.w * 440); c.fillText(k.l, px, py + 3);
      const g = new THREE.BoxGeometry(k.w - 0.016, 0.05, k.h - 0.016), P = g.attributes.position, N = g.attributes.normal, b = pos.length / 3; for (let v = 0; v < P.count; v++) { const top = P.getY(v) > 0, e = top ? 0.9 : 1.04, x = P.getX(v) * e, z = P.getZ(v) * e; pos.push(k.x + x, P.getY(v) + 0.012, k.z + z); nor.push(N.getX(v), N.getY(v), N.getZ(v)); const u = N.getY(v) > 0.5 ? 1 : 0.985; uv.push((k.x + P.getX(v) * u + W / 2) / W, 1 - (k.z + P.getZ(v) * u + H / 2) / H); kk.push(i); } for (const q of g.index.array) idx.push(q + b); g.dispose();
      const o = new THREE.Object3D(); o.position.set(k.x, 0.03, k.z); this.add(o); o.marge = -0.012; o.touche = true; game.interact.zone(o, new THREE.Vector3(k.w / 2, 0.075, k.h / 2), (m) => this.tape(i, m), { delai: 0.12, portee: 3 });
    });
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('_k', new THREE.Float32BufferAttribute(kk, 1)); g.setIndex(idx);
    this.uP = { value: new THREE.Vector4(-1, 0, -1, 0) }; this.mat = dyn({ map: t, rim: 0.05, chunk: { vpars: 'attribute float _k; uniform vec4 uP;', vert: 'if(abs(_k-uP.x)<.5) transformed.y -= uP.y*.026; if(abs(_k-uP.z)<.5) transformed.y -= uP.w*.026;' }, uniforms: { uP: this.uP } }); this.add(new THREE.Mesh(g, this.mat));
  }
  tape(i, m) { const t = this.game.time; if (t - this.der < 0.09) return false; this.der = t; const s = m === 0 ? 0 : 1; this.p[s] = [i, 1]; this.game.audio.play('touche', { pos: this.children[i].getWorldPosition(new THREE.Vector3()), vol: 0.8 }); this.game.haptique(m, 0.4, 25); this.touche(this.K[i].id); }
  update(dt) { for (const p of this.p) p[1] = Math.max(0, p[1] - dt * 7); this.uP.value.set(this.p[0][0], this.p[0][1], this.p[1][0], this.p[1][1]); }
}
export class Tele {
  constructor(level) {
    this.level = level; this.game = level.game; this.page = 'nom'; this.ligne = 0; this.code = ''; const m = level.at('tele'); this.ecran = new Dessin({ w: m.s.x, h: m.s.y, px: 960, transparent: false }); level.pose(this.ecran, 'tele', 0, 0, 0.004);
    const k = level.at('clavier'); this.clavier = new Clavier(this.game, (t) => this.touche(t)); this.clavier.position.copy(k.p); this.clavier.rotation.set(0.42, k.yaw, 0, 'YXZ'); this.clavier.translateY(0.006); level.root.add(this.clavier); level.suit({ position: k.p, probe: (c) => this.clavier.mat.uniforms.uProbe.value.set(c.r, c.g, c.b) }); this.nom = this.game.save.d.nom; this.peint(); this.game.net.surChange = () => this.peint();
  }
  // lignes de la page Réglages : [titre, valeur affichée, changer(sens)]
  reglages() {
    const g = this.game, d = g.save.d, pc = (v) => Math.round(v * 100) + ' %', vol = (k, max) => (s) => { d[k] = Math.max(0, Math.min(max, Math.round((d[k] + s * 0.1) * 10) / 10)); g.audio.volumes(); };
    return [['Tourner avec le joystick', { cran: 'par crans', doux: 'en douceur', non: 'non' }[d.tour], (s) => { const L = ['cran', 'doux', 'non']; d.tour = L[(L.indexOf(d.tour) + s + 3) % 3]; }], ['Angle des crans', d.angle + '°', (s) => { const L = [30, 45, 90]; d.angle = L[(L.indexOf(d.angle) + s + 3) % 3]; }], ['Vignette de confort', d.vignette ? 'oui' : 'non', () => { d.vignette = !d.vignette; }], ['Musique', pc(d.volMus), vol('volMus', 1)], ['Bruitages', pc(d.volSon), vol('volSon', 1.5)], ['Sang (Be The Monster)', d.sang ? 'oui' : 'non', () => { d.sang = !d.sang; }], ['Micro (salon d’amis)', g.net.micOk ? 'ouvert' : 'coupé', () => g.net.micro(!g.net.micOk).then(() => this.peint())]];
  }
  touche(t) {
    const g = this.game, d = g.save.d; if (t.startsWith('page:')) { this.page = t.slice(5); this.ligne = 0; this.nom = d.nom; return this.peint(); } const fl = { gauche: -1, droite: 1 }[t], lettre = t.length === 1;
    if (this.page === 'nom') { if (lettre && this.nom.length < 12) this.nom += this.nom.length && /[A-Z]/.test(t) && this.nom.slice(-1) !== ' ' ? t.toLowerCase() : t; else if (t === 'efface') this.nom = this.nom.slice(0, -1); else if (t === 'ok') { const n = this.nom.trim(); if (n) { d.nom = this.nom = n; g.save.write(); g.net.envoieLook(); g.audio.play('valide'); this.info = 'C’est noté !'; } } }
    else if (this.page === 'amis') { if (g.net.actif) { if (t === 'efface') g.net.quitte(); } else if (lettre && t !== ' ' && t !== '-' && this.code.length < 8) this.code += t; else if (t === 'efface') this.code = this.code.slice(0, -1); else if (t === 'ok') { if (this.code.length < 3) g.audio.play('erreur'); else g.net.rejoint(this.code); } }
    else if (this.page === 'couleur') { let i = Math.max(0, COULEURS.indexOf(d.fur)); if (fl) i += fl; else if (t === 'haut') i -= 8; else if (t === 'bas') i += 8; d.fur = COULEURS[(i + 16) % 16]; g.save.write(); g.look(); }
    else if (this.page === 'reglages') { const L = this.reglages(); if (t === 'haut') this.ligne = (this.ligne + L.length - 1) % L.length; else if (t === 'bas') this.ligne = (this.ligne + 1) % L.length; else if (fl || t === 'ok') { L[this.ligne][2](fl || 1); g.save.write(); } }
    this.peint(); this.info = '';
  }
  peint() {
    const g = this.game, d = g.save.d, n = g.net; this.ecran.refait((c, W, H) => {
      const f = c.createRadialGradient(W / 2, H / 2, H * 0.1, W / 2, H / 2, W * 0.7); f.addColorStop(0, '#34326f'); f.addColorStop(1, '#1b1a40'); c.fillStyle = f; c.fillRect(0, 0, W, H); c.fillStyle = COUL.or; c.font = police(TITRE, 78); c.fillText(PAGES.find((p) => p[0] === this.page)[1], W / 2, 82);
      const T = (t, x, y, px = 40, col = COUL.creme, font = TEXTE, max = W - 110) => { c.font = police(font, px); c.fillStyle = col; const L = lignes(c, t, max); L.forEach((l, i) => c.fillText(l, x, y + i * px * 1.25)); return y + L.length * px * 1.25; }, champ = (t, y) => { c.fillStyle = '#141230'; rond(c, W * 0.14, y - 62, W * 0.72, 124, 26); c.fill(); c.strokeStyle = COUL.lavande; c.lineWidth = 5; c.stroke(); T(t + '_', W / 2, y + 5, 76, COUL.creme, FORT); };
      if (this.page === 'nom') { T('Comment t’appelles-tu, doudou ?', W / 2, 200, 44); champ(this.nom, 340); T(this.info || 'Écris sur le clavier, puis tape OK. N’utilise pas ton vrai nom.', W / 2, 500, 40, COUL.lavande); }
      else if (this.page === 'amis') {
        if (n.etat === 'connexion') T('Connexion au salon…', W / 2, 340, 54); else if (n.actif) { T('Salon ' + n.code, W / 2, 185, 62, COUL.vert, FORT); let y = 275; c.textAlign = 'left'; for (const [nom, lieu, col] of n.liste()) { c.fillStyle = col; c.beginPath(); c.arc(130, y - 3, 17, 0, 7); c.fill(); c.font = police(FORT, 38); c.fillStyle = COUL.creme; c.fillText(nom, 170, y); c.font = police(TEXTE, 32); c.fillStyle = COUL.lavande; c.fillText(lieu, 560, y); y += 50; } c.textAlign = 'center'; T('Effacer : quitter le salon', W / 2, 685, 34, COUL.rose); }
        else { T('Choisis un code secret avec tes amis. Le premier qui le tape crée le salon.', W / 2, 180, 42); champ(this.code, 372); T(n.erreur || 'OK : entrer dans le salon', W / 2, 520, 42, n.erreur ? COUL.rouge : COUL.vert, FORT); T('Donne ce code seulement à des gens que tu connais.', W / 2, 640, 34, COUL.lavande); }
      } else if (this.page === 'couleur') { COULEURS.forEach((k, i) => { const x = W / 2 + (i % 8 - 3.5) * 104, y = 300 + Math.floor(i / 8) * 118; c.fillStyle = k; rond(c, x - 44, y - 44, 88, 88, 24); c.fill(); if (k === d.fur) { c.lineWidth = 10; c.strokeStyle = COUL.creme; c.stroke(); } }); T('Flèches : choisir la couleur de ton pelage', W / 2, 570, 40, COUL.lavande); }
      else if (this.page === 'reglages') { this.reglages().forEach(([a, b], i) => { const y = 178 + i * 67, on = i === this.ligne; if (on) { c.fillStyle = 'rgba(255,196,77,.2)'; rond(c, 60, y - 32, W - 120, 63, 20); c.fill(); } c.textAlign = 'left'; c.font = police(TEXTE, 40); c.fillStyle = COUL.creme; c.fillText(a, 92, y); c.textAlign = 'right'; c.font = police(FORT, 40); c.fillStyle = on ? COUL.or : COUL.lavande; c.fillText(b, W - 92, y); c.textAlign = 'center'; }); T('▲ ▼ choisir   ◀ ▶ changer', W / 2, 672, 34, COUL.lavande); }
      else if (this.page === 'scores') { const S = [['Compter les moutons', 'moutons'], ['Les Bains', 'bains'], ['Hôtel Insomnie', 'hotel'], ['Le Bois Dormant', 'foret'], ['Be The Monster', 'monstre']]; S.forEach(([a, k], i) => { const y = 172 + i * 62, v = d.gagne[k] || 0; c.textAlign = 'left'; c.font = police(TEXTE, 42); c.fillStyle = COUL.creme; c.fillText(a, 92, y); c.textAlign = 'right'; c.font = police(FORT, 42); c.fillStyle = COUL.or; c.fillText(k === 'monstre' ? (v ? `${v} partie${v > 1 ? 's' : ''} gagnée${v > 1 ? 's' : ''}` : 'pas encore') : k === 'foret' ? (v ? `${v} fois réveillé` : 'pas encore') : d.record[k] ? temps(d.record[k]) : 'pas encore', W - 92, y); c.textAlign = 'center'; }); T(`Bananes dorées : ${d.bananes.length} sur 5`, W / 2, 490, 44, COUL.or, FORT); T(`Déguisements : ${d.achetes.length}`, W / 2, 555, 44); T('Il faut battre ton record : à toi de jouer !', W / 2, 640, 36, COUL.lavande); }
      else { let y = 170; for (const l of CREDITS) y = T(l, W / 2, y, 36) + 20; }
      c.fillStyle = 'rgba(10,8,40,.13)'; for (let y = 0; y < H; y += 6) c.fillRect(0, y, W, 2);
    });
  }
  update(dt) { this.clavier.update(dt); }
  dispose() { this.game.net.surChange = null; }
}
export const temps = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
