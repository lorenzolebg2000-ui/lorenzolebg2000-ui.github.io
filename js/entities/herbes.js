// Touffes d'herbe et petites fleurs : des milliers de copies en un seul dessin, éclairées comme le sol, qui s'écartent sur notre passage.
import * as THREE from 'three';
import { G, GLSL } from '../core/materials.js';
const _p = new THREE.Vector3(), _c = new THREE.Color();
function touffe(fleur) {
  const P = [], K = []; if (fleur) { const q = (a, b, c, k) => { P.push(...a, ...b, ...c); K.push(k, k, k); }; q([-0.008, 0, 0], [0.008, 0, 0], [0, 0.2, 0], 0); q([0, 0, -0.008], [0, 0, 0.008], [0, 0.2, 0], 0); for (let i = 0; i < 6; i++) { const a = i * 1.047, b = a + 0.62, m = (a + b) / 2; q([0, 0.2, 0], [Math.sin(b) * 0.055, 0.218, Math.cos(b) * 0.055], [Math.sin(a) * 0.055, 0.218, Math.cos(a) * 0.055], 1); void m; } for (let i = 0; i < 4; i++) { const a = i * 1.571, b = a + 1.571; q([0, 0.222, 0], [Math.sin(b) * 0.018, 0.22, Math.cos(b) * 0.018], [Math.sin(a) * 0.018, 0.22, Math.cos(a) * 0.018], 2); } }
  else for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3, h = 0.13 + (i * 37 % 10) * 0.012, r = 0.02 + (i % 3) * 0.018, x = Math.sin(a) * r, z = Math.cos(a) * r, w = 0.014, c = Math.cos(a) * w, s = -Math.sin(a) * w, e = 0.05 + (i % 2) * 0.03; P.push(x - c, 0, z - s, x + c, 0, z + s, x + Math.sin(a) * e, h, z + Math.cos(a) * e); K.push(0, 0, 1); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 1)); return g;
}
export function herbes(level, { n = 2400, tire, bas = 0x4f9a4a, haut = 0xa6dd78, fleurs = null, taille = 1, vent = 1 }) {
  const g = touffe(!!fleurs), A = new Float32Array(n * 4), L = new Float32Array(n * 3), C = new Float32Array(n * 4); let i = 0; for (let e = 0; e < n * 6 && i < n; e++) {
    const p = tire(_p); if (!p) continue; level.game.world.lightAt(_p, _c); A.set([_p.x, _p.y - 0.01, _p.z, taille * (0.7 + Math.random() * 0.8)], i * 4); L.set([_c.r, _c.g, _c.b], i * 3); if (fleurs) _c.set(fleurs[Math.floor(Math.random() * fleurs.length)]); else _c.setRGB(1, 1, 1).multiplyScalar(0.82 + Math.random() * 0.36); C.set([_c.r, _c.g, _c.b, Math.random() * 6.283], i * 4); i++;
  }
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aL', new THREE.InstancedBufferAttribute(L, 3)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 4)); g.instanceCount = i;
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: G.uTime, uFogA: G.uFogA, uFogB: G.uFogB, uFogD: G.uFogD, uFogMax: G.uFogMax, uGrade: G.uGrade, uPlonge: G.uPlonge, uL0: G.uL0, uL1: G.uL1, uL2: G.uL2, uB: { value: new THREE.Color(bas) }, uH: { value: new THREE.Color(haut) }, uJ: { value: level.game.player.head }, uV: { value: vent } },
    vertexShader: `attribute float k; attribute vec4 aP, aC; attribute vec3 aL; uniform float uTime, uV; uniform vec3 uJ, uB, uH, uL0, uL1, uL2; varying vec3 vC, vW;
      void main(){ float c = cos(aC.w), s = sin(aC.w); vec3 p = position*aP.w; p.xz = mat2(c,-s,s,c)*p.xz; float h = position.y; vec3 w = p + aP.xyz; float o = sin(uTime*1.7 + w.x*.6 + w.z*.45)*.5 + sin(uTime*2.9 + w.x*1.7)*.2; w.xz += vec2(.9,.4)*o*h*.32*uV;
        vec2 d = w.xz - uJ.xz; float l = length(d); float f = smoothstep(.62,.12,l)*step(abs(w.y + .5 - uJ.y),.6); w.xz += d/max(l,.05)*f*h*1.6; w.y -= f*h*.55*aP.w; vW = w;
        vC = (${fleurs ? 'k > 1.5 ? vec3(1.,.72,.18) : k > .5 ? aC.rgb : uB' : 'mix(uB, uH, k)*aC.rgb'})*(uL0*aL.r + uL1*aL.g + uL2*aL.b); gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: `varying vec3 vC, vW; ${GLSL.common} void main(){ gl_FragColor = linearToOutputTexel(vec4(etalonne(brume(vC, vW)), 1.)); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.total = i; (level.herbes ??= []).push(o); level.root.add(o); level.jetables.push(m); return o;
}
