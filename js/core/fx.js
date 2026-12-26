// Petits effets : poussière, sable, étoiles, « Zzz », confettis, ombres rondes, fondu et vignette.
import * as THREE from 'three';
import { G, GLSL, glow } from './materials.js';
import { newHit } from './world.js';
const N = 420, _v = new THREE.Vector3(), _h = newHit(), DOWN = new THREE.Vector3(0, -1, 0);
export class Fx {
  constructor(game) {
    this.game = game; this.i = 0; const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.a0 = A('a0', 4); this.a1 = A('a1', 4); this.a2 = A('a2', 4); this.a3 = A('a3', 4); this.a0.array.fill(-99); g.instanceCount = N; this.g = g;
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: G.uTime, uFogA: G.uFogA, uFogB: G.uFogB, uFogD: G.uFogD, uFogMax: G.uFogMax, uGrade: G.uGrade, uPlonge: G.uPlonge },
      vertexShader: `attribute vec4 a0,a1,a2,a3; uniform float uTime; varying vec2 vU; varying vec4 vC; varying float vK; varying vec3 vW;
        void main(){ float t = uTime - a0.w, L = a1.w, k = t/L; if(k<0.||k>1.){ gl_Position = vec4(2.,2.,2.,1.); return; } float dr = a3.w, e = dr > 0. ? (1.-exp(-dr*t))/dr : t; vec3 p = a0.xyz + a1.xyz*e; p.y -= a3.y*t*t*.5; bool pl = a3.x > 1.5 && a3.x < 3.5; float s = a2.w*(pl ? smoothstep(0.,.15,k)*(1.+k*.7) : (1.-k*k)); float r = a3.z*t + a0.w*7.; vK = a3.x; vU = position.xy; vC = vec4(a2.rgb, pl ? sin(min(k*1.2,1.)*3.1416)*.9 : 1.-k*k*k);
          vec4 v = viewMatrix*vec4(p,1.); vec2 q = position.xy*s; if(a3.x > 3.5){ vec3 u = mat3(viewMatrix)*(a1.xyz*(dr > 0. ? exp(-dr*t) : 1.) - vec3(0.,a3.y*t,0.)); float l = length(u.xy); vec2 d = l > .01 ? u.xy/l : vec2(1.,0.); q = d*q.x*(.7 + min(l,9.)*.32) + vec2(-d.y,d.x)*q.y*.42; } else if(a3.x < 1.5 || a3.x > 2.5) q = mat2(cos(r),-sin(r),sin(r),cos(r))*q; v.xy += q; vW = p; gl_Position = projectionMatrix*v; }`,
      fragmentShader: `varying vec2 vU; varying vec4 vC; varying float vK; varying vec3 vW; ${GLSL.common}
        void main(){ float a = 0.; vec2 p = vU; float r = length(p);
          if(vK < .5) a = smoothstep(1.,.2,r)*.55; else if(vK < 1.5){ float an = atan(p.y,p.x); a = smoothstep(.04,-.04, r - (.55+.38*cos(an*5.))*.95); }
          else if(vK < 2.5){ vec2 q = p*vec2(1.,1.1); float d = min(abs(q.y-.62), abs(q.y+.62)); float dg = abs(q.x - q.y*.95)*.72; float in_ = step(abs(q.x),.72); a = max(smoothstep(.2,.12,d)*in_, smoothstep(.2,.12,dg)*step(abs(q.y),.7)); }
          else if(vK < 3.5) a = step(max(abs(p.x),abs(p.y)*1.6),.8); else a = smoothstep(1.,.1,abs(p.y))*smoothstep(1.,.35,abs(p.x));
          if(a < .02) discard; gl_FragColor = linearToOutputTexel(vec4(brume(vK > 3.5 ? mix(vC.rgb, vec3(1.5,1.35,1.05), a*a*a*.8) : vC.rgb, vW), a*vC.a)); }` });
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; game.scene.add(this.mesh); this.c = new THREE.Color();
    this.ombres = []; this.ombreG = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2); this.ombreG.garde = true;
    this.ombreM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { }, vertexShader: 'varying vec2 vU; void main(){ vU = position.xz; vec4 p = vec4(position,1.);\n#ifdef USE_INSTANCING\np = instanceMatrix*p;\n#endif\ngl_Position = projectionMatrix*modelViewMatrix*p; }', fragmentShader: 'varying vec2 vU; void main(){ gl_FragColor = vec4(.04,.03,.09, .42*smoothstep(1.,.15,length(vU))); }' });
  }
  // sorte : 0 poussière, 1 étoile, 2 « Z », 3 confetti, 4 étincelle (un trait qui file)
  spawn(p, v, { sorte = 0, vie = 0.7, taille = 0.05, couleur = 0xffffff, gravite = 0, rot = 0, frein = 0 } = {}) {
    const i = this.i = (this.i + 1) % N, c = this.c.set(couleur); this.a0.setXYZW(i, p.x, p.y, p.z, G.uTime.value); this.a1.setXYZW(i, v.x, v.y, v.z, vie); this.a2.setXYZW(i, c.r, c.g, c.b, taille); this.a3.setXYZW(i, sorte, gravite, rot, frein); for (const a of [this.a0, this.a1, this.a2, this.a3]) a.needsUpdate = true;
  }
  gerbe(p, n, { vit = 1.2, haut = 0.6, ...o } = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * vit; this.spawn(p, _v.set(Math.cos(a) * r, haut * (0.3 + Math.random()), Math.sin(a) * r), { ...o, couleur: Array.isArray(o.couleur) ? o.couleur[i % o.couleur.length] : o.couleur, vie: (o.vie || 0.7) * (0.7 + Math.random() * 0.6), rot: (Math.random() - 0.5) * 8 }); } }
  poussiere(p, n, force) { const k = Math.min(1, force / 5); for (let i = 0; i < 2 + k * 5; i++) this.spawn(p, _v.set((Math.random() - 0.5) * 1.2 * k + n.x * 0.5, 0.15 + Math.random() * 0.4 + n.y * 0.2, (Math.random() - 0.5) * 1.2 * k + n.z * 0.5), { sorte: 0, vie: 0.5 + Math.random() * 0.3, taille: 0.035 + 0.05 * k, couleur: 0xe9e2ff, frein: 3 }); }
  zzz(p) { this.spawn(p, _v.set(0.06, 0.32, 0.02), { sorte: 2, vie: 2.4, taille: 0.09, couleur: 0xdfe4ff }); }
  confettis(p) { this.gerbe(p, 60, { sorte: 3, vit: 2.6, haut: 4.2, vie: 2.2, taille: 0.045, gravite: 4.5, frein: 0.8, couleur: [0xffc44d, 0xff9fc4, 0x7cc0ff, 0x93dd8a, 0xff7b6b, 0xc3bdf2] }); this.gerbe(p, 14, { sorte: 1, vit: 1.8, haut: 3.4, vie: 1.8, taille: 0.08, gravite: 3, couleur: 0xffe08a }); }
  // ombre douce sous un personnage
  ombre(r) { const m = new THREE.Mesh(this.ombreG, this.ombreM); m.scale.setScalar(r); m.r = r; m.renderOrder = 1; this.game.scene.add(m); return m; }
  poseOmbre(m, p, haut = 0) { _v.copy(p); _v.y += 0.05; const d = this.game.world.ray(_v, DOWN, 6, _h); m.visible = d < 6; if (!m.visible) return; m.position.copy(_h.point).addScaledVector(_h.normal, 0.012); m.quaternion.setFromUnitVectors(_v.set(0, 1, 0), _h.normal); m.scale.setScalar(m.r * Math.max(0.35, 1 - Math.max(0, d - haut) * 0.18)); }
}

// Voile devant les yeux : fondu, vignette de confort, éclat
export class Voile {
  constructor(scene) {
    this.u = { uC: { value: new THREE.Color(0x0b0a1e) }, uA: { value: 1 }, uV: { value: 0 }, uK: { value: new THREE.Vector4(1, 0, 0, 0) } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec3 vD; void main(){ vec4 p = inverse(projectionMatrix)*vec4(position.xy, 1., 1.); vD = p.xyz/p.w; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'varying vec3 vD; uniform vec3 uC; uniform float uA, uV; uniform vec4 uK; void main(){ float c = acos(clamp(-normalize(vD).z,-1.,1.)); float v = uV*smoothstep(.95-uV*.5, 1.15-uV*.4, c); float k = uK.w*smoothstep(.25,.95,c); float a = max(max(uA, v), k); if(a < .003) discard; vec3 col = mix(uC, uK.rgb, clamp(k/max(k+uA+v,.001),0.,1.)); gl_FragColor = linearToOutputTexel(vec4(col, a)); }' });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 900; scene.add(this.mesh); this.but = 1; this.vit = 3; this.vig = 0;
  }
  vers(a, sec = 0.35, couleur = null) { if (couleur !== null) this.u.uC.value.set(couleur); this.but = a; this.vit = 1 / Math.max(0.01, sec); return new Promise((r) => { this.fin?.(); this.fin = r; }); }
  bord(couleur, force) { this.u.uK.value.set(...new THREE.Color(couleur).toArray(), force); }
  update(dt) { const u = this.u.uA, d = this.but - u.value, s = this.vit * dt; if (Math.abs(d) <= s) { u.value = this.but; if (this.fin) { const f = this.fin; this.fin = null; f(); } } else u.value += Math.sign(d) * s; this.u.uV.value += (this.vig - this.u.uV.value) * Math.min(1, dt * 8); this.mesh.visible = Math.max(u.value, this.u.uV.value, this.u.uK.value.w) > 0.003; }
}
