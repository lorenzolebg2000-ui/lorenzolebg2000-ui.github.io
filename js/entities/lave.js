// La lave : une surface qui bouge, sa lueur sur les murs et les meubles, et le trait orange qui montre jusqu'où elle va monter.
import * as THREE from 'three';
import { G, GLSL } from '../core/materials.js';
// une petite image de bruit qui se répète, calculée une seule fois : R et G des nuages, B la distance aux fentes entre les plaques, A du grain fin
let image = null;
function bruits(n = 256) {
  if (image) return image; let s = 7; const h = () => (s = (s * 16807) % 2147483647) / 2147483647, D = new Uint8Array(n * n * 4);
  const couche = (c) => { const R = Float32Array.from({ length: c * c }, h); return (x, y) => { const u = x * c, v = y * c, i = Math.floor(u), k = Math.floor(v); let a = u - i, b = v - k; a *= a * (3 - 2 * a); b *= b * (3 - 2 * b); const i1 = (i + 1) % c, k0 = k * c, k1 = ((k + 1) % c) * c; return (R[k0 + i] * (1 - a) + R[k0 + i1] * a) * (1 - b) + (R[k1 + i] * (1 - a) + R[k1 + i1] * a) * b; }; };
  const nuage = (c) => { const L = [0, 1, 2, 3].map((o) => couche(c << o)); return (x, y) => (L[0](x, y) * 8 + L[1](x, y) * 4 + L[2](x, y) * 2 + L[3](x, y)) / 15; }, A = nuage(4), B = nuage(4), F = nuage(16);
  const c = 7, P = Array.from({ length: c * c }, () => [h(), h()]), fente = (x, y) => { const u = x * c, v = y * c, i = Math.floor(u), k = Math.floor(v); let d1 = 9, d2 = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const [a, b] = P[((k + q + c) % c) * c + (i + p + c) % c], d = Math.hypot(i + p + a - u, k + q + b - v); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return d2 - d1; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, u = x / n, v = y / n; D[i] = A(u, v) * 255; D[i + 1] = B(u, v) * 255; D[i + 2] = Math.min(1, fente(u, v) * 1.25) * 255; D[i + 3] = F(u, v) * 255; }
  image = new THREE.DataTexture(D, n, n, THREE.RGBAFormat); image.wrapS = image.wrapT = THREE.RepeatWrapping; image.magFilter = THREE.LinearFilter; image.minFilter = THREE.LinearMipmapLinearFilter; image.generateMipmaps = true; image.anisotropy = 4; image.needsUpdate = true; return image;
}
// ce que la lave change sur le décor : à ajouter aux matériaux du niveau (uLave : hauteur, avancée, force, prochaine hauteur)
export const LUEUR = { pars: 'uniform vec4 uLave; uniform float uAlerte; uniform vec2 uFoyer;', main: `
        if (uLave.z > .001) { float hl = vW.y - uLave.x, pres = smoothstep(uLave.y + .2, uLave.y - 2.4, length(vW.xz - uFoyer))*uLave.z, bat = .86 + .14*sin(uTime*2.1 + vW.x*1.3 + vW.z*1.7);
          emi += alb*vec3(1.55,.40,.05)*exp(-max(hl, 0.)*1.25)*pres*bat*(.75 - .45*vN.y); emi += vec3(2.1,.95,.22)*smoothstep(.085, .0, hl)*pres; }
        if (uAlerte > .001) { float tr = smoothstep(.036, .018, abs(vW.y - uLave.w))*(1. - smoothstep(.5, .8, abs(vN.y)))*step(.3, fract((vW.x + vW.z)*.9 - uTime*.3))*uAlerte; alb = mix(alb, vec3(0.), tr); emi = mix(emi, vec3(1.7,.50,.05), tr); }` };
export class Lave {
  constructor(level, { foyer = [0, 0], w = 24, d = 19, x = 0, z = 0, bas = -0.4 } = {}) { // bas : sa hauteur quand elle dort
    this.level = level; this.y = bas; this.seuil = bas + 0.38; this.front = 0; this.on = false; this.trous = []; this.foyer = foyer; this.u = { uLave: { value: new THREE.Vector4(bas, 0, 0, -9) }, uAlerte: { value: 0 }, uFoyer: { value: new THREE.Vector2(...foyer) } };
    this.m = this.matiere(); this.o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), this.m); this.o.position.set(x, 0, z); this.o.visible = false; level.root.add(this.o); level.jetables.push(this.m);
  }
  matiere(front = 0) {
    return new THREE.ShaderMaterial({ uniforms: { uTime: G.uTime, uFogA: G.uFogA, uFogB: G.uFogB, uFogD: G.uFogD, uFogMax: G.uFogMax, uGrade: G.uGrade, uPlonge: G.uPlonge, uN: { value: bruits() }, uFront: { value: front }, uFoyer: this.u.uFoyer, uVif: { value: 1 } }, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying vec3 vW; uniform sampler2D uN; uniform float uFront, uVif; uniform vec2 uFoyer; ${GLSL.common}
        void main(){ vec2 p = vW.xz; float t = uTime; vec4 a = texture2D(uN, p*.050 + vec2(t*.0050, -t*.0036)), b = texture2D(uN, p*.079 + vec2(-t*.0062, t*.0044) + .37);
          float r = length(p - uFoyer) + (a.r - .5)*3.2 + (b.g - .5)*1.6, e = uFront - r; if (e < 0.) discard; vec2 w = vec2(a.r - b.g, a.g - b.r);
          vec4 k = texture2D(uN, p*.105 + w*.17 + vec2(t*.0070, t*.0096)), f = texture2D(uN, p*.31 - w*.24 - t*.008);
          float chaud = smoothstep(.44, .68, a.g*.5 + b.r*.5 + .05*sin(t*.8 + a.r*11.)), d = max(0., k.b + (f.a - .5)*.17 - .015), bat = .88 + .12*sin(t*1.7 + b.g*13.);
          float fente = smoothstep(.085 + chaud*.46, .0, d), fine = smoothstep(.11, .0, f.b + (a.r - .45)*.5)*(.25 + .75*chaud), halo = exp(-d*(9. - 5.5*chaud));
          vec3 plaque = mix(vec3(.024,.007,.009), vec3(.15,.038,.020), f.a*f.a*1.5) + vec3(.80,.085,.008)*halo*(.38 + .8*chaud), feu = mix(vec3(1.10,.17,.012), mix(vec3(1.65,.52,.045), vec3(1.85,.86,.13), chaud*f.r*1.2), smoothstep(.12, .9, fente));
          vec3 c = mix(plaque, feu*bat, clamp(fente + fine*.75, 0., 1.)); c = mix(c, vec3(1.9,.88,.16), smoothstep(1.1, .0, e)*.85)*uVif;
          gl_FragColor = linearToOutputTexel(vec4(etalonne(brume(c, vW)), 1.)); }` });
  }
  // y : hauteur ; front : jusqu'où elle s'étale depuis la cheminée ; force de sa lueur ; prochaine hauteur et force du trait d'alerte
  regle(y, front, force, prochaine = -9, alerte = 0) { const u = this.u; this.y = y; this.front = front; this.on = front > 0.2 && y > this.seuil; this.o.visible = this.on; this.o.position.y = y; this.m.uniforms.uFront.value = front; u.uLave.value.set(y, front, this.on ? force : 0, prochaine); u.uAlerte.value = alerte; }
  sous(x, z) { return this.on && Math.hypot(x - this.foyer[0], z - this.foyer[1]) < this.front - 0.6; } // la lave est arrivée ici ?
  dans(x, y, z) { return (y < this.y && this.sous(x, z)) || this.trous.some((t) => Math.abs(x - t[0]) < t[3] && Math.abs(z - t[2]) < t[4] && y < t[1] && y > t[1] - 1.5); }
  // une petite mare (l'âtre de la cheminée, le cratère du volcan) ; brule : on se brûle dedans même quand la grande lave dort
  mare(w, d, x, y, z, brule = false) { if (brule) this.trous.push([x, y, z, w / 2, d / 2]); const m = this.matiere(99), o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); o.position.set(x, y, z); this.level.root.add(o); this.level.jetables.push(m); return o; }
}
