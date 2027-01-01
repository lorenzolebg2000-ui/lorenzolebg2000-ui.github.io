// La bête du mode « Be The Monster » : pelage sale et mouillé, flanc ouvert, gueule qui s'ouvre, yeux qui brillent dans le noir.
import * as THREE from 'three';
import { Avatar, prepare, ready } from '../core/avatar.js';
import { G, GLSL, glow, dyn } from '../core/materials.js';
import { glb, texture } from '../core/level.js';
import { LAMPES, REFLETS, COULEURS } from './sang.js';
import { PEAUX } from './peaux.js';
import { pelageBucheron } from './bucheron.js';
import { Scie } from './scie.js';
const v3 = (a) => `vec3(${a.map((x) => x.toFixed(4)).join(',')})`, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
export const ECHELLE = 1.5; // la bête fait deux fois la taille d'un doudou
let TEX = null; const halos = {};
// halo des yeux : cœur blanc, puis la couleur de l'œil
function halo(c) { return (halos[c] ??= (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32), k = new THREE.Color(c), h = {}; k.getHSL(h); const t = (l, a) => { const [r, v, b] = new THREE.Color().setHSL(h.h, h.s, l).toArray().map((q) => Math.round(255 * Math.min(1, Math.max(0, q) ** 0.4545))); return `rgba(${r},${v},${b},${a})`; }; g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, t(0.68, 0.65)); g.addColorStop(0.5, t(0.54, 0.16)); g.addColorStop(1, t(0.5, 0)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const m = new THREE.CanvasTexture(cv); m.colorSpace = THREE.SRGBColorSpace; return m; })()); }
export async function chargeBete() {
  if (!TEX) TEX = { poil: await texture('textures/poil.jpg', { srgb: false }), chair: await texture('textures/chair.jpg'), ecorce: await texture('textures/relief_bois.jpg', { srgb: false }) };
  await Promise.all(['monstre', 'bucheron'].map(async (nom) => { if (ready(nom)) return; const g = await glb(`modeles/${nom}.glb`); let m = null; g.scene.traverse((o) => { if (o.isMesh) m = o; }); m.geometry.garde = true; if (!ready(nom)) prepare(m.geometry, nom); }));
  return TEX;
}
export function pelageBete(peau = PEAUX.bete) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: G.uTime, uFogA: G.uFogA, uFogB: G.uFogB, uFogD: G.uFogD, uFogMax: G.uFogMax, uGrade: G.uGrade, uPlonge: G.uPlonge, uSky: G.uSky, uGround: G.uGround, uSun: G.uSun, uSunDir: G.uSunDir, uProbe: { value: V(1, 1, 1) }, ...LAMPES,
      tPoil: { value: TEX.poil }, tChair: { value: TEX.chair }, uFur: { value: new THREE.Color(peau.fur) }, uPeau: { value: V(...peau.peau) }, uVeine: { value: V(...(peau.veine || [0, 0, 0])) }, uVk: { value: peau.vk || 0 }, uRoche: { value: peau.roche || 0 }, uSang: { value: 0.35 }, uYeux: { value: 1 }, uOeil: { value: new THREE.Color(peau.oeil) }, uLid: { value: 0.2 }, uMouth: { value: 0 }, uFlash: { value: 0 }, uHideHead: { value: 0 }, uCoton: { value: 0 } },
    vertexShader: /* glsl */`
      attribute float _part, _ao; varying vec3 vW, vN, vR, vM; varying float vPart, vAo; uniform float uHideHead;
      #include <common>
      #include <skinning_pars_vertex>
      void main(){ vPart = _part; vAo = _ao; vR = position; vM = normal;
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        vec3 transformed = position;
        #include <skinning_vertex>
        vN = normalize(mat3(modelMatrix)*objectNormal); vec4 w = modelMatrix*vec4(transformed,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w;
        if(uHideHead > .5 && (_part < .5 || (_part > 3.5 && _part < 9.5) || _part > 12.5)) gl_Position = vec4(2.,2.,2.,1.); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D tPoil, tChair; uniform vec3 uFur, uOeil, uPeau, uVeine; uniform float uVk, uRoche, uSang, uYeux, uLid, uFlash, uCoton; varying vec3 vW, vN, vR, vM; varying float vPart, vAo;
      ${GLSL.common} ${GLSL.light} ${REFLETS}
      void main(){
        vec3 n = normalize(vN), v = normalize(cameraPosition - vW), p = vR, m = abs(normalize(vM)), emi = vec3(0.), alb; int part = int(vPart + .5); float ao = vAo, bo = .22, gl = .3, dur = 26., sang = 0., nb = bruit(p.xy*11. + p.z*7.)*.6 + bruit(p.yz*27. - p.x*9.)*.4;
        float net = clamp(1.15 - length(fwidth(p))*95., 0., 1.); vec3 lisse = n; bool tete = part==0, corps = part==1, main_ = part==2 || part==3, machoire = part==7;
        if(part==4 || part==5){ vec3 c = vec3(part==4 ? -.061 : .061, .014, -.098), e = normalize(p - c); float r = length(e.xy*vec2(1.,.9)), fente = smoothstep(.2, .1, abs(e.x)*(1.6 + 2.2*abs(e.y))); alb = vec3(.02); vec3 iris = mix(mix(uOeil, vec3(1.), .5), uOeil, smoothstep(.1,.75,r)); iris *= .75 + .5*bruit(vec2(atan(e.y,e.x)*5., r*4.)); emi = iris*(1.-fente)*smoothstep(1.,.62,r)*2.4*uYeux; emi += smoothstep(.13,.07,length(e.xy - vec2(-.25,.3)))*uProbe*.7; if(e.y > mix(.8,-.7,uLid) - abs(e.x)*.25 || e.z > 0.){ alb = uFur*.25; emi = vec3(0.); } gl = .5; dur = 60.; }
        else if(part==8 || part==9){ float d = part==8 ? smoothstep(-.074,-.115,p.y) : smoothstep(-.114,-.078,p.y); alb = mix(mix(vec3(.16,.075,.03), vec3(.62,.52,.34), d), vec3(.05,.04,.04), uRoche)*(.75 + .4*nb); emi += uVeine*uRoche*(1. - d)*.9; gl = .8; dur = 70.; sang = uSang*(1.25 - .75*d) - .15; }
        else if(part==10 || part==11){ float d = smoothstep(-.14, -.235, p.z + abs(p.y)*.12); alb = mix(vec3(.1,.07,.05), vec3(.025,.02,.02), d)*(.7 + .6*nb); emi += uVeine*uRoche*(1. - d)*1.3*(.5 + nb); gl = .9; dur = 60.; sang = uSang*1.25 - .1; }
        else if(part==12 || part==14){ alb = mix(vec3(.30,.22,.13), vec3(.55,.47,.34), smoothstep(.3,.7,nb))*(.55 + .45*ao); alb = mix(alb, vec3(.03,.024,.022), uRoche); emi += uVeine*uRoche*smoothstep(.62,.9,nb)*1.6; gl = .35; dur = 34.; sang = uSang*.6; }
        else if(part==13 || part==15){ alb = texture2D(tChair, p.xz*7. + p.y*3.).rgb*vec3(.8,.55,.6); gl = 1.; dur = 60.; sang = uSang*.7; }
        else {
          bool trou = tete && p.y < -.064 && abs(p.x) < .062 && p.z < .13 && p.z > -.27 || machoire && p.y > -.128 && p.y < -.09 && abs(p.x) < .0605 && p.z < .06; vec3 k = (p - vec3(-.19,-.345,.06))/vec3(.112,.152,.147); float plaie = corps ? length(k) : 9.; 
          vec2 ux = vec2(p.z, -p.y)*3.4, uz = vec2(p.x, -p.y)*3.4; if(main_){ ux = vec2(p.y, p.z)*4.; uz = ux; } float w = pow(m.z + m.y*.6, 3.); w = w/(w + pow(m.x, 3.) + .001); float h = mix(texture2D(tPoil, ux).r, texture2D(tPoil, uz + .37).r, main_ ? 0. : w);
          float ras = tete ? smoothstep(.0, -.12, p.z)*.75 : main_ ? .55 + .45*smoothstep(-.03, -.08, p.z) : corps ? .55*smoothstep(-.02,-.06,p.z)*step(abs(p.x),.2)*step(p.y,-.12) : .35; // endroits presque sans poils : peau nue
          vec3 peau = uPeau*(.65 + .7*nb); alb = mix(uFur*(.22 + 2.6*h*h)*(.7 + .6*nb), peau, ras); n = normalize(mix(n, bosse(vW, n, mix(h*.013, nb*.009, ras)), net)); gl = mix(.3, .42, ras); dur = mix(22., 34., ras);
          if(tete){ float o = min(length((p.xy - vec2(.062,.014))*vec2(1.,1.25)), length((p.xy - vec2(-.062,.014))*vec2(1.,1.25))); alb *= mix(1., .16, smoothstep(.05,.03,o)*step(p.z,-.05)); if(p.z < -.262 && p.y > -.04) { alb = vec3(.018,.012,.012); gl = .8; dur = 40.; } float na = smoothstep(.012,.005,length(vec2(abs(p.x) - .02, p.y + .016)))*step(p.z,-.285); alb *= 1. - .9*na; }
          if(corps){ float cx = abs(p.x - .012*sin(p.y*40.)); float fil = smoothstep(.007,.003,cx)*step(p.z,.03)*step(-.62,p.y)*step(p.y,-.13); float pt = smoothstep(.0045,.002,abs(fract(p.y*26.) - .5)/26.)*smoothstep(.034,.03,cx + .006*sin(p.y*90.))*step(p.z,.03)*step(-.6,p.y)*step(p.y,-.15); alb = mix(alb, vec3(.012,.004,.004), fil*.9); alb = mix(alb, vec3(.35,.3,.22)*(.4+.6*nb), pt); } // grosse couture sur le ventre
          float bord = smoothstep(1.16, 1.02, plaie); alb = mix(alb, vec3(.09,.008,.008), bord*(1. - step(plaie, 1.012))); sang = max(sang, bord*.9);
          if(trou || plaie < 1.012){ vec3 t = texture2D(tChair, p.zy*4.5 + p.x*2.).rgb; alb = t*mix(.62, .3, smoothstep(1., .75, plaie)); if(trou) alb = t*vec3(.55,.35,.4)*smoothstep(.12,-.06,p.z); n = bosse(vW, normalize(vN), t.r*.01); bo = .8; gl = 1.; dur = 55.; ao *= .85; if(uCoton > .5){ alb = vec3(.75,.7,.6)*(.6 + .5*nb); gl = 0.; } sang *= .4; }
          else { float z = tete ? smoothstep(.05,-.13,p.z)*.9 + .25 : machoire ? 1.15 : main_ ? 1.2 : smoothstep(.12,-.02,p.z)*.75 + smoothstep(-.35,-.62,p.y)*step(.3,abs(p.x))*.8 + .12; sang = max(sang, uSang*z); }
          if(uVk > .01){ // fissures d'où sort la lumière
            float f1 = abs(bruit(p.xy*8.5 + p.z*6.5 + 3.) - .5), f2 = abs(bruit(p.yz*13. - p.x*7. + 11.) - .5), f3 = min(f1, f2*1.25), pul = .7 + .3*sin(uTime*2.1 + p.y*8. + nb*5.), dans = plaie < 1.012 || trou ? 1. : 0.;
            alb = mix(alb, mix(vec3(.012,.009,.008), vec3(.075,.052,.045), nb*nb*1.6), uRoche*(1. - dans)); if(uRoche > .5){ n = normalize(mix(n, bosse(vW, n, smoothstep(.0,.09,f3)*.012 + nb*.004), net)); gl = mix(gl, .5, 1. - dans); }
            float l = smoothstep(.05,.012,f3), h = smoothstep(.17,.0,f3); emi += (uVeine*(l*2.1 + h*h*.35) + vec3(1.,.8,.45)*uRoche*smoothstep(.02,.0,f3)*1.1)*uVk*pul*(1. - dans)*(1. - .85*smoothstep(.55,.8,bruit(p.xz*5. + p.y*4.))*(1. - uRoche*.4)); 
            if(uRoche > .5 && dans > .5){ float m = bruit(p.xy*16. + vec2(0., uTime*.35)) *.6 + bruit(p.yz*31. - uTime*.2)*.4; emi += mix(vec3(.5,.05,.0), vec3(1.6,.72,.12), smoothstep(.3,.75,m))*(trou ? .55 : 1.1); alb = vec3(.02); } // au fond : de la lave
          }
        }
        if(uCoton < .5 && sang > .01){ float s = smoothstep(1.02 - sang, 1.2 - sang, nb*.9 + .1*bruit(p.xz*60.)); alb = mix(alb, mix(${v3(COULEURS.fin)}, ${v3(COULEURS.epais)}, smoothstep(.2,1.,s + sang*.4)), s*.94); gl = mix(gl, 1.15, s); dur = mix(dur, 62., s); }
        ao = mix(.3, 1., ao); vec3 nr = normalize(mix(lisse, n, bo)); vec3 li = lumiere(normalize(mix(lisse, n, .7)))*ao; float nv = max(dot(normalize(mix(lisse, n, .35)), v), 0.), fr = pow(1. - nv, 3.5); vec3 col = alb*li + fr*(.04 + .16*gl)*(uSky*uProbe + uFogA*.2)*ao*(.4 + .6*net) + gl*reflets(vW, nr, v, dur)*ao*.55 + emi; vec3 h2 = normalize(v + uSunDir); col += gl*.35*pow(max(dot(nr, h2), 0.), dur*2.)*uSun*uProbe*ao;
        col = mix(col, vec3(.6,.02,.01), uFlash*.5); float alpha = 1.; ${GLSL.end} }`,
  });
}

export class Bete {
  constructor(game, { local = false, peau = 'bete' } = {}) {
    const X = this.X = PEAUX[peau] || PEAUX.bete; this.peau = PEAUX[peau] ? peau : 'bete'; this.game = game; const av = this.av = new Avatar({ modele: X.modele || 'monstre', material: X.modele ? pelageBucheron(X, TEX) : pelageBete(X), local }); if (X.cornes) this.parure(X); if (X.scie) this.scie = new Scie(game, av, local); av.scale = ECHELLE; av.lids = 0.12; this.local = local; this.ouvre = 0; this.rage = 0; this.t = Math.random() * 9; this.sangV = 0.35; this.dSouffle = 2;
    if (!local) { this.lueurs = [0, 1].map(() => { const h = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glow({ map: halo(X.oeil), additive: true, opacity: 0.8 })); h.renderOrder = 6; av.root.add(h); return h; }); }
    av.material.uniforms.uCoton.value = game.level?.coton ? 1 : 0; game.scene.add(av.root); game.sonde(av);
  }
  get head() { return this.av.head; }
  // grandes cornes et épines du Démon de Lave
  parure(X) {
    const av = this.av, u = av.material.uniforms, m = this.mCornes = dyn({ color: 0x16100e, gloss: 0.5, rim: 0.12, uniforms: { uVeine: u.uVeine, uProbe: u.uProbe }, chunk: { pars: 'uniform vec3 uVeine;', main: 'float k = vUv.y, r = bruit(vec2(vUv.x*9., k*26.)); alb *= .55 + .9*r*smoothstep(.0,.03,abs(fract(k*13. + r*.5) - .5)); emi += uVeine*(smoothstep(.5,1.,k)*1.5 + smoothstep(.03,.0,abs(fract(k*13. + r*.5) - .5))*smoothstep(.1,.5,k)*.9)*(.75 + .25*sin(uTime*2.3 + k*5.)) + vec3(1.,.75,.35)*smoothstep(.82,1.,k)*1.1;' } });
    void X; for (const s of [-1, 1]) { av.anchor.tete.add(new THREE.Mesh(corne('tete' + s, [[0.085 * s, 0.13, 0.03], [0.17 * s, 0.25, 0.045], [0.265 * s, 0.33, -0.01], [0.27 * s, 0.43, -0.13], [0.2 * s, 0.47, -0.22]], 0.046), m)); av.anchor.dos.add(new THREE.Mesh(corne('ep' + s, [[0.2 * s, 0.03, 0.16], [0.3 * s, 0.14, 0.24], [0.33 * s, 0.27, 0.27]], 0.036), m)); }
    [[-0.02, 0.21, 0.2], [-0.16, 0.24, 0.22], [-0.31, 0.24, 0.17]].forEach(([y, z, l], i) => av.anchor.dos.add(new THREE.Mesh(corne('dos' + i, [[0, y, z - 0.05], [0, y + l * 0.45, z + l * 0.55], [0, y + l * 1.15, z + l * 0.8]], 0.04 - i * 0.005), m))); this.braises = 0;
  }
  // la bûche du dessus manque pendant « s » secondes (Le Bûcheron)
  sansBuche(s) { this.buche = this.game.time + s; }
  // gueule grande ouverte pendant « d » secondes
  gronde(d = 1.4, k = 1) { this.rage = d; this.rageK = k; }
  mord() { this.rage = 0.5; this.rageK = 1; this.coup = 0.5; }
  tache(k) { this.sangV = Math.min(1, this.sangV + k); }
  update(dt) { // les positions de la tête et des mains ont déjà été données à l'avatar
    const av = this.av, u = av.material.uniforms; this.t += dt; this.rage = Math.max(0, this.rage - dt); this.coup = Math.max(0, (this.coup || 0) - dt); const cap = Math.min(1, this.vueProche || 0); let but = 0.1 + 0.05 * Math.sin(this.t * 2.1) + cap * 0.45; if (this.rage > 0) but = (0.84 + 0.05 * Math.sin(this.t * 34)) * (this.rageK || 1); if (this.coup > 0) but = 0.5 + 0.5 * Math.cos(this.t * 26); av.gueule += (but - av.gueule) * Math.min(1, dt * (this.rage > 0 ? 13 : 5)); u.uSang.value += (this.sangV - u.uSang.value) * Math.min(1, dt * 1.5); if (u.uBuche) u.uBuche.value = this.game.time < (this.buche || 0) ? 0 : 1;
    av.update(dt); this.scie?.update(dt); if (this.mCornes && av.root.visible && (this.braises -= dt) < 0) { this.braises = 0.09 + Math.random() * 0.12; _a.set((Math.random() - 0.5) * 0.5, -0.1 - Math.random() * 0.6, 0.1 + (Math.random() - 0.5) * 0.4).applyQuaternion(av.bodyQuat).multiplyScalar(av.scale).add(av.head); this.game.fx.spawn(_a, _b.set((Math.random() - 0.5) * 0.3, 0.5 + Math.random() * 0.7, (Math.random() - 0.5) * 0.3), { sorte: 0, vie: 0.9 + Math.random() * 0.8, taille: 0.012 + Math.random() * 0.014, couleur: Math.random() < 0.5 ? 0xffa02a : 0xff5a10 }); }
    if (this.lueurs) { const c = this.game.camera, m = av.bones[0].matrixWorld; c.getWorldPosition(_b); for (const i of [0, 1]) { const h = this.lueurs[i], o = u.uLid.value > 0.6 ? 0 : 1; _a.copy(av.K.oeil); if (!i) _a.x = -_a.x; _a.applyMatrix4(m); h.position.copy(_a); const d = _a.distanceTo(_b); _a.set(0, 0, -1).applyQuaternion(av.quat); const f = Math.max(0, _a.dot(_b.sub(h.position).normalize())); c.getWorldPosition(_b); h.lookAt(_b); h.scale.setScalar(Math.min(1.1, 0.13 + d * 0.03)); h.material.uniforms.uOp.value = (this.X.modele ? 0.6 : 1) * o * u.uYeux.value * Math.min(1, f * 2.2) * Math.min(0.9, 0.22 + d * 0.06); h.visible = f > 0.02 && o > 0; } }
  }
  montre(on) { this.av.root.visible = on; }
  dispose() { this.game.oteSonde(this.av); if (this.lueurs) for (const h of this.lueurs) { h.geometry.dispose(); h.material.dispose(); } this.mCornes?.dispose(); this.scie?.dispose(); this.av.dispose(); }
}
// corne : un tube qui suit une courbe et finit en pointe (v va de 0 à la base à 1 au bout)
const cornes = {};
function corne(cle, pts, r0, n = 14, m = 9) {
  return (cornes[cle] ??= (() => { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), F = c.computeFrenetFrames(n), P = [], U = [], I = [], p = V(); for (let i = 0; i <= n; i++) { const t = i / n, r = r0 * Math.pow(1 - t, 0.75) * (1 + 0.07 * Math.cos(t * 40)) + 0.0015; c.getPointAt(t, p); for (let j = 0; j <= m; j++) { const a = j / m * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r, N = F.normals[i], B = F.binormals[i]; P.push(p.x + N.x * x + B.x * y, p.y + N.y * x + B.y * y, p.z + N.z * x + B.z * y); U.push(j / m, t); if (i < n && j < m) { const k = i * (m + 1) + j; I.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.garde = true; return g; })());
}
