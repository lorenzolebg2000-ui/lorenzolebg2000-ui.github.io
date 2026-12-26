// Inscriptions sur les murs : au sang (elles dégoulinent) ou à la peinture. Tout tient dans une seule image et un seul objet.
import * as THREE from 'three';
import { G, GLSL } from '../core/materials.js';
import { LAMPES, REFLETS, COULEURS } from './sang.js';
const v3 = (a) => `vec3(${a.map((x) => x.toFixed(4)).join(',')})`;
export async function policesHorreur() { try { await Promise.all(['40px Creepster', '40px Nosifer'].map((f) => document.fonts.load(f, 'AÉéàBe'))); } catch { /* police de secours */ } }
// liste : [texte, x, y, z, ry, hauteur, encre (0 sang, 1 peinture sombre, 2 peinture claire), penché]
export function ecrits(level, liste, { coton = false } = {}) {
  if (!liste?.length) return null; const W = 2048, H = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: false }); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  let x = 6, y = 6, rang = 0, s = 7; const rnd = (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (b - a) * (s / 2147483647); }, P = [], N = [], U = [], L = [], E = [], I = [], col = new THREE.Color(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3();
  const tries = liste.map((t) => ({ t, px: Math.round(Math.min(104, 46 + t[5] * 80)) })).sort((a, b) => b.px - a.px);
  for (const { t: [txt, tx, ty, tz, ry, haut, encre = 0, rz = 0], px } of tries) {
    const sang = encre === 0; c.font = `${px}px ${sang ? 'Nosifer, Creepster' : 'Creepster'}, Impact, sans-serif`; let w = Math.ceil(c.measureText(txt).width) + 24, k = 1; if (w > W - 12) { k = (W - 12) / w; w = W - 12; } const h = Math.ceil(px * (sang ? 1.95 : 1.4)); if (x + w > W - 6) { x = 6; y += rang + 8; rang = 0; } if (y + h > H - 6) break; rang = Math.max(rang, h);
    c.save(); c.translate(x + 12, y + px * 1.08); c.scale(k, 1); c.fillStyle = '#fff'; if (sang) { // chaque lettre un peu de travers, puis des coulures
      let a = 0; for (const l of txt) { const wl = c.measureText(l).width; c.save(); c.translate(a + wl / 2, 0); c.rotate(rnd(-0.07, 0.07)); c.scale(rnd(0.93, 1.05), rnd(0.92, 1.1)); c.fillText(l, -wl / 2, 0); c.restore(); if (l !== ' ') for (let i = 0; i < 2; i++) if (rnd() < 0.62) { const cx = a + wl * rnd(0.2, 0.8), g = px * rnd(0.018, 0.04), long = px * rnd(0.12, 0.7); const gr = c.createLinearGradient(0, -px * 0.1, 0, long); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.75, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,.95)'); c.fillStyle = gr; c.beginPath(); c.moveTo(cx - g, -px * 0.12); c.lineTo(cx - g * 0.45, long); c.arc(cx, long, g * 0.95, Math.PI, 0, true); c.lineTo(cx + g, -px * 0.12); c.fill(); c.fillStyle = '#fff'; } a += wl; }
    } else c.fillText(txt, 0, 0); c.restore();
    // un rectangle posé à 8 mm du mur
    const hm = haut * h / px, wm = haut * w / px / k * 1, i0 = P.length / 3, dy = sang ? -hm * 0.13 : 0; q.setFromEuler(e.set(0, ry, rz)); const n = v.set(0, 0, 1).applyQuaternion(q).clone(); level.game.world.lightAt(new THREE.Vector3(tx, ty, tz).addScaledVector(n, 0.45), col);
    for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { v.set(a * wm, b * hm + dy, 0.008).applyQuaternion(q); P.push(tx + v.x, ty + v.y, tz + v.z); N.push(n.x, n.y, n.z); U.push((x + (a + 0.5) * w) / W, 1 - (y + (0.5 - b) * h) / H); L.push(col.r, col.g, col.b); E.push(encre); } I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); x += w + 8;
  }
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['aLum', L, 3], ['aEncre', E, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { uTime: G.uTime, uFogA: G.uFogA, uFogB: G.uFogB, uFogD: G.uFogD, uFogMax: G.uFogMax, uGrade: G.uGrade, uPlonge: G.uPlonge, uSky: G.uSky, uGround: G.uGround, uSun: G.uSun, uSunDir: G.uSunDir, uProbe: { value: new THREE.Vector3(1, 1, 1) }, ...LAMPES, map: { value: t } },
    vertexShader: 'attribute vec3 aLum; attribute float aEncre; varying vec2 vUv; varying vec3 vW, vN, vL; varying float vE; void main(){ vUv = uv; vL = aLum; vE = aEncre; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec3 vW, vN, vL; varying float vE; ${GLSL.common} ${GLSL.light} ${REFLETS}
      void main(){ float a = texture2D(map, vUv).a, g = bruit(vUv*vec2(420.,210.)), g2 = bruit(vUv*vec2(90.,45.) + 3.); vec3 n = normalize(vN), v = normalize(cameraPosition - vW), alb; float gl = 0.;
        if(vE < .5){ ${coton ? 'alb = mix(vec3(.75,.7,.6), vec3(.5,.42,.36), g2);' : `alb = mix(${v3(COULEURS.sec)}, ${v3(COULEURS.epais)}, .35 + .5*g2)*1.6; gl = .25;`} a = smoothstep(.12, .62, a)*(.72 + .28*g2); } else { alb = vE < 1.5 ? vec3(.03,.032,.034) : vec3(.62,.6,.52); a = smoothstep(.3,.6,a)*smoothstep(.18,.42,g*.55 + g2*.6)*.88; } // peinture écaillée
        vec3 col = alb*(vL*1.15 + .012) + gl*reflets(vW, n, v, 40.)*.4; float alpha = a; if(alpha < .01) discard; ${GLSL.end} }` });
  const o = new THREE.Mesh(g, m); o.renderOrder = 2; o.matrixAutoUpdate = false; level.jetables.push(t, m); level.root.add(o); return o;
}
