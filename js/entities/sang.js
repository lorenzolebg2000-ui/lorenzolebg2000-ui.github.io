// Le sang du mode « Be The Monster » : gouttes qui volent, taches projetées sur le décor, coulures, flaques qui s'étalent, empreintes.
// Les taches épousent les murs et les meubles (on découpe les vrais triangles du décor) et reçoivent la même lumière qu'eux.
import * as THREE from 'three';
import { G, GLSL } from '../core/materials.js';
import { newHit } from '../core/world.js';
import { texture } from '../core/level.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), BAS = V(0, -1, 0), HAUT = V(0, 1, 0);

// Reflets des quatre lampes les plus proches : c'est ce qui donne l'air mouillé au sang, à la chair et au poil.
export const LAMPES = { uLp: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 60, 0, 0)) }, uLc: { value: [0, 1, 2, 3].map(() => new THREE.Color(1, 1, 1)) } };
export const REFLETS = /* glsl */`
  uniform vec4 uLp[4]; uniform vec3 uLc[4];
  vec3 reflets(vec3 w, vec3 n, vec3 v, float dur){ vec3 r = reflect(-v, n), s = vec3(0.); for(int i = 0; i < 4; i++){ vec3 l = uLp[i].xyz - w; float d = length(l); s += uLc[i]*(uLp[i].w/(1. + d*d*.06))*pow(max(dot(r, l)/max(d,.01), 0.), dur); } return s; }
  vec3 bosse(vec3 w, vec3 n, float h){ vec3 dx = dFdx(w), dy = dFdy(w), a = cross(dy, n), b = cross(n, dx); float d = dot(dx, a); return normalize(abs(d)*n - (d < 0. ? -1. : 1.)*(dFdx(h)*a + dFdy(h)*b)); }`;
export const COULEURS = { fin: [0.36, 0.0085, 0.006], epais: [0.075, 0.001, 0.0014], sec: [0.05, 0.011, 0.007] };
const v3 = (a) => `vec3(${a.map((x) => x.toFixed(4)).join(',')})`, SOL = { fin: [0.2, 0.0042, 0.0034], epais: [0.04, 0.0006, 0.0008], sec: [0.034, 0.0085, 0.0055] }; // le sang tombé est plus sombre que celui qui vole
export const DECOR = 6; // calque des objets qui se reflètent dans les flaques

const EPAIS = 'vec3 s = texture2D(tS, vU).rgb; float age = uTime - vT.x, k = clamp(age/vT.y, 0., 1.); k = 1. - (1.-k)*(1.-k); float av = k*1.12 - s.g; float e = smoothstep(.43, .57, s.b)*smoothstep(0., .05, av); if(e < .02) discard; float ep = clamp(s.r*vT.z*1.35, 0., 1.)*smoothstep(-.02, .2, av);'; // forme et épaisseur
const NG = 640, NV = 54000, _u = V(), _v = V(), _n = V(), _p = V(), _q = V(), _d = V(), _t = V(), _h = newHit(), _box = new THREE.Box3(), _c = new THREE.Color(), PA = new Float32Array(80), PB = new Float32Array(80);
// découpe un polygone (5 nombres par sommet : u, v, profondeur, lightmap) par le plan signe*coordonnée[axe] = 1
function coupe(A, n, B, axe, s) { let m = 0; for (let i = 0; i < n; i++) { const a = i * 5, b = ((i + 1) % n) * 5, da = 1 - s * A[a + axe], db = 1 - s * A[b + axe]; if (da >= 0) { for (let k = 0; k < 5; k++) B[m * 5 + k] = A[a + k]; m++; } if (da >= 0 !== db >= 0) { const t = da / (da - db); for (let k = 0; k < 5; k++) B[m * 5 + k] = A[a + k] + (A[b + k] - A[a + k]) * t; m++; } } return m; }

export class Sang {
  static charge() { return texture('textures/sang.webp', { repeat: false, srgb: false }).then((t) => { t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; return t; }); }
  constructor(level, tex, coton = false) {
    this.level = level; this.game = level.game; this.world = level.game.world; this.coton = coton; this.file = []; this.flaques = []; this.jets = []; this.i = 0; this.k = 0; this.lo = 1e9; this.hi = -1; this.max = 0; this.ordre = 0; this.mains = new Map();
    const fog = { uTime: G.uTime, uFogA: G.uFogA, uFogB: G.uFogB, uFogD: G.uFogD, uFogMax: G.uFogMax, uGrade: G.uGrade, uPlonge: G.uPlonge }, g = this.geo = new THREE.BufferGeometry(), A = (n, T, s, norm) => { const a = new THREE.BufferAttribute(new T(NV * s), s, norm); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.aP = A('position', Float32Array, 3); this.aN = A('normal', Int8Array, 4, true); this.aU = A('aU', Float32Array, 2); this.aL = A('aL', Float32Array, 2); this.aT = A('aT', Float32Array, 4); g.setDrawRange(0, 0);
    this.miroir(); this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -3, uniforms: { ...fog, ...LAMPES, ...this.uE, uL0: G.uL0, uL1: G.uL1, uL2: G.uL2, tS: { value: tex }, lightMap: { value: level.lm }, uLm: { value: level.echelle || 3 }, uBrille: this.uBrille = { value: 1 }, uVif: this.uVif = { value: 1 } },
      vertexShader: this.vs = 'attribute vec2 aU, aL; attribute vec4 aT; varying vec2 vU, vL; varying vec3 vW, vN; varying vec4 vT; void main(){ vU = aU; vL = aL; vT = aT; vW = position; vN = normal; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }',
      fragmentShader: /* glsl */`uniform sampler2D tS, lightMap; uniform float uLm, uBrille, uVif; uniform vec3 uL0, uL1, uL2; varying vec2 vU, vL; varying vec3 vW, vN; varying vec4 vT; uniform samplerCube tE; uniform vec3 uEo, uEa, uEb; uniform float uEk; ${GLSL.common} ${REFLETS}
        vec3 miroir(vec3 w, vec3 r, float b){ vec3 m = max((uEa - w)/r, (uEb - w)/r); return pow(textureCube(tE, w + r*min(m.x, min(m.y, m.z)) - uEo, b).rgb, vec3(2.2)); }
        void main(){ ${EPAIS} float ep2 = smoothstep(.08, .62, ep), sec = smoothstep(35., 190., age)*(1. - .45*ep); vec3 v = normalize(cameraPosition - vW), n = bosse(vW, normalize(vN), s.r*vT.z*.0065*smoothstep(-.02, .2, av)*(1. - sec*.6));
          vec3 lm = texture2D(lightMap, vL).rgb*uLm, li = uL0*lm.r + uL1*lm.g + uL2*lm.b, alb = mix(${v3(SOL.epais)}, ${v3(SOL.sec)}*(1.3 - .6*ep), sec); float gr = bruit(vW.xz*41. + vW.y*23.)*.55 + bruit(vW.zx*12. - vW.y*9.)*.45; alb *= mix(1., .3 + 1.25*gr, sec); // séché : craquelé, inégal
          float nv = max(dot(n, v), 0.), f = .05 + .95*pow(1. - nv, 4.4), br = mix(1., .08, sec)*e*uBrille; vec3 r = reflect(-v, n), env = mix(li*.16, li*.5 + uFogA*.08, smoothstep(-.1, .8, r.y)), da = step(uEa - .4, vW)*step(vW, uEb + .4); float mk = uEk*da.x*da.y*da.z; if(mk > .01) env = mix(env, miroir(vW, r, .2 + 2.5*(1. - ep))*2., mk);
          float alpha = 1., c = e*mix(ep2, max(ep2, .8)*smoothstep(.1, .5, gr), sec)*vT.w; vec3 col = alb*li*uVif + br/max(c, .04)*vT.w*(f*env*smoothstep(0., .35, ep) + reflets(vW, n, v, 170.)*smoothstep(.12, .6, ep)*.8); ${GLSL.end} gl_FragColor.a = c; }` });
    // la pellicule : le sang fin teinte ce qui est dessous sans le cacher (on multiplie les couleurs du décor)
    this.film = new THREE.Mesh(g, this.mf = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -3, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...fog, tS: { value: tex } }, vertexShader: this.vs,
      fragmentShader: /* glsl */`uniform sampler2D tS; varying vec2 vU, vL; varying vec3 vW, vN; varying vec4 vT; ${GLSL.common} void main(){ ${EPAIS} float sec = smoothstep(35., 190., age); vec3 T = exp(-mix(vec3(.62,7.5,8.6), vec3(1.5,4.6,5.8), sec)*(.3 + 1.5*ep)); T = mix(vec3(1.), T, e*vT.w); float fk = 1. - (brume(vec3(1.), vW) - brume(vec3(0.), vW)).x; gl_FragColor = vec4(pow(mix(T, vec3(1.), clamp(fk, 0., 1.)), vec3(.4545)), 1.); }` })); this.film.frustumCulled = false; this.film.renderOrder = 1.5; this.film.matrixAutoUpdate = false; level.root.add(this.film);
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.mesh.matrixAutoUpdate = false; level.root.add(this.mesh);
    // les gouttes en vol : leur trajectoire est calculée par la carte graphique
    const q = this.gg = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]); const I = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(NG * 4), 4); a.setUsage(THREE.DynamicDrawUsage); q.setAttribute(n, a); return a; }; this.g0 = I('g0'); this.g1 = I('g1'); this.g2 = I('g2'); this.g0.array.fill(-99); q.instanceCount = NG;
    this.mg = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...fog, ...LAMPES }, vertexShader: `attribute vec4 g0, g1, g2; uniform float uTime; varying vec2 vU; varying vec3 vW, vA, vB, vL;
        void main(){ float t = uTime - g0.w; if(t < 0. || t > g1.w){ gl_Position = vec4(2.,2.,2.,1.); return; } vec3 p = g0.xyz + g1.xyz*t; p.y -= 4.9*t*t; vec3 a = g1.xyz; a.y -= 9.8*t; float va = length(a); a /= max(va, .001); vec3 c = normalize(cameraPosition - p), b = normalize(cross(a, c)); float s = g2.w*min(1., .4 + t*9.), L = s*(1. + min(va*.42, 3.8));
          vU = position.xy; vA = a; vB = b; vL = g2.rgb; vW = p + b*position.x*s + a*position.y*L; gl_Position = projectionMatrix*viewMatrix*vec4(vW, 1.); }`,
      fragmentShader: /* glsl */`varying vec2 vU; varying vec3 vW, vA, vB, vL; ${GLSL.common} ${REFLETS}
        void main(){ float y = vU.y, r = sqrt(max(1. - y*y, 0.))*mix(.22, 1., smoothstep(-1., .7, y)); float x = vU.x/max(r, .001); if(abs(x) > 1.) discard; vec3 v = normalize(cameraPosition - vW), n = normalize(vB*x + v*sqrt(1. - x*x) + vA*y*.35); float f = .04 + .9*pow(1. - max(dot(n, v), 0.), 4.);
          vec3 col = mix(${v3(COULEURS.fin)}, ${v3(COULEURS.epais)}, .35 + .4*(1. - x*x))*vL*1.25 + f*vL*.5*smoothstep(-.3, .8, n.y) + reflets(vW, n, v, 60.); float alpha = 1.; ${GLSL.end} }` });
    this.vol = new THREE.Mesh(q, this.mg); this.vol.frustumCulled = false; this.vol.matrixAutoUpdate = false; level.root.add(this.vol); this.mesh.visible = this.film.visible = this.vol.visible = !coton;
  }
  // Le vrai reflet de la pièce dans les flaques : on photographie le décor autour de la victime, une direction par image pour ne pas ralentir le casque.
  miroir() { const t = this.rt = new THREE.WebGLCubeRenderTarget(96, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); t.isXRRenderTarget = true; /* mêmes programmes que l'écran : rien à recompiler */ this.uE = { tE: { value: t.texture }, uEo: { value: V() }, uEa: { value: V() }, uEb: { value: V() }, uEk: { value: 0 } }; this.cap = -1; this.cc = null; }
  reflet(p) { if (this.coton) return; const W = this.world, o = V(p.x, p.y, p.z), a = V(), b = V(), h = newHit(); const s = this.sousPieds(o, 3); if (s) o.y = s.point.y + 0.45; for (const k of ['x', 'z', 'y']) for (const q of [-1, 1]) { const d = Math.min(12, W.ray(o, _d.set(0, 0, 0).setComponent('xyz'.indexOf(k), q), 12, h)); (q < 0 ? a : b)[k] = o[k] + q * Math.max(0.3, d); } this.cap = 0; this.vers = { o, a, b }; }
  photo() {
    const g = this.game, R = g.renderer, U = this.uE, i = this.cap, C = this.cc ??= [[1, 0, 0, -1], [-1, 0, 0, -1], [0, 1, 0, 0], [0, -1, 0, 0], [0, 0, 1, -1], [0, 0, -1, -1]].map(([x, y, z, u]) => { const c = new THREE.PerspectiveCamera(-90, 1, 0.05, 60); c.up.set(0, u ? 1 : 0, u ? 0 : -y); c.lookAt(x, y, z); c.layers.set(DECOR); c.matrixAutoUpdate = true; return c; }); if (i === 0) { U.uEk.value = 0; U.uEo.value.copy(this.vers.o); U.uEa.value.copy(this.vers.a); U.uEb.value.copy(this.vers.b); }
    const c = C[i], T = this.rt, av = R.getRenderTarget(), xr = R.xr.enabled, L = this.level.uF?.uFp.value, w = L ? L.w : 0; c.position.copy(this.vers.o); c.updateMatrixWorld(true); if (L) L.w = 0; R.xr.enabled = false; T.texture.mipmapsAutoUpdate = i === 5; R.setRenderTarget(T, i); R.render(g.scene, c); R.setRenderTarget(av); R.xr.enabled = xr; if (L) L.w = w; this.cap = i < 5 ? i + 1 : -1;
  }
  // projette une forme de la planche sur le décor. n : normale de la surface ; dir : sens du « bas » de la forme (hasard si absent)
  tache(p, n, { r = 0.3, h = r, cell = 4, dir = null, duree = 0.12, ep = 1, op = 1, prof = 0.3, mini = 0.35, age = 0, miroir = false } = {}) {
    const W = this.world, g = W.geo; if (this.coton || !g || !W.bvh) return 0; _n.copy(n).normalize(); if (dir) _v.copy(dir); else _v.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)); _v.addScaledVector(_n, -_v.dot(_n)); if (_v.lengthSq() < 1e-5) _v.set(_n.y, _n.z, -_n.x).addScaledVector(_n, -(_n.x * _n.y + _n.y * _n.z - _n.z * _n.x)); _v.normalize(); _u.crossVectors(_v, _n); if (miroir) _u.negate();
    const e = (k) => Math.abs(_u[k]) * r + Math.abs(_v[k]) * h + Math.abs(_n[k]) * prof; _t.set(e('x'), e('y'), e('z')); _box.min.copy(p).sub(_t); _box.max.copy(p).add(_t); const X = g.index.array, L = g.attributes.uv1.array, cx = cell % 4, cy = cell >> 2, t0 = G.uTime.value - age, haut = 0.0022 + (this.ordre = (this.ordre + 1) % 16) * 0.00028; let nb = 0; const { x: px, y: py, z: pz } = p, ux = _u.x, uy = _u.y, uz = _u.z, vx = _v.x, vy = _v.y, vz = _v.z, nx = _n.x, ny = _n.y, nz = _n.z;
    W.bvh.shapecast({ intersectsBounds: (b) => b.intersectsBox(_box), intersectsTriangle: (T, ti) => {
      const a = X[ti * 3], b = X[ti * 3 + 1], c = X[ti * 3 + 2]; if (L[a * 2] < 0) return false; _q.subVectors(T.b, T.a); _d.subVectors(T.c, T.a); _q.cross(_d); const l = _q.length(); if (l < 1e-9) return false; _q.divideScalar(l); if (_q.x * nx + _q.y * ny + _q.z * nz < mini) return false;
      let k = 0; for (const [P, i] of [[T.a, a], [T.b, b], [T.c, c]]) { const dx = P.x - px, dy = P.y - py, dz = P.z - pz; PA[k++] = (dx * ux + dy * uy + dz * uz) / r; PA[k++] = (dx * vx + dy * vy + dz * vz) / h; PA[k++] = (dx * nx + dy * ny + dz * nz) / prof; PA[k++] = L[i * 2]; PA[k++] = L[i * 2 + 1]; }
      let m = coupe(PA, 3, PB, 0, 1); m = coupe(PB, m, PA, 0, -1); m = coupe(PA, m, PB, 1, 1); m = coupe(PB, m, PA, 1, -1); m = coupe(PA, m, PB, 2, 1); m = coupe(PB, m, PA, 2, -1); if (m < 3) return false;
      for (let j = 1; j < m - 1; j++) for (const i of [0, j, j + 1]) { const o = i * 5, U = PA[o], Vv = PA[o + 1], D = PA[o + 2] * prof, w = this.k; this.k = (this.k + 1) % NV; const ur = U * r, vh = Vv * h; this.aP.setXYZ(w, px + ux * ur + vx * vh + nx * D + _q.x * haut, py + uy * ur + vy * vh + ny * D + _q.y * haut, pz + uz * ur + vz * vh + nz * D + _q.z * haut); this.aN.array.set([_q.x * 127, _q.y * 127, _q.z * 127, 0], w * 4); this.aU.setXY(w, (cx + 0.5 + U * 0.497) / 4, (cy + 0.5 + Vv * 0.497) / 4); this.aL.setXY(w, PA[o + 3], PA[o + 4]); this.aT.setXYZW(w, t0, Math.max(0.02, duree), ep, op); if (w < this.lo) this.lo = w; if (w > this.hi) this.hi = w; }
      return ++nb > 90; } });
    if (this.hi + 1 > this.max) this.max = this.hi + 1; return nb;
  }
  sousPieds(p, loin = 2.5) { return this.world.ray(_p.copy(p).setY(p.y + 0.12), BAS, loin, _h) < loin ? _h : null; }
  flaque(p, r, duree = 9) { const s = this.sousPieds(p); if (this.coton || !s || s.normal.y < 0.55) return; const P = s.point.clone(); this.tache(P, s.normal, { r, cell: Math.random() * 4 | 0, duree, prof: 0.18, mini: 0.6 }); this.flaques.push({ p: P, r: r * 0.55, t: G.uTime.value, d: duree }); if (this.flaques.length > 40) this.flaques.shift(); }
  trainee(a, b, w = 0.22, ep = 0.8) { _d.subVectors(b, a); const l = _d.length(); if (l < 0.05) return; const s = this.sousPieds(_t.addVectors(a, b).multiplyScalar(0.5).clone(), 1.2); if (s) this.tache(s.point.clone(), s.normal.clone(), { r: w, h: l * 0.62, cell: 12, dir: _d.clone(), duree: 0.1, ep, prof: 0.16, mini: 0.6 }); }
  dans(p) { const t = G.uTime.value; for (const f of this.flaques) { const k = Math.min(1, (t - f.t) / f.d); if (t - f.t < 90 && Math.abs(p.y - f.p.y) < 0.25 && Math.hypot(p.x - f.p.x, p.z - f.p.z) < f.r * k + 0.04) return true; } return false; }
  // une main vient de se poser : elle se tache dans une flaque, puis laisse des empreintes de moins en moins nettes
  pas(cle, p, n, dir, gauche, taille = 0.085) { if (this.coton) return; let m = this.mains.get(cle) || 0; if (n.y > 0.6 && this.dans(p)) { if (m < 0.4) this.game.audio.play('goutte', { pos: p, vol: 0.35, rate: 0.7 }); m = 1; this.eclabousse(p, HAUT, 3, { vit: 0.9, cone: 1, taille: 0.006, trace: 0 }); } else if (m > 0.06) { this.tache(p, n, { r: taille, cell: 13, dir: _d.copy(dir).negate(), miroir: gauche, ep: 0.25 + m * 0.7, op: Math.min(1, 0.35 + m), prof: 0.1, duree: 0.03 }); m *= 0.8; } this.mains.set(cle, m); }
  salit(cle, k = 1) { if (!this.coton) this.mains.set(cle, Math.max(k, this.mains.get(cle) || 0)); }
  goutte(p, v, taille, vie) { const i = this.i = (this.i + 1) % NG; this.world.lightAt(p, _c); const t = G.uTime.value; this.g0.setXYZW(i, p.x, p.y, p.z, t); this.g1.setXYZW(i, v.x, v.y, v.z, vie); this.g2.setXYZW(i, _c.r + 0.03, _c.g + 0.03, _c.b + 0.03, taille); this.sale = true; }
  // trajectoire d'une goutte : renvoie l'instant du choc (point et normale dans _h)
  suit(p, v, max = 1.5) { let x = p.x, y = p.y, z = p.z, vy = v.y; const dt = 0.085; for (let t = 0; t < max; t += dt) { _p.set(x, y, z); _d.set(v.x * dt, vy * dt - 4.9 * dt * dt, v.z * dt); const l = _d.length(); if (l > 1e-4) { const d = this.world.ray(_p, _d.divideScalar(l), l, _h); if (d < l) return t + dt * d / l; } x += v.x * dt; y += vy * dt - 4.9 * dt * dt; z += v.z * dt; vy -= 9.8 * dt; } return 0; }
  // n gouttes projetées depuis p dans la direction dir ; « trace » : part des gouttes qui tachent le décor
  eclabousse(p, dir, n, { vit = 2.6, cone = 0.45, taille = 0.011, trace = 0.3, gros = 1 } = {}) {
    if (this.coton) { for (let i = 0; i < n * 0.35; i++) this.game.fx.spawn(p, _t.copy(dir).multiplyScalar(vit * rnd(0.2, 0.6)).add(_d.set(rnd(-1, 1), rnd(-0.4, 1), rnd(-1, 1)).multiplyScalar(cone)), { sorte: 0, vie: rnd(1.4, 2.6), taille: rnd(0.03, 0.075), couleur: 0xfff6e4, gravite: 0.9, frein: 1.8 }); return; }
    let vie = 0.7; for (let i = 0; i < n; i++) {
      const f = vit * (0.35 + 0.9 * Math.random()), v = _t.copy(dir).add(_u.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(cone)).normalize().multiplyScalar(f), s = taille * (0.45 + 1.5 * Math.random() ** 3); 
      if (Math.random() < trace) { const vv = v.clone(), t = this.suit(p, vv); vie = t || 1.4; if (t) this.file.push({ t: G.uTime.value + t, p: _h.point.clone(), n: _h.normal.clone(), v: vv.setY(vv.y - 9.8 * t), s: s / 0.011 * gros }); this.goutte(p, _t.copy(vv).setY(vv.y + 9.8 * t), s, vie); } else this.goutte(p, v, s, Math.min(1.4, vie * rnd(0.8, 1.05)));
    }
  }
  choc(o) { // une goutte touche le décor
    const mur = Math.abs(o.n.y) < 0.5, v = o.v.length() || 1, rase = Math.abs(o.v.dot(o.n)) / v, s = Math.min(2.6, o.s), R = Math.random();
    if (mur) { if (R < 0.3 * s) this.tache(o.p, o.n, { r: rnd(0.12, 0.24) * s ** 0.5, h: rnd(0.22, 0.5) * s ** 0.5, cell: 10 + (Math.random() * 2 | 0), dir: BAS, duree: rnd(3, 9), prof: 0.12 }); else this.tache(o.p, o.n, { r: rnd(0.07, 0.2) * s, cell: R < 0.65 ? 4 + (Math.random() * 4 | 0) : 15, prof: 0.12 }); }
    else if (rase < 0.62 && R < 0.75) this.tache(o.p, o.n, { r: rnd(0.07, 0.15) * s, h: rnd(0.14, 0.32) * s, cell: 8 + (R > 0.6 ? 1 : 0), dir: o.v, prof: 0.1 }); else this.tache(o.p, o.n, { r: rnd(0.05, 0.16) * s, cell: R < 0.5 ? 15 : 4 + (Math.random() * 4 | 0), prof: 0.1 });
    if (!this.dSon || G.uTime.value - this.dSon > 0.09) { this.dSon = G.uTime.value; this.game.audio.play('goutte', { pos: o.p, vol: 0.12 + 0.1 * s, rate: rnd(0.75, 1.2), max: 9 }); }
  }
  // blessure qui gicle au rythme du cœur. ou(p, d) donne l'endroit et la direction à chaque image (false : fini)
  jet(ou, duree, { debit = 120, vit = 3, taille = 0.012, cone = 0.16 } = {}) { this.jets.push({ ou, t: 0, d: duree, debit, vit, taille, cone, r: 0, ph: Math.random() * 6 }); }
  update(dt) {
    const t = G.uTime.value; if (this.cap >= 0) this.photo(); else if (this.vers && this.uE.uEk.value < 1) this.uE.uEk.value = Math.min(1, this.uE.uEk.value + dt * 2.5); for (let i = this.jets.length - 1; i >= 0; i--) { const j = this.jets[i]; j.t += dt; const k = 1 - j.t / j.d; if (k <= 0 || j.ou(_q, _n) === false) { this.jets.splice(i, 1); continue; } const b = 0.35 + 0.65 * Math.abs(Math.sin(j.t * 6.2 + j.ph)) ** 1.5; j.r += j.debit * dt * (0.35 + 0.65 * k) * b; const n = Math.min(9, j.r | 0); j.r -= n; if (n) { const P = _q.clone(), D = _n.clone(); this.eclabousse(P, D, n, { vit: j.vit * (0.45 + 0.55 * k) * b, cone: j.cone, taille: j.taille, trace: 0.22 }); } }
    let n = 0; for (let i = 0; i < this.file.length && n < 7; i++) if (this.file[i].t <= t) { this.choc(this.file[i]); this.file.splice(i--, 1); n++; }
    if (this.file.length > 220) this.file.splice(0, this.file.length - 220);
    if (this.hi >= 0) { for (const a of [this.aP, this.aN, this.aU, this.aL, this.aT]) { a.addUpdateRange(this.lo * a.itemSize, (this.hi - this.lo + 1) * a.itemSize); a.needsUpdate = true; } this.geo.setDrawRange(0, this.max); this.lo = 1e9; this.hi = -1; }
    if (this.sale) { this.g0.needsUpdate = this.g1.needsUpdate = this.g2.needsUpdate = true; this.sale = false; }
  }
  dispose() { this.rt.dispose(); this.geo.dispose(); this.mat.dispose(); this.mf.dispose(); this.gg.dispose(); this.mg.dispose(); this.mesh.removeFromParent(); this.film.removeFromParent(); this.vol.removeFromParent(); }
}

// Sang qui gicle sur « l'objectif » : seulement à l'écran, jamais dans le casque (trop gênant si près des yeux).
export class Giclures {
  constructor(level, tex) {
    this.game = level.game; this.i = 0; this.fin = 0; const N = this.n = 20, g = this.g = new THREE.InstancedBufferGeometry(), I = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = I('gA'); this.b = I('gB'); this.b.array.fill(-99); g.instanceCount = N;
    this.m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uTime: G.uTime, tS: { value: tex }, uAsp: { value: 1.6 } },
      vertexShader: 'attribute vec4 gA, gB; uniform float uTime, uAsp; varying vec2 vU, vQ; varying float vK, vS; void main(){ float t = uTime - gB.x, k = clamp(t/gB.y, 0., 1.); if(t < 0. || k >= 1.){ gl_Position = vec4(2.,2.,2.,1.); return; } float c = cos(gA.w), s = sin(gA.w), z = gA.z*(.86 + .14*min(1., t*14.)); vec2 q = mat2(c, s, -s, c)*position.xy*z; float cx = mod(gB.z, 4.), cy = floor(gB.z/4.); vU = (vec2(cx, cy) + .5 + position.xy*vec2(1.,-1.)*.495)/4.; vK = k; vS = gB.w; vec2 o = gA.xy + vec2(q.x/uAsp, q.y - .07*t*gB.w*(.3 + t*.12)); vQ = o; gl_Position = vec4(o, 0., 1.); }',
      fragmentShader: `uniform sampler2D tS; varying vec2 vU, vQ; varying float vK, vS; void main(){ vec3 s = texture2D(tS, vU).rgb; float e = smoothstep(.43,.57,s.b)*(1. - smoothstep(.5, 1., vK + (1. - s.r)*.35)); if(e < .02) discard; vec2 d = vec2(dFdx(s.r), dFdy(s.r))*9.; vec3 n = normalize(vec3(-d, .55)); float h = pow(max(dot(n, normalize(vec3(-.45,.6,.75))), 0.), 34.), f = pow(1. - n.z, 2.); vec3 col = mix(${v3(COULEURS.fin)}, ${v3(COULEURS.epais)}, smoothstep(0.,.85,s.r))*(.55 + .45*n.y) + h*.42*smoothstep(.1,.4,s.r) + f*vec3(.05,.012,.012); gl_FragColor = linearToOutputTexel(vec4(col, e*mix(.72,.96,s.r))); }` });
    this.o = new THREE.Mesh(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = 890; this.o.visible = false; level.root.add(this.o); this.L = level;
  }
  lance(n, gros = 1) { const g = this.game; if (g.vr || this.L.coton) return; const t = G.uTime.value; for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % this.n, a = Math.random() * 6.283, d = rnd(0.45, 1.02), fine = Math.random() < 0.3; this.a.setXYZW(i, Math.cos(a) * d, Math.sin(a) * d * 0.95, rnd(0.14, 0.42) * gros * (fine ? 1.2 : 1), rnd(0, 6.283)); this.b.setXYZW(i, t + rnd(0, 0.12), rnd(2.6, 5.2), fine ? 15 : 4 + (Math.random() * 4 | 0), Math.random() < 0.5 ? rnd(0.3, 1) : 0.05); } this.a.needsUpdate = this.b.needsUpdate = true; this.fin = t + 5.6; }
  update() { this.o.visible = !this.game.vr && G.uTime.value < this.fin; if (this.o.visible) this.m.uniforms.uAsp.value = innerWidth / innerHeight; }
  dispose() { this.g.dispose(); this.m.dispose(); }
}
