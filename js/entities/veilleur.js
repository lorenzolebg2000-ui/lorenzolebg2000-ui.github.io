// Le Veilleur de nuit : un grand costume avec une lampe à la place de la tête. Il fait sa ronde, il écoute, et il court après ceux qu'il éclaire.
import * as THREE from 'three';
import { Perso } from './perso.js';
import { objet } from '../core/cosmetiques.js';
import { newHit } from '../core/world.js';
import { tourne, Saisie } from './ia.js';
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _d = new THREE.Vector3(), _h = newHit(), HAUT = new THREE.Vector3(0, 1, 0), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _q4 = new THREE.Quaternion(), ECH = 1.35, NR = 32, OUV = 0.72, LOIN = 14, R = 0.42;
const PAS = { haut: 2.4, monte: 0.45, chute: 3 };
// Lumière de sa tête, calculée dans la matière du décor : un cône arrêté par les murs (32 rayons en éventail) et les lampes de l'hôtel qui faiblissent autour de lui.
export function lampeU() { const t = new THREE.DataTexture(new Uint8Array(NR), NR, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return { uVe: { value: new THREE.Vector4(0, -99, 0, 0) }, uVd: { value: new THREE.Vector3(0, 0, 1) }, uVc: { value: new THREE.Color(1, 0.7, 0.35) }, uVo: { value: 0 }, uVs: { value: t } }; }
const PARS = `uniform vec4 uVe; uniform vec3 uVd, uVc; uniform float uVo; uniform sampler2D uVs; float ombreV(vec3 w){ return mix(1., .14 + .86*smoothstep(1.8, 7.5, length(w.xz - uVe.xz)), uVo); }
  vec3 coneV(vec3 w, vec3 n){ vec3 dv = w - uVe.xyz; float d = max(length(dv), .05); vec3 nd = dv/d; float k = smoothstep(.79, .93, dot(nd, uVd))*uVe.w; if(k <= 0.) return vec3(0.); vec2 q = dv.xz, f = normalize(uVd.xz); float a = atan(q.y*f.x - q.x*f.y, dot(q, f)); float s = texture2D(uVs, vec2(a/${(2 * OUV).toFixed(2)} + .5, .5)).r*${LOIN}.; return uVc*k*smoothstep(.4, -.05, length(q) - s)*(.3 + .7*max(-dot(nd, n), 0.))*(1. - smoothstep(4., ${LOIN}., d)); }`;
export const VUE = { pars: PARS, main: 'li = uL0*lm.r*ombreV(vW) + uL1*lm.g + uL2*lm.b; li += coneV(vW, vN)*(.3 + .7*smoothstep(.0, .22, lm.r + lm.g + lm.b));' };
export const VUE_LAMPE = { pars: PARS, main: 'emi *= mix(.1, 1., ombreV(vW));' };
// le faisceau que l'on voit dans l'air
function faisceau(u) {
  const L = 6.6, g = new THREE.CylinderGeometry(0.17, 2.35, L, 30, 1, true).translate(0, -L / 2, 0).rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uVc: u.uVc, uVe: u.uVe }, vertexShader: 'varying float vK; varying vec3 vN, vV; void main(){ vK = uv.y; vec4 p = modelViewMatrix*vec4(position,1.); vN = normalMatrix*normal; vV = -p.xyz; gl_Position = projectionMatrix*p; }', fragmentShader: 'varying float vK; varying vec3 vN, vV; uniform vec3 uVc; uniform vec4 uVe; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float d = length(vV); gl_FragColor = linearToOutputTexel(vec4(uVc, pow(vK, 1.7)*smoothstep(.02, .75, f)*.3*uVe.w*smoothstep(.3, 1.8, d))); }' }));
}
const ETATS = ['ronde', 'pause', 'alerte', 'cherche', 'chasse', 'sonne', 'attend'];
export class Veilleur {
  static async cree(level, u) {
    const v = new Veilleur(), r = level.at('veilleur'); v.level = level; v.game = level.game; v.u = u; v.o = await Perso.cree('veilleur', { ech: ECH, rayon: 2.6, rim: 0.35 }); v.p = v.position = v.o.position; v.p.copy(r.p); v.a = r.yaw;
    const M = (y, z, s) => new THREE.Matrix4().compose(new THREE.Vector3(0, y, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s)); v.tete = objet('tete_lampe', { rim: 0.4, gloss: 0.3, uniforms: { uVc: u.uVc, uVe: u.uVe }, chunk: { pars: 'uniform vec3 uVc; uniform vec4 uVe;', main: 'emi += alb*uVc*uVe.w*1.1;' } }); v.amp = objet('ampoule', { emissive: 0xffffff }); v.tete.mesh.material.uniforms.uProbe = v.o.mat.uniforms.uProbe; v.o.accroche('neck_01', v.tete, M(v.cou(), 0.02, 1.05)); v.o.accroche('neck_01', v.amp, M(v.cou(), 0.02, 1.05)); for (const q of [v.tete, v.amp]) q.mesh.frustumCulled = false;
    level.root.add(v.o); level.suit(v.o); v.ombre = level.game.fx.ombre(0.55); v.rayon = faisceau(u); v.rayon.renderOrder = 12; v.rayon.frustumCulled = false; level.root.add(v.rayon);
    v.etat = 'attend'; v.t = 7; v.v = 0; v.jauge = 0; v.on = 0; v.rouge = 0; v.dir = new THREE.Vector3(Math.sin(v.a), 0, Math.cos(v.a)); v.lampe = v.p.clone().setY(2.3); v.pt = new THREE.Vector3(); v.but = v.p.clone(); v.vuEn = v.p.clone(); v.perdu = 0; v.aveugle = 0; v.pas = 0; v.vus = []; v.o.joue('Idle_Loop'); v.nom = 'Idle_Loop'; return v;
  }
  cou() { const b = this.o.os.neck_01; this.o.updateMatrixWorld(true); _v.setFromMatrixPosition(b.matrixWorld).applyMatrix4(_m.copy(this.o.modele.matrixWorld).invert()); return _v.y - 0.02; }
  get dangereux() { return this.etat === 'chasse'; }
  // caché : quelque chose juste au-dessus de la tête (lit, trou de souris, haut d'une armoire)
  cache(j) { return this.game.world.ray(j.head, HAUT, 0.78, _h) !== Infinity; }
  regarde(J, dt) {
    const W = this.game.world, ch = this.etat === 'chasse'; let b = null, bd = 1e9; this.aveugle -= dt; this.vus.length = 0; if (this.aveugle > 0) { this.jauge = 0; return; }
    for (const j of J) { _v.copy(j.head).sub(this.lampe); const d = _v.length(), c = this.cache(j); if (d > (c ? 2.6 : ch ? 17 : 12.5)) continue; const h = Math.hypot(_v.x, _v.z) || 1, k = (_v.x * this.dir.x + _v.z * this.dir.z) / h; if (k < (ch ? 0.3 : 0.83) && !(h < 1.7 && !c)) continue; _v.divideScalar(d); if (W.ray(this.lampe, _v, Math.max(0.05, d - 0.35), _h) !== Infinity) continue; this.vus.push(j); if (d < bd) { bd = d; b = j; } }
    if (b) { this.jauge += dt * (ch ? 9 : bd < 4.2 ? 4.5 : 2.5 - bd * 0.125) * (b.v && b.v.length() < 0.35 ? 0.6 : 1); this.vuEn.copy(b.head); this.cible = b; this.perdu = 0; } else { this.jauge = Math.max(0, this.jauge - dt * 0.5); this.perdu += dt; }
    if (ch) return; if (this.jauge >= 1 && b) this.poursuit(); else if (this.jauge > 0.3 && b && (this.etat === 'ronde' || this.etat === 'pause')) { this.etat = 'alerte'; this.t = 0.9; this.but.copy(this.vuEn); this.game.audio.play('murmure', { pos: this.lampe, ref: 5, vol: 0.9 }); }
  }
  poursuit() { this.etat = 'chasse'; this.jauge = 1; this.perdu = 0; this.coince = 0; this.tc = 0; this.game.audio.play('veilleur', { pos: this.lampe, ref: 9, vol: 1 }); this.level.repere?.(); }
  // un bruit : il tourne la tête, puis vient voir
  entend(p, fort) { if (this.etat === 'chasse' || this.etat === 'sonne' || this.etat === 'attend') return; if (this.etat === 'cherche' && this.but.distanceTo(p) < 1.5) return; this.but.copy(p); if (this.etat !== 'alerte') { this.t = 0.8; this.game.audio.play('murmure', { pos: this.lampe, ref: 5, vol: Math.min(1, 0.5 + fort * 0.06) }); } this.etat = 'alerte'; }
  sonne() { if (this.etat === 'sonne' || this.etat === 'attend') return false; this.etat = 'sonne'; this.t = 3.8; this.v = 0; this.jauge = 0; this.game.audio.play('etourdi', { pos: this.lampe, ref: 4 }); this.game.audio.play('gresille', { pos: this.lampe, ref: 4 }); return true; }
  va(dt, c, vit) { const G = this.level.grille, p = this.p; this.tc = (this.tc || 0) - dt; if (this.tc < 0) { this.tc = vit > 3 ? 0.2 : 0.5; this.ok = G.champ({ x: c.x, y: Math.min(c.y, 1.2) + 0.1, z: c.z }, PAS); } const b = this.ok ? G.suivre(p, this.pt, R) : null; if (!b) return false; const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz) || 1, cap = Math.atan2(dx, dz); this.a = tourne(this.a, cap, dt * (vit > 3 ? 6 : 3.2)); const k = Math.max(0.08, Math.cos(cap - this.a)), m = Math.min(d, vit * k * dt); p.x += dx / d * m; p.z += dz / d * m; G.pousse(p, R, 0.45); this.v = vit * k; return d > 0.25 || this.v < 0.1 || G.dist[G.noeud(p.x, 0.4, p.z)] > 0; }
  ronde(J) { // il préfère les endroits proches d'un joueur, sans aller droit dessus
    const M = this.level.rondes, j = J[Math.random() * J.length | 0]; const L = M.map((m) => ({ m, d: Math.hypot(m.x - this.p.x, m.z - this.p.z), e: j ? Math.hypot(m.x - j.head.x, m.z - j.head.z) : 0 })).filter((q) => q.d > 4); L.sort((a, b) => a.e - b.e); const k = Math.random() < 0.5 ? Math.random() * 5 | 0 : Math.random() * L.length | 0; this.but.copy(L[k].m); this.etat = 'ronde'; this.tc = 0; this.long = 0;
  }
  simule(dt, J) {
    if (this.saisi) return; const n = this.level.n, p = this.p; this.t -= dt; this.v = 0; if (this.etat === 'attend') { if (this.t < 0) this.ronde(J); return; } if (this.etat === 'sonne') { if (this.t < 0) { this.etat = 'cherche'; this.t = 0; this.but.copy(this.vuEn); this.arrive = 0; } return; }
    this.tv = (this.tv || 0) - dt; if (this.tv < 0) { this.regarde(J, 0.09); this.tv += 0.09; }
    if (this.etat === 'ronde') { this.long += dt; if (!this.va(dt, this.but, 1.6 + 0.16 * n) || this.long > 40) { this.etat = 'pause'; this.t = 2 + Math.random() * 1.6; } }
    else if (this.etat === 'pause') { if (this.t < 0) this.ronde(J); }
    else if (this.etat === 'alerte') { this.a = tourne(this.a, Math.atan2(this.but.x - p.x, this.but.z - p.z), dt * 3.4); if (this.t < 0) { this.etat = 'cherche'; this.arrive = 0; this.tc = 0; } }
    else if (this.etat === 'cherche') { if (!this.arrive) { if (!this.va(dt, this.but, 2.5 + 0.15 * n)) { this.arrive = 1; this.t = 3.6; } } else if (this.t < 0) this.ronde(J); }
    else if (this.etat === 'chasse') {
      const c = this.perdu < 0.8 && this.cible ? this.cible.head : this.vuEn; if (this.perdu < 0.8 && this.cible) this.vuEn.copy(c); const fin = this.level.final, va = this.va(dt, c, fin ? 4.2 : 3.55 + 0.2 * n), d = Math.hypot(c.x - p.x, c.z - p.z); if (!va || this.v < 0.3) { this.coince += dt; this.a = tourne(this.a, Math.atan2(c.x - p.x, c.z - p.z), dt * 5); } else this.coince = Math.max(0, this.coince - dt);
      if (this.perdu > 0.8 && (!va || d < 1)) { this.etat = 'cherche'; this.arrive = 1; this.t = 3.2; this.jauge = 0; } else if (this.perdu > 9) { this.etat = 'cherche'; this.but.copy(this.vuEn); this.arrive = 0; } else if (this.coince > 4.5) { this.aveugle = 6; this.jauge = 0; this.coince = 0; this.ronde(J); } // la cible est hors d'atteinte : il se lasse
    }
  }
  anim(nom, vit = 1, o = {}) { if (this.nom !== nom) { this.nom = nom; this.o.joue(nom, { fondu: 0.28, ...o }); } this.o.vitesse(vit); }
  update(dt) {
    const o = this.o, g = this.game, e = this.etat, p = this.p, W = g.world, U = this.u, S = this.saisi; if (S) { S.avance(dt); for (const n in S.os) o.os[n].quaternion.copy(S.os[n]); } o.rotation.y = this.a;
    if (S) this.anim('Zombie_Idle_Loop', 1.5); else if (e === 'sonne') this.anim('Hit_Head', 1, { boucle: false }); else if (this.v > 2.9) this.anim('Zombie_Run_Fwd_Loop', this.v / 3.6); else if (this.v > 0.15) this.anim('Walk_Formal_Loop', this.v / 1.75); else this.anim(e === 'pause' || (e === 'cherche' && this.arrive) ? 'Idle_LookAround_Loop' : 'Idle_Loop', 1); o.update(dt); if (S) this.penche(S);
    this.pas += this.v * dt; if (this.pas > (this.v > 3 ? 1.5 : 1.08)) { this.pas = 0; g.audio.play('pas_lourd', { pos: p, ref: this.v > 3 ? 5 : 3, vol: this.v > 3 ? 1 : 0.75 }); if (Math.random() < 0.12) g.audio.play('grince', { pos: p, ref: 3, vol: 0.5 }); }
    // la lampe : allumée, orange quand il doute, rouge quand il court
    const ch = e === 'chasse', on = e === 'sonne' ? (Math.sin(g.time * 47) > 0.8 ? 0.5 : 0) : e === 'attend' ? 0.0 : 1; this.on += (on - this.on) * Math.min(1, dt * (e === 'sonne' ? 20 : 3)); this.rouge += ((ch ? 1 : e === 'alerte' || e === 'cherche' ? 0.35 : 0) - this.rouge) * Math.min(1, dt * 6); const r = this.rouge, vac = ch ? 0.85 + 0.15 * Math.sin(g.time * 23) : 1;
    U.uVc.value.setRGB(1.5 + 1.3 * r, 1.08 - 0.96 * r, 0.52 - 0.46 * r); U.uVo.value = Math.min(1, this.on * 1.4) * 0.95; o.updateMatrixWorld(true); this.lampe.set(0, 0.17, 0).applyMatrix4(this.tete.matrixWorld); _d.set(0, 0, 1).transformDirection(this.tete.matrixWorld).setY(0); if (_d.lengthSq() < 0.05) _d.set(Math.sin(this.a), 0, Math.cos(this.a)); _d.normalize(); this.dir.lerp(_d, Math.min(1, dt * 9)).normalize();
    U.uVe.value.set(this.lampe.x, this.lampe.y, this.lampe.z, this.on * vac); U.uVd.value.set(this.dir.x, -0.3, this.dir.z).normalize(); this.amp.mesh.material.uniforms.uEmi.value.copy(U.uVc.value).multiplyScalar(0.2 + 1.3 * this.on * vac);
    const T = U.uVs.value, k0 = this.pair = this.pair ? 0 : 1; _w.copy(this.lampe).setY(this.lampe.y - 0.35); for (let i = k0; i < NR; i += 2) { const a = ((i + 0.5) / NR * 2 - 1) * OUV, c = Math.cos(a), s = Math.sin(a); _v.set(this.dir.x * c - this.dir.z * s, 0, this.dir.z * c + this.dir.x * s); const d = W.ray(_w, _v, LOIN, _h); T.image.data[i] = Math.min(255, Math.min(LOIN, d) / LOIN * 255); } T.needsUpdate = true;
    this.rayon.position.copy(this.lampe); this.rayon.lookAt(_v.copy(this.lampe).add(U.uVd.value)); this.rayon.visible = this.on > 0.03; g.fx.poseOmbre(this.ombre, _v.copy(p).setY(p.y + 0.6), 0.6);
    if (e === 'sonne' && Math.random() < dt * 7) g.fx.spawn(_v.copy(this.lampe), _w.set((Math.random() - 0.5) * 1.6, 0.6, (Math.random() - 0.5) * 1.6), { sorte: 1, vie: 0.8, taille: 0.08, couleur: 0xffe27a });
  }
  mord(P) { if (this.etat !== 'chasse' || this.aveugle > 0) return false; const p = this.p, dx = P.head.x - p.x, dz = P.head.z - p.z, d = Math.hypot(dx, dz), dy = P.head.y - p.y; if (d > 1.12 || dy < -0.3 || dy > 2.75) return false; _w.set(p.x, p.y + 1.35, p.z); _v.copy(P.head).sub(_w); const l = _v.length(); return this.game.world.ray(_w, _v.divideScalar(l || 1), Math.max(0.02, l - 0.25), _h) === Infinity; }
  sursaut(P, dir) { this.saisi = new Saisie(this, P, dir, 1.8); this.saisi.os = {}; this.visage = this.lampe; this.game.audio.play('veilleur', { pos: this.lampe, ref: 8 }); }
  // il se plie en deux pour mettre sa lampe juste devant les yeux du joueur
  penche(S) {
    const o = this.o, H = S.P.head, k = S.k, b = Math.min(1, Math.max(0, (1.95 - H.y + this.p.y) / 1.1)) * k; _w.set(Math.cos(this.a), 0, -Math.sin(this.a)); o.modele.position.y = 0;
    const plie = (n, r) => { const q = o.os[n]; (S.os[n] ??= new THREE.Quaternion()).copy(q.quaternion); q.parent.updateWorldMatrix(true, false); q.parent.getWorldQuaternion(_q); q.quaternion.premultiply(_q2.copy(_q).invert().multiply(r).multiply(_q)); };
    for (const n of ['spine_01', 'spine_02', 'spine_03']) plie(n, _q3.setFromAxisAngle(_w, 0.48 * b));
    o.updateMatrixWorld(true); _v.set(0, 1, 0).transformDirection(this.tete.matrixWorld); _d.copy(S.dir).multiplyScalar(-1).setY(0.12).normalize(); plie('neck_01', _q3.identity().slerp(_q4.setFromUnitVectors(_v, _d), k)); // l'abat-jour s'ouvre vers le joueur : l'ampoule fait un œil
    o.updateMatrixWorld(true); _v.set(0, 0.17, 0).applyMatrix4(this.tete.matrixWorld); _d.copy(H).addScaledVector(S.dir, 0.9).sub(_v); this.p.x += _d.x * k; this.p.z += _d.z * k; o.modele.position.y = Math.max(-1, Math.min(0.7, _d.y + 0.06)) * k;
  }
  // à plusieurs : position envoyée par le joueur qui dirige la partie
  etatNet() { const r = (x) => Math.round(x * 50) / 50; return [r(this.p.x), r(this.p.z), r(this.a), r(this.v), ETATS.indexOf(this.etat), this.arrive ? 1 : 0]; }
  suitNet(e) { this.res = e; const n = ETATS[e[4]]; if (n && n !== this.etat) { if (n === 'chasse') this.poursuit(); else if (n === 'sonne') this.sonne(); this.etat = n; } this.arrive = e[5]; }
  avanceNet(dt) { const e = this.res, p = this.p; if (!e || this.saisi) return; const k = Math.min(1, dt * 9); if (Math.hypot(e[0] - p.x, e[1] - p.z) > 5) p.set(e[0], 0, e[1]); p.x += (e[0] - p.x) * k; p.z += (e[1] - p.z) * k; this.a += Math.atan2(Math.sin(e[2] - this.a), Math.cos(e[2] - this.a)) * k; this.v = e[3]; }
  dispose() { this.ombre.removeFromParent(); this.o.dispose(); this.u.uVs.value.dispose(); this.rayon.material.dispose(); }
}
const _m = new THREE.Matrix4();
