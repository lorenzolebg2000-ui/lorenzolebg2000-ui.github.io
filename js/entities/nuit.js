// Feu (feu de camp, chaudière) et pleine lune pour les cartes du mode « Be The Monster ».
import * as THREE from 'three';
import { G, GLSL, glow } from '../core/materials.js';
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
const U = () => ({ uTime: G.uTime, uFogA: G.uFogA, uFogB: G.uFogB, uFogD: G.uFogD, uFogMax: G.uFogMax, uGrade: G.uGrade, uPlonge: G.uPlonge });
export class Feu {
  // p : pied du feu ; r : demi-largeur ; h : hauteur
  constructor(level, p, { r = 0.5, h = 1.3, n = 3, braises = 9 } = {}) {
    this.level = level; this.game = level.game; this.p = p.clone(); this.r = r; this.h = h; this.braises = braises; const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 1).translate(0, 0.5, 0); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, (_, i) => [Math.cos(i * 2.1) * r * 0.35 * (i ? 1 : 0), Math.sin(i * 2.1) * r * 0.35 * (i ? 1 : 0), i ? 0.72 : 1, i * 3.7]).flat()), 4)); g.instanceCount = n;
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { ...U(), uR: { value: r }, uH: { value: h } },
      vertexShader: 'attribute vec4 aF; uniform float uR, uH; varying vec2 vUv; varying vec3 vW; varying float vS; void main(){ vUv = uv; vS = aF.w; vec4 c = modelMatrix*vec4(aF.x, 0., aF.y, 1.); vec3 d = cameraPosition - c.xyz; vec2 k = normalize(d.xz + vec2(1e-4)); vec3 w = c.xyz + vec3(k.y, 0., -k.x)*position.x*uR*aF.z + vec3(0., position.y*uH*aF.z, 0.); vW = w; gl_Position = projectionMatrix*viewMatrix*vec4(w, 1.); }',
      fragmentShader: `varying vec2 vUv; varying vec3 vW; varying float vS; ${GLSL.common}
        void main(){ float y = vUv.y, x = vUv.x*2. - 1., t = uTime*1.55 + vS; float n = bruit(vec2(x*1.9 + vS, y*2.3 - t*1.45))*.6 + bruit(vec2(x*4.4 + 3., y*4.9 - t*2.6))*.4; x += (n - .5)*.95*y; float w = .72*pow(1. - y, .8) + .03, d = abs(x)/w;
          float f = smoothstep(1., .0, d)*smoothstep(1.02, .25, y + (n - .5)*.95)*smoothstep(.0, .1, y + .03); vec3 c = mix(vec3(1.,.13,.012), vec3(1.,.47,.07), smoothstep(.05,.55,f)); c = mix(c, vec3(1.,.86,.46), smoothstep(.5,1.,f)); float k = length(vW - cameraPosition);
          gl_FragColor = linearToOutputTexel(vec4(c*(.55 + .75*f), clamp(f*1.5,0.,1.)*exp(-k*uFogD*.6))); }` });
    this.o = new THREE.Mesh(g, this.m); this.o.position.copy(p); this.o.frustumCulled = false; this.o.renderOrder = 8; level.root.add(this.o); this.k = 1; this.t = Math.random() * 9; this.s = 0;
  }
  // force du feu à cet instant (pour faire danser la lumière autour)
  update(dt) {
    this.t += dt; const t = this.t; this.k = 1 + 0.13 * Math.sin(t * 11.3) * Math.sin(t * 3.1) + 0.09 * Math.sin(t * 23.7 + 1) + 0.06 * Math.sin(t * 5.3); const g = this.game, d = this.p.distanceTo(g.player.head); if (d > 24) return;
    if (Math.random() < dt * this.braises) g.fx.spawn(_v.copy(this.p).add(_w.set((Math.random() - 0.5) * this.r, this.h * 0.3, (Math.random() - 0.5) * this.r)), _w.set((Math.random() - 0.5) * 0.5, 0.9 + Math.random() * 1.1, (Math.random() - 0.5) * 0.5), { sorte: 0, vie: 1.6 + Math.random() * 1.3, taille: 0.012 + Math.random() * 0.014, couleur: Math.random() < 0.5 ? 0xffb040 : 0xff6a1a, gravite: -0.15, frein: 0.5 });
    this.s -= dt; if (this.s < 0) { this.s = 0.12 + Math.random() * 0.55; g.audio.play('crepite', { pos: this.p, vol: 0.25 + Math.random() * 0.5, ref: 1.6, max: 18 }); }
  }
  dispose() { this.o.geometry.dispose(); this.m.dispose(); }
}
// Pleine lune : disque tacheté et grand halo dans la brume
export function pleineLune(level, dir, { taille = 11, loin = 190 } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); let s = 5; const rnd = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * (s / 2147483647); };
  const g = x.createRadialGradient(230, 226, 10, 256, 256, 250); g.addColorStop(0, '#fff7df'); g.addColorStop(0.75, '#e8dcbc'); g.addColorStop(0.97, '#b9ab8c'); g.addColorStop(1, 'rgba(150,138,110,0)'); x.fillStyle = g; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill(); x.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 26; i++) { const r = rnd(18, 74), a = rnd(0, 6.28), d = rnd(0, 200), X = 256 + Math.cos(a) * d, Y = 256 + Math.sin(a) * d, h = x.createRadialGradient(X, Y, r * 0.1, X, Y, r); h.addColorStop(0, `rgba(126,116,98,${rnd(0.14, 0.34)})`); h.addColorStop(1, 'rgba(126,116,98,0)'); x.fillStyle = h; x.fillRect(X - r, Y - r, 2 * r, 2 * r); } for (let i = 0; i < 90; i++) { const r = rnd(2, 11), a = rnd(0, 6.28), d = rnd(0, 236), X = 256 + Math.cos(a) * d, Y = 256 + Math.sin(a) * d; x.strokeStyle = `rgba(255,250,232,${rnd(0.1, 0.4)})`; x.lineWidth = r * 0.22; x.beginPath(); x.arc(X, Y, r, 0, 7); x.stroke(); x.fillStyle = `rgba(108,98,82,${rnd(0.08, 0.25)})`; x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const h = document.createElement('canvas'); h.width = h.height = 128; const y = h.getContext('2d'), k = y.createRadialGradient(64, 64, 8, 64, 64, 64); k.addColorStop(0, 'rgba(190,205,240,.8)'); k.addColorStop(0.22, 'rgba(140,165,215,.32)'); k.addColorStop(0.55, 'rgba(90,115,170,.09)'); k.addColorStop(1, 'rgba(60,80,130,0)'); y.fillStyle = k; y.fillRect(0, 0, 128, 128); const th = new THREE.CanvasTexture(h); th.colorSpace = THREE.SRGBColorSpace;
  const P = new THREE.Vector3(...dir).normalize().multiplyScalar(loin), lune = new THREE.Mesh(new THREE.PlaneGeometry(taille * 2, taille * 2), glow({ map: t, fog: false })), halo = new THREE.Mesh(new THREE.PlaneGeometry(taille * 12, taille * 12), glow({ map: th, additive: true, opacity: 0.8 })); halo.material.uniforms.uFogD = { value: 0 }; lune.position.copy(P); halo.position.copy(P).multiplyScalar(1.02); lune.lookAt(0, 0, 0); halo.lookAt(0, 0, 0); halo.renderOrder = -6; lune.renderOrder = -5; level.jetables.push(t, th, lune.material, halo.material); level.root.add(halo, lune); return lune;
}
