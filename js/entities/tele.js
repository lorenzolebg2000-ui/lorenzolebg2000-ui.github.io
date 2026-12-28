// La télé-ordinateur du lobby : nom, amis, couleur, réglages. Un vrai clavier que l'on tape avec les mains.
import * as THREE from 'three';
import { Dessin, police, rond, lignes, COUL, FORT, TITRE, TEXTE } from '../core/ui3d.js';
import { dyn } from '../core/materials.js';
import { reserve } from '../core/createurs.js';
import { seuil, RANG_MAX } from '../core/progres.js';
import { propre } from '../core/singes.js';
export const PAGES = [['nom', 'Nom'], ['amis', 'Amis'], ['couleur', 'Couleur'], ['reglages', 'Réglages'], ['scores', 'Scores'], ['credits', 'Crédits']];
export const COULEURS = ['#a8683c', '#6b3f26', '#e0b26a', '#f3e6d2', '#7d7f92', '#33313f', '#e0584f', '#f08a3c', '#f2c94c', '#6fbf73', '#3f9d8f', '#5b8fe0', '#3f4fb0', '#8c6bd6', '#e07ab8', '#f7a9c0'];
const CREDITS = ['Personnages et décors : KayKit (Kay Lousberg), Quaternius et Kenney', 'Musiques : Komiku et HoliznaCC0', 'Bruitages : sons libres du domaine public', 'Polices : DynaPuff, Nunito, Creepster et Nosifer', 'Moteur : three.js, three-mesh-bvh, PeerJS', 'Tout est libre de droits. Merci à ces artistes !'];
// pages : false pour un clavier sans les touches Nom, Amis, Couleur…
export class Clavier extends THREE.Group {
  constructor(game, touche, pages = true) {
    super(); this.game = game; this.touche = touche; this.p = [[-1, 0], [-1, 0]]; this.der = 0; const K = [], dz = pages ? 0 : -0.076, key = (id, l, x, z, w, h, c = COUL.creme) => K.push({ id, l, x, z: z + dz, w, h, c });
    if (pages) PAGES.forEach(([id, l], i) => key('page:' + id, l, -1.07 + i * 0.428, -0.305, 0.41, 0.135, COUL.lavande)); const R = ['1234567890', 'AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN-']; R.forEach((r, j) => [...r].forEach((c, i) => key(c, c, -1.2 + i * 0.172, -0.145 + j * 0.147, 0.158, 0.134))); key(' ', 'espace', -1.2 + 7.99 * 0.172 + 0.09, 0.296, 0.49, 0.134);
    key('haut', '▲', 0.86, -0.145, 0.2, 0.134, COUL.bleu); key('gauche', '◀', 0.64, 0.002, 0.2, 0.134, COUL.bleu); key('bas', '▼', 0.86, 0.002, 0.2, 0.134, COUL.bleu); key('droite', '▶', 1.08, 0.002, 0.2, 0.134, COUL.bleu); key('efface', 'Effacer', 0.7, 0.2225, 0.32, 0.28, COUL.rose); key('ok', 'OK', 1.06, 0.2225, 0.36, 0.28, COUL.vert); this.K = K;
    const W = 2.7, H = pages ? 0.82 : 0.67, cv = document.createElement('canvas'); cv.width = 1350; cv.height = H * 500; this.cv = cv; const c = cv.getContext('2d'); c.fillStyle = '#b8a98c'; c.fillRect(0, 0, 1350, cv.height); c.textAlign = 'center'; c.textBaseline = 'middle';
    const pos = [], uv = [], nor = [], idx = [], kk = [];
    K.forEach((k, i) => {
      const px = (k.x + W / 2) * 500, py = (k.z + H / 2) * 500; c.fillStyle = k.c; c.fillRect(px - k.w * 250 - 2, py - k.h * 250 - 2, k.w * 500 + 4, k.h * 500 + 4); c.fillStyle = COUL.nuit; let s = Math.min(k.h * 500 * 0.62, 60); do { c.font = police(FORT, s); s -= 2; } while (c.measureText(k.l).width > k.w * 440); c.fillText(k.l, px, py + 3);
      const g = new THREE.BoxGeometry(k.w - 0.016, 0.05, k.h - 0.016), P = g.attributes.position, N = g.attributes.normal, b = pos.length / 3; for (let v = 0; v < P.count; v++) { const top = P.getY(v) > 0, e = top ? 0.9 : 1.04, x = P.getX(v) * e, z = P.getZ(v) * e; pos.push(k.x + x, P.getY(v) + 0.012, k.z + z); nor.push(N.getX(v), N.getY(v), N.getZ(v)); const u = N.getY(v) > 0.5 ? 1 : 0.985; uv.push((k.x + P.getX(v) * u + W / 2) / W, 1 - (k.z + P.getZ(v) * u + H / 2) / H); kk.push(i); } for (const q of g.index.array) idx.push(q + b); g.dispose();
      const o = new THREE.Object3D(); o.position.set(k.x, 0.03, k.z); this.add(o); o.marge = -0.012; o.touche = true; game.interact.zone(o, new THREE.Vector3(k.w / 2, 0.075, k.h / 2), (m) => this.tape(i, m), { delai: 0.12, portee: 3 });
    });
    const t = this.image = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('_k', new THREE.Float32BufferAttribute(kk, 1)); g.setIndex(idx);
    this.uP = { value: new THREE.Vector4(-1, 0, -1, 0) }; this.mat = dyn({ map: t, rim: 0.05, chunk: { vpars: 'attribute float _k; uniform vec4 uP;', vert: 'if(abs(_k-uP.x)<.5) transformed.y -= uP.y*.026; if(abs(_k-uP.z)<.5) transformed.y -= uP.w*.026;' }, uniforms: { uP: this.uP } }); this.add(new THREE.Mesh(g, this.mat));
  }
  tape(i, m) { const t = this.game.time; if (t - this.der < 0.09) return false; this.der = t; const s = m === 0 ? 0 : 1; this.p[s] = [i, 1]; this.game.audio.play('touche', { pos: this.children[i].getWorldPosition(new THREE.Vector3()), vol: 0.8 }); this.game.haptique(m, 0.4, 25); this.touche(this.K[i].id); }
  dispose() { this.image.dispose(); this.mat.dispose(); }
  update(dt) { for (const p of this.p) p[1] = Math.max(0, p[1] - dt * 7); this.uP.value.set(this.p[0][0], this.p[0][1], this.p[1][0], this.p[1][1]); }
}
export class Tele {
  constructor(level) {
    this.level = level; const g = this.game = level.game; this.page = 'nom'; this.ligne = 0; this.code = ''; this.secret = null; this.cs = ''; const m = level.at('tele'); this.ecran = new Dessin({ w: m.s.x, h: m.s.y, px: 960, transparent: false }); level.pose(this.ecran, 'tele', 0, 0, 0.004);
    const k = level.at('clavier'); this.clavier = new Clavier(g, (t) => this.touche(t)); this.clavier.position.copy(k.p); this.clavier.rotation.set(0.42, k.yaw, 0, 'YXZ'); this.clavier.translateY(0.006); level.root.add(this.clavier); level.suit({ position: k.p, probe: (c) => this.clavier.mat.uniforms.uProbe.value.set(c.r, c.g, c.b) }); this.nom = g.save.d.nom;
    g.interact.zone(this.ecran, new THREE.Vector3(m.s.x / 2, m.s.y / 2, 0.05), () => this.ecrit(), { aide: 'Écrire avec ton clavier', portee: 5 }); this.peint(); g.net.surChange = () => this.peint();
  }
  // lignes de la page Réglages : [titre, valeur affichée, changer(sens)]
  reglages() {
    const g = this.game, d = g.save.d, pc = (v) => Math.round(v * 100) + ' %', vol = (k, max) => (s) => { d[k] = Math.max(0, Math.min(max, Math.round((d[k] + s * 0.1) * 10) / 10)); g.audio.volumes(); };
    return [['Tourner avec le joystick', { cran: 'par crans', doux: 'en douceur', non: 'non' }[d.tour], (s) => { const L = ['cran', 'doux', 'non']; d.tour = L[(L.indexOf(d.tour) + s + 3) % 3]; }], ['Angle des crans', d.angle + '°', (s) => { const L = [30, 45, 90]; d.angle = L[(L.indexOf(d.angle) + s + 3) % 3]; }], ['Vignette de confort', d.vignette ? 'oui' : 'non', () => { d.vignette = !d.vignette; }], ['Musique', pc(d.volMus), vol('volMus', 1)], ['Bruitages', pc(d.volSon), vol('volSon', 1.5)], ['Voix de tes amis', pc(d.volVoix), vol('volVoix', 2)], ['Micro dans les salons', d.micro ? 's’ouvre tout seul' : 'reste coupé', () => g.net.permis(!d.micro).then((ok) => { if (!ok) g.hud.dit(g.vr ? 'Sors de la VR et touche « Activer mon micro » sur la page du jeu.' : 'Le navigateur bloque le micro : autorise-le dans les réglages du site.', { dur: 4 }); this.peint(); })], ['Sang (Be The Monster)', d.sang ? 'oui' : 'non', () => { d.sang = !d.sang; }]];
  }
  // choisir un pseudo ; ceux des créateurs demandent le code secret
  choisit(n) {
    const g = this.game, r = reserve(n); if (!n) return; if (r && !g.createur.cle) { this.secret = r; this.cs = ''; this.info = ''; g.audio.play('etape'); return this.peint(); }
    this.nom = r || n; g.renomme(this.nom).then(() => this.peint()); g.audio.play('valide'); this.info = r ? 'Te revoilà, Owner !' : 'C’est noté !'; this.peint(); this.info = '';
  }
  async verifie() {
    const g = this.game, r = this.secret; if (this.attend || !r) return; if (this.cs.length < 12) { g.audio.play('erreur'); this.info = 'Le code a 12 lettres et chiffres.'; return this.peint(); } this.attend = true; this.info = 'Je vérifie…'; this.peint(); const ok = await g.createur.ouvre(this.cs); if (!ok) await new Promise((f) => setTimeout(f, 1200)); this.attend = false; if (g.level !== this.level) return;
    if (ok) { this.secret = null; this.cs = ''; this.nom = r; await g.renomme(r); g.audio.play('gagne'); g.fx.confettis(this.ecran.getWorldPosition(new THREE.Vector3())); this.info = `Bienvenue ${r} ! Tu es Owner.`; g.hud.dit(g.vr ? 'Panneau admin : bouton Y de la manette gauche' : g.tactile ? 'Panneau admin : bouton Admin' : 'Panneau admin : touche P', { dur: 4, couleur: COUL.or }); } else { this.cs = ''; g.audio.play('erreur'); this.info = 'Ce n’est pas le bon code.'; } this.peint(); this.info = '';
  }
  // à l'écran, on peut écrire avec le vrai clavier (ou celui du téléphone)
  get ecrivable() { return !this.game.vr && (this.page === 'nom' || (this.page === 'amis' && this.game.net.etat === 'seul')); }
  async ecrit() {
    const g = this.game; if (!this.ecrivable || this.attend) return; if (this.page === 'amis') { const c = await g.saisie.demande({ titre: 'Code du salon', texte: this.code, aide: 'Choisis un code secret avec tes amis : 3 à 8 lettres ou chiffres.', max: 8, majuscules: true }); if (c === null) return; this.code = c.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8); this.peint(); this.touche('ok'); return; }
    if (this.secret) { const c = await g.saisie.demande({ titre: 'Code secret de l’Owner', aide: `Le pseudo ${this.secret} est réservé. Écris le code secret pour le prendre.`, max: 14, majuscules: true }); if (c === null) { this.secret = null; return this.peint(); } this.cs = c.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); this.peint(); return this.verifie(); }
    const n = await g.saisie.demande({ titre: 'Ton pseudo', texte: this.nom, aide: 'N’écris pas ton vrai nom.', max: 12 }); if (n === null) return; this.choisit(n.trim() ? propre(n, 12) : ''); if (this.secret) this.ecrit();
  }
  touche(t) {
    const g = this.game, d = g.save.d; if (this.attend) return; if (t.startsWith('page:')) { this.page = t.slice(5); this.ligne = 0; this.nom = d.nom; this.secret = null; this.info = ''; return this.peint(); } const fl = { gauche: -1, droite: 1 }[t], lettre = t.length === 1;
    if (this.page === 'nom' && this.secret) { if (lettre && t !== ' ' && t !== '-' && this.cs.length < 12) this.cs += t; else if (t === 'efface') { if (this.cs) this.cs = this.cs.slice(0, -1); else this.secret = null; } else if (t === 'ok') return void this.verifie(); }
    else if (this.page === 'nom') { if (lettre && this.nom.length < 12) this.nom += this.nom.length && /[A-Z]/.test(t) && this.nom.slice(-1) !== ' ' ? t.toLowerCase() : t; else if (t === 'efface') this.nom = this.nom.slice(0, -1); else if (t === 'ok') return this.choisit(this.nom.trim()); }
    else if (this.page === 'amis') {
      if (g.net.actif) { const L = g.net.liste(); if (t === 'efface') g.net.quitte(); else if (t === 'haut') this.ligne = (this.ligne + L.length - 1) % L.length; else if (t === 'bas') this.ligne = (this.ligne + 1) % L.length; else if (t === 'ok') { const q = L[Math.min(this.ligne, L.length - 1)]; if (q.moi) g.net.bascule(); else g.net.sourdine(q.j); } }
      else if (lettre && t !== ' ' && t !== '-' && this.code.length < 8) this.code += t; else if (t === 'efface') this.code = this.code.slice(0, -1); else if (t === 'ok') { if (this.code.length < 3) g.audio.play('erreur'); else { this.ligne = 0; g.net.rejoint(this.code); } }
    }
    else if (this.page === 'couleur') { let i = Math.max(0, COULEURS.indexOf(d.fur)); if (fl) i += fl; else if (t === 'haut') i -= 8; else if (t === 'bas') i += 8; d.fur = COULEURS[(i + 16) % 16]; g.save.write(); g.look(); }
    else if (this.page === 'reglages') { const L = this.reglages(); if (t === 'haut') this.ligne = (this.ligne + L.length - 1) % L.length; else if (t === 'bas') this.ligne = (this.ligne + 1) % L.length; else if (fl || t === 'ok') { L[this.ligne][2](fl || 1); g.save.write(); } }
    this.peint(); this.info = '';
  }
  peint() {
    const g = this.game, d = g.save.d, n = g.net; this.ecran.actif = this.ecrivable; this.ecran.refait((c, W, H) => {
      const f = c.createRadialGradient(W / 2, H / 2, H * 0.1, W / 2, H / 2, W * 0.7); f.addColorStop(0, '#34326f'); f.addColorStop(1, '#1b1a40'); c.fillStyle = f; c.fillRect(0, 0, W, H); c.fillStyle = COUL.or; c.font = police(TITRE, 78); c.fillText(this.page === 'nom' && this.secret ? 'Owner' : PAGES.find((p) => p[0] === this.page)[1], W / 2, 82);
      const T = (t, x, y, px = 40, col = COUL.creme, font = TEXTE, max = W - 110) => { c.font = police(font, px); c.fillStyle = col; const L = lignes(c, t, max); L.forEach((l, i) => c.fillText(l, x, y + i * px * 1.25)); return y + L.length * px * 1.25; }, champ = (t, y, px = 76) => { c.fillStyle = '#141230'; rond(c, W * 0.14, y - 62, W * 0.72, 124, 26); c.fill(); c.strokeStyle = COUL.lavande; c.lineWidth = 5; c.stroke(); T(t, W / 2, y + 5, px, COUL.creme, FORT); }, ici = !g.vr ? 'Clique sur l’écran pour écrire avec ton clavier' : 'Écris sur le clavier, puis tape OK';
      if (this.page === 'nom' && this.secret) { T(`Le pseudo ${this.secret} est réservé au créateur du jeu. Tape son code secret :`, W / 2, 180, 40); champ((this.cs + '_'.repeat(12 - this.cs.length)).replace(/(.{4})(?=.)/g, '$1 - '), 360, 56); T(this.info || ici, W / 2, 500, 40, this.info ? COUL.or : COUL.lavande, FORT); T('Effacer : garder un autre pseudo', W / 2, 650, 34, COUL.rose); }
      else if (this.page === 'nom') { T('Comment t’appelles-tu, doudou ?', W / 2, 190, 44); champ(this.nom + '_', 330); T(this.info || ici, W / 2, 470, 40, this.info ? COUL.or : COUL.lavande, FORT); T('Tes amis voient ton pseudo au-dessus de ta tête. N’utilise pas ton vrai nom.', W / 2, 590, 36, COUL.lavande); }
      else if (this.page === 'amis') {
        if (n.etat === 'connexion') T('Connexion au salon…', W / 2, 340, 54);
        else if (n.actif) {
          const L = n.liste(), k = this.ligne = Math.min(this.ligne, L.length - 1), q = L[k]; T('Salon ' + n.code, W / 2, 168, 56, COUL.vert, FORT); L.forEach((p, i) => {
            const y = 236 + i * 49; if (i === k) { c.fillStyle = 'rgba(255,196,77,.2)'; rond(c, 56, y - 24, W - 112, 47, 16); c.fill(); } c.textAlign = 'left'; c.fillStyle = p.couleur; c.beginPath(); c.arc(92, y - 1, 14, 0, 7); c.fill(); c.font = police(FORT, 34); c.fillStyle = COUL.creme; c.fillText(p.nom, 120, y + 1); let x = 120 + c.measureText(p.nom).width + 16; c.font = police(FORT, 24);
            if (p.createur) { const a = c.createLinearGradient(x, 0, x + 96, 0); ['#ff5a5a', '#ffd34d', '#6fe07a', '#5ab8ff', '#c07bff'].forEach((h, j) => a.addColorStop(j / 4, h)); c.fillStyle = a; c.fillText('OWNER', x, y + 1); x += 104; } c.fillStyle = COUL.or; c.fillText(`Niv. ${p.rang}`, x, y + 1); c.textAlign = 'right'; c.font = police(TEXTE, 25); c.fillStyle = COUL.lavande; c.fillText(p.lieu, W - 268, y + 1); c.font = police(FORT, 25); c.fillStyle = p.sourd ? COUL.rouge : p.mic ? COUL.vert : '#8d89b8'; c.fillText(p.sourd ? 'tu l’as coupé' : p.mic ? 'micro ouvert' : 'micro coupé', W - 76, y + 1); c.textAlign = 'center';
          });
          T(q.moi ? `OK : ${q.mic ? 'couper' : 'ouvrir'} ton micro` : `OK : ${q.sourd ? 'réentendre' : 'ne plus entendre'} ${q.nom}`, W / 2, 650, 34, COUL.or, FORT); T('▲ ▼ choisir      Effacer : quitter le salon', W / 2, 692, 28, COUL.rose);
        } else { T('Choisis un code secret avec tes amis. Le premier qui le tape crée le salon.', W / 2, 170, 42); champ(this.code + '_', 350); T(n.erreur || 'OK : entrer dans le salon', W / 2, 480, 42, n.erreur ? COUL.rouge : COUL.vert, FORT); T('Dans le salon, vous pouvez vous parler avec le micro. Donne ce code seulement à des gens que tu connais.', W / 2, 590, 34, COUL.lavande); }
      } else if (this.page === 'couleur') { COULEURS.forEach((k, i) => { const x = W / 2 + (i % 8 - 3.5) * 104, y = 300 + Math.floor(i / 8) * 118; c.fillStyle = k; rond(c, x - 44, y - 44, 88, 88, 24); c.fill(); if (k === d.fur) { c.lineWidth = 10; c.strokeStyle = COUL.creme; c.stroke(); } }); T('Flèches : choisir la couleur de ton pelage', W / 2, 570, 40, COUL.lavande); }
      else if (this.page === 'reglages') { this.reglages().forEach(([a, b], i) => { const y = 168 + i * 61, on = i === this.ligne; if (on) { c.fillStyle = 'rgba(255,196,77,.2)'; rond(c, 60, y - 29, W - 120, 57, 20); c.fill(); } c.textAlign = 'left'; c.font = police(TEXTE, 37); c.fillStyle = COUL.creme; c.fillText(a, 92, y); c.textAlign = 'right'; c.font = police(FORT, 37); c.fillStyle = on ? COUL.or : COUL.lavande; c.fillText(b, W - 92, y); c.textAlign = 'center'; }); T('▲ ▼ choisir   ◀ ▶ changer', W / 2, 682, 32, COUL.lavande); }
      else if (this.page === 'scores') { const S = [['Compter les moutons', 'moutons'], ['Les Bains', 'bains'], ['Hôtel Insomnie', 'hotel'], ['Le Bois Dormant', 'foret'], ['Be The Monster', 'monstre'], ['Le sol est en lave', 'salon'], ['Patate chaude', 'cuisine']], r = g.save.rang; T(`Niveau ${r}`, W / 2, 158, 46, COUL.or, FORT); T(r < RANG_MAX ? `Encore ${seuil(r + 1) - d.xp} points pour le niveau ${r + 1}` : 'Le plus haut niveau !', W / 2, 206, 32, COUL.lavande); S.forEach(([a, k], i) => { const y = 262 + i * 44, v = d.gagne[k] || 0; c.textAlign = 'left'; c.font = police(TEXTE, 34); c.fillStyle = COUL.creme; c.fillText(a, 92, y); c.textAlign = 'right'; c.font = police(FORT, 34); c.fillStyle = COUL.or; c.fillText(['monstre', 'salon', 'cuisine'].includes(k) ? (v ? `${v} partie${v > 1 ? 's' : ''} gagnée${v > 1 ? 's' : ''}` : 'pas encore') : k === 'foret' ? (v ? `${v} fois réveillé` : 'pas encore') : d.record[k] ? temps(d.record[k]) : 'pas encore', W - 92, y); c.textAlign = 'center'; }); T(`Bananes dorées : ${d.bananes.length} sur 5   ·   Déguisements : ${d.achetes.length}`, W / 2, 578, 36, COUL.creme, FORT); T('Chaque grain de sable gagné fait monter ton niveau.', W / 2, 650, 34, COUL.lavande); }
      else { let y = 170; for (const l of CREDITS) y = T(l, W / 2, y, 36) + 20; }
      c.fillStyle = 'rgba(10,8,40,.13)'; for (let y = 0; y < H; y += 6) c.fillRect(0, y, W, 2);
    });
  }
  update(dt) { this.clavier.update(dt); if (this.ecran.vrA !== this.game.vr) { this.ecran.vrA = this.game.vr; this.peint(); } }
  dispose() { this.game.net.surChange = null; }
}
export const temps = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
