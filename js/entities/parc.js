// Le parc aquatique du lobby : l'eau du lagon et celle des toboggans, le grand escalier de la tour, le geyser du volcan, les ballons, et la liste des vingt toboggans déjà essayés.
import * as THREE from 'three';
import { G, GLSL, dyn } from '../core/materials.js';
import { SURFACES } from '../core/world.js';
import { COUL } from '../core/ui3d.js';
import { eau, IMMERGE } from './eau.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _v = V(), _d = V(), _w = V(), al = Math.random, POUSSEE = 7.5;
export const TOBOGGANS = ['Kamikaze', 'Tourbillon', 'Grand Tour', 'Tunnel du Requin', 'Serpent', 'Jumeau Rouge', 'Jumeau Bleu', 'Les Bosses', 'Grand Saut', 'Arc-en-ciel', 'Baleine', 'Éléphant', 'Canard', 'Volcan', 'Grenouille', 'Pastèque', 'Zèbre', 'Sucre d’orge', 'Abeille', 'Banane'], NB = TOBOGGANS.length;
// le lagon est rond : la teinte sous l'eau s'arrête au bord du bassin
export const LAGON = { pars: IMMERGE.pars, main: IMMERGE.main.replaceAll('vW.x > uRect.x && vW.z > uRect.y && vW.x < uRect.z && vW.z < uRect.w', 'distance(vW.xz, uRect.xy) < uRect.z') };
const brumeU = () => ({ uTime: G.uTime, uFogA: G.uFogA, uFogB: G.uFogB, uFogD: G.uFogD, uFogMax: G.uFogMax, uGrade: G.uGrade, uPlonge: G.uPlonge });
// l'eau qui descend dans les toboggans (dans le fichier, uv.y recule : 1 moins les mètres depuis le départ)
const filet = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: brumeU(),
  vertexShader: 'varying vec2 vU; varying vec3 vW, vN; void main(){ vU = uv; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader: `varying vec2 vU; varying vec3 vW, vN; ${GLSL.common}
    void main(){ float s = 1. - vU.y - uTime*3.4, x = vU.x + .05*sin(s*1.7); float n = bruit(vec2(x*5., s*1.15))*.6 + bruit(vec2(x*12. + 3., s*2.9))*.4; float ec = smoothstep(.56, .8, n); float b = smoothstep(0., .16, vU.x)*smoothstep(1., .84, vU.x); vec3 v = normalize(cameraPosition - vW); float f = pow(1. - abs(dot(normalize(vN), v)), 3.);
      vec3 c = mix(vec3(.45,.82,1.), vec3(1.), min(1., ec + f*.6)); gl_FragColor = linearToOutputTexel(vec4(etalonne(brume(c, vW)), (.16 + .5*ec + .3*f)*b)); }` });
// une colonne d'eau pleine de bulles qui montent
const bulles = (h, r) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...brumeU(), uH: { value: h }, uK: { value: 1 / (2 * Math.PI * r) } },
  vertexShader: 'varying vec2 vU; varying vec3 vW, vN; void main(){ vU = uv; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader: `varying vec2 vU; varying vec3 vW, vN; uniform float uH, uK; ${GLSL.common}
    void main(){ float a = 0.; for(int i=0;i<2;i++){ float n = 11. + float(i)*8.; vec2 q = vec2(vU.x*n + float(i)*.5, vU.y*uH*n*uK - uTime*(2.6 + float(i)*1.7)); vec2 c = vec2(mod(floor(q.x), n), floor(q.y)), f = fract(q) - .5; float h = hash(c + float(i)*7.3); f += (vec2(h, fract(h*17.3)) - .5)*.44; float r = .10 + .17*fract(h*31.7), d = length(f); a += step(.3, h)*(smoothstep(r, r - .06, d)*.3 + smoothstep(.055, 0., abs(d - r))*.75 + smoothstep(.05, .02, length(f - vec2(-r*.35, r*.35)))*.6); }
      float f = pow(1. - abs(dot(normalize(vN), normalize(cameraPosition - vW))), 1.6); vec3 c = mix(vec3(.18,.68,.95), vec3(1.), min(1., a*.85 + f*.35)); float haut = smoothstep(1., .97, vU.y); gl_FragColor = linearToOutputTexel(vec4(etalonne(brume(c, vW)), min(.92, .2 + .42*f + .6*a)*(.35 + .65*haut))); }` });
// un ballon de plage
function ballon(a, b) {
  const g = new THREE.SphereGeometry(0.27, 24, 12).toNonIndexed(), P = g.attributes.position, c = new Float32Array(P.count * 3), K = [a, 0xfff7e6, b, 0xfff7e6].map((h) => new THREE.Color(h)); for (let i = 0; i < P.count; i += 3) { _v.set(0, 0, 0); for (let k = 0; k < 3; k++) _v.add(_d.fromBufferAttribute(P, i + k)); const q = Math.abs(_v.y / 3) > 0.255 ? K[1] : K[Math.floor((Math.atan2(_v.z, _v.x) / Math.PI + 1) * 4 + 0.001) % 4]; for (let k = 0; k < 3; k++) c.set([q.r, q.g, q.b], (i + k) * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const o = new THREE.Group(), m = new THREE.Mesh(g, dyn({ vertexColors: true, gloss: 0.6, rim: 0.3 })); o.add(m); o.mesh = m; o.name = 'ballon'; return o;
}
export class Parc {
  // uE : réglages de l'eau partagés avec les matières du décor
  constructor(level, uE) {
    const L = this.level = level, g = this.game = level.game, W = g.world, l = L.at('lagon'), r = this.r = l.s.x; this.c = l.p; this.niv = l.p.y; uE.uNiv.value = l.p.y; uE.uRect.value.set(l.p.x, l.p.z, r + 0.25, 0); this.gt = 0; this.ec = 0; this.dedans = false; this.dit = false; this.essai = null; this.mouille = 0; this.f = 0;
    const s = this.surface = eau({ w: 1, d: 1, clair: 0xa6f2f4, fond: 0x16a3c4, ciel: 0xffffff, ciel2: 0xbfe4ff, opac: 0.36 }); s.geometry.dispose(); s.geometry = new THREE.RingGeometry(4.6, r - 0.02, 64, 6).rotateX(-Math.PI / 2); /* un anneau : le milieu est sous la tour, et de longs triangles fins sous la caméra se dessinent mal */ s.position.copy(l.p); L.root.add(s);
    W.water = [{ min: V(l.p.x - r, -2.6, l.p.z - r), max: V(l.p.x + r, 2, l.p.z + r), level: l.p.y }];
    const F = L.root.getObjectByName('A_film'); if (F) { F.material = filet(); F.matrixAutoUpdate = false; F.renderOrder = 5; L.jetables.push(F.material, F.geometry); this.film = F; }
    // le geyser du volcan : une colonne d'eau où l'on monte tout seul
    this.A = [1].map((i) => { const m = L.at('bulles' + i), h = m.s.y, q = m.s.x, o = new THREE.Mesh(new THREE.CylinderGeometry(q - 0.02, q - 0.02, h, 32, 1, true), bulles(h, q)); o.position.set(m.p.x, m.p.y + h / 2, m.p.z); o.renderOrder = 7; L.root.add(o); const t = eau({ w: 1, d: 1, clair: 0xc4f8ff, fond: 0x2fb4dc, opac: 0.5, force: 1.6 }); t.geometry.dispose(); t.geometry = new THREE.CircleGeometry(q - 0.03, 28).rotateX(-Math.PI / 2); t.position.set(m.p.x, m.p.y + h, m.p.z); L.root.add(t); const b = q * 0.94; W.water.push({ min: V(m.p.x - b, m.p.y, m.p.z - b), max: V(m.p.x + b, m.p.y + h + 1, m.p.z + b), level: m.p.y + h }); return { x: m.p.x, z: m.p.z, y: m.p.y, h, q, t }; });
    this.T = TOBOGGANS.map((nom, i) => ({ nom, i, d: L.at('dep' + (i + 1)).p, a: L.at('arr' + (i + 1)).p })); const E = L.at('escalier'); this.esc = { x: E.p.x, y: E.p.y, z: E.p.z, r0: E.s.x, h: E.s.y, r1: E.s.z };
  }
  // les ballons : on les attrape, ou on les pousse en marchant dedans ; ceux du lagon flottent
  ballons(lancables) { this.B = []; const c = this.c, L = [[0xff5a5f, 0x3fa9f5, -10.6, 0.5, -13.4], [0xffc42e, 0x38c98b, -15.2, 0.5, -9.4], [0x9b6bff, 0xff8a3c, c.x - 13.5, 0.2, c.z + 9.5], [0xff5a5f, 0xffc42e, c.x + 12, 0.2, c.z + 13.2], [0x3fa9f5, 0xff8ac0, c.x + 8.5, 0.2, c.z - 15.5], [0x38c98b, 0xff5a5f, c.x - 11.8, 0.2, c.z - 13.6]]; for (const [a, b, x, y, z] of L) { const o = lancables.ajoute(V(x, y, z), 'ballon', { r: 0.27, fait: ballon(a, b) }); o.son = 'rebond'; o.saute = 0.72; o.loin = 0.27; o.bas = 0.16; o.tp = 0; this.B.push(o); if (Math.hypot(x - c.x, z - c.z) < this.r) { o.position.set(x, this.niv, z); o.origine.copy(o.position); o.etat = 'vol'; lancables.ombre(o, null); } } }
  pousse(dt) { const g = this.game, P = g.player; for (const o of this.B || []) { o.tp -= dt; if (o.tp > 0 || (o.etat !== 'pose' && o.etat !== 'vol')) continue; _v.copy(o.position).sub(P.head); _v.y += 0.3; if (Math.abs(_v.y) > 0.75) continue; const l = Math.hypot(_v.x, _v.z), v = Math.hypot(P.v.x, P.v.z); if (l > 0.27 + 0.24 || v < 0.6 || _v.x * P.v.x + _v.z * P.v.z < 0) continue; o.tp = 0.3; _d.set(_v.x / Math.max(l, 0.05), 0, _v.z / Math.max(l, 0.05)).multiplyScalar(Math.min(7, 1.2 + v * 1.15)); _d.y = Math.min(4.5, 1 + v * 0.45); o.lache(_d); g.audio.play('rebond', { pos: o.position, vol: 0.4 }); } }
  // sur l'escalier tournant, à l'écran : tant qu'on avance sans regarder ailleurs, le regard tourne avec les marches (au casque, jamais)
  suit(dt) {
    const g = this.game, P = g.player, F = g.flat, E = this.esc; if (!F.on) return; const h = P.head, x = h.x - E.x, z = h.z - E.z, r = Math.hypot(x, z), y = P.feetY - E.y; if (r < E.r0 - 0.1 || r > E.r1 + 0.1 || y < -0.2 || y > E.h + 0.2) return; F.marche = true; // entre les deux rampes on marche : on ne les escalade pas
    if (F.tVu < 0.4 || P.airTime > 0.15 || P.water > 0 || (!F.k.av && F.joy.y < 0.3) || y < 0.06 || y > E.h - 0.05) return; const v = Math.hypot(P.v.x, P.v.z), s = (P.v.x * z - P.v.z * x) / r; if (v < 0.7 || Math.abs(s) < v * 0.5) return;
    if (P.groundNy > 0.99 && (Math.atan2(x, z) * 57.2958 - (y > 4.5 ? 15 : 195) + 726) % 360 > 36) return; // à un étage, seulement sur le palier entre deux volées
    const k = Math.sign(s), q = Math.max(-0.9, Math.min(0.9, ((E.r0 + E.r1) / 2 - r) * 1.6)), f = Math.min(1, (F.tVu - 0.4) / 0.4), d = Math.atan2(-(z * k + x * q), -(-x * k + z * q)) - F.yaw; // k = 1 : on monte
    F.yaw += s / r * f * dt + Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-6 * f * dt)); F.pitch += ((k > 0 ? 0.06 : -0.3) - F.pitch) * (1 - Math.exp(-1.6 * f * dt));
  }
  // avant la physique : la poussée des bulles
  avant(dt) {
    const P = this.game.player, h = P.head; this.monte = false; if (P.vole) return; this.suit(dt); for (const c of this.A) { const x = h.x - c.x, z = h.z - c.z; if (x * x + z * z > c.q * c.q || h.y > c.y + c.h + 0.15 || P.water <= 0) continue; this.monte = true; P.v.y += POUSSEE * dt; if (h.y < c.y + c.h - 1.4) { P.v.x -= x * 7 * dt; P.v.z -= z * 7 * dt; } }
  }
  update(dt) {
    const g = this.game, P = g.player, h = P.head, d = g.save.d, jeu = g.etat === 'jeu', loin = Math.hypot(h.x - this.c.x, h.z - this.c.z); if (!jeu) return;
    // un plouf d'autant plus gros qu'on arrive vite
    if (P.water > 0 && !this.mouille && this.vit > 3 && !this.monte) { const k = Math.min(1, this.vit / 9); g.fx.gerbe(_v.copy(h).setY(Math.max(h.y - 0.4, this.niv)), 14 + 26 * k | 0, { sorte: 0, vit: 1.5 + 2.5 * k, haut: 2 + 4 * k, vie: 0.9, gravite: 8, taille: 0.06 + 0.05 * k, couleur: [0xffffff, 0xd4f6ff, 0x9fe6ff] }); g.audio.play('plouf', { pos: h, vol: 0.6 + 0.4 * k }); this.surface.ride(h, 1.2 + k); g.haptique(0, 0.6, 160); g.haptique(1, 0.6, 160); } if (P.water > 0 && !this.nage && !this.monte && !this.level.tuto && (this.tn = (this.tn || 0) + dt) > 0.9) { this.nage = true; g.hud.dit(g.vr ? 'Tu flottes tout seul ! Pousse le joystick, ou nage avec tes bras.' : g.tactile ? 'Tu flottes tout seul ! Avance pour nager, et saute pour sortir de l’eau.' : 'Tu flottes tout seul ! Avance pour nager, Espace pour sortir de l’eau.', { dur: 4 }); } this.mouille = P.water > 0; this.vit = P.v.length();
    if (loin < this.r && P.water > 0 && this.vit > 0.7 && al() < dt * 6 && this.niv - h.y < 0.6) this.surface.ride(h, 0.5);
    if (this.monte && al() < dt * 14) g.fx.spawn(_v.set(h.x + (al() - 0.5) * 0.9, h.y - 0.7, h.z + (al() - 0.5) * 0.9), _d.set(0, 1.6 + al(), 0), { sorte: 0, vie: 0.7, taille: 0.035 + al() * 0.04, couleur: 0xe6fbff });
    // on glisse : des gouttes derrière soi, et le bruit de l'eau
    const tob = P.grounded && P.water <= 0 && SURFACES[P.groundSurf]?.id === 'glisse' && loin < 34; if (tob && this.vit > 1.5) { const k = Math.min(1, this.vit / 11); if ((this.gt -= dt) < 0) { this.gt = 0.26 - 0.12 * k; g.audio.play('goutte', { vol: 0.12 + 0.4 * k, rate: 0.55 + 0.35 * k, vary: 0.2 }); } if (al() < dt * 40 * k) g.fx.spawn(_v.set(h.x + (al() - 0.5) * 0.5, h.y - 0.5, h.z + (al() - 0.5) * 0.5), _d.copy(P.v).multiplyScalar(0.55).add(_w.set((al() - 0.5) * 1.4, 1 + al() * 1.6, (al() - 0.5) * 1.4)), { sorte: 0, vie: 0.6, gravite: 7, taille: 0.05, couleur: 0xdcf7ff }); }
    this.compte(dt, tob); this.pousse(dt);
    // en entrant dans le parc
    const dans = loin < 31.5; if (dans !== this.dedans) { this.dedans = dans; if (dans && !this.dit) { this.dit = true; g.hud.dit('Parc aquatique', { titre: true, dur: 2.2 }); if (d.tobs.length < NB) g.hud.dit(`${NB} toboggans ! Dans la tour, l’escalier arc-en-ciel monte tout en haut.`, { dur: 4.2 }); } if (!this.level.tuto) this.but(); }
    if (dans && (this.ec -= dt) < 0) { this.ec = 1.4 + al() * 3; const t = this.T[al() * NB | 0].a; g.audio.play(al() < 0.3 ? 'plouf' : 'goutte', { pos: t, vol: 0.35, ref: 2 }); this.surface.ride(t, 0.6); }
  }
  but() { const n = this.game.save.d.tobs.length; this.game.hud.but(this.dedans && n && n < NB ? `Toboggans essayés : ${n} sur ${NB}` : ''); }
  // quel toboggan descend-on ? le temps part quand on quitte le départ, et s'arrête à la sortie
  compte(dt, tob) {
    const h = this.game.player.head, y = h.y - 0.5; const E = this.essai; for (const t of this.T) if (Math.hypot(h.x - t.d.x, h.z - t.d.z) < 0.95 && Math.abs(y - t.d.y) < 0.9) { this.essai = { T: t, t: 0, g: 0 }; return; } if (!E) return; E.t += dt; if (tob) E.g += dt; if (E.t > 70) { this.essai = null; return; }
    if (E.g > 0 && Math.hypot(h.x - E.T.a.x, h.z - E.T.a.z) < 2.3 && Math.abs(y - E.T.a.y) < 2.2) { this.essai = null; this.fait(E); }
  }
  fait({ T, t }) {
    const g = this.game, d = g.save.d, neuf = !d.tobs.includes(T.i), s = `${T.nom} : ${t.toFixed(1).replace('.', ',')} s`; if (neuf) { d.tobs.push(T.i); g.save.write(); } const n = d.tobs.length; g.audio.play('etape', { vol: 0.5 });
    if (neuf && n === NB) { g.hud.dit(`Les ${NB} toboggans ! Quelle glissade !`, { titre: true, dur: 3.4, couleur: COUL.or }); g.audio.play('gagne', { vol: 0.7 }); g.fx.confettis(_v.copy(g.player.head).addScaledVector(_d.set(0, 0, -1).applyQuaternion(g.player.headWorldQuat), 1.4)); } else g.hud.dit(neuf ? `${s}  (${n} sur ${NB})` : s, { dur: 2.6 }); if (!this.level.tuto) this.but();
  }
}
