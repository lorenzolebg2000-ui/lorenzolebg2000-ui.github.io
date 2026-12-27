// La bombe de « Patate chaude » : une grosse boule noire de dessin animé, sa mèche qui brûle, et une patate souriante collée dessus. Plus elle va exploser, plus elle rougit.
// Et les tomates que lancent ceux qui sont déjà cuits.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dyn, glow } from '../core/materials.js';
import { newHit } from '../core/world.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _c = V(), _d = V(), _h = newHit(), _q = new THREE.Quaternion(), al = Math.random, h2 = () => al() * 2 - 1, borne = (x, a, b) => Math.min(b, Math.max(a, x));
export const RB = 0.15, BOUT = V(0.46, 1.6, 0.1); // rayon de la bombe ; le bout de la mèche, pour une bombe de rayon 1
const peint = (g, c, p) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), q = new Float32Array(n).fill(p), k = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aP', new THREE.BufferAttribute(q, 1)); return g; };
let GEO = null, PATATE = null;
function geo() {
  if (GEO) return GEO; const c = new THREE.CatmullRomCurve3([V(0, 1.05, 0), V(0.01, 1.3, 0), V(0.14, 1.52, 0.03), V(0.32, 1.52, 0.07), BOUT]);
  GEO = mergeGeometries([peint(new THREE.SphereGeometry(1, 34, 24), 0x15151d, 0), peint(new THREE.CylinderGeometry(0.33, 0.4, 0.3, 20, 1).translate(0, 1.04, 0), 0x7f8794, 1), peint(new THREE.TorusGeometry(0.37, 0.075, 8, 22).rotateX(Math.PI / 2).translate(0, 0.93, 0), 0xa8b0bc, 1), peint(new THREE.TubeGeometry(c, 14, 0.062, 7), 0xcfae72, 2)]); GEO.garde = true; return GEO;
}
// l'autocollant : une patate qui sourit
function patate() {
  if (PATATE) return PATATE; const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#fff6df'; c.beginPath(); c.arc(128, 128, 122, 0, 7); c.fill(); c.lineWidth = 9; c.strokeStyle = '#e8434a'; c.beginPath(); c.arc(128, 128, 112, 0, 7); c.stroke();
  c.save(); c.translate(128, 134); c.rotate(-0.16); c.fillStyle = '#d99a4e'; c.beginPath(); c.moveTo(-74, 6); c.bezierCurveTo(-82, -52, -34, -76, 4, -64); c.bezierCurveTo(50, -72, 84, -34, 74, 10); c.bezierCurveTo(70, 58, 26, 66, -8, 60); c.bezierCurveTo(-46, 66, -70, 44, -74, 6); c.fill(); c.lineWidth = 7; c.strokeStyle = '#8f5a22'; c.stroke(); c.fillStyle = 'rgba(143,90,34,.55)'; for (const [x, y] of [[-46, -30], [44, -40], [56, 18], [-52, 26], [8, 46]]) { c.beginPath(); c.ellipse(x, y, 6, 3.6, 0.4, 0, 7); c.fill(); }
  c.fillStyle = '#2a1a10'; for (const x of [-23, 23]) { c.beginPath(); c.ellipse(x, -14, 9, 13, 0, 0, 7); c.fill(); } c.fillStyle = '#fff'; for (const x of [-20, 26]) { c.beginPath(); c.arc(x, -19, 4, 0, 7); c.fill(); } c.lineWidth = 7; c.lineCap = 'round'; c.strokeStyle = '#2a1a10'; c.beginPath(); c.arc(0, 4, 25, 0.35, Math.PI - 0.35); c.stroke(); c.fillStyle = 'rgba(232,90,80,.55)'; for (const x of [-42, 42]) { c.beginPath(); c.ellipse(x, 8, 10, 7, 0, 0, 7); c.fill(); } c.restore();
  PATATE = new THREE.CanvasTexture(cv); PATATE.colorSpace = THREE.SRGBColorSpace; PATATE.anisotropy = 4; PATATE.garde = true; return PATATE;
}
const matiere = () => dyn({ vertexColors: true, rim: 0.3, gloss: 0.9, uniforms: { uChaud: { value: 0 }, uBat: { value: 0 }, tPatate: { value: patate() } }, chunk: { vpars: 'attribute float aP; varying float vP; varying vec3 vL;', vert: 'vP = aP; vL = position;', pars: 'uniform float uChaud, uBat; uniform sampler2D tPatate; varying float vP; varying vec3 vL;',
  main: /* glsl */`if(vP < .5){ vec3 q = normalize(vL); vec2 a = vec2(q.x + q.z*.7, q.y - q.z*.5)*3.1; float r1 = abs(bruit(a*1.6 + 3.) - .5), r2 = abs(bruit(a.yx*2.7 + 11.) - .5), f = min(r1, r2*1.25), large = .012 + .07*uChaud, fente = smoothstep(large, large*.25, f)*smoothstep(.12, .5, uChaud);
    float st = length(q.xy); if(q.z > 0. && st < .60){ vec4 k = texture2D(tPatate, q.xy/1.2 + .5); alb = mix(alb, k.rgb, smoothstep(.595,.58,st)); fente = 0.; }
    alb = mix(alb, vec3(.30,.02,.01), uChaud*.55*step(.60, st + step(q.z, 0.))); emi += vec3(1.,.30,.05)*fente*(1.1 + 1.6*uBat); emi += vec3(.85,.05,.015)*(.10 + .55*uBat)*uChaud*uChaud*(.35 + .65*(1. - max(dot(n, v), 0.))); }
  else if(vP > 1.5){ float s = step(.5, fract(vL.y*9. + vL.x*13.)); alb *= mix(.7, 1.05, s); float b = smoothstep(.24, .0, distance(vL, vec3(${BOUT.x.toFixed(2)}, ${BOUT.y.toFixed(2)}, ${BOUT.z.toFixed(2)}))); alb = mix(alb, vec3(.03), b); emi += vec3(1.,.45,.1)*smoothstep(.6, 1., b)*2.6; }` } });

let HALO = null;
const halo = () => { if (!HALO) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); HALO = new THREE.CanvasTexture(c); HALO.garde = true; } return HALO; };
// l'objet que l'on voit ; le jeu décide où il est (p, q) et s'il est chaud (0 à 1)
export class Bombe extends THREE.Group {
  constructor(level) {
    super(); this.level = level; this.game = level.game; this.chaud = 0; this.bat = 0; this.tic = 0; this.ts = 0; this.te = 0; this.mesh = new THREE.Mesh(geo(), matiere()); this.mesh.scale.setScalar(RB); this.add(this.mesh); this.halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glow({ map: halo(), color: 0xffa040, additive: true })); this.halo.renderOrder = 19; level.root.add(this.halo, this); this.visible = this.halo.visible = false; this.ombre = this.game.fx.ombre(0.2); this.ombre.visible = false; this.probe = (c) => this.mesh.material.uniforms.uProbe.value.set(Math.max(0.35, c.r), Math.max(0.33, c.g), Math.max(0.33, c.b)); level.suit(this); this.game.audio.prepare('meche', 'siffle');
  }
  montre(on) { this.visible = this.halo.visible = on; if (!on) this.ombre.visible = false; }
  bout(o) { return o.copy(BOUT).multiplyScalar(this.mesh.scale.x).applyQuaternion(this.quaternion).add(this.position); }
  // reste : les secondes avant l'explosion ; moi : elle est dans ma main
  vit(dt, reste, moi, sol = false) {
    const g = this.game, u = this.mesh.material.uniforms, k = borne(1 - reste / 15, 0, 1); this.chaud += (k - this.chaud) * Math.min(1, dt * 3); u.uChaud.value = this.chaud; this.bat = Math.max(0, this.bat - dt * 5.5); u.uBat.value = this.bat;
    // tic-tac, de plus en plus vite ; personne ne sait le temps exact, mais on l'entend venir
    if ((this.tic -= dt) <= 0) { this.tic = reste < 2.2 ? 0.1 : reste < 5 ? 0.19 : reste < 9 ? 0.34 : reste < 14 ? 0.55 : 0.85; this.bat = 1; g.audio.play('tic', { pos: moi ? null : this.position, vol: moi ? 0.5 + 0.4 * k : 0.95, rate: 0.95 + k * 0.6, ref: 3.2, vary: 0 }); if (moi) for (const i of [0, 1]) g.haptique(i, 0.15 + 0.55 * k, 25 + 25 * k); }
    if ((this.ts -= dt) < 0) { this.ts = 1; g.audio.play('meche', { pos: moi ? null : this.position, vol: moi ? 0.35 : 0.7, ref: 2.6, vary: 0 }); }
    const s = RB * (1 + (0.05 + 0.13 * k * k) * this.bat); this.mesh.scale.setScalar(s); this.bout(_c); const f = 0.75 + 0.25 * Math.sin(g.time * 31) * Math.sin(g.time * 17.3), t = (0.42 + 0.5 * k) * f; this.halo.position.copy(_c); this.halo.quaternion.copy(g.camera.getWorldQuaternion(_q)); this.halo.scale.setScalar(t); this.halo.material.uniforms.uColor.value.setRGB(1, 0.62 - 0.36 * k, 0.24 - 0.16 * k); this.halo.material.uniforms.uOp.value = moi ? 0.5 : 0.8;
    for (this.te += dt * (26 + 60 * k); this.te > 1; this.te--) g.fx.spawn(_c, _b.set(h2() * 1.1, 0.5 + al() * 1.6, h2() * 1.1), { sorte: 4, vie: 0.16 + al() * 0.22, taille: 0.02 + 0.012 * k, couleur: al() < 0.35 ? 0xfff0a0 : al() < 0.5 ? 0xffc040 : 0xff7a20, gravite: 5 }); if (k > 0.55 && al() < dt * 26 * k) g.fx.spawn(_a.copy(this.position).add(_b.set(h2() * 0.08, 0.1, h2() * 0.08)), _b.set(h2() * 0.15, 0.6, h2() * 0.15), { sorte: 0, vie: 0.8, taille: 0.09, couleur: al() < 0.4 ? 0xff6a30 : 0x5a5250 });
    if (sol) g.fx.poseOmbre(this.ombre, this.position, 0.3); else this.ombre.visible = false;
  }
  dispose() { this.ombre.removeFromParent(); this.halo.removeFromParent(); this.removeFromParent(); this.halo.geometry.dispose(); this.halo.material.dispose(); this.mesh.material.dispose(); this.level.oublie?.(this); }
}

// --- les tomates ---
let TOM = null;
function tomateGeo() {
  if (TOM) return TOM; const s = new THREE.SphereGeometry(0.105, 22, 16), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), h = y / 0.105, k = 1 + 0.045 * Math.cos(a * 6) * (1 - h * h); p.setXYZ(i, x * k, y * 0.84 - 0.022 * Math.max(0, h) ** 8, z * k); } s.computeVertexNormals();
  const L = [peint(s.toNonIndexed(), 0xe02a1c, 0)]; for (let i = 0; i < 5; i++) { const f = new THREE.ConeGeometry(0.017, 0.075, 4).toNonIndexed(); f.scale(1, 1, 0.35).translate(0, 0.034, 0).rotateX(Math.PI / 2 - 0.12).translate(0, 0.078, 0).rotateY(i * Math.PI * 0.4); L.push(peint(f, 0x4fa83a, 1)); } L.push(peint(new THREE.CylinderGeometry(0.008, 0.011, 0.045, 6).toNonIndexed().translate(0, 0.098, 0), 0x3d8a2e, 1)); TOM = mergeGeometries(L); TOM.garde = true; return TOM;
}
export function tomate() { const o = new THREE.Group(), m = o.mesh = new THREE.Mesh(tomateGeo(), dyn({ vertexColors: true, rim: 0.22, gloss: 0.6 })); o.add(m); return o; }

// les éclaboussures sur les murs et par terre
let TACHE = null;
function tache() {
  if (TACHE) return TACHE; const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'); let g = 7; const r = () => (g = (g * 16807) % 2147483647) / 2147483647; c.fillStyle = '#d3281a'; c.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * 6.283, d = 58 + 16 * Math.sin(a * 5 + 1) + 13 * Math.sin(a * 9) + 8 * r(); c.lineTo(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); } c.fill();
  for (let i = 0; i < 17; i++) { const a = r() * 6.283, d = 66 + r() * 46, t = 3 + r() * 9; c.beginPath(); c.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, t * 1.5, t * 0.8, a, 0, 7); c.fill(); } c.fillStyle = '#f0563a'; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(128 + (r() - 0.5) * 70, 128 + (r() - 0.5) * 70, 4 + r() * 11, 0, 7); c.fill(); } c.fillStyle = '#ffe08a'; for (let i = 0; i < 16; i++) { c.beginPath(); c.ellipse(128 + (r() - 0.5) * 92, 128 + (r() - 0.5) * 92, 4.2, 2.6, r() * 3, 0, 7); c.fill(); }
  TACHE = new THREE.CanvasTexture(cv); TACHE.colorSpace = THREE.SRGBColorSpace; TACHE.garde = true; return TACHE;
}
export class Taches {
  constructor(level, n = 14) { this.level = level; this.game = level.game; this.i = 0; this.G = new THREE.PlaneGeometry(1, 1); this.L = Array.from({ length: n }, () => { const m = new THREE.Mesh(this.G, dyn({ map: tache(), transparent: true, gloss: 0.5 })); m.material.polygonOffset = true; m.material.polygonOffsetFactor = -3; m.material.polygonOffsetUnits = -3; m.visible = false; m.renderOrder = 2; m.t = 0; level.root.add(m); return m; }); }
  // p : où elle s'écrase ; on cherche la surface la plus proche
  pose(p) { const W = this.game.world; if (W.closest(p, 0.32, _h) === Infinity) return; const m = this.L[this.i = (this.i + 1) % this.L.length]; _a.copy(_h.normal); m.position.copy(_h.point).addScaledVector(_a, 0.012 + 0.0012 * this.i); m.quaternion.setFromUnitVectors(_b.set(0, 0, 1), _a).multiply(_q.setFromAxisAngle(_c.set(0, 0, 1), al() * 6)); m.scale.setScalar(0.46 + al() * 0.24); m.t = 7; m.visible = true; const c = this.game.world.lightAt(_d.copy(p), new THREE.Color()); m.material.uniforms.uProbe.value.set(Math.max(0.5, c.r), Math.max(0.5, c.g), Math.max(0.5, c.b)); }
  update(dt) { for (const m of this.L) if (m.visible) { m.t -= dt; m.material.uniforms.uOp.value = Math.min(1, m.t / 1.5); if (m.t <= 0) m.visible = false; } }
  nettoie() { for (const m of this.L) m.visible = false; }
  dispose() { for (const m of this.L) { m.removeFromParent(); m.material.dispose(); } this.G.dispose(); }
}

// la flèche au-dessus de celui qui a la bombe : on la voit même à travers les meubles
export class Fleche extends THREE.Mesh {
  constructor(level) {
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 160; const c = cv.getContext('2d'); c.lineJoin = 'round'; c.fillStyle = '#ff3b2e'; c.strokeStyle = '#fff6df'; c.lineWidth = 9; c.beginPath(); c.moveTo(64, 150); c.lineTo(38, 112); c.arc(64, 62, 50, 2.1, 1.04); c.closePath(); c.stroke(); c.fill(); c.fillStyle = '#15151d'; c.beginPath(); c.arc(62, 68, 25, 0, 7); c.fill(); c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = '#ffe08a'; c.beginPath(); c.moveTo(72, 42); c.quadraticCurveTo(78, 28, 92, 32); c.stroke(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(53, 58, 6, 9, 0.6, 0, 7); c.fill();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; super(new THREE.PlaneGeometry(0.4, 0.5), glow({ map: t, depthTest: false, fog: false })); this.t = t; this.level = level; this.game = level.game; this.renderOrder = 60; this.visible = false; level.root.add(this);
  }
  suit(h) { const g = this.game, d = h.distanceTo(g.player.head); this.visible = d > 1.4; this.position.copy(h).y += 0.86 + 0.05 * Math.sin(g.time * 6) + 0.012 * d; this.quaternion.copy(g.camera.getWorldQuaternion(_q)); this.scale.setScalar(borne(d * 0.17, 0.7, 2.6)); }
  dispose() { this.removeFromParent(); this.geometry.dispose(); this.t.dispose(); this.material.dispose(); }
}
