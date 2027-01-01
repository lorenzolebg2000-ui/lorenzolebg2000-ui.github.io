// La tronçonneuse du Tronçonneur : elle suit sa main gauche, sa chaîne tourne, et elle l'emporte en avant quand il fonce. Et son casque de soudeur.
import * as THREE from 'three';
import { dyn } from '../core/materials.js';
import { B } from '../core/avatar.js';
import { piece, colle, pave } from './formes.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _m = new THREE.Matrix4(), _n = new THREE.Matrix4(), al = Math.random, PI = Math.PI;
export const DUREE = 1.7, REPOS = 7;
const ORANGE = 0xf07a1c, NOIR = 0x1c1d21, ACIER = 0xb9bfc6, JAUNE = 0xffc62e;
let GEO = null, CASQUE = null;
// la lame part vers l'avant (-z) ; l'origine est au creux de la main. uv.y = 3 : la chaîne
function outil() {
  if (GEO) return GEO; const L = [], P = (g, c, b) => { g = piece(g, c, b); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0, 0); L.push(g); return g; };
  P(pave(0.13, 0.13, 0.2, 0.035).translate(0, 0.02, -0.11), ORANGE, 0.3); P(pave(0.136, 0.05, 0.12, 0.02).translate(0, -0.03, -0.1), NOIR); P(pave(0.06, 0.045, 0.07, 0.015).translate(0, 0.1, -0.13), NOIR);
  for (const y of [0, 0.02, 0.04]) P(new THREE.BoxGeometry(0.139, 0.007, 0.09).translate(0, y, -0.08), NOIR, 0); P(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 14).rotateZ(PI / 2).translate(0.072, 0.05, -0.16), JAUNE, 0);
  P(new THREE.TorusGeometry(0.075, 0.013, 8, 22, PI * 1.25).rotateY(PI / 2).rotateX(0.5).translate(0, 0.055, -0.2), NOIR, 0); P(new THREE.TorusGeometry(0.052, 0.014, 8, 18).rotateY(PI / 2).translate(0, 0, 0.01), NOIR, 0);
  const l = 0.47, h = 0.05, z0 = -0.19, s = new THREE.Shape(); s.moveTo(0, -h); s.lineTo(l - h, -h); s.absarc(l - h, 0, h, -PI / 2, PI / 2, false); s.lineTo(0, h); P(new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -0.007).rotateY(PI / 2).translate(0, 0, z0), ACIER, 0.1);
  const T = []; for (let d = 0; d < l - h; d += 0.031) T.push([d, h, 0], [d, -h, PI]); for (let i = 1; i < 6; i++) { const a = PI / 2 - i * PI / 6; T.push([l - h + Math.cos(a) * h, Math.sin(a) * h, a - PI / 2]); }
  T.forEach(([d, y, r], i) => { const g = piece(new THREE.ConeGeometry(0.014, 0.03, 4).translate(0, 0.012, 0).rotateX(-r).translate(0, y, z0 - d), 0x6d7278, 0), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setXY(k, i % 2, 3); L.push(g); });
  GEO = colle(L); GEO.garde = true; return GEO;
}
// casque de soudeur : une plaque d'acier cabossée, une fente, des bandes de chantier
function casque() {
  if (CASQUE) return CASQUE; const L = [], P = (g, c, b) => L.push(piece(g, c, b)); P(new THREE.CylinderGeometry(0.19, 0.165, 0.3, 26, 1, true, PI * 0.58, PI * 0.84).translate(0, -0.005, 0.0), 0x59636e, 0.35); P(new THREE.CylinderGeometry(0.184, 0.159, 0.3, 26, 1, true, PI * 0.58, PI * 0.84).scale(-1, 1, 1).rotateY(0).translate(0, -0.005, 0.0), 0x24272b, 0);
  P(pave(0.25, 0.085, 0.03, 0.016).translate(0, 0.018, -0.186), 0x2a2d31); for (let i = 0; i < 6; i++) P(new THREE.BoxGeometry(0.022, 0.03, 0.006).translate(-0.1 + i * 0.04, 0.112, -0.196 + Math.abs(i - 2.5) ** 2 * 0.0036), i % 2 ? 0x17181a : 0xffc62e, 0);
  for (const s of [-1, 1]) { P(pave(0.072, 0.022, 0.012, 0.009).rotateZ(s * 0.16).translate(s * 0.055, 0.02, -0.203), 0xffe066, 0); P(new THREE.CylinderGeometry(0.03, 0.03, 0.022, 16).rotateZ(PI / 2).translate(s * 0.19, 0.06, 0.04), 0xffc62e, 0); for (const y of [-0.1, -0.06]) P(new THREE.BoxGeometry(0.05, 0.009, 0.01).translate(s * 0.05, y, -0.174), 0x17181a, 0); } P(new THREE.TorusGeometry(0.186, 0.012, 7, 30, PI).rotateY(PI / 2).translate(0, 0.045, 0.04).scale(1, 1, 1), 0x17181a, 0); P(new THREE.TorusGeometry(0.19, 0.014, 7, 30, PI).translate(0, 0.055, 0.04), 0x3a4148, 0);
  CASQUE = colle(L); CASQUE.garde = true; return CASQUE;
}
export class Scie {
  constructor(game, av, local) {
    this.game = game; this.av = av; this.local = local; this.charge = 0; this.repos = 0; this.regime = 0; this.coup = 0; this.ts = 0; const u = av.material.uniforms, m = this.m = dyn({ vertexColors: true, gloss: 0.45, rim: 0.2, side: THREE.DoubleSide, uniforms: { uProbe: u.uProbe, uCh: { value: 0 } }, chunk: { pars: 'uniform float uCh;', main: 'if(vUv.y > 2.5) alb = mix(alb, vec3(.95), step(.5, fract(vUv.x*.5 + uCh))*.8);' } });
    const o = this.o = new THREE.Mesh(outil(), m); o.matrixAutoUpdate = false; o.frustumCulled = false; av.root.add(o); this.mc = dyn({ vertexColors: true, gloss: 0.5, rim: 0.15, side: THREE.DoubleSide, uniforms: { uProbe: u.uProbe }, chunk: { main: 'if(vCol.r > .9 && vCol.g > .7 && vCol.b < .2 && vCol.b > .1) emi += vec3(2.4,1.5,.25)*(.8 + .2*sin(uTime*7.));' } }); av.anchor.tete.add(new THREE.Mesh(casque(), this.mc)); game.audio.prepare('moteur', 'mixeur');
  }
  // le moteur hurle un instant
  rugit(d = 0.8) { this.coup = Math.max(this.coup, d); this.bruit('mixeur', 0.55, 0.8); }
  bruit(nom, vol, rate) { this.game.audio.play(nom, { pos: this.local ? null : this.av.head, vol, rate, ref: 3 }); }
  // foncer droit devant, lame tendue
  fonce() {
    const g = this.game, P = g.player; if (this.charge > 0) return false; if (this.repos > 0) { if (!(this.dit > g.time)) { this.dit = g.time + 0.8; g.hud.dit(`Tronçonneuse dans ${Math.ceil(this.repos)} s`, { dur: 0.7 }); } return false; }
    this.charge = DUREE; this.repos = REPOS; if (P.allure) { this.vit = P.allure.vit; P.allure.vit = this.vit * 1.75; } _a.set(0, 0, -1).applyQuaternion(P.headWorldQuat).setY(0).normalize(); P.v.addScaledVector(_a, g.vr ? 6 : 4); P.v.y += 0.8; this.rugit(DUREE); g.bete?.gronde(1.2, 1); for (const i of [0, 1]) g.haptique(i, 0.9, 500); return true;
  }
  calme() { if (this.vit && this.game.player.allure) this.game.player.allure.vit = this.vit; this.vit = 0; }
  update(dt) {
    const av = this.av; if (this.charge > 0 && (this.charge -= dt) <= 0) this.calme(); this.repos = Math.max(0, this.repos - dt); this.coup = Math.max(0, this.coup - dt); const but = this.coup > 0 ? 1 : 0.22; this.regime += (but - this.regime) * Math.min(1, dt * 9); this.m.uniforms.uCh.value = (this.m.uniforms.uCh.value + dt * 24 * this.regime) % 1;
    const k = this.regime, h = 0.0018 + 0.004 * k; _m.copy(av.bones[B.mainG].matrixWorld); _n.makeRotationX(-0.15 + 0.1 * k).setPosition((al() - 0.5) * h, -0.02 + (al() - 0.5) * h, -0.05); this.o.matrix.multiplyMatrices(_m, _n); this.o.matrixWorldNeedsUpdate = true;
    if (!av.root.visible || (this.ts -= dt) > 0) return; this.ts = this.coup > 0 ? 0.3 : 0.48; const loin = this.local ? 0 : this.game.player.head.distanceTo(av.head); if (loin < 26 && this.game.etat === 'jeu') { if (this.coup > 0) this.bruit('mixeur', 0.32, 0.72 + al() * 0.1); this.bruit('moteur', this.local ? 0.2 : 0.34, this.coup > 0 ? 1.7 : 1.05); }
    if (loin < 14) { _a.set(0.06, 0.06, 0).applyMatrix4(this.o.matrix); this.game.fx.spawn(_a, _b.set((al() - 0.5) * 0.3, 0.6, (al() - 0.5) * 0.3), { sorte: 0, vie: 0.8, taille: 0.05, couleur: 0x8a8d92 }); }
  }
  dispose() { this.calme(); this.m.dispose(); this.mc.dispose(); }
}
