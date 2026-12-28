// La salle de vote du mode « Be The Monster » : un vieux monte-charge qui descend dans le noir.
// Chacun choisit une carte et dit s'il veut être le monstre. Le chef du salon compte les votes et fait partir tout le monde ensemble.
import * as THREE from 'three';
import { texture } from '../core/level.js';
import { Scrutin, image } from './scrutin.js';
import { G, GLSL } from '../core/materials.js';
import { Dessin, Bouton, panneau, police, rond, lignes, COUL, TITRE, TEXTE, FORT } from '../core/ui3d.js';
import { CARTES, IDS } from '../entities/cartes.js';
import { policesHorreur } from '../entities/ecrits.js';
import { ID_BETE } from '../entities/botmonstre.js';
import { Avis } from '../entities/avis.js';
const ROLES = ['monstre', 'survivant', 'hasard'], NOMS = ['Le monstre', 'Un survivant', 'Au hasard'], AIDE = ['Déchiquette tout le monde', 'Cache-toi et survis', 'On verra bien…'], AIR = { brumeA: 0x0a0807, brumeB: 0x040303, dens: 0.02, max: 0.95, ciel: 0xb0a090, sol: 0x3a322c, soleil: 0xb8a48c, dir: [0.1, 0.95, 0.2], expo: 1.2, sat: 0.95 }, GR = [[1, 0.82, 0.55], [0.36, 0.5, 0.8], [0.8, 0.12, 0.04]];
const HORREUR = '%px Creepster, Impact, sans-serif', _v = new THREE.Vector3(), al = Math.random;
let derniere = -1; // qui était la bête à la manche d'avant (chacun son tour)
export default class Vote extends Scrutin {
  get horreur() { return true; }
  async load() {
    const g = this.game; g.audio.horreur(); const [, , tex, ...im] = await Promise.all([this.decor({ echelle: 3, emis: { ampoule: 0xffc070, rouge: 0xff2010 } }), policesHorreur(), texture('textures/beton.jpg'), ...IDS.map((id) => image(`assets/images/carte_${id}.webp`))]); this.im = im;
    this.ambiance({ ...AIR, groupes: GR }); this.ouvre({ ids: IDS, son: 'griffe', places: [[-3.95, -2.75, -0.6], [3.95, -2.8, 0.7], [-2.13, -3.45, 0.15], [2.13, -3.4, -0.2], [-3.4, 1.5, -1.2], [3.2, 2.7, 0.5], [-1.9, 3.2, -0.2]] }); this.vit = 1; this.dec = al() * 50; this.panne_ = 3; this.averti = !g.save.d.avertiMonstre;
    this.puits(tex); this.panneaux(); this.regles();
    const e = this.at('affiche_retour'); this.pose(panneau('Retour au lobby', { w: e.s.x, h: e.s.y, px: 512 }), 'affiche_retour', 0, 0, 0.01);
  }
  // les murs du puits défilent derrière le grillage
  puits(tex) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; const m = this.mPuits = new THREE.ShaderMaterial({ uniforms: { map: { value: tex }, uDec: { value: 0 }, uFogA: G.uFogA, uFogB: G.uFogB, uFogD: G.uFogD, uFogMax: G.uFogMax, uGrade: G.uGrade, uPlonge: G.uPlonge, uTime: G.uTime }, vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec2 vU; varying vec3 vW; uniform sampler2D map; uniform float uDec; ${GLSL.common}
        void main(){ float y = vU.y*9. - uDec, x = vU.x*11.; vec3 a = texture2D(map, vec2(x, y)*.42).rgb; a *= .55 + .45*bruit(vec2(x*1.4, y*.9)); float f = fract(y/3.6), d = smoothstep(.0,.012,f)*smoothstep(.13,.118,f); a = mix(a, vec3(.09,.085,.08)*(.6 + .8*a.r), d*.8); a *= 1. - .7*smoothstep(.02,.0,abs(f - .13)); a *= 1. - .6*smoothstep(.06,.03,abs(fract(x/2.75) - .5)*2.75);
          float l = (fract(y/7.2) - .5)*7.2, r = exp(-(l*l + pow((vU.x - .5)*11.,2.)*.3)*.55); vec3 col = a*a*(vec3(1.5,.16,.06)*r*1.6 + vec3(.05,.06,.075)) + vec3(1.,.12,.05)*smoothstep(.1,.05,length(vec2(l,(vU.x - .5)*11.)))*2.2;
          gl_FragColor = linearToOutputTexel(vec4(etalonne(brume(col, vW)), 1.)); }` }); this.jetables.push(m);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(11, 9), m); p.position.set(s * 5.5, 1.8, 0); p.rotation.y = -s * Math.PI / 2; this.root.add(p); }
  }
  panneaux() {
    const g = this.game; this.cartes = IDS.map((id, i) => { const m = this.at('carte' + i), d = new Dessin({ w: m.s.x, h: m.s.y, px: 640, transparent: false }); this.pose(d, 'carte' + i, 0, 0, 0.005); g.interact.zone(d, new THREE.Vector3(m.s.x / 2, m.s.y / 2, 0.05), () => this.vote(i), { aide: `Voter : ${CARTES[id].nom}`, portee: 7.5 }); return d; });
    this.roles = ROLES.map((r, i) => { const m = this.at('role' + i), d = new Dessin({ w: m.s.x, h: m.s.y, px: 420, transparent: false }); this.pose(d, 'role' + i, 0, 0, 0.005); g.interact.zone(d, new THREE.Vector3(m.s.x / 2, m.s.y / 2, 0.05), () => this.role(i), { aide: NOMS[i], portee: 7.5 }); return d; });
    const t = this.at('titre_role'); this.pose(new Dessin({ w: t.s.x, h: t.s.y, px: 1024, transparent: false, draw: (c, W, H) => { c.fillStyle = '#0c0a0a'; c.fillRect(0, 0, W, H); c.fillStyle = '#e8dcc4'; c.font = police(HORREUR, H * 0.72); c.fillText('TU VEUX ÊTRE QUI ?', W / 2, H * 0.54); } }), 'titre_role', 0, 0, 0.005);
    const k = this.at('chrono'); this.chrono = new Dessin({ w: k.s.x, h: k.s.y, px: 768, transparent: false }); this.pose(this.chrono, 'chrono', 0, 0, 0.005); const s = this.at('sang'); this.pSang = new Dessin({ w: s.s.x, h: s.s.y, px: 420, transparent: false }); this.pose(this.pSang, 'sang', 0, 0, 0.005); g.interact.zone(this.pSang, new THREE.Vector3(s.s.x / 2, s.s.y / 2, 0.05), () => { g.save.d.sang = !g.save.d.sang; g.save.write(); g.audio.play('interrupteur', { pos: this.pSang.position }); this.dessineSang(); }, { aide: 'Mettre ou enlever le sang', portee: 7.5 }); this.dessineSang();
  }
  dessineSang() { const on = this.game.save.d.sang; this.pSang.refait((c, W, H) => { c.fillStyle = on ? '#3a0606' : '#d8d2c6'; c.fillRect(0, 0, W, H); if (on) { c.fillStyle = '#8a0a0a'; for (let i = 0; i < 9; i++) { const x = W * (0.06 + i * 0.11), l = H * (0.12 + 0.22 * Math.abs(Math.sin(i * 2.3))); c.beginPath(); c.arc(x, l, W * 0.035, 0, 7); c.fill(); c.fillRect(x - W * 0.035, 0, W * 0.07, l); } } c.fillStyle = on ? '#fff0e0' : '#5a5148'; c.font = police(FORT, H * 0.22); c.fillText(on ? 'SANG : OUI' : 'SANG : NON', W / 2, H * 0.56); c.font = police(TEXTE, H * 0.115); c.fillText(on ? 'Touche pour jouer sans sang' : 'Du coton à la place. Touche pour changer', W / 2, H * 0.8, W * 0.94); }); }
  regles() {
    const m = this.at('regles'), L = [['LE MONSTRE', '#ff4a34', 'Attrape les survivants et déchiquette-les tous avant la fin. Ton flair te montre leur cœur à travers les murs.'], ['LES SURVIVANTS', '#ffd27a', 'Cachez-vous dans les trous trop petits pour lui, mais pas trop longtemps : sa griffe y entre. Tirez les leviers rouges pour que les secours arrivent plus vite.'], ['POUR L’ASSOMMER', '#9fd8ff', 'Ramassez une brique, une bouteille ou un marteau, et visez bien.']];
    this.pose(new Dessin({ w: m.s.x, h: m.s.y, px: 1024, transparent: false, intensity: 0.8, draw: (c, W, H) => { c.fillStyle = '#16100d'; c.fillRect(0, 0, W, H); c.strokeStyle = '#4a2a1c'; c.lineWidth = 10; c.strokeRect(12, 12, W - 24, H - 24); c.fillStyle = '#d8140c'; c.font = police(HORREUR, 122); c.fillText('BE THE MONSTER', W / 2, 88); let y = 172; c.textAlign = 'left'; for (const [t, k, x] of L) { c.fillStyle = k; c.font = police(HORREUR, 52); c.fillText(t, 54, y); y += 45; c.fillStyle = '#efe3cf'; c.font = police(TEXTE, 31); for (const l of lignes(c, x, W - 110)) { c.fillText(l, 54, y); y += 37; } y += 23; } c.textAlign = 'center'; } }), 'regles', 0, 0, 0.005);
  }
  start() { this.game.audio.reverb(0.8, 0.16, 0.5); if (this.averti) this.previens(); this.redessine(); }
  entre() { const g = this.game; g.audio.playMusic(null); g.audio.playAmb('vote', 1); g.audio.play('ascenseur', { vol: 0.7 }); if (!this.averti) { g.hud.dit('BE THE MONSTER', { titre: true, dur: 2.2, couleur: '#ff3a2a' }); g.hud.dit('Votez pour une carte !', { dur: 2.6 }); } this.sec = -1; }
  // la première fois : on prévient que c'est violent, et on laisse choisir
  previens() { this.avis = new Avis(this, { p: new THREE.Vector3(0, 0.86, 1.0), texte: 'Ce mode fait peur et il est très violent : le monstre met les joueurs en morceaux. Il est fait pour les grands. Si tu es petit ou si tu n’aimes pas le sang, joue sans.', suite: () => { this.averti = false; this.dessineSang(); this.game.hud.dit('Votez pour une carte !', { dur: 2.6 }); } }); }

  // --- voter : ce que cette salle ajoute (le rôle, et qui sera la bête) ---
  get ferme() { return this.averti; }
  code(q) { return ROLES.indexOf(q.r); }
  choix_(v, r) { return { v, r: r === undefined ? (v < 0 ? this.game.save.d.role : 'hasard') : ROLES[r] || 'hasard' }; }
  role(i) { const g = this.game; if (this.ph || this.averti) return false; const q = this.moi(); q.r = g.save.d.role = ROLES[i]; g.save.write(); g.audio.play('valide', { pos: this.roles[i].position }); this.dis(); this.redessine(); return true; }
  tirage(J) {
    const R = (id) => this.V.get(id)?.r || 'hasard', tour = (A) => { const B = A.filter((id) => id !== derniere); return B.length ? B : A; };
    let C = tour(J.filter((id) => R(id) === 'monstre')), bete = ID_BETE; if (C.length) bete = C[al() * C.length | 0]; else { C = J.filter((id) => R(id) === 'hasard'); if (C.length && (J.length > 1 || al() < 0.45)) { C = tour(C); bete = C[al() * C.length | 0]; } } return { bete, graine: al() * 1e6 | 0 };
  }
  verifie(d) { return Number.isInteger(d.bete) && Number.isInteger(d.graine) ? { bete: d.bete, graine: d.graine } : null; }
  renomme(c, f) { return { bete: f(c.bete) < 0 ? ID_BETE : f(c.bete) }; }
  annonce(d) { derniere = d.bete; const g = this.game, C = CARTES[IDS[d.carte]]; g.audio.play('porte_fer', { vol: 0.8, delay: 1.5 }); g.hud.dit(C.nom, { titre: true, dur: 2.4, couleur: '#ff3a2a' }); g.hud.dit(C.sous, { dur: 2.2 }); }
  emmene(c) { this.game.va(IDS[c.carte], { bete: c.bete, graine: c.graine, joueurs: c.joueurs, couleur: 0x050202 }); }

  // --- dessins ---
  redessine() {
    const moi = this.game.net.moi.id, V = [...this.V], q = this.moi(); this.sig = this.signature();
    this.cartes.forEach((d, i) => { const K = CARTES[IDS[i]], pris = this.enCours(i), la = V.filter(([, x]) => x.v === i), choisi = q.v === i, perdu = this.gagne >= 0 && this.gagne !== i; d.refait((c, W, H) => {
      const im = this.im[i]; c.fillStyle = '#120c0c'; c.fillRect(0, 0, W, H); if (im) { const k = Math.max(W / im.width, H / im.height); c.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k); } let r = c.createLinearGradient(0, H * 0.4, 0, H); r.addColorStop(0, 'rgba(8,4,4,0)'); r.addColorStop(0.45, 'rgba(8,4,4,.72)'); r.addColorStop(1, 'rgba(8,4,4,.95)'); c.fillStyle = r; c.fillRect(0, 0, W, H); r = c.createLinearGradient(0, 0, 0, H * 0.2); r.addColorStop(0, 'rgba(8,4,4,.7)'); r.addColorStop(1, 'rgba(8,4,4,0)'); c.fillStyle = r; c.fillRect(0, 0, W, H * 0.2);
      let s = 92; do { c.font = police(HORREUR, s); s -= 3; } while (c.measureText(K.nom.toUpperCase()).width > W * 0.9); c.lineWidth = 9; c.strokeStyle = 'rgba(0,0,0,.8)'; c.strokeText(K.nom.toUpperCase(), W / 2, H * 0.655); c.fillStyle = '#ff4030'; c.fillText(K.nom.toUpperCase(), W / 2, H * 0.655); c.font = police(TEXTE, 27); c.fillStyle = '#f0e4d0'; c.fillText(K.sous, W / 2, H * 0.735, W * 0.92);
      const p = Math.min(1, 5.6 / Math.max(1, la.length)), pas = Math.min(100, W * 0.9 / Math.max(1, la.length)); la.forEach(([id], a) => { const x = W / 2 + (a - (la.length - 1) / 2) * pas, y = H * 0.845; patte(c, x, y, 27 * p, id === moi ? '#ff2a1c' : '#a81812'); c.font = police(FORT, 21 * p); c.fillStyle = id === moi ? '#ffd27a' : '#e8dcc8'; c.fillText(this.nom(id), x, y + 46 * p, pas * 0.96); });
      if (!la.length) { c.font = police(TEXTE, 27); c.fillStyle = 'rgba(240,228,208,.6)'; c.fillText(pris ? '' : 'Touche pour voter', W / 2, H * 0.86); } if (pris || perdu) { c.fillStyle = 'rgba(6,4,4,.68)'; c.fillRect(0, 0, W, H); } if (pris) { c.font = police(HORREUR, 64); c.fillStyle = '#e8dcc8'; c.fillText('PARTIE EN COURS', W / 2, H * 0.4); } if (choisi || this.gagne === i) { c.lineWidth = 16; c.strokeStyle = this.gagne === i ? '#ffd27a' : '#ff2a1c'; c.strokeRect(8, 8, W - 16, H - 16); } }); });
    this.roles.forEach((d, i) => { const on = q.r === ROLES[i]; d.refait((c, W, H) => { c.fillStyle = on ? ['#7a0c0a', '#7a5a14', '#23406a'][i] : '#1c1717'; c.fillRect(0, 0, W, H); c.lineWidth = on ? 14 : 5; c.strokeStyle = on ? '#ffe2b0' : '#4a4040'; c.strokeRect(7, 7, W - 14, H - 14); c.font = police(HORREUR, 66); c.fillStyle = on ? '#fff4dc' : '#a89c90'; c.fillText(NOMS[i].toUpperCase(), W / 2, H * 0.4, W * 0.9); c.font = police(TEXTE, 27); c.fillText(AIDE[i], W / 2, H * 0.66, W * 0.92); }); });
  }
  // le monte-charge descend, puis s'arrête
  anime(dt) {
    const g = this.game; this.vit += ((this.ph ? 0 : 1) - this.vit) * Math.min(1, dt * 1.6); this.dec += dt * this.vit * 2.1; this.mPuits.uniforms.uDec.value = -this.dec; this.panne_ -= dt; if (this.panne_ < -0.35) this.panne_ = 3 + al() * 7; const f = this.panne_ < 0 ? (Math.sin(this.age * 61) > 0 ? 1 : 0.25) : 1, r = 0.75 + 0.25 * Math.sin(this.age * 2.1 * Math.PI * 2.1 / 7.2); G.uL0.value.set(GR[0][0] * f, GR[0][1] * f, GR[0][2] * f); G.uL2.value.set(GR[2][0] * r * 1.3, GR[2][1] * r * 1.3, GR[2][2] * r * 1.3); if (this.mats.ampoule) { this.e0 ??= this.mats.ampoule.uniforms.uEmi.value.clone(); this.mats.ampoule.uniforms.uEmi.value.copy(this.e0).multiplyScalar(0.15 + 0.85 * f); }
    if ((this.tb = (this.tb ?? 4) - dt) < 0) { this.tb = 4 + al() * 6; g.audio.play('lointain', { pos: _v.set((al() - 0.5) * 12, 4 + al() * 4, (al() - 0.5) * 12), vol: 0.5 }); }
  }
  horloge(s) { const g = this.game, seul = this.averti && !(g.net.actif && this.nj > 1); if (!seul) g.hud.but(this.moi().v < 0 ? `Vote pour une carte : ${s} s` : `Départ dans ${s} s`); else g.hud.but(''); this.chrono.refait((c, W, H) => { c.fillStyle = '#0a0606'; c.fillRect(0, 0, W, H); c.font = police(HORREUR, H * 0.8); c.fillStyle = s <= 5 ? '#ff3a24' : '#ffb060'; c.fillText(seul ? 'QUI VIVRA VERRA' : `VOTEZ !  ${s}`, W / 2, H * 0.55); }); }
}
// une main ensanglantée pour chaque vote
function patte(c, x, y, r, couleur) { c.fillStyle = couleur; c.beginPath(); c.ellipse(x, y + r * 0.2, r * 0.62, r * 0.7, 0, 0, 7); c.fill(); for (const [a, l] of [[-0.62, 1.0], [-0.22, 1.18], [0.18, 1.16], [0.56, 1.0]]) { c.beginPath(); c.ellipse(x + Math.sin(a) * r * l, y - Math.cos(a) * r * l * 0.92, r * 0.17, r * 0.42, a, 0, 7); c.fill(); } c.beginPath(); c.ellipse(x - r * 0.86, y + r * 0.12, r * 0.17, r * 0.38, -1.0, 0, 7); c.fill(); c.fillRect(x - r * 0.05, y + r * 0.6, r * 0.13, r * 0.62); c.fillRect(x + r * 0.26, y + r * 0.5, r * 0.09, r * 0.5); }
void TITRE;
