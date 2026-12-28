// Informations : montre au poignet et messages flottants (casque), textes à l'écran sinon.
import * as THREE from 'three';
import { Dessin, police, rond, lignes, COUL, TITRE, TEXTE, FORT } from './ui3d.js';
import { part } from './progres.js';
const $ = (id) => document.getElementById(id), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _f = new THREE.Vector3();
const insec = (t) => String(t).replace(/ ([!?:;»])/g, '\u00a0$1'); // le « ! » ne passe jamais seul à la ligne
const HORREUR = '%px Creepster, Impact, sans-serif', DODO = ['Tu t’endors…', 'Chut, un rêve arrive…', 'Ferme les yeux…', 'Un mouton, deux moutons…'];
export class Hud {
  constructor(game) {
    this.game = game; this.objectif = ''; this.file = []; this.t = 0; this.vr = false; this.loc = new THREE.Vector3(); this.assis = null;
    // message flottant
    this.msg = new Dessin({ w: 1.1, h: 0.3, px: 1024, depthTest: false, fog: false }); this.msg.renderOrder = 950; this.msg.visible = false; game.scene.add(this.msg);
    // montre
    this.montre = new THREE.Group(); const boite = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.022, 28).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x24224d })); const bord = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.006, 8, 32), new THREE.MeshBasicMaterial({ color: 0xffc44d })); bord.position.z = 0.011;
    this.ecran = new Dessin({ w: 0.098, h: 0.098, px: 256, fog: false }); this.ecran.position.z = 0.0125; this.montre.add(boite, bord, this.ecran); this.montre.visible = false; game.scene.add(this.montre);
    this.montre.retour = 0; game.save.onSable = (s, n) => { this.maj(); if (n > 0) this.gain(n); };
  }
  maj() {
    const g = this.game, s = g.save.d.sable, n = g.save.rang, k = part(g.save.d.xp), M = g.net?.actif ? g.net.micOk ? ['micro ouvert', COUL.vert] : ['micro coupé', COUL.rouge] : null; const vip = g.save.a('vip'); if ($('sable')) $('sable').textContent = s; if ($('fois')) $('fois').hidden = !vip; if ($('niv')) { $('niv').textContent = `Niv. ${n}`; $('nivb').style.setProperty('--p', k.toFixed(3)); } if ($('objectif')) { $('objectif').textContent = this.objectif; $('objectif').hidden = !this.objectif; }
    this.ecran.refait((c, w, h) => { c.fillStyle = COUL.nuit; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, 7); c.fill(); if (this.montre.retour > 0) { c.fillStyle = COUL.rose; c.beginPath(); c.moveTo(w / 2, h / 2); c.arc(w / 2, h / 2, w / 2, -Math.PI / 2, -Math.PI / 2 + this.montre.retour * 6.283); c.fill(); }
      c.lineWidth = 9; c.strokeStyle = 'rgba(255,244,220,.16)'; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 6, 0, 7); c.stroke(); c.strokeStyle = COUL.or; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 6, -Math.PI / 2, -Math.PI / 2 + k * 6.283); c.stroke(); // chemin vers le niveau suivant
      c.fillStyle = COUL.lavande; c.font = police(FORT, 24); c.fillText(`Niv. ${n}`, w / 2, h * 0.15); c.fillStyle = COUL.or; c.font = police(FORT, s > 9999 ? 42 : 52); c.fillText(s, w / 2, h * 0.32); c.font = police(vip ? FORT : TEXTE, 20); c.fillText(vip ? 'sable VIP x2' : 'sable', w / 2, h * 0.45); if (M) { c.fillStyle = M[1]; c.font = police(FORT, 20); c.fillText(M[0], w / 2, h * 0.87); } c.fillStyle = COUL.creme; const max = M ? 2 : 3; let px = 27, L; do { c.font = police(TEXTE, px); L = lignes(c, this.objectif || 'Amuse-toi bien !', w * 0.76); px -= 1.5; } while (L.length > max && px > 13); L.slice(0, max).forEach((l, i) => c.fillText(l, w / 2, h * 0.59 + i * px * 1.15)); });
  }
  but(t) { t = insec(t); if (t === this.objectif) return; this.objectif = t; this.maj(); }
  gain(n) { const e = $('plus'); if (!this.vr && e) { e.textContent = '+' + n; e.classList.remove('va'); void e.offsetWidth; e.classList.add('va'); } }
  // petit texte qui s'efface tout seul
  dit(t, { dur = 3.2, couleur = COUL.creme, titre = false } = {}) { if (!t) return; this.file.push({ t: insec(t), dur, couleur, titre }); if (this.file.length > 3) this.file.shift(); if (!this.cur) this.suivant(); }
  // pendant qu'un rêve se charge
  charge(on) { clearTimeout(this.tc); if (on) this.tc = setTimeout(() => { if (this.cur) return; this.dit(DODO[Math.random() * DODO.length | 0], { dur: 99 }); this.att = true; }, 500); else if (this.att) { this.att = false; this.vide(); } }
  vide() { this.file.length = 0; this.cur = null; this.msg.visible = false; const e = $('message'); if (e) e.classList.remove('vu'); }
  suivant() {
    const m = this.cur = this.file.shift(), e = $('message'); if (!m) { this.msg.visible = false; e?.classList.remove('vu'); return; } this.t = m.dur;
    if (!this.vr) { if (e) { e.textContent = m.t; e.classList.toggle('titre', !!m.titre); e.classList.add('vu'); } return; }
    const noir = !!this.game.level?.horreur; this.msg.refait((c, w, h) => { let px = m.titre ? 120 : 74, L; do { c.font = police(m.titre ? noir ? HORREUR : TITRE : FORT, px); L = lignes(c, m.t, w * 0.9); px -= 4; } while (L.length * px * 1.2 > h * 0.92 && px > 24); const W = Math.max(...L.map((l) => c.measureText(l).width)) + 70, H = L.length * px * 1.2 + 44; c.fillStyle = noir ? 'rgba(18,6,6,.86)' : 'rgba(28,26,64,.86)'; rond(c, (w - W) / 2, (h - H) / 2, W, H, 40); c.fill(); c.fillStyle = m.couleur; L.forEach((l, i) => c.fillText(l, w / 2, h / 2 + (i - (L.length - 1) / 2) * px * 1.2 + 4)); });
    this.msg.visible = true; this.flotte(1); this.msg.material.uniforms.uOp.value = 0;
  }
  // le message suit le regard ; assis dans un manège, tout se compte dans le repère du siège : il tourne et se penche avec nous
  flotte(k) { const P = this.game.player, S = this.game.siege, m = this.msg, c = this.cible(); if (this.assis !== S) { this.assis = S; k = 1; } this.loc.lerp(c, k); m.position.copy(this.loc); m.up.set(0, 1, 0); if (S) { m.position.applyMatrix4(P.rig.matrixWorld); m.up.applyQuaternion(P.rig.quaternion); } m.lookAt(P.head); }
  cible() { const P = this.game.player, S = this.game.siege; _f.set(0, 0, -1).applyQuaternion(S ? P.headQuat : P.headWorldQuat); const y = Math.atan2(-_f.x, -_f.z); _v.set(-Math.sin(y), 0.02 + Math.max(-0.35, Math.min(0.35, _f.y * 0.8)), -Math.cos(y)).multiplyScalar(1.35 * P.ech).add(S ? P.headLocal : P.head); this.msg.scale.setScalar(P.ech); return _v; } // le monstre est plus grand : tout s'éloigne d'autant
  update(dt) {
    if (this.cur) { this.t -= dt; if (this.vr) { this.flotte(Math.min(1, dt * 3.5)); const o = this.msg.material.uniforms.uOp; o.value += ((this.t < 0.25 ? 0 : 1) - o.value) * Math.min(1, dt * 12); } if (this.t <= 0) this.suivant(); }
    // montre sur le poignet gauche ; on garde l'autre main dessus pour rentrer au lobby
    const P = this.game.player, h = P.hands[0], m = this.montre; m.visible = this.vr && h.tracked && !P.cache; if (!m.visible) return;
    m.quaternion.copy(h.quat).multiply(_q.setFromEuler(_e.set(-0.15, -Math.PI / 2, Math.PI))); m.scale.setScalar(P.ech); m.position.set(P.ech > 1 ? -0.068 : -0.045, 0.004, P.ech > 1 ? 0.1 : 0.085).multiplyScalar(P.ech).applyQuaternion(h.quat).add(h.last); const r = P.hands[1], near = r.tracked && this.game.level?.id !== 'chambre' && r.last.distanceTo(m.position) < 0.085 * P.ech, a = m.retour; m.retour = near ? Math.min(1, a + dt / 1.6) : 0; if (Math.floor(a * 20) !== Math.floor(m.retour * 20)) { this.maj(); if (near) this.game.haptique(1, 0.2, 20); } if (m.retour >= 1) { m.retour = 0; this.maj(); this.game.rentrer(); }
  }
}
