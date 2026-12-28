// La boutique du Marchand de Sable : six présentoirs, les nouveautés, quatre rayons, essayage et achat.
import * as THREE from 'three';
import { Bouton, Dessin, panneau, police, rond, COUL, FORT, TITRE, TEXTE } from '../core/ui3d.js';
import { ARTICLES, RAYONS, PAR_ID, objet, habille, matiere, motifN } from '../core/cosmetiques.js';
import { Avatar } from '../core/avatar.js';
import { dyn } from '../core/materials.js';
import { Perso } from './perso.js';
import { Bulle } from './bulle.js';
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);
const ASTUCES = ['Touche un objet pour l’essayer, puis regarde-toi dans le miroir.', 'Il paraît que cinq bananes dorées sont cachées sur cette île…', 'Le sable se trouve dans les rêves. Plus tu t’échappes vite, plus tu en gagnes !', 'À l’hôtel, ne reste jamais dans la lumière du Veilleur.', 'Le canard n’avance que si tu ne le regardes pas. Étrange, non ?', 'Un coussin bien lancé étourdit n’importe quel cauchemar !', 'Compte les moutons, mais laisse dormir le noir.', 'De nouveaux déguisements ! Ils sont dans le premier bouton : Nouveau.', 'Le parc aquatique a vingt toboggans. Tu les as tous essayés ?', 'Au parc d’attractions, tu peux conduire les dix manèges toi-même !', 'Dans le palais Exclusif, le Pack VIP double le sable et l’XP. Pour toujours !', 'Tu aimes la VR ? Va voir le Pack Flari, dans le palais Exclusif !'];
const ONGLETS = [['neuf', 'Nouveau', 'Nouveautés'], ...RAYONS.map(([k, n]) => [k, n, n])], rang = (a) => (a.pack ? 1e6 : a.prix);
export class Boutique {
  constructor(level) { this.level = level; this.game = level.game; this.rayon = 0; this.page = 0; this.places = []; this.t = 0; this.loin = 0; this.salue = -99; this.astuce = 12; this.nA = Math.floor(Math.random() * ASTUCES.length); }
  async prepare() {
    const L = this.level, g = this.game; this.marchand = await Perso.cree('marchand', { ech: 0.56, rayon: 3 }); L.pose(this.marchand, 'marchand'); L.suit(this.marchand); this.marchand.joue('Idle'); const M = L.at('marchand'); this.base = this.marchand.rotation.y = M.yaw; this.inv = new THREE.Matrix4().compose(M.p, M.q, new THREE.Vector3(1, 1, 1)).invert();
    this.bulle = new Bulle(g, { nom: 'Marchand de Sable', voix: 0.72, queue: 1, w: 1.6, h: 0.72 }); this.bulle.position.set(-1.35, 1.1, 0.9).applyQuaternion(M.q).add(M.p); L.root.add(this.bulle);
    // le grand sablier du comptoir
    const s = new THREE.Group(); L.pose(s, 'sablier'); s.scale.setScalar(0.52); s.add(objet('sablier'), objet('sablier_sable'), objet('sablier_verre', { transparent: true, opacity: 0.22, gloss: 0.8, rim: 0.7 })); this.sablier = s;
    // pupitre : rayons et pages
    const c = L.at('comptoir'), p = this.pupitre = new THREE.Group(); p.position.copy(c.p); p.quaternion.copy(c.q); p.rotateX(-0.32); L.root.add(p);
    const fond = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.46, 0.05).translate(0, 0, -0.06), dyn({ color: 0x37356f })); p.add(fond); L.suit({ position: c.p, probe: (k) => fond.material.uniforms.uProbe.value.set(k.r, k.g, k.b) });
    this.onglets = ONGLETS.map(([, nom], i) => { const b = new Bouton(g, { w: 0.405, h: 0.185, d: 0.05, texte: nom, couleur: COUL.lavande, size: 0.6, presse: () => this.affiche(i, 0), aide: nom }); b.position.set(-0.86 + i * 0.43, 0.105, 0.012); p.add(b); return b; });
    for (const s_ of [-1, 1]) { const b = new Bouton(g, { w: 0.3, h: 0.185, d: 0.05, texte: s_ < 0 ? '<' : '>', couleur: COUL.or, size: 0.95, presse: () => this.affiche(this.rayon, this.page + s_), aide: s_ < 0 ? 'Page d’avant' : 'Page suivante' }); b.position.set(s_ * 0.915, -0.105, 0.012); p.add(b); }
    this.titre = new Dessin({ w: 1.44, h: 0.185, px: 700 }); this.titre.position.set(0, -0.105, -0.028); p.add(this.titre);
    // présentoirs
    for (let i = 0; i < 6; i++) {
      const m = L.at('socle' + i), o = new THREE.Group(); o.position.copy(m.p); o.quaternion.copy(m.q); L.root.add(o); const piv = new THREE.Group(); piv.position.y = 0.3; o.add(piv);
      const b = new Bouton(g, { w: 0.6, h: 0.27, d: 0.05, texte: '…', size: 0.36, presse: () => this.acte(i), son: 'touche' }); b.position.set(0, -0.2, 0.44); b.rotation.x = -0.42; o.add(b); const zone = new THREE.Group(); zone.position.y = 0.26; o.add(zone); g.interact.zone(zone, new THREE.Vector3(0.2, 0.22, 0.2), () => this.essaie(i), { delai: 0.8 }); const pl = { o, piv, b, zone, m, i, item: null, av: null, art: null, sol: 0 }; pl.probe = (k) => { this.places[i].lum?.(k); }; this.places.push(pl); L.suit({ position: m.p, probe: (k) => pl.lum?.(k) });
    }
    this.affiche(0, 0);
  }
  vide(p) { if (p.item) { p.item.removeFromParent(); p.item.mesh?.material.dispose(); p.item = null; } if (p.av) { p.av.dispose(); p.av = null; } p.lum = null; }
  affiche(r, page) {
    const L = r ? ARTICLES.filter((a) => a.r === ONGLETS[r][0] && (!a.pack || this.game.save.a(a.pack))).sort((a, b) => rang(a) - rang(b)) : ARTICLES.filter((a) => a.neuf), n = Math.ceil(L.length / 6); this.rayon = r; this.page = (page + n) % n; this.onglets.forEach((b, i) => b.texte(ONGLETS[i][1], i === r ? COUL.or : i ? COUL.lavande : COUL.rose));
    this.titre.refait((c, w, h) => { c.fillStyle = COUL.nuit; rond(c, 2, 2, w - 4, h - 4, h * 0.3); c.fill(); c.fillStyle = COUL.creme; c.font = police(TITRE, 46); c.fillText(`${ONGLETS[r][2]}  ${this.page + 1} / ${n}`, w / 2, h / 2 + 3); });
    this.places.forEach((p, i) => {
      this.vide(p); const a = p.art = L[this.page * 6 + i] || null; p.b.visible = !!a; p.zone.visible = !!a; if (!a) return; p.naissance = this.t + i * 0.05;
      if (a.r === 'motif') { const av = p.av = new Avatar({ fur: this.game.save.d.fur, motif: motifN(a.id) }); av.scale = 0.5; av.lids = 0.1 + Math.random() * 0.3; this.level.root.add(av.root); _q.setFromAxisAngle(UP, p.m.yaw + Math.PI); av.quat.copy(_q); av.bodyYaw = p.m.yaw + Math.PI; p.lum = (k) => av.probe(k); }
      else { const o = p.item = objet(a.id, matiere(a.id, 0.12)), b = new THREE.Box3().setFromBufferAttribute(o.mesh.geometry.attributes.position); b.applyMatrix4(new THREE.Matrix4().compose(o.mesh.position, o.mesh.quaternion, o.mesh.scale)); const t = b.getSize(new THREE.Vector3()), k = THREE.MathUtils.clamp(0.44 / Math.max(t.x, t.y, t.z), 0.6, 1.7), c = b.getCenter(new THREE.Vector3()); o.mesh.position.sub(c); o.ech = k; p.haut = t.y * k; p.piv.add(o); p.piv.rotation.y = a.r === 'dos' ? 0 : Math.PI + 0.4; p.lum = (q) => o.mesh.material.uniforms.uProbe.value.set(q.r * 1.15, q.g * 1.15, q.b * 1.15); }
    }); this.maj();
  }
  porte(a) { return this.game.save.d[a.r] === a.id; }
  maj() { const d = this.game.save.d; for (const p of this.places) { const a = p.art; if (!a) continue; const eu = d.achetes.includes(a.id); p.b.texte(eu ? `${a.nom}\n${this.porte(a) ? 'Enlever' : 'Mettre'}` : `${a.nom}\n${a.prix} sable`, eu ? (this.porte(a) ? COUL.vert : COUL.bleu) : d.sable >= a.prix ? COUL.or : '#b9b6d6'); p.b.aide = eu ? '' : d.sable >= a.prix ? 'Acheter' : 'Pas assez de sable'; p.zone.aide = `Essayer : ${a.nom}`; } }
  essaie(i) { const a = this.places[i].art; if (!a) return; const e = this.level.essai || {}; if (e[a.r] === a.id) { this.finEssai(); return; } this.level.essai = { ...e, [a.r]: a.id }; this.game.look(); this.game.audio.play('equipe'); this.game.fx.gerbe(this.places[i].o.position, 6, { sorte: 1, vit: 0.6, haut: 1.4, taille: 0.05, couleur: 0xfff0b0 }); this.bulle.dit(`${a.nom} ? Va voir dans le miroir !`); this.loin = 0; }
  finEssai() { if (!this.level.essai) return; this.level.essai = null; this.game.look(); }
  acte(i) {
    const a = this.places[i].art, g = this.game, d = g.save.d; if (!a) return; this.level.essai = null;
    if (!d.achetes.includes(a.id)) {
      if (d.sable < a.prix) { g.audio.play('erreur'); g.look(); this.bulle.dit(`Il te manque ${a.prix - d.sable} grains de sable. Va donc rêver un peu !`); this.marchand.joue('Interact', { boucle: false, apres: () => this.marchand.joue('Idle') }); return; }
      d.achetes.push(a.id); g.save.gain(-a.prix); d[a.r] = a.id; g.audio.play('achat'); g.fx.confettis(_v.copy(this.places[i].o.position).setY(this.places[i].o.position.y + 0.3)); this.bulle.dit(['Excellent choix !', 'Ça te va comme un rêve !', 'Porte-le bien, petit doudou !', 'Une pièce unique, enfin presque…'][Math.floor(Math.random() * 4)]); this.marchand.joue('Cheer', { boucle: false, apres: () => this.marchand.joue('Idle') });
    } else { d[a.r] = this.porte(a) ? (a.r === 'motif' ? 'uni' : null) : a.id; g.audio.play('equipe'); }
    g.save.write(); g.look(); this.maj();
  }
  update(dt) {
    this.t += dt; const P = this.game.player, m = this.marchand; m.update(dt); this.bulle.update(dt); const h = P.head, l = _v.copy(h).applyMatrix4(this.inv), dans = this.dedans = Math.abs(l.x) < 4.7 && l.z > -1 && l.z < 6.4 && l.y < 3.9, dc = h.distanceTo(m.position);
    const vue = dc < 42; if (vue !== this.vue) { this.vue = vue; m.visible = this.sablier.visible = this.pupitre.visible = vue; for (const p of this.places) p.o.visible = vue; } for (const p of this.places) if (p.av) p.av.root.visible = vue; // de loin (depuis les manèges), l'étalage n'est plus dessiné
    _v.copy(h).sub(m.position); let y = Math.atan2(_v.x, _v.z) - this.base; y = Math.atan2(Math.sin(y), Math.cos(y)); y = dans ? THREE.MathUtils.clamp(y, -0.9, 0.9) : 0; m.rotation.y += (this.base + y - m.rotation.y) * Math.min(1, dt * 3);
    if (this.game.etat === 'jeu') { if (dans && dc < 6 && this.t - this.salue > 75) { this.salue = this.t; this.astuce = 14; m.joue('Cheer', { boucle: false, apres: () => m.joue('Idle') }); this.bulle.dit(this.game.save.d.achetes.length ? 'Te revoilà ! Fais comme chez toi.' : 'Bienvenue ! Ici, tout se paie en sable de rêve.'); } if (dans && !this.bulle.cur) { this.astuce -= dt; if (this.astuce < 0) { this.astuce = 22; this.bulle.dit(ASTUCES[this.nA++ % ASTUCES.length]); } } if (this.level.essai) { this.loin = dans || h.distanceTo(this.level.at('miroir').p) < 4 ? 0 : this.loin + dt; if (this.loin > 9) this.finEssai(); } }
    for (const p of this.places) {
      const e = THREE.MathUtils.clamp((this.t - p.naissance) / 0.35, 0, 1), k = 1 + 2.7 * (e - 1) ** 3 + 1.7 * (e - 1) ** 2; if (p.item) { p.item.scale.setScalar(Math.max(0.001, p.item.ech * k)); p.piv.position.y = p.haut * k / 2; if (p.art.r === 'dos') p.piv.rotation.y += dt * 0.7; else p.piv.rotation.y = Math.PI + Math.sin(this.t * 0.7 + p.i * 0.8) * 0.75; }
      if (p.av) { const a = p.av, s = a.scale; a.head.copy(p.m.p); a.head.y += 0.585 * s; _q.setFromAxisAngle(UP, p.m.yaw + Math.PI + Math.sin(this.t * 0.8 + p.i) * 0.35); a.quat.copy(_q).multiply(_e2.setFromEuler(_e.set(Math.sin(this.t * 1.3 + p.i * 2) * 0.05, 0, Math.sin(this.t * 0.9 + p.i) * 0.08))); for (const j of [0, 1]) { a.hands[j].p.set((j ? 1 : -1) * 0.27 * s, -0.5 * s, -0.12 * s).applyAxisAngle(UP, p.m.yaw + Math.PI).add(a.head); a.hands[j].q.setFromEuler(_e.set(-1.1, p.m.yaw + Math.PI, 0, 'YXZ')); } _e.order = 'XYZ'; a.update(dt); }
    }
  }
  dispose() { for (const p of this.places) this.vide(p); this.marchand?.dispose(); }
}
const _e2 = new THREE.Quaternion();
