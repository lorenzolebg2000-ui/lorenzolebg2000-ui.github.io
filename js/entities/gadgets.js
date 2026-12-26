// Les machines que chacun fait apparaître : un robot-scie qui chasse les bots tout seul, et une bombe à lancer.
// Celui qui l'a fait apparaître conduit le robot ; pour une bombe, chaque ordinateur refait la même chute et s'occupe des bots qu'il anime.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dyn, G as F, GLSL } from '../core/materials.js';
import { newHit, SURFACES } from '../core/world.js';
import { arc, duree } from './graphe.js';
import { piece, pave, barre } from './machines.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _c = V(), _d = V(), _h = newHit(), BAS = V(0, -1, 0), PI = Math.PI, al = Math.random, h2 = () => al() * 2 - 1, r2 = (x) => Math.round(x * 100) / 100, cap = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z)), ecart = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const boule = (r, x, y, z, c, n = 12) => piece(new THREE.SphereGeometry(r, n, Math.max(6, n * 0.7 | 0)).translate(x, y, z), c, 0.05), tour = (pts, c, n = 26) => piece(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n), c, 0.06);
const G = {}, garde = (nom, f) => (G[nom] ??= (() => { const g = mergeGeometries(f()); g.garde = true; return g; })());
const NOIR = 0x1c1f24, JAUNE = 0xf4b41e, BLANC = 0xf6f2e8, DUREE = 90;
const corps = () => garde('corps', () => { const P = [tour([[0, 0.05], [0.27, 0.05], [0.31, 0.09], [0.31, 0.17], [0.28, 0.21], [0.2, 0.25], [0, 0.27]], 0x17a398), barre(0.317, 0.05, 0, 0.13, 0, JAUNE, 26), barre(0.012, 0.2, 0, 0.35, 0.16, NOIR), boule(0.036, 0, 0.47, 0.16, 0xf2392c)]; for (const s of [-1, 1]) P.push(piece(new THREE.CylinderGeometry(0.085, 0.085, 0.07, 14).rotateZ(PI / 2).translate(s * 0.29, 0.085, 0.05), NOIR), boule(0.078, s * 0.105, 0.3, -0.14, BLANC), boule(0.038, s * 0.1, 0.305, -0.2, NOIR, 9), piece(new THREE.BoxGeometry(0.13, 0.03, 0.05).rotateZ(s * 0.5).translate(s * 0.105, 0.385, -0.17), NOIR), pave(0.03, 0.05, 0.24, s * 0.05, 0.19, -0.34, 0x474d55)); return P; });
const lame = () => garde('lame', () => { const s = new THREE.Shape(), n = 16, R = 0.23; for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, b = (k + 0.8) / n * 2 * PI, p = (r, q) => [Math.cos(q) * r, Math.sin(q) * r]; if (!k) s.moveTo(...p(R - 0.045, a)); else s.lineTo(...p(R - 0.045, a)); s.lineTo(...p(R, b)); } s.closePath(); return [piece(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }).translate(0, 0, -0.01).rotateY(PI / 2), 0xd3dae1, 0.08), barre(0.07, 0.05, 0, 0, 0, 0xc23a2c, 14).rotateZ(PI / 2)]; });
const obus = () => garde('obus', () => [boule(0.135, 0, 0, 0, 0x1a1c22, 20), barre(0.045, 0.05, 0, 0.142, 0, 0x5b626c, 12), piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.15, 0), V(0.01, 0.2, 0.005), V(0.05, 0.235, 0.01)]), 8, 0.011, 6), 0xe8dcc4)]);

class Robot {
  constructor(G_, par, p) {
    this.G = G_; this.level = G_.level; this.game = G_.game; this.par = par; this.p = V().copy(p); this.vers = V().copy(p); this.yaw = this.level.at('sortie_bot').yaw + PI; this.byaw = this.yaw; this.t = 0; this.fete = 0; this.eveil = 1.3; /* il démarre : le temps de s'enfuir */ this.ts = 0; this.tc = 0; this.vu = this.game.time; this.mat = dyn({ vertexColors: true, gloss: 0.7, rim: 0.15 }); const o = this.o = new THREE.Group(); o.add(new THREE.Mesh(corps(), this.mat)); this.lame = new THREE.Mesh(lame(), this.mat); this.lame.position.set(0, 0.23, -0.42); o.add(this.lame); this.level.root.add(o); this.head = V(); this.game.sonde(this); this.n = this.level.graphe.proche(p); this.omb = this.game.fx.ombre(0.36);
  }
  probe(c) { this.mat.uniforms.uProbe.value.set(c.r, c.g, c.b).multiplyScalar(0.85); }
  tourne(but, dt, v = 7) { this.yaw += ecart(this.yaw, but) * Math.min(1, dt * v); }
  sol(p) { const d = this.game.world.ray(_a.copy(p).setY(p.y + 0.45), BAS, 1.6, _h); if (d < 1.6) p.y = _h.point.y; }
  // avance tout droit vers un point ; faux si quelque chose bloque
  avance(q, v, dt) { const W = this.game.world; _d.copy(q).sub(this.p).setY(0); const l = _d.length(); if (l < 0.02) return true; _d.multiplyScalar(Math.min(1, v * dt / l)); _b.copy(this.p).setY(this.p.y + 0.36); if (W.sweep(_b, _d, 0.2, _h)) return false; this.p.add(_d); this.sol(this.p); return true; }
  // il poursuit le bot le plus proche ; il roule, et saute pour passer un obstacle ou grimper
  chasse(dt) {
    const L = this.level, g = L.graphe; if ((this.eveil -= dt) > 0) { this.yaw += Math.sin(this.t * 24) * dt * 2; return; } if (this.fete > 0) { this.fete -= dt; this.yaw += 11 * dt; return; }
    if (this.s) { const s = this.s; s.u = Math.min(1, s.u + dt / s.T); arc(s.a, s.b, s.T, s.u, this.p); this.tourne(cap(s.a, s.b), dt, 9); if (s.u >= 1) { this.n = s.k; this.s = null; this.tc = 0; this.game.audio.play('metal', { pos: this.p, vol: 0.25, rate: 1.5 }); } return; }
    if ((this.tc -= dt) < 0 || this.b && (this.b.mort || this.b.etat !== 'vie')) { this.tc = 0.45; const D = g.temps([[this.n, 0]], false, 0, 60); let bd = 1e8; this.b = null; this.k = -1; for (const b of L.cobayes.L) { if (b.mort || b.etat !== 'vie' || !b.av.root.visible) continue; const n = g.proche(b.p), d = D[n] + b.p.distanceTo(this.p) * 0.05; if (d < bd) { bd = d; this.b = b; this.nb = n; } } if (this.b) this.k = g.etape(this.nb); }
    const b = this.b; if (!b) { this.yaw += Math.sin(this.t * 1.3) * dt; return; }
    const d = Math.hypot(b.p.x - this.p.x, b.p.z - this.p.z), dy = Math.abs(b.p.y - this.p.y); if (d < 3 && dy < 0.7 && this.game.world.lineClear(_a.copy(this.p).setY(this.p.y + 0.4), _c.copy(b.p).setY(b.p.y + 0.4))) { this.tourne(cap(this.p, b.p), dt, 12); if (this.avance(b.p, 3.7, dt)) { this.n = g.proche(this.p); return; } }
    if (this.k < 0) this.k = this.nb; const q = g.P[this.k], m = Math.hypot(q.x - this.p.x, q.z - this.p.z); if (m < 0.14 && Math.abs(q.y - this.p.y) < 0.3) { this.n = this.k; this.tc = 0; return; } this.tourne(cap(this.p, q), dt); if (Math.abs(q.y - this.p.y) > 0.38 || !this.avance(q, 2.5, dt)) this.s = { a: this.p.clone(), b: q, T: duree(this.p, q) * 1.1, u: 0, k: this.k };
  }
  update(dt) {
    const L = this.level, g = this.game; this.t += dt; if (this.par < 0) this.chasse(dt); else { const k = 1 - Math.exp(-13 * dt); if (this.p.distanceToSquared(this.vers) > 9) this.p.copy(this.vers); this.p.lerp(this.vers, k); this.yaw += ecart(this.yaw, this.byaw) * k; }
    const o = this.o, z = Math.min(1, this.t / 0.35), v = z < 1 ? z * (1 + 0.5 * Math.sin(z * PI)) : 1; o.position.copy(this.p); o.position.y += Math.abs(Math.sin(this.t * 21)) * 0.012; o.rotation.set(0, this.yaw, Math.sin(this.t * 9) * 0.03); o.scale.setScalar(Math.max(0.01, v)); this.lame.rotation.x -= 27 * dt; this.head.copy(this.p); this.head.y += 0.3; g.fx.poseOmbre(this.omb, this.head, 0.3);
    if ((this.ts -= dt) < 0) { this.ts = 0.17; const pres = this.b && this.b.p.distanceTo(this.p) < 3; g.audio.play('grince', { pos: this.p, vol: pres ? 0.22 : 0.1, rate: (pres ? 2 : 1.6) + al() * 0.2, ref: 1.6 }); }
    _c.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); _b.copy(this.p).addScaledVector(_c, 0.36); if (this.t > 1.2) for (const b of [...L.cobayes.L]) if (b.sim && !b.mort && (b.etat === 'vie' || b.etat === 'vol' || b.etat === 'leve') && Math.hypot(b.centre.x - _b.x, b.centre.z - _b.z) < 0.4 && b.centre.y - this.p.y > -0.1 && b.centre.y - this.p.y < 0.62) { this.fete = 1.5; L.tue(b, 'robot', { v: [_c.x, 0, _c.z] }); g.audio.play('ding', { pos: this.p, vol: 0.5, delay: 0.5 }); break; }
  }
  dispose(fumee = true) { const g = this.game; if (fumee) { g.fx.gerbe(this.head, 14, { sorte: 0, vit: 1, haut: 1.2, taille: 0.16, couleur: 0xb8b4bc }); g.audio.play('plop', { pos: this.p, rate: 0.7 }); } g.oteSonde(this); this.omb.removeFromParent(); this.o.removeFromParent(); this.mat.dispose(); }
}

class Bombe {
  constructor(G_, moi) {
    this.G = G_; this.level = G_.level; this.game = G_.game; this.moi = moi; this.centre = V(); this.v = V(); this.etat = 'pose'; this.t = 2.4; this.age = 0; this.tt = 0; this.mort = false; const o = this.o = new THREE.Mesh(obus(), this.mat = dyn({ vertexColors: true, gloss: 1.3, rim: 0.35 })); this.level.root.add(o); this.head = this.centre; this.game.sonde(this); this.prise = { position: V(), quaternion: new THREE.Quaternion(), pris: () => { this.etat = 'tenu'; }, lache: (v) => this.lache(v) };
  }
  probe(c) { this.mat.uniforms.uProbe.value.set(c.r, c.g, c.b); }
  part(p, v) { this.centre.copy(p); this.v.copy(v).clampLength(0, 14); this.etat = 'vol'; this.age = 0; }
  // la mèche s'allume quand on la lance
  lache(v) { if (this.mort) return; this.part(this.prise.position, v); this.level.dis({ k: 'b', p: this.centre.toArray().map(r2), v: this.v.toArray().map(r2) }); this.game.audio.play('gresille', { pos: this.centre, vol: 0.7, rate: 1.4 }); }
  update(dt) {
    const g = this.game, W = g.world, c = this.centre, v = this.v; this.age += dt;
    if (this.etat === 'tenu') { c.copy(this.prise.position); this.o.quaternion.copy(this.prise.quaternion); } else if (this.etat === 'pose') { this.o.rotation.y += dt * 1.6; if (this.age > 25) return this.G.oteB(this); }
    else {
      this.t -= dt; const n = Math.min(4, Math.ceil(dt / 0.017)), h = dt / n; for (let i = 0; i < n; i++) { v.y -= 9.8 * h; _d.copy(v).multiplyScalar(h); for (let k = 0; k < 3 && _d.lengthSq() > 1e-9; k++) { if (!W.sweep(c, _d, 0.13, _h)) { c.copy(_h.end); break; } const vn = v.dot(_h.normal); _b.copy(c).add(_d).sub(_h.end); c.copy(_h.end); if (vn < -1.2) g.audio.play(SURFACES[_h.surf].son, { pos: c, vol: Math.min(0.9, -vn * 0.14), rate: 0.8 }); if (vn < 0) { v.addScaledVector(_h.normal, -vn * 1.35); v.multiplyScalar(0.7); } _b.addScaledVector(_h.normal, -_b.dot(_h.normal)); _d.copy(_b); } }
      this.o.rotation.x += v.z * dt * 4; this.o.rotation.z -= v.x * dt * 4; if ((this.tt -= dt) < 0) { this.tt = Math.max(0.06, this.t * 0.16); g.audio.play('tic', { pos: c, vol: 0.8, rate: 1.7 - this.t * 0.2 }); } if (al() < dt * 70) g.fx.spawn(_a.set(0.05, 0.24, 0.01).applyQuaternion(this.o.quaternion).add(c), _b.set(h2(), 0.8 + al() * 1.4, h2()), { sorte: 1, vie: 0.3, taille: 0.045, couleur: al() < 0.5 ? 0xffe27a : 0xff8a2a, gravite: 4 }); const m = Math.max(0, 0.5 - this.t); this.o.scale.setScalar(1 + m * 0.7 * (0.5 + 0.5 * Math.sin(this.t * 60))); if (this.t <= 0 || c.y < -5) return this.boum();
    }
    this.o.position.copy(c); if (this.etat === 'pose') this.o.position.y += Math.sin(this.age * 3) * 0.03;
  }
  boum() {
    const g = this.game, L = this.level, P = g.player, p = V().copy(this.centre); this.G.oteB(this); this.G.feu(p); g.audio.play('boum', { pos: p, vol: 1, ref: 9, max: 90 }); const f = p.distanceTo(P.head); if (f < 9) for (const i of [0, 1]) g.haptique(i, 1 - f / 10, 260); L.morceaux.pousse(p, _a.set(h2(), 3.5, h2()), 1.6);
    const vue = (q, d) => d < 0.9 || g.world.lineClear(_a.copy(p).setY(p.y + 0.12), q); for (const b of [...L.cobayes.L]) { if (!b.sim || b.mort || b.etat === 'fin' || b.etat === 'canon') continue; const q = _c.copy(b.centre), d = q.distanceTo(p); if (d > 4.4 || !vue(q, d)) continue; _d.copy(q).sub(p).setY(0).normalize(); if (d < 2) L.tue(b, 'bombe', { v: [_d.x, 0.7, _d.z] }); else if (b.etat !== 'tenu') { b.lanceur = false; b.tombe(_d.multiplyScalar(6.5 - d).setY(3.4)); } }
    if (L.vivant()) { const q = _c.copy(P.head).setY(P.head.y - P.corps.yeux * 0.5), d = q.distanceTo(p); if (d < 4 && vue(q, d)) { if (d < 1.7 * P.ech) L.jeMeurs('bombe'); else { _d.copy(q).sub(p).setY(0).normalize().multiplyScalar(5.5 - d); _d.y = 2.6; P.v.add(_d); } } } L.lieux.push({ p, t: g.time });
  }
  dispose() { this.mort = true; const g = this.game; for (const k of [0, 1]) if (g.tenus[k] === this.prise) g.tenus[k] = null; g.oteSonde(this); this.o.removeFromParent(); this.mat.dispose(); }
}

// la boule de feu : une sphère qui gonfle et se déchire en fumée
const flamme = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: F.uTime, uFogA: F.uFogA, uFogB: F.uFogB, uFogD: F.uFogD, uFogMax: F.uFogMax, uGrade: F.uGrade, uPlonge: F.uPlonge, uK: { value: 0 }, uG: { value: 0 } },
  vertexShader: `uniform float uK, uG; varying vec3 vP, vN, vW; void main(){ vec3 n = normalize(position), q = n*2.6 + uG; float b = sin(q.x*2.1 + q.y*1.3)*sin(q.y*1.9 - q.z*1.7)*sin(q.z*2.3 + q.x); vec4 w = modelMatrix*vec4(position*(1. + b*.42) + vec3(0., uK*uK*.5, 0.), 1.); vP = n; vN = normalize(mat3(modelMatrix)*n); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform float uK, uG; varying vec3 vP, vN, vW; ${GLSL.common}
    void main(){ vec2 a = vec2(vP.x + vP.z*.72, vP.y - vP.z*.46)*2.3 + uG; float n = bruit(a*1.7 + uK*1.3)*.55 + bruit(a*4.3 - uK*2.1)*.3 + bruit(a*9.)*.15, f = abs(dot(vN, normalize(cameraPosition - vW))), c = n*.75 + f*.45 - uK*1.25;
      vec3 k = mix(vec3(.05,.04,.04), vec3(.95,.16,.02), smoothstep(-.3,.02,c)); k = mix(k, vec3(1.9,.8,.1), smoothstep(-.02,.32,c)); k = mix(k, vec3(2.6,2.3,1.6), smoothstep(.3,.7,c)); float o = smoothstep(.02,.34, n*.7 + f*.5 - max(0., uK - .25)*1.35)*smoothstep(0.,.35,f); if(o < .01) discard;
      gl_FragColor = linearToOutputTexel(vec4(etalonne(brume(k, vW)), o)); }` });

export class Gadgets {
  constructor(level) {
    this.level = level; this.game = level.game; this.R = new Map(); this.B = []; this.traces = []; this.it = 0; this.game.audio.explosion(); const g = this.geo = new THREE.IcosahedronGeometry(1, 5); this.F = [0, 1, 2].map(() => { const m = new THREE.Mesh(g, flamme()); m.visible = false; m.renderOrder = 18; m.t = 9; level.root.add(m); return m; });
  }
  // une explosion : boule de feu, étincelles, poussière, fumée, et le sol tout noir
  feu(p) {
    const g = this.game, X = g.fx, W = g.world, f = this.F.reduce((a, b) => (b.t > a.t ? b : a)); f.t = 0; f.visible = true; f.fume = 0.3; f.position.copy(p).y += 0.35; f.material.uniforms.uG.value = al() * 40; f.rotation.y = al() * 6; g.audio.explosion();
    for (let i = 0; i < 18; i++) X.spawn(p, _a.set(h2() * 7, 2 + al() * 7, h2() * 7), { sorte: 1, vie: 0.6 + al() * 0.6, taille: 0.09, couleur: al() < 0.5 ? 0xffe27a : 0xff9a2a, gravite: 11 }); for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI; X.spawn(_b.set(Math.cos(a) * 0.5, 0.05, Math.sin(a) * 0.5).add(p), _a.set(Math.cos(a) * 7, 0.7, Math.sin(a) * 7), { sorte: 0, vie: 0.9 + al() * 0.5, taille: 0.3, couleur: 0xe0c79a, frein: 3.6 }); }
    if (W.ray(_a.copy(p).setY(p.y + 0.2), BAS, 1.6, _h) < 1.6) for (const r of [1.5, 0.95, 0.6]) { let o = this.traces[this.it]; if (!o) { o = this.traces[this.it] = X.ombre(1); o.renderOrder = 0; } this.it = (this.it + 1) % 18; o.visible = true; o.position.copy(_h.point).addScaledVector(_h.normal, 0.008 + r * 0.002); o.quaternion.setFromUnitVectors(_b.set(0, 1, 0), _h.normal); o.scale.setScalar(r * (0.9 + al() * 0.2)); }
  }
  nettoie() { for (const o of this.traces) o.visible = false; for (const b of [...this.B]) if (b.etat !== 'tenu') this.oteB(b); }
  get robot() { return this.R.get(-1); }
  // une machine de chaque sorte par joueur
  appelleRobot() { const g = this.game, r = this.robot; if (r) return this.oteR(-1); const m = this.level.at('sortie_bot'), p = V(0, 0, 0.9).applyQuaternion(m.q).add(m.p), d = g.world.ray(p, BAS, 4, _h); if (d < 4) p.y = _h.point.y; this.R.set(-1, new Robot(this, -1, p)); this.neuf(p); g.hud.dit('Robot-scie lâché ! Il chasse les bots tout seul.', { dur: 2.4 }); this.change = true; }
  neuf(p) { const g = this.game; g.fx.gerbe(_a.copy(p).setY(p.y + 0.2), 14, { sorte: 1, vit: 1.6, haut: 1.2, taille: 0.08, couleur: [0x3fd0c4, 0xffc44d, 0xfff4dc] }); g.audio.play('levier', { pos: p, vol: 0.8 }); g.audio.play('ding', { pos: p, vol: 0.4, rate: 1.5 }); }
  oteR(id, fumee = true) { const r = this.R.get(id); if (!r) return; this.R.delete(id); r.dispose(fumee); this.change = true; }
  appelleBombe(main) { const g = this.game; if (this.B.some((b) => b.moi && b.etat !== 'vol') || this.B.filter((b) => b.moi).length > 2) { g.hud.dit('Lance d’abord ta bombe !', { dur: 1.4 }); return; } const b = new Bombe(this, true); this.B.push(b); if (g.vr) { const m = this.level.at('console'); b.centre.set(0, -0.12, 0.62).applyQuaternion(m.q).add(m.p); g.hud.dit('Attrape la bombe avec la poignée, puis lance-la !', { dur: 2.6 }); void main; } else { b.centre.copy(g.player.head); b.prise.position.copy(b.centre); g.prend(b.prise, 1); g.hud.dit(g.tactile ? 'Touche l’écran pour lancer la bombe' : 'Clique pour lancer la bombe', { dur: 2 }); } g.audio.play('plop', { pos: b.centre, vol: 0.8 }); }
  oteB(b) { const i = this.B.indexOf(b); if (i >= 0) this.B.splice(i, 1); b.dispose(); }
  // les bombes que l'on peut attraper
  get libres() { return this.B.filter((b) => b.moi && b.etat === 'pose'); }
  // robots qui font peur à un bot : il ne les remarque que de près
  peurs(h) { const R = []; for (const r of this.R.values()) if (r.head.distanceTo(h) < 2.3) R.push(r.head); return R; }
  // à plusieurs : la place de mon robot part avec les gestes de mes bots
  etat() { const r = this.robot; return r ? [r2(r.p.x), r2(r.p.y), r2(r.p.z), r2(r.yaw % (2 * PI))] : null; }
  recoit(e, j) { if (!Array.isArray(e) || e.length !== 4 || !e.every((x) => typeof x === 'number' && Math.abs(x) < 40)) return; let r = this.R.get(j.id); if (!r) { r = new Robot(this, j.id, _a.set(e[0], e[1], e[2])); this.R.set(j.id, r); this.neuf(r.p); } r.vers.set(e[0], e[1], e[2]); r.byaw = e[3]; r.vu = this.game.time; }
  bombe(p, v) { if (this.B.length > 12) return; const b = new Bombe(this, false); this.B.push(b); b.part(p, v); }
  update(dt) { const t = this.game.time; for (const [id, r] of [...this.R]) { if (id === -1 ? r.t > DUREE : t - r.vu > 1.6 || !this.game.net.J.get(id)?.singe) { this.oteR(id); if (id === -1) this.game.hud.dit('Ton robot-scie n’a plus de batterie.', { dur: 2 }); continue; } r.update(dt); } for (const b of [...this.B]) b.update(dt);
    for (const f of this.F) if (f.visible) { f.t += dt; const k = f.t / 1.05; f.visible = k < 1; if (f.t > f.fume) { f.fume += 0.05; for (let i = 0; i < 2; i++) this.game.fx.spawn(_b.set(h2(), 0.3 + al() * 1.2, h2()).add(f.position), _a.set(h2() * 0.4, 0.9 + al() * 1.1, h2() * 0.4), { sorte: 0, vie: 1.6 + al() * 1.4, taille: 0.5 + al() * 0.45, couleur: al() < 0.5 ? 0x4a4441 : 0x6d6560, frein: 0.7, gravite: -0.2 }); } f.material.uniforms.uK.value = k; f.scale.setScalar(0.35 + 1.75 * (1 - Math.exp(-7 * k))); }
  }
  dispose() { for (const id of [...this.R.keys()]) this.oteR(id, false); for (const b of [...this.B]) this.oteB(b); for (const o of this.traces) o.removeFromParent(); for (const f of this.F) f.material.dispose(); this.geo.dispose(); }
}
