// Rêve 2 : vider la grande piscine en tournant quatre vannes, sans quitter le canard des yeux.
import * as THREE from 'three';
import { Level } from '../core/level.js';
import { G, dyn, glow } from '../core/materials.js';
import { objets, objet } from '../core/cosmetiques.js';
import { COUL } from '../core/ui3d.js';
import { Grille, Peur } from '../entities/ia.js';
import { eau, IMMERGE } from '../entities/eau.js';
import { Grains } from '../entities/grains.js';
import { Sortie } from '../entities/sortie.js';
import { Lancables } from '../entities/lancables.js';
import { Canard, PetitsCanards } from '../entities/canard.js';
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), C = (h) => new THREE.Color(h), NIV = [0.9, -0.15, -1.6, -2.9, -4.6], ETATS = ['dort', 'guette', 'furie', 'sonne'];
// l'ambiance change à chaque vanne : plein jour, puis soir, puis panne de courant, puis lumières rouges
const HEURES = [
  { j: [1.18, 1.26, 1.30], n: [0.62, 1.10, 1.16], r: [0, 0, 0], fa: C(0xd6f3f2), fb: C(0xeafcff), d: 0.016, ci: C(0xeafcff), so: C(0x8fc4c4), jo: C(0xffffff), ne: C(0xc8fbff) },
  { j: [1.10, 1.10, 1.06], n: [0.62, 1.12, 1.18], r: [0, 0, 0], fa: C(0xc4e8e6), fb: C(0xdaf0ee), d: 0.019, ci: C(0xe6f6f4), so: C(0x86b8b6), jo: C(0xfff3dc), ne: C(0xc8fbff) },
  { j: [0.92, 0.62, 0.44], n: [0.58, 1.08, 1.16], r: [0, 0, 0], fa: C(0xa9b7b4), fb: C(0xd2ab8e), d: 0.024, ci: C(0xe6cdb8), so: C(0x6d9b9c), jo: C(0xffb673), ne: C(0xbdf8ff) },
  { j: [0.08, 0.11, 0.28], n: [0.32, 0.68, 0.76], r: [0, 0, 0], fa: C(0x23464f), fb: C(0x16283f), d: 0.034, ci: C(0x9fd4dc), so: C(0x3a6068), jo: C(0x2b3a78), ne: C(0xa8f4ff) },
  { j: [0.05, 0.06, 0.17], n: [0, 0, 0], r: [2.3, 0.30, 0.20], fa: C(0x2a0b14), fb: C(0x12060f), d: 0.045, ci: C(0xff9a86), so: C(0x4a1c22), jo: C(0x141a3c), ne: C(0x0d1416) }];
export default class Bains extends Level {
  async load() {
    this.uE = { uNiv: { value: NIV[0] }, uRect: { value: new THREE.Vector4(-30, -30, 30, 30) }, uTeinte: { value: new THREE.Color(0.36, 0.86, 0.90) }, uCau: { value: 0.8 } }; const ch = { carrelage: IMMERGE, carrelage_bleu: IMMERGE, objets: IMMERGE, platre: IMMERGE };
    await Promise.all([this.decor({ echelle: 3, emis: { lampe: 0xffffff, neon: 0xc8fbff, rouge: 0xff2a1a }, chunks: ch }), objets(), Grille.charge('bains').then((g) => { this.grille = g; })]); for (const k in ch) if (this.mats[k]) Object.assign(this.mats[k].uniforms, this.uE);
    this.ambiance({ dens: 0.016, max: 0.9, dir: [0.15, 0.95, 0.2], expo: 1.02, sat: 1.06, doux: 2, soleil: 0xffffff }); const W = this.game.world; this.vol = { min: new THREE.Vector3(-27, -7, -20), max: new THREE.Vector3(27, 9, 25), level: NIV[0] }; W.water = [this.vol]; W.killY = -14;
    this.surface = eau({ w: 54, d: 46, clair: 0xa8f3ef, fond: 0x1f9aa8, ciel: 0xffffff, ciel2: 0xbfeef2, opac: 0.34 }); this.surface.position.set(0, NIV[0], 2.5); this.root.add(this.surface); this.teinteEau = [0.04, 0.44, 0.50]; this.troubleEau = 0.075;
    this.n = 0; this.heure = 0; this.eauY = this.eauBut = NIV[0]; this.lumiere(0); this.vannes = [0, 1, 2, 3].map((i) => this.vanne(i)); this.canard = new Canard(this); this.petits = this.actif(await new PetitsCanards(this).prepare()); this.suit(this.petits); this.grains = this.actif(await new Grains(this, 8).prepare()); this.rayons();
    this.mark.sortie.p.x = 9.9; /* contre le mur du fond de la niche */ this.sortie = this.actif(new Sortie(this, 'sortie', { cadre: 0xf6f0dc, w: 1.95, h: 2.5, a: 0x1f9fb5, b: 0xb4f3ff, couleur: 0x3f8fb0, texte: '4 vannes', passe: () => this.echappe('Tu as vidé les Bains et trouvé la sortie !', 140, 420) }));
    this.lancables = this.actif(new Lancables(this)); for (let i = 0; i < 8; i++) this.lancables.ajoute(this.at('coussin' + i).p); this.lancables.cible({ position: this.canard.p, rayon: 1.05, haut: 2.2, touche: () => (this.chef ? this.canard.sonne() : (this.game.net.evt('sonne', {}), true)) });
    this.bouees(); this.peur = new Peur(this.game, 0x06222c); this.chrono = 0; this.gouttes = 0;
  }
  // rais de lumière sous les puits
  rayons() { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 4, 64); const t = new THREE.CanvasTexture(c); this.jetables.push(t); const m = this.mRayon = glow({ map: t, additive: true, side: THREE.DoubleSide, opacity: 0.2 }); this.jetables.push(m); for (const [X, Z, r, y, h] of [[0, 0, 2.55, 9.4, 9], [-7, -7, 1.28, 9.4, 9], [7, -7, 1.28, 9.4, 9], [-7, 7, 1.28, 9.4, 9], [7, 7, 1.28, 9.4, 9], [-13, 16, 2.55, 7.4, 8.6], [18, -14, 1.45, 10.6, 10], [16, -1, 1.55, 10.6, 10], [0, -15, 1.35, 6.3, 4.6]]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.16, h, 28, 1, true), m); o.position.set(X, y - h / 2, Z); o.renderOrder = 8; this.root.add(o); } }
  vanne(i) {
    const o = objet('valve', { gloss: 0.5, emissive: 0x000000 }), r = this.at('vanne' + i), g = new THREE.Group(); g.position.copy(r.p); g.quaternion.copy(r.q); o.scale.setScalar(1.35); g.add(o); this.root.add(g); this.suit({ position: r.p, probe: (c) => o.mesh.material.uniforms.uProbe.value.set(c.r, c.g, c.b) });
    const v = { i, g, o, r, faite: false, t: 0 }; this.game.interact.zone(g, new THREE.Vector3(0.38, 0.38, 0.22), () => { if (v.faite || v.t > 0) return false; this.tourne(i, true); }, { aide: 'Tourner la vanne', portee: 2.2 }); return v;
  }
  tourne(i, local) { const v = this.vannes[i], g = this.game; if (!v || v.faite || v.t > 0) return; v.t = 0.001; g.audio.play('valve', { pos: v.r.p, ref: 4, vol: 1 }); if (local) { g.haptique(0, 0.7, 300); g.haptique(1, 0.7, 300); g.net.evt('vanne', { i }); g.save.gain(15); g.butin += 15; } }
  finie(v) {
    v.faite = true; v.g.actif = false; this.n++; const n = this.n, g = this.game; v.o.mesh.material.uniforms.uEmi.value.setRGB(0.03, 0.22, 0.08); g.audio.play('ding', { pos: v.r.p, ref: 6 }); g.audio.play('vidange', { vol: 0.9 }); this.eauBut = NIV[n]; this.objectif(); g.fx.gerbe(v.r.p, 14, { sorte: 1, vit: 1.4, haut: 1.4, taille: 0.07, couleur: 0xa8fff0 });
    if (n === 1) { g.hud.dit('L’eau descend… Le canard n’avance que si personne ne le regarde.', { dur: 5 }); this.canard.reveille(); } else if (n === 2) g.hud.dit('Le soir tombe. Encore deux vannes.', { dur: 3.4 }); else if (n === 3) { g.hud.dit('Plus qu’une ! Tu entends ces pas mouillés ?', { dur: 3.6 }); g.audio.play('gresille', { vol: 0.8 }); g.audio.playMusic('nuit'); }
    else { g.hud.dit('Le bassin est vide : la sortie est au fond !', { dur: 4.4, couleur: COUL.or }); g.audio.playMusic('poursuite'); g.audio.play('interrupteur', { vol: 1 }); this.noirT = 2.2; if (this.chef) this.lachecanard(); }
  }
  // à la dernière vanne, le canard se dresse sur ses pattes, à bonne distance des joueurs
  lachecanard() { const K = this.canard, Gr = this.grille, J = this.joueurs(); if (!J.length) return; const c = J[0].head; Gr.eau = -99; Gr.champ({ x: c.x, y: c.y - 0.45, z: c.z }, { haut: 2.45, monte: 0.85, chute: 7 }); const d0 = Gr.dist[Gr.noeud(K.p.x, K.p.y + 0.4, K.p.z)]; if (!(d0 >= 15 && d0 < 34)) { const L = []; for (let q = 0; q < Gr.dist.length; q++) if (Gr.dist[q] >= 17 && Gr.dist[q] <= 26 && Gr.sol(q) > -3) L.push(q); const q = L[Math.random() * L.length | 0]; if (q !== undefined) K.p.set(Gr.cx(q), Gr.sol(q), Gr.cz(q)); } K.colere = 0; K.furie(); }
  bouees() {
    const U = this.uE; this.B = [0, 1, 2].map((i) => { const m = this.at('bouee' + i), g = new THREE.TorusGeometry(0.62, 0.2, 12, 30).rotateX(Math.PI / 2), c = new Float32Array(g.attributes.position.count * 3), A = [C(0xffffff), C([0xff8d86, 0xffd45a, 0x7cc0ff][i])], P = g.attributes.position; for (let k = 0; k < P.count; k++) { const a = Math.atan2(P.getZ(k), P.getX(k)), q = A[Math.floor((a + Math.PI) / (Math.PI * 2) * 10 + 0.001) % 2]; c.set([q.r, q.g, q.b], k * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const mat = dyn({ vertexColors: true, gloss: 0.4 }), o = new THREE.Mesh(g, mat); o.position.set(m.p.x, NIV[0], m.p.z); this.root.add(o); this.suit({ position: o.position, probe: (l) => mat.uniforms.uProbe.value.set(l.r, l.g, l.b) }); const s = Math.min(...this.grille.S.map((S) => S[this.grille.k(m.p.x, m.p.z)]).filter((x) => x > -300)); this.game.world.addMover(g, o, 'rebond'); this.jetables.push(mat); return { o, x: m.p.x, z: m.p.z, sol: s, i }; }); void U;
  }
  lumiere(k) { // k : de 0 (jour) à 4 (secours)
    this.heure = k; const i = Math.min(3, Math.floor(k)), t = Math.min(1, k - i), a = HEURES[i], b = HEURES[i + 1], L = (n, o, f = 1) => o.value.set((a[n][0] + (b[n][0] - a[n][0]) * t) * f, (a[n][1] + (b[n][1] - a[n][1]) * t) * f, (a[n][2] + (b[n][2] - a[n][2]) * t) * f), M = (n, o) => o.lerpColors(a[n], b[n], t); const f = this.vacille ?? 1;
    L('j', G.uL0); L('n', G.uL1, f); L('r', G.uL2, this.pouls ?? 1); M('fa', G.uFogA.value); M('fb', G.uFogB.value); G.uFogD.value = a.d + (b.d - a.d) * t; M('ci', G.uSky.value); M('so', G.uGround.value);
    const E = (k, c, s) => { const m = this.mats[k]; if (m) m.uniforms.uEmi.value.copy(c).multiplyScalar(s); }; M('jo', _c); E('lampe', _c, 1.5 - 0.7 * Math.min(1, k / 3)); M('ne', _c); E('neon', _c, 1.35 * Math.max(0.06, f)); _c.setRGB(1, 0.09, 0.05); E('rouge', _c, 0.12 + Math.max(0, k - 3) * 3 * (this.pouls ?? 1)); if (this.mRayon) this.mRayon.uniforms.uOp.value = 0.2 * Math.max(0.04, 1 - k * 0.3);
    const s = this.surface?.material.uniforms; if (s) { M('ci', s.uCiel.value); s.uCiel.value.multiplyScalar(1 - k * 0.12); M('fb', s.uCiel2.value); const q = Math.max(0.12, 1 - k * 0.22); s.uClair.value.set(0xa8f3ef).multiplyScalar(q); s.uFond.value.set(0x1f9aa8).multiplyScalar(q); if (k > 3) { const r = k - 3; s.uClair.value.lerp(_c.setRGB(0.5, 0.06, 0.05), r); s.uFond.value.lerp(_c.setRGB(0.1, 0.01, 0.02), r); } }
    this.uE.uCau.value = 0.8 * Math.max(0.15, 1 - k * 0.24); this.teinteEau = k > 3 ? [0.04 + 0.2 * (k - 3), 0.2 - 0.17 * (k - 3), 0.25 - 0.2 * (k - 3)] : [0.04, 0.44 - k * 0.08, 0.50 - k * 0.08];
  }
  start() { this.game.audio.reverb(2.8, 0.42, 0.35); }
  entre() { const g = this.game; g.audio.playMusic('bains'); g.audio.playAmb('bains', 1); g.audio.play('depart'); g.hud.dit('Les Bains', { titre: true, dur: 2.4 }); g.hud.dit('Trouve les 4 vannes pour vider la piscine', { dur: 4 }); this.objectif(); }
  objectif() { this.game.hud.but(this.n < 4 ? `Vannes tournées : ${this.n} sur 4` : 'Cours jusqu’à la porte au fond du grand bassin !'); }
  update(dt) {
    this.vol.level = this.eauY; this.grille.eau = this.eauY; super.update(dt); const g = this.game, P = g.player, t = g.time; this.chrono += dt; const but = this.n; if (this.heure !== but) this.lumiere(this.heure + Math.sign(but - this.heure) * Math.min(Math.abs(but - this.heure), dt * (but === 4 ? 0.9 : 0.3)));
    // néons fatigués, puis alarme
    if (this.heure > 2.4 && this.heure < 4) { const f = Math.sin(t * 31) * Math.sin(t * 7.3) > 0.55 || (t % 6.1) < 0.12 ? 0.25 : 1; if (f !== this.vacille) { this.vacille = f; this.lumiere(this.heure); if (f < 1 && Math.random() < 0.25) g.audio.play('gresille', { vol: 0.35 }); } } else if (this.heure >= 4) { this.vacille = 1; this.pouls = 0.62 + 0.38 * Math.sin(t * 3.4); this.lumiere(4); }
    // l'eau suit les vannes
    if (Math.abs(this.eauY - this.eauBut) > 0.002) { this.eauY += Math.sign(this.eauBut - this.eauY) * Math.min(Math.abs(this.eauBut - this.eauY), dt * 0.42); this.surface.position.y = this.uE.uNiv.value = this.eauY; const b = this.at('bonde').p; if (Math.random() < dt * 12) this.surface.ride(_v.copy(b).add(_w.set((Math.random() - 0.5) * 5, 0, (Math.random() - 0.5) * 5)), 0.7); } this.surface.visible = this.eauY > -4.18; if (this.n === 4 && !this.sortie.ouverte && this.eauY < -3.7) { this.sortie.ouvre(); g.audio.play('gagne', { vol: 0.6 }); }
    if (P.water > 0 && P.v.length() > 0.6 && Math.random() < dt * 6 && this.eauY - P.head.y < 0.5) this.surface.ride(P.head, 0.55);
    for (const v of this.vannes) if (v.t > 0 && !v.faite) { v.t += dt; const k = Math.min(1, v.t / 1.7); v.o.rotation.z = -k * k * (3 - 2 * k) * Math.PI * 3; if (k >= 1) this.finie(v); }
    for (const b of this.B) { const y = Math.max(b.sol + 0.2, this.eauY + 0.02), fl = this.eauY > b.sol + 0.2; b.o.position.set(b.x + (fl ? Math.sin(t * 0.23 + b.i * 2) * 0.5 : 0), y + (fl ? Math.sin(t * 1.3 + b.i) * 0.03 : 0), b.z + (fl ? Math.cos(t * 0.19 + b.i) * 0.5 : 0)); b.o.rotation.set(fl ? Math.sin(t + b.i) * 0.05 : 0, t * 0.1, 0); }
    const K = this.canard, J = this.joueurs(); if (this.chef) { if (K.etat === 'dort' && this.chrono > 75) K.reveille(); K.simule(dt, J); } else this.suitReseau(dt); K.update(dt); if (g.etat === 'jeu' && !this.fini && K.mord(P)) g.attrape(K, 'Le Grand Canard t’a réveillé en sursaut !'); const d = P.head.distanceTo(K.p); this.peur.update(dt, K.etat === 'furie' ? d : K.etat === 'guette' && !K.vu ? d * 1.2 : 99, 12);
    if ((this.gouttes -= dt) < 0) { this.gouttes = 0.8 + Math.random() * 2.4; const a = Math.random() * 6.28, r = 3 + Math.random() * 6; g.audio.play('goutte', { pos: _v.set(P.head.x + Math.cos(a) * r, P.head.y + 1, P.head.z + Math.sin(a) * r), vol: 0.5 }); }
  }
  etatReseau() { const r = (x) => Math.round(x * 50) / 50, K = this.canard; return { k: [r(K.p.x), r(K.p.y), r(K.p.z), r(K.a), r(K.v), ETATS.indexOf(K.etat)], f: this.vannes.map((v) => (v.faite || v.t > 0 ? 1 : 0)), t: Math.round(this.chrono) }; }
  recoit(d) { d.f?.forEach((e, i) => { if (e) this.tourne(i, false); }); if (d.k) { this.canard.res = d.k; const e = ETATS[d.k[5]], K = this.canard; if (e && e !== K.etat) { if (e === 'furie' && K.etat !== 'sonne') { K.colere = 0; K.furie(); } else if (e === 'sonne') K.sonne(); K.etat = e; } } if (d.t > this.chrono + 2) this.chrono = d.t; }
  suitReseau(dt) { const K = this.canard, e = K.res; if (!e || K.saisi) return; const k = Math.min(1, dt * 9); if (Math.hypot(e[0] - K.p.x, e[2] - K.p.z) > 5) K.p.set(e[0], e[1], e[2]); K.p.x += (e[0] - K.p.x) * k; K.p.z += (e[2] - K.p.z) * k; K.a += Math.atan2(Math.sin(e[3] - K.a), Math.cos(e[3] - K.a)) * k; K.v = e[4]; K.vu = e[4] < 0.1; K.t -= dt; }
  evenement(k, d) { if (k === 'vanne') this.tourne(d.i, false); else if (k === 'sonne' && this.chef) this.canard.sonne(); }
  dispose() { this.canard.dispose(); this.game.voile.bord(0, 0); super.dispose(); }
}
const _c = new THREE.Color();
