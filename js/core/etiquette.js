// Au-dessus des têtes : le pseudo, le niveau, les badges VIP, OG et YOUTUBER, le tag « Owner » arc-en-ciel des créateurs, et un haut-parleur quand on parle.
import * as THREE from 'three';
import { G, GLSL, glow } from './materials.js';
import { Dessin, police, rond, COUL, FORT, TITRE } from './ui3d.js';
const PLAN = Object.assign(new THREE.PlaneGeometry(1, 1), { garde: true }), cache = {};
const toile = (nom, w, h, f) => (cache[nom] ??= (() => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = c.lineCap = 'round'; f(c, w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; })());
// couronne + mot : blanc = ce que l'arc-en-ciel remplit, noir = le contour
const motOwner = () => toile('owner', 512, 128, (c, w, h) => {
  const f = () => { c.beginPath(); c.moveTo(24, 92); c.lineTo(16, 44); c.lineTo(42, 64); c.lineTo(60, 30); c.lineTo(78, 64); c.lineTo(104, 44); c.lineTo(96, 92); c.closePath(); }; c.strokeStyle = '#000'; c.lineWidth = 22; f(); c.stroke(); c.font = police(TITRE, 96); c.lineWidth = 24; c.strokeText('OWNER', w * 0.61, h * 0.54); c.fillStyle = '#fff'; f(); c.fill(); c.fillText('OWNER', w * 0.61, h * 0.54);
});
// l'arc-en-ciel défile, avec un reflet qui passe de temps en temps
function arcEnCiel() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: motOwner() }, uTime: G.uTime }, vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec2 vU; varying vec3 vW; uniform sampler2D map; uniform float uTime; vec3 hue(float h){ return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); }
      void main(){ vec4 t = texture2D(map, vU); if(t.a < .02) discard; vec3 c = mix(hue(vU.x*1.15 + vU.y*.12 - uTime*.32), vec3(1.), .16); float r = fract(uTime*.28)*2.6 - .6; c += vec3(.75)*smoothstep(.09, .0, abs(vU.x + vU.y*.16 - r)); c = mix(vec3(.035,.02,.09), pow(c, vec3(1.6))*1.25, smoothstep(.25,.75,t.r/max(t.a,.01))); gl_FragColor = linearToOutputTexel(vec4(c, t.a)); }` });
}
const hp = (nom, f) => toile(nom, 96, 96, (c) => { c.strokeStyle = 'rgba(20,18,48,.95)'; const d = () => { c.beginPath(); c.moveTo(14, 38); c.lineTo(30, 38); c.lineTo(50, 20); c.lineTo(50, 76); c.lineTo(30, 58); c.lineTo(14, 58); c.closePath(); }, o = () => { for (const r of [14, 26]) { c.beginPath(); c.arc(54, 48, r, -0.9, 0.9); c.stroke(); } }; f(c, d, o); });
const parle = () => hp('parle', (c, d, o) => { c.lineWidth = 17; d(); c.stroke(); o(); c.strokeStyle = c.fillStyle = '#fff'; d(); c.fill(); c.lineWidth = 7; o(); }), coupe = () => hp('coupe', (c, d) => { c.lineWidth = 17; d(); c.stroke(); const x = () => { c.beginPath(); c.moveTo(62, 36); c.lineTo(84, 60); c.moveTo(84, 36); c.lineTo(62, 60); c.stroke(); }; x(); c.strokeStyle = c.fillStyle = '#fff'; d(); c.fill(); c.lineWidth = 8; x(); });

// dans le miroir, l'étiquette doit être dessinée avant le mur, avec les objets opaques : elle se mélange donc à la main
const enMiroir = (m) => Object.assign(m, { transparent: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
export class Etiquette extends THREE.Group {
  constructor({ ordre = 0, miroir = false } = {}) { super(); this.pan = new Dessin({ w: 1.22, h: 0.18, px: 576 }); this.add(this.pan); this.ordre = ordre; this.pan.renderOrder = ordre; this.miroir = miroir; if (miroir) enMiroir(this.pan.material); this.l = 0.4; this.v = 0; this.sig = ''; }
  // i : { nom, couleur, rang, vip, og, yt, createur }
  regle(i) {
    const s = [i.nom, i.couleur, i.rang, !!i.vip, !!i.og, !!i.yt, !!i.createur].join('|'); if (s === this.sig) return; this.sig = s;
    this.pan.refait((c, W, H) => {
      const niv = i.rang ? `Niv. ${i.rang}` : '', P1 = 46, P2 = 30; c.font = police(FORT, P2); const ln = niv ? c.measureText(niv).width + 26 : 0, lv = i.vip ? 98 : 0, lo = i.og ? 62 : 0, ly = i.yt ? 140 : 0; let px = P1; do { c.font = police(FORT, px); px -= 2; } while (c.measureText(i.nom).width > W - 60 - ln - lv - lo - ly); const lm = c.measureText(i.nom).width, w = lm + 44 + ln + lv + lo + ly; this.l = w / W * 1.22; let x = (W - w) / 2;
      c.fillStyle = 'rgba(28,26,64,.72)'; rond(c, x, 6, w, H - 12, 28); c.fill(); if (i.createur) { c.lineWidth = 5; c.strokeStyle = COUL.or; c.stroke(); } c.textAlign = 'left'; c.fillStyle = i.couleur || COUL.creme; c.fillText(i.nom, x += 22, H / 2 + 3); x += lm;
      if (niv) { c.fillStyle = 'rgba(255,244,220,.16)'; rond(c, x + 12, 19, ln - 2, H - 38, 16); c.fill(); c.font = police(FORT, P2); c.fillStyle = COUL.or; c.fillText(niv, x + 24, H / 2 + 2); x += ln; }
      if (i.vip) { const g = c.createLinearGradient(x + 14, 0, x + lv, H); g.addColorStop(0, '#a45bff'); g.addColorStop(0.55, '#5a1fb8'); g.addColorStop(1, '#3b0f86'); c.fillStyle = g; rond(c, x + 14, 17, lv - 6, H - 34, 14); c.fill(); c.lineWidth = 3; c.strokeStyle = '#ffd45a'; c.stroke(); const a = x + 24, y = H / 2; c.fillStyle = '#ffd45a'; c.beginPath(); c.moveTo(a, y + 10); c.lineTo(a - 3, y - 8); c.lineTo(a + 6, y); c.lineTo(a + 12, y - 12); c.lineTo(a + 18, y); c.lineTo(a + 27, y - 8); c.lineTo(a + 24, y + 10); c.closePath(); c.fill(); c.font = police(TITRE, 29); c.fillText('VIP', a + 32, y + 2); x += lv; }
      if (i.og) { const g = c.createLinearGradient(0, 18, 0, H - 18); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#ffc02e'); g.addColorStop(1, '#c97a08'); c.fillStyle = g; rond(c, x + 14, 17, lo - 6, H - 34, 14); c.fill(); c.font = police(TITRE, 34); c.fillStyle = '#4a2600'; c.fillText('OG', x + 21, H / 2 + 3); x += lo; }
      if (i.yt) { const g = c.createLinearGradient(x, 0, x + ly, 0); g.addColorStop(0, '#ff2f4e'); g.addColorStop(1, '#8a2be8'); c.fillStyle = g; rond(c, x + 14, 17, ly - 6, H - 34, 14); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 31, H / 2, 8, 0, 7); c.fill(); c.fillStyle = '#ff2038'; c.beginPath(); c.arc(x + 31, H / 2, 5, 0, 7); c.fill(); c.font = police(TITRE, 22); c.fillStyle = '#fff'; c.fillText('YOUTUBER', x + 44, H / 2 + 2, ly - 42); } c.textAlign = 'center';
    });
    if (i.createur && !this.owner) { this.owner = new THREE.Mesh(PLAN, arcEnCiel()); if (this.miroir) enMiroir(this.owner.material); this.owner.scale.set(0.72, 0.18, 1); this.owner.position.y = 0.165; this.owner.renderOrder = this.ordre + 1; this.add(this.owner); } if (this.owner) this.owner.visible = !!i.createur;
  }
  // e : 0 rien, 1 micro ouvert, 2 coupé par nous ; f : force de la voix (0 à 1)
  voix(e, f = 0) {
    if (!e && !this.ico) return; if (!this.ico) { this.ico = new THREE.Mesh(PLAN, glow({ map: parle(), fog: false })); if (this.miroir) enMiroir(this.ico.material); this.ico.renderOrder = this.ordre + 1; this.add(this.ico); } this.ico.visible = e > 0; if (!e) return; const u = this.ico.material.uniforms, on = f > 0.1; this.v += ((e === 1 && f > 0.1 ? Math.min(1, 0.35 + f) : 0) - this.v) * (on ? 0.5 : 0.12); u.map.value = e === 2 ? coupe() : parle(); u.uColor.value.set(e === 2 ? 0xff7b6b : this.v > 0.08 ? 0x8dff8a : 0xc3bdf2); u.uOp.value = e === 2 ? 0.95 : 0.55 + 0.45 * Math.min(1, this.v * 2); this.ico.scale.setScalar(0.17 + this.v * 0.07); this.ico.position.set(this.l / 2 + 0.11, 0, 0.002);
  }
  dispose() { this.removeFromParent(); this.pan.dispose(); this.owner?.material.dispose(); this.ico?.material.dispose(); }
}
