// Rêve 1 : compter huit moutons avant que la nuit tombe. Au troisième, le Mouton noir se réveille…
import * as THREE from 'three';
import { Level } from '../core/level.js';
import { ciel } from '../core/sky.js';
import { G } from '../core/materials.js';
import { objets, objet } from '../core/cosmetiques.js';
import { Dessin, police, COUL, TITRE } from '../core/ui3d.js';
import { Sol, Peur } from '../entities/ia.js';
import { herbes } from '../entities/herbes.js';
import { eau, IMMERGE, uEau } from '../entities/eau.js';
import { Grains } from '../entities/grains.js';
import { Sortie } from '../entities/sortie.js';
import { Lancables } from '../entities/lancables.js';
import { Mouton, MoutonNoir } from '../entities/moutons.js';
// sur les pentes raides, l'herbe est plaquée de côté pour ne pas s'étirer
const PRE = { pars: IMMERGE.pars, main: 'vec3 ts = texture2D(map, vec2(abs(vN.x) > abs(vN.z) ? vW.z : vW.x, vW.y)*.2).rgb*uColor; alb = mix(ts, alb, smoothstep(.62,.88,vN.y));' + IMMERGE.main };
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), C = (h) => new THREE.Color(h), EAU = -0.18;
// l'heure qu'il est : jour, coucher de soleil, nuit
const HEURES = [
  { s: [1.42, 1.12, 0.80], c: [0.50, 0.68, 0.98], l: [0, 0, 0], fa: C(0xdcecff), fb: C(0x9ccaff), h: C(0x4a97f0), m: C(0x9ad0ff), b: C(0xf6e4ff), t: C(0xffffff), ci: C(0xd4e6ff), so: C(0xa3b58c), sl: C(0xfff0cc), et: 0, am: 0 },
  { s: [1.60, 0.66, 0.42], c: [0.52, 0.42, 0.74], l: [1.0, 0.58, 0.28], fa: C(0xffb693), fb: C(0x9a72c8), h: C(0x3a3d98), m: C(0xb468ae), b: C(0xffb173), t: C(0xffc3a0), ci: C(0xe0b8d8), so: C(0xb58a6a), sl: C(0xffb98a), et: 0.15, am: 0.4 },
  { s: [0.16, 0.22, 0.52], c: [0.13, 0.17, 0.42], l: [2.1, 1.25, 0.60], fa: C(0x2c2d68), fb: C(0x17183f), h: C(0x0b0c2c), m: C(0x27286c), b: C(0x51449a), t: C(0x6d66b8), ci: C(0xaeb4f0), so: C(0x6a5c78), sl: C(0xc8ccff), et: 1, am: 1 }];
export default class Moutons extends Level {
  async load() {
    G.uL0.value.set(1, 0, 0); G.uL1.value.set(0, 1, 0); G.uL2.value.set(0, 0, 1); const E = this.at0 = {}; void E;
    const u = this.uE = { uNiv: { value: EAU }, uRect: { value: new THREE.Vector4(-24, -16, -6, 2) }, uTeinte: { value: new THREE.Color(0.42, 0.86, 0.90) }, uCau: { value: 0.5 } };
    await Promise.all([this.decor({ echelle: 3, emis: { lampe: 0xffd08a }, chunks: { herbe: PRE } }), objets(), Sol.charge('moutons').then((s) => { this.sol = s; })]); Object.assign(this.mats.herbe.uniforms, u); this.mats.herbe.uniforms.uColor.value.setRGB(1.3, 1.22, 1.3);
    this.ambiance({ dens: 0.0062, max: 0.85, dir: [0.55, 0.62, 0.56], expo: 1.05, sat: 1.08, groupes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }); const S = this.sol, W = this.game.world; S.flaques = [[-15, -7, 5.4]];
    W.water = [{ min: new THREE.Vector3(-23.5, -3, -15.5), max: new THREE.Vector3(-6.5, 1, 1.5), level: EAU }]; const e = this.eau = eau({ w: 17, d: 17, clair: 0x9feeea, fond: 0x2fa3b4, opac: 0.4 }); e.position.set(-15, EAU, -7); this.root.add(e);
    const tire = (r0, marge) => (p) => { const a = Math.random() * 6.283, r = r0 * Math.sqrt(Math.random()); p.set(Math.sin(a) * r, 0, Math.cos(a) * r); if (S.gene(p.x, p.z, marge) > 0) return false; p.y = S.haut(p.x, p.z); return p.y > EAU + 0.1; };
    herbes(this, { n: 3600, tire: tire(39, 0), bas: 0x5fae58, haut: 0xc0ec8c, taille: 1.35 }); herbes(this, { n: 620, tire: tire(39, 0.2), bas: 0x5fae58, fleurs: [0xffffff, 0xffb3d3, 0xcdb8ff, 0xfff0a0], taille: 1.5 });
    this.cl = ciel({ nuages: 0.8 }); this.root.add(this.cl); this.astres(); this.heure = 0; this.nuit(0);
    this.troupeau = await Promise.all(Array.from({ length: 8 }, (_, i) => Mouton.cree(this, i))); this.noir = await MoutonNoir.cree(this); this.grains = this.actif(await new Grains(this, 6).prepare());
    this.sortie = this.actif(new Sortie(this, 'sortie', { w: 1.72, h: 2.5, a: 0xffa23a, b: 0xfff6cf, couleur: 0x7f6be0, texte: '8 moutons', passe: () => this.echappe('Tu t’es échappé de la colline !', 90, 260) }));
    this.lancables = this.actif(new Lancables(this)); for (const [x, z] of [[1.6, 33], [-2, 32.4], [8, 13], [-13, 9], [-3, -11], [20, 9], [26, -20], [-24, -23], [12, -8]]) this.lancables.ajoute(new THREE.Vector3(x, S.haut(x, z) + 0.6, z)).etat = 'vol'; this.lancables.cible({ position: this.noir.p, rayon: 0.85, haut: 1.1, touche: () => (this.chef ? this.noir.sonne() : (this.game.net.evt('sonne', {}), true)) });
    this.chiffre = new Dessin({ w: 3.4, h: 3.4, px: 384, depthTest: false, fog: false }); this.chiffre.visible = false; this.chiffre.renderOrder = 30; this.root.add(this.chiffre); this.peur = new Peur(this.game, 0x14052c); this.n = 0; this.chrono = 0; this.horloge();
  }
  // soleil, lune endormie et grand réveil
  astres() {
    const halo = (c0, c1) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 10, 64, 64, 64); g.addColorStop(0, c0); g.addColorStop(0.26, c0); g.addColorStop(0.34, c1); g.addColorStop(1, 'rgba(255,230,170,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
    this.soleil = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshBasicMaterial({ map: halo('rgba(255,250,225,1)', 'rgba(255,232,170,.5)'), transparent: true, depthWrite: false, toneMapped: false })); this.soleil.renderOrder = -6; this.root.add(this.soleil);
    this.lune = objet('lune', { rim: 0.35, emissive: 0x4a4028 }); this.lune.mesh.material.uniforms.uProbe.value.set(1.5, 1.45, 1.3); this.lune.mesh.material.uniforms.uFogMax = { value: 0 }; this.lune.scale.setScalar(6); this.root.add(this.lune);
  }
  horloge() { const m = this.at('horloge'), b = (l, w) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.03).translate(0, l * 0.42, 0), new THREE.MeshBasicMaterial({ color: 0x3b3a78 })); const g = new THREE.Group(); g.add(o); this.pose(g, 'horloge', 0, 0, 0.02); return g; }; this.aig = [b(0.62, 0.1), b(0.92, 0.07)]; void m; }
  nuit(k) { // k : 0 = plein jour, 1 = nuit noire
    this.heure = k; const i = k < 0.5 ? 0 : 1, t = Math.min(1, k < 0.5 ? k * 2 : k * 2 - 1), a = HEURES[i], b = HEURES[i + 1], L = (x, y, o) => o.value.set(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t), M = (n, o) => o.value.lerpColors(a[n], b[n], t), u = this.cl.material.uniforms;
    L(a.s, b.s, G.uL0); L(a.c, b.c, G.uL1); L(a.l, b.l, G.uL2); M('fa', G.uFogA); M('fb', G.uFogB); M('h', u.uH); M('m', u.uM); M('b', u.uB); M('t', u.uTn); M('ci', G.uSky); M('so', G.uGround); M('sl', G.uSun); u.uEt.value = a.et + (b.et - a.et) * t; if (this.mats.lampe) this.mats.lampe.uniforms.uEmi.value.setRGB(1.9, 1.25, 0.62).multiplyScalar(0.28 + 0.9 * (a.am + (b.am - a.am) * t));
    const e = this.eau?.material.uniforms; if (e) { e.uCiel.value.lerpColors(a.fa, b.fa, t); e.uCiel2.value.lerpColors(a.m, b.m, t); const s = 1 - 0.75 * k; e.uClair.value.set(0x9feeea).multiplyScalar(s); e.uFond.value.set(0x2fa3b4).multiplyScalar(s); }
    const h = 0.62 - k * 1.15; this.soleil.position.set(0.62, h, 0.62).normalize().multiplyScalar(300); this.soleil.lookAt(0, 0, 0); this.soleil.visible = h > -0.35; const q = Math.max(0, k - 0.45) / 0.55; this.lune.position.set(-0.45, -0.25 + q * 0.95, -0.75).normalize().multiplyScalar(78); this.lune.visible = q > 0.02; this.lune.lookAt(0, 0, 0);
    if (this.aig) { const min = 20 * 60 + k * 240; this.aig[1].rotation.z = this.at('horloge').yaw * 0; for (const [j, r] of [[0, min / 720], [1, min / 60]]) { this.aig[j].quaternion.copy(this.at('horloge').q); this.aig[j].rotateZ(-r * Math.PI * 2); } }
  }
  start() { this.game.audio.reverb(0.7, 0.05, 0.7); }
  entre() { const g = this.game; g.audio.playMusic('moutons'); g.audio.playAmb('jour', 0.9); g.audio.play('depart'); g.hud.dit('Compter les moutons', { titre: true, dur: 2.4 }); g.hud.dit('Touche les 8 moutons blancs pour les endormir', { dur: 4 }); this.objectif(); }
  objectif() { this.game.hud.but(this.n < 8 ? `Moutons comptés : ${this.n} sur 8` : 'Vite, grimpe sur les matelas jusqu’à la porte !'); }
  bruit(p, v) { if (this.noir?.etat === 'dort' && v > 3.2 && p && p.distanceTo(this.noir.p) < 3 && this.chef) this.leveNoir(); }
  leveNoir() { const g = this.game; if (this.noir.eveille) return; this.noir.reveille(); g.hud.dit('Le Mouton noir s’est réveillé ! Grimpe, il ne sait pas escalader.', { dur: 4.2, couleur: COUL.rouge }); g.audio.playMusic('nuit'); g.audio.playAmb('nuit', 0.9); g.net.evt('noir', {}); }
  compte(i, local = true) {
    const m = this.troupeau[i], g = this.game; if (!m || m.compte) return; m.saute(this.n); this.n++; const n = this.n; g.audio.play('etape', { rate: 0.8 + n * 0.06, vary: 0 }); g.audio.play('cloche', { vol: 0.6, rate: 0.8 + n * 0.06, vary: 0 }); if (local) g.save.gain(5), (g.butin += 5);
    this.chiffre.refait((c, W, H) => { c.font = police(TITRE, 320); c.lineWidth = 34; c.lineJoin = 'round'; c.strokeStyle = COUL.nuit; c.strokeText(n, W / 2, H / 2 + 14); c.fillStyle = COUL.or; c.fillText(n, W / 2, H / 2 + 14); }); this.chiffre.t0 = g.time; this.chiffre.visible = true; const c = this.at('coussin0').p; this.chiffre.position.set(0, c.y + 4.4, 7); this.objectif();
    if (n === 3 && this.chef) this.leveNoir(); if (n === 8) { this.sortie.ouvre(); g.hud.dit('Tous comptés ! La porte s’est ouverte en haut des matelas.', { dur: 4.2, couleur: COUL.or }); g.audio.play('gagne', { vol: 0.8 }); g.audio.playMusic('poursuite'); }
  }
  update(dt) {
    super.update(dt); const g = this.game, P = g.player, J = this.joueurs(); this.chrono += dt; const but = this.n / 8; if (Math.abs(this.heure - but) > 0.0005) this.nuit(this.heure + Math.sign(but - this.heure) * Math.min(Math.abs(but - this.heure), dt * 0.05));
    for (const m of this.troupeau) { if (!m.compte) { if (this.chef) m.simule(dt, J); if (g.etat === 'jeu' && m.touche([g.net.moi])) { if (this.chef) { this.compte(m.i); g.net.evt('compte', { i: m.i }); } else if (!m.dem || g.time - m.dem > 1) { m.dem = g.time; g.net.evt('touche', { i: m.i }); } } } if (!this.chef) this.suitReseau(m, dt); m.update(dt); }
    const N = this.noir; if (this.chef) N.simule(dt, J, 3 + Math.max(0, this.n - 3) * 0.17); else this.suitReseau(N, dt); N.update(dt); const d = Math.hypot(P.head.x - N.p.x, P.head.z - N.p.z); this.peur.update(dt, N.eveille && N.etat !== 'sonne' ? d : 99, 12); if (N.mord(P) && !this.fini) g.attrape(N, 'Le Mouton noir t’a réveillé en sursaut !');
    if (P.head.distanceTo(N.p) < 1.3 && N.etat === 'dort' && this.chef) this.leveNoir();
    const c = this.chiffre; if (c.visible) { const t = g.time - c.t0, k = Math.min(1, t / 0.35); c.scale.setScalar(0.2 + 0.8 * (1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2)); c.position.y += dt * 0.35; c.lookAt(P.head); c.material.uniforms.uOp.value = Math.min(1, Math.max(0, 2.6 - t)); if (t > 2.6) c.visible = false; }
    const w = P.water > 0; if (w && P.v.length() > 0.7 && Math.random() < dt * 5) this.eau.ride(P.head, 0.6);
  }
  tombe() { this.game.replace(); }
  // --- à plusieurs ---
  etatReseau() { const r = (x) => Math.round(x * 50) / 50, f = (m, L) => [r(m.p.x), r(m.p.z), Math.round(m.a * 50) / 50, r(m.v), L.indexOf(m.etat)]; return { m: this.troupeau.map((m) => (m.compte ? 0 : f(m, ['broute', 'fuit']))), n: f(this.noir, ['dort', 'leve', 'chasse', 'tourne', 'sonne']), c: this.n, t: Math.round(this.chrono) }; }
  recoit(d) { d.m?.forEach((e, i) => { const m = this.troupeau[i]; if (!m) return; if (e) m.res = e; else if (!m.compte) this.compte(i, false); }); if (d.n) { this.noir.res = d.n; const e = ['dort', 'leve', 'chasse', 'tourne', 'sonne'][d.n[4]]; if (e && e !== this.noir.etat) { if (this.noir.etat === 'dort') this.noir.reveille(); else if (e === 'sonne') this.noir.sonne(); this.noir.etat = e; } } if (d.t > this.chrono + 2) this.chrono = d.t; }
  suitReseau(m, dt) { const e = m.res; if (!e || m.compte || m.saisi) return; const k = Math.min(1, dt * 9), p = m.p; p.x += (e[0] - p.x) * k; p.z += (e[1] - p.z) * k; p.y = this.sol.haut(p.x, p.z); m.a += Math.atan2(Math.sin(e[2] - m.a), Math.cos(e[2] - m.a)) * k; m.v = e[3]; m.pente(dt); }
  evenement(k, d) { if (k === 'touche' && this.chef) { const m = this.troupeau[d.i]; if (m && !m.compte) { this.compte(d.i, false); this.game.net.evt('compte', { i: d.i }); } } else if (k === 'compte') this.compte(d.i, false); else if (k === 'sonne' && this.chef) this.noir.sonne(); else if (k === 'noir') this.leveNoir(); }
  dispose() { for (const m of [...this.troupeau, this.noir]) { m.ombre.removeFromParent(); m.o.dispose(); } this.game.voile.bord(0, 0); super.dispose(); }
}
void uEau; void _v; void _w;
