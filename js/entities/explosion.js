// Une explosion : boule de feu, étincelles, souffle de poussière, fumée, et le sol tout noir. Pour la bombe du Bac à sable et la bûche du Bûcheron.
import * as THREE from 'three';
import { G as F, GLSL } from '../core/materials.js';
import { newHit } from '../core/world.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _h = newHit(), BAS = V(0, -1, 0), PI = Math.PI, al = Math.random, h2 = () => al() * 2 - 1;
// la boule de feu : une sphère qui gonfle et se déchire en fumée
const flamme = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: F.uTime, uFogA: F.uFogA, uFogB: F.uFogB, uFogD: F.uFogD, uFogMax: F.uFogMax, uGrade: F.uGrade, uPlonge: F.uPlonge, uK: { value: 0 }, uG: { value: 0 } },
  vertexShader: `uniform float uK, uG; varying vec3 vP, vN, vW; vec3 D(vec3 n){ vec3 q = n*2.6 + uG; return n*(1. + .42*sin(q.x*2.1 + q.y*1.3)*sin(q.y*1.9 - q.z*1.7)*sin(q.z*2.3 + q.x)); }
    void main(){ vec3 n = normalize(position), t = normalize(cross(n, abs(n.y) < .9 ? vec3(0.,1.,0.) : vec3(1.,0.,0.))), u = cross(n, t), p = D(n); vec4 w = modelMatrix*vec4(p + vec3(0., uK*uK*.5, 0.), 1.); vP = n; vN = normalize(mat3(modelMatrix)*cross(D(normalize(n + t*.05)) - p, D(normalize(n + u*.05)) - p)); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform float uK, uG; varying vec3 vP, vN, vW; ${GLSL.common}
    void main(){ vec2 a = vec2(vP.x + vP.z*.72, vP.y - vP.z*.46)*2.3 + uG; float n = bruit(a*1.7 + uK*1.3)*.55 + bruit(a*4.3 - uK*2.1)*.3 + bruit(a*9.)*.15, f = abs(dot(vN, normalize(cameraPosition - vW))), c = n*.75 + f*.45 - uK*1.25;
      vec3 k = mix(vec3(.05,.04,.04), vec3(.95,.16,.02), smoothstep(-.3,.02,c)); k = mix(k, vec3(1.9,.8,.1), smoothstep(-.02,.32,c)); k = mix(k, vec3(2.6,2.3,1.6), smoothstep(.3,.7,c)); float o = smoothstep(.02,.34, n*.7 + f*.5 - max(0., uK - .25)*1.35)*smoothstep(0.,.45,f); if(o < .01) discard;
      gl_FragColor = linearToOutputTexel(vec4(etalonne(brume(k, vW)), o)); }` });

export class Explosions {
  constructor(level) {
    this.level = level; this.game = level.game; this.traces = []; this.it = 0; this.game.audio.explosion(); const g = this.geo = new THREE.IcosahedronGeometry(1, 13); this.F = [0, 1, 2].map(() => { const m = new THREE.Mesh(g, flamme()); m.visible = false; m.renderOrder = 18; m.t = 9; level.root.add(m); return m; });
  }
  feu(p) {
    const g = this.game, X = g.fx, W = g.world, f = this.F.reduce((a, b) => (b.t > a.t ? b : a)); f.t = 0; f.visible = true; f.fume = 0.3; f.position.copy(p).y += 0.35; f.material.uniforms.uG.value = al() * 40; f.rotation.y = al() * 6; g.audio.explosion();
    for (let i = 0; i < 30; i++) X.spawn(p, _a.set(h2() * 9, 1.5 + al() * 8, h2() * 9), { sorte: 4, vie: 0.5 + al() * 0.8, taille: 0.05, couleur: al() < 0.5 ? 0xffe27a : 0xff9a2a, gravite: 11 }); for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI; X.spawn(_b.set(Math.cos(a) * 0.5, 0.05, Math.sin(a) * 0.5).add(p), _a.set(Math.cos(a) * 7, 0.7, Math.sin(a) * 7), { sorte: 0, vie: 0.9 + al() * 0.5, taille: 0.3, couleur: 0xe0c79a, frein: 3.6 }); }
    if (W.ray(_a.copy(p).setY(p.y + 0.2), BAS, 1.6, _h) < 1.6) for (const r of [1.5, 0.95, 0.6]) { let o = this.traces[this.it]; if (!o) { o = this.traces[this.it] = X.ombre(1); o.renderOrder = 0; } this.it = (this.it + 1) % 18; o.visible = true; o.position.copy(_h.point).addScaledVector(_h.normal, 0.008 + r * 0.002); o.quaternion.setFromUnitVectors(_b.set(0, 1, 0), _h.normal); o.scale.setScalar(r * (0.9 + al() * 0.2)); }
  }
  nettoie() { for (const o of this.traces) o.visible = false; }
  update(dt) {
    for (const f of this.F) if (f.visible) { f.t += dt; const k = f.t / 1.05; f.visible = k < 1; if (f.t > f.fume) { f.fume += 0.05; for (let i = 0; i < 2; i++) this.game.fx.spawn(_b.set(h2(), 0.3 + al() * 1.2, h2()).add(f.position), _a.set(h2() * 0.4, 0.9 + al() * 1.1, h2() * 0.4), { sorte: 0, vie: 1.6 + al() * 1.4, taille: 0.5 + al() * 0.45, couleur: al() < 0.5 ? 0x4a4441 : 0x6d6560, frein: 0.7, gravite: -0.2 }); } f.material.uniforms.uK.value = k; f.scale.setScalar(0.35 + 1.75 * (1 - Math.exp(-7 * k))); }
  }
  dispose() { for (const o of this.traces) o.removeFromParent(); for (const f of this.F) { f.removeFromParent(); f.material.dispose(); } this.geo.dispose(); }
}
