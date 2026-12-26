// La bûche explosive du Bûcheron : elle part en tournoyant, rebondit, roule, la mèche crépite… et elle explose.
// L'ordinateur de celui qui la lance décide où et quand elle explose ; chez les autres elle fait la même chute, puis attend son signal.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dyn } from '../core/materials.js';
import { texture } from '../core/level.js';
import { newHit } from '../core/world.js';
import { BOIS } from './bucheron.js';
import { Explosions } from './explosion.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _a = V(), _b = V(), _c = V(), _d = V(), _f = V(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _h = newHit(), HAUT = V(0, 1, 0), BAS = V(0, -1, 0), al = Math.random, h2 = () => al() * 2 - 1, r2 = (x) => Math.round(x * 100) / 100;
export const RECHARGE = 9, RAYON = 2;
const R = 0.13, POSEE = 1, DUREE = 3.4, VITE = 12, TAILLE = 1.5, BOUT = V(0.252, 0.078, 0.02), ECLATS = 30;
let GEO = null;
function geo() { // couchée le long de x, la mèche du côté +x
  if (GEO) return GEO; const L = 0.2, r = 0.066, p = new THREE.LatheGeometry([[0, -L], [r * 0.93, -L], [r, -L + 0.012], [r * 1.02, -L * 0.33], [r * 0.985, L * 0.33], [r * 1.01, L - 0.012], [r * 0.94, L], [0, L]].map(([x, y]) => new THREE.Vector2(x, y)), 15).toNonIndexed(), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const t = Math.atan2(a.getZ(i), a.getX(i)), k = 1 + 0.045 * Math.sin(t * 3 + a.getY(i) * 9); a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); } p.computeVertexNormals(); p.rotateZ(-Math.PI / 2); const m = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(L - 0.01, 0, 0), V(L + 0.035, 0, 0), V(L + 0.06, 0.035, 0.01), BOUT]), 8, 0.0065, 5).toNonIndexed(); GEO = mergeGeometries([p, m]); GEO.garde = true; return GEO;
}
const matiere = (ecorce) => dyn({ rim: 0.12, gloss: 0.15, uniforms: { tEcorce: { value: ecorce }, uFlash: { value: 0 } }, chunk: { vpars: 'varying vec3 vL, vLn;', vert: 'vL = position; vLn = normal;', pars: `uniform sampler2D tEcorce; uniform float uFlash; varying vec3 vL, vLn; ${BOIS} vec3 bosse(vec3 w, vec3 n, float h){ vec3 dx = dFdx(w), dy = dFdy(w), a = cross(dy, n), b = cross(n, dx); float d = dot(dx, a); return normalize(abs(d)*n - (d < 0. ? -1. : 1.)*(dFdx(h)*a + dFdy(h)*b)); }`,
  main: /* glsl */`float nb = bruit(vL.xy*60. + vL.z*40.); if(vL.x > .204){ alb = vec3(.55,.42,.25)*meche(vL); alb = mix(alb, vec3(.03), smoothstep(.235,.245,vL.x)); emi += vec3(1.,.5,.12)*smoothstep(.243,.252,vL.x)*(1. + uFlash)*2.; } else if(abs(normalize(vLn).x) > .75) alb = anneaux(vL.zy, .066); else { float an = atan(vL.y, vL.z), h = texture2D(tEcorce, vec2(an*.3183, vL.x*2.4)).r; alb = vec3(.2,.13,.08)*(.25 + 1.35*h)*(.7 + .6*nb); n = normalize(mix(n, bosse(vW, n, h*.012), clamp(1.15 - length(fwidth(vL))*95., 0., 1.))); float b = smoothstep(.052,.046,abs(vL.x)), e = length(vec2(vL.x, abs(an) > 1.57 ? 9. : an*.066)); alb = mix(alb, vec3(.5,.03,.02)*(.7 + .5*nb), b); alb = mix(alb, vec3(.95,.75,.2), b*smoothstep(.034,.03,e)*smoothstep(.02,.024,e)); emi += vec3(1.,.16,.03)*b*uFlash*.8; }` } });

export class Buches {
  // regle : cibles() → têtes de ceux qu'elle peut toucher ; boum(o, p) : la mienne explose ; dis(k, d) : prévenir les autres ; boules : boules de feu déjà prêtes
  constructor(level, regle) {
    this.level = level; this.game = level.game; this.regle = regle; this.L = []; this.n = al() * 1e6 | 0; this.attend = 0; this.main = null; this.boules = regle.boules || new Explosions(level); this.siennes = !regle.boules; this.game.audio.prepare('meche', 'passe'); this.ecl = []; this.ie = 0;
    this.pret = texture('textures/relief_bois.jpg', { srgb: false }).then((t) => { if (level.mort) return; this.tex = t; const o = this.tenue = this.forme(); o.visible = false; });
    const g = new THREE.ConeGeometry(0.016, 0.2, 4); this.E = new THREE.InstancedMesh(g, dyn({ color: 0x9a6a3c, rim: 0.1 }), ECLATS); this.E.frustumCulled = false; this.E.count = 0; level.root.add(this.E);
    this.prise = { position: V(), quaternion: new THREE.Quaternion(), garde: true, pris: () => {}, lache: (v, i) => this.lache(v, i) };
  }
  forme() { const o = new THREE.Mesh(geo(), matiere(this.tex)); o.scale.setScalar(TAILLE); this.level.root.add(o); return o; }
  // le joueur est-il le Bûcheron ?
  get aMoi() { return this.game.bete?.X.modele === 'bucheron'; }
  dispo() { const g = this.game; if (!this.tex || this.main !== null) return false; if (this.attend > 0) { if (!(this.dit > g.time)) { this.dit = g.time + 0.8; g.hud.dit(`Bûche dans ${Math.ceil(this.attend)} s`, { dur: 0.7 }); } return false; } return true; }

  // --- lancer ---
  // à l'écran : elle part vers ce que l'on regarde
  jette() {
    if (!this.aMoi) return false; if (!this.dispo()) return true; const P = this.game.player, W = this.game.world, f = _f.set(0, 0, -1).applyQuaternion(P.headWorldQuat), D = Math.min(13, W.ray(P.head, f, 13, _h)), but = _c.copy(P.head).addScaledVector(f, D); const p = _a.set(0.34, 0.02, -0.5).applyQuaternion(P.headWorldQuat).add(P.head); if (!W.lineClear(P.head, p)) p.copy(P.head).addScaledVector(f, 0.12); this.part(p.clone(), this.arc(p, but, VITE)); return true;
  }
  // vitesse pour tomber sur un point
  arc(p, but, vit) { const v = V().copy(but).sub(p), d = v.length(), T = d / vit; v.multiplyScalar(vit / Math.max(0.3, d)); v.y += 4.9 * T; return v; }
  // en VR : elle arrive dans la main (bouton A ou X, ou la main dans le dos), et on la lance pour de vrai
  prend(i) { if (!this.aMoi) return false; if (!this.dispo()) return true; const g = this.game, h = g.player.hands[i]; this.main = i; this.tMain = g.time; this.prise.position.copy(h.last); this.prise.quaternion.copy(h.quat); g.prend(this.prise, i); this.tenue.visible = true; g.bete.sansBuche(99); g.audio.play('bois', { pos: h.last, vol: 0.7, rate: 0.8 }); g.audio.play('gresille', { pos: h.last, vol: 0.4, rate: 1.5 }); return true; }
  dansLeDos(h) { const P = this.game.player; _a.copy(h.last).sub(P.head).applyQuaternion(_q.copy(P.headWorldQuat).invert()); return _a.z > 0.1 * P.ech && _a.y > -0.5 * P.ech && Math.hypot(_a.x, _a.z) < 0.5 * P.ech; }
  lache(v, i) {
    const g = this.game, P = g.player; this.main = null; this.tenue.visible = false; if (!g.bete || g.occupe || P.frozen) { g.bete?.sansBuche(0); return; } const p = V().copy(this.prise.position), h = P.hands[i ?? 1]; if (!g.world.lineClear(P.head, p)) p.copy(P.head);
    const w = V().copy(v); if (w.length() < 1.7) w.set(0, 0.12, -1).applyQuaternion(h.quat).multiplyScalar(9.5); /* juste un appui : elle part tout droit devant la main */ else w.multiplyScalar(1.25); this.part(p, w.clampLength(0, 14)); g.haptique(i, 0.8, 90);
  }
  part(p, v) { const g = this.game; this.attend = RECHARGE; g.bete?.sansBuche(RECHARGE); g.bete?.gronde(0.5, 0.7); this.lance(p, v, { moi: true }); }
  // n : son numéro, le même chez tout le monde
  lance(p, v, { moi = false, n = ++this.n } = {}) {
    if (!this.tex || this.L.length > 8) return null; const g = this.game, o = { n, moi, o: this.forme(), p: V().copy(p), v: V().copy(v), q: new THREE.Quaternion(), t: 0, pose: 0, a: 0, ts: 0, roule: 0 }; _d.copy(v).setY(0); if (_d.lengthSq() < 0.01) _d.set(0, 0, -1); o.q.setFromUnitVectors(_a.set(1, 0, 0), _d.normalize()); o.o.position.copy(p); o.o.quaternion.copy(o.q); this.L.push(o); g.audio.play('passe', { pos: o.p, vol: 0.8, rate: 0.8, ref: 2.5 }); g.audio.play('lance', { pos: o.p, vol: 1, rate: 0.7 }); if (moi) this.regle.dis('buche', { n, p: p.toArray().map(r2), v: v.toArray().map(r2) }); return o;
  }
  recoit(d) { const p = vec(d.p, 400), v = vec(d.v, 30); if (p && v && Number.isFinite(d.n)) this.lance(p, v.clampLength(0, 16), { n: d.n }); }
  // le signal de celui qui l'a lancée
  signal(d) { const p = vec(d.p, 400); if (!p) return null; const i = this.L.findIndex((o) => o.n === d.n && !o.moi); if (i >= 0) this.ote(i); this.explose(p); return p; }
  ote(i) { const o = this.L[i]; this.L.splice(i, 1); o.o.removeFromParent(); o.o.material.dispose(); }

  // --- à chaque image ---
  update(dt) {
    const g = this.game, W = g.world, P = g.player;
    if (this.attend > 0 && (this.attend -= dt) <= 0 && this.aMoi) { g.audio.play('bois', { vol: 0.6, rate: 0.9 }); g.haptique(0, 0.3, 40); g.haptique(1, 0.3, 40); g.hud.dit('Bûche prête !', { dur: 0.9, couleur: '#7dffd0' }); }
    if (this.main !== null) { const o = this.tenue; o.position.copy(_a.set(0, 0.03, -0.05).applyQuaternion(this.prise.quaternion).add(this.prise.position)); o.quaternion.copy(this.prise.quaternion); o.material.uniforms.uFlash.value = 0.5 + 0.5 * Math.sin(g.time * 14); this.lum(o); this.etincelle(o, dt); if (!this.aMoi) { g.tenus[this.main] = null; this.main = null; o.visible = false; } }
    else if (g.vr && this.aMoi && !P.frozen) for (const h of P.hands) { const s = h.grip > 0.6; if (s && !this.serre?.[h.i] && !g.tenus[h.i] && !h.grab && this.dansLeDos(h)) this.prend(h.i); (this.serre ??= [false, false])[h.i] = s; }
    const C = this.L.some((o) => o.moi) ? this.regle.cibles() : null;
    for (let i = this.L.length - 1; i >= 0; i--) {
      const o = this.L[i], c = o.p, v = o.v; o.t += dt; const n = Math.min(4, Math.ceil(dt / 0.017)), h = dt / n; let sol = false;
      for (let s = 0; s < n; s++) { v.y -= 9.8 * h; _d.copy(v).multiplyScalar(h); for (let k = 0; k < 3 && _d.lengthSq() > 1e-9; k++) { if (!W.sweep(c, _d, R, _h)) { c.copy(_h.end); break; } const vn = v.dot(_h.normal); _b.copy(c).add(_d).sub(_h.end); c.copy(_h.end); if (vn < -1.2) { g.audio.play('bois', { pos: c, vol: Math.min(1, -vn * 0.16), rate: 0.75, ref: 2.5 }); g.fx.poussiere(c, _h.normal, -vn); } if (vn < 0) { v.addScaledVector(_h.normal, -vn * 1.38); v.multiplyScalar(vn < -1 ? 0.78 : Math.exp(-0.9 * h)); } if (_h.normal.y > 0.6) sol = true; if (!o.pose) o.pose = o.t; _b.addScaledVector(_h.normal, -_b.dot(_h.normal)); _d.copy(_b); } }
      // en l'air elle tournoie ; par terre elle roule
      _a.copy(v).setY(0); const vit = _a.length(); o.roule += ((sol ? 1 : 0) - o.roule) * Math.min(1, dt * (sol ? 9 : 2)); if (vit > 0.05) { _a.divideScalar(vit); _b.set(_a.z, 0, -_a.x); o.q.premultiply(_q.setFromAxisAngle(_b, dt * 13 * (1 - o.roule))); if (o.roule > 0.02) { o.a += vit * dt / (R * 0.8); _q2.setFromRotationMatrix(_m.makeBasis(_b, HAUT, _c.crossVectors(_b, HAUT))).multiply(_q.setFromAxisAngle(_c.set(1, 0, 0), o.a)); o.q.slerp(_q2, o.roule * Math.min(1, dt * 16)); } } o.o.position.copy(c); if (o.roule > 0.5) o.o.position.y -= (R - 0.1) * o.roule; o.o.quaternion.copy(o.q);
      if ((o.ts -= dt) < 0) { o.ts = 1; g.audio.play('meche', { pos: c, vol: 0.8, ref: 3, vary: 0 }); } const reste = o.pose ? POSEE - (o.t - o.pose) : DUREE - o.t, k = Math.max(0, 0.5 - reste); o.o.material.uniforms.uFlash.value = 0.5 + 0.5 * Math.sin(o.t * (16 + k * 60)); o.o.scale.setScalar(TAILLE * (1 + k * 0.35 * (0.5 + 0.5 * Math.sin(o.t * 62)))); this.lum(o.o); this.etincelle(o.o, dt);
      if (o.moi) { let boum = reste <= 0 || o.t > DUREE; if (!boum && o.t > 0.05) for (const t of C) { const y = Math.min(t.y + 0.1, Math.max(t.y - 0.52, c.y)); if (Math.hypot(c.x - t.x, c.y - y, c.z - t.z) < 0.42) { boum = true; break; } } if (c.y < W.killY + 1) { this.ote(i); continue; } if (boum) { this.ote(i); this.explose(c); this.regle.boum(o, c); } }
      else if (o.t > 5.5) { g.fx.gerbe(c, 8, { sorte: 0, vit: 0.5, haut: 0.8, taille: 0.12, couleur: 0x6d6560 }); this.ote(i); } /* le signal s'est perdu : pétard mouillé */
    }
    if (this.siennes) this.boules.update(dt); this.vole(dt);
  }
  lum(o) { const g = this.game; g.world.lightAt(o.position, _k); const m = Math.max(_k.r, _k.g, _k.b, 0.3), c = this.level.lampe ? this.level.lampe(o, _k.multiplyScalar(Math.min(1.4, m) / m)) : _k; o.material.uniforms.uProbe.value.set(Math.max(0.3, c.r), Math.max(0.3, c.g), Math.max(0.3, c.b)); }
  etincelle(o, dt) { if (al() > dt * 80) return; this.game.fx.spawn(_a.copy(BOUT).multiplyScalar(TAILLE).applyQuaternion(o.quaternion).add(o.position), _b.set(h2() * 1.3, 0.6 + al() * 1.7, h2() * 1.3), { sorte: 4, vie: 0.22 + al() * 0.25, taille: 0.026, couleur: al() < 0.3 ? 0x7dffd0 : al() < 0.5 ? 0xffe27a : 0xff8a2a, gravite: 5 }); }
  explose(p) {
    const g = this.game, f = p.distanceTo(g.player.head); this.boules.feu(p); g.audio.play('boum', { pos: p, vol: 1, ref: 10, max: 100 }); g.audio.play('brique', { pos: p, vol: 0.9, rate: 0.8, ref: 5, delay: 0.12 }); if (f < 10) for (const i of [0, 1]) g.haptique(i, 1 - f / 11, 280); this.level.morceaux?.pousse(p, _a.set(h2(), 3.5, h2()), 1.7);
    for (let i = 0; i < 14; i++) { const e = this.ecl[this.ie] ??= { p: V(), v: V(), w: V(), q: new THREE.Quaternion() }; this.ie = (this.ie + 1) % ECLATS; e.p.copy(p); e.v.set(h2(), 0.35 + al(), h2()).normalize().multiplyScalar(4 + al() * 7); e.w.set(h2(), h2(), h2()).normalize().multiplyScalar(9 + al() * 16); e.q.setFromAxisAngle(e.w.clone().normalize(), al() * 6); e.t = 0; e.vie = 5 + al() * 3; e.k = 0.6 + al() * 0.9; e.dort = false; } this.E.count = this.ecl.length;
    g.world.lightAt(p, _k); this.E.material.uniforms.uProbe.value.set(Math.max(0.35, _k.r), Math.max(0.32, _k.g), Math.max(0.3, _k.b));
  }
  // les échardes volent, tournent, et restent un moment par terre
  vole(dt) { let bouge = false; for (let i = 0; i < this.ecl.length; i++) { const e = this.ecl[i]; if (e.t > e.vie) continue; e.t += dt; bouge = true; if (!e.dort) { e.v.y -= 9.8 * dt; const d = _d.copy(e.v).multiplyScalar(dt), l = d.length(); if (l > 1e-5 && this.game.world.ray(e.p, d.divideScalar(l), l + 0.02, _h) < l + 0.02) { if (_h.normal.y > 0.6 && e.v.length() < 6) { e.dort = true; e.p.copy(_h.point).addScaledVector(_h.normal, 0.01); e.q.setFromUnitVectors(HAUT, _a.set(h2(), 0.04, h2()).normalize()); } else { e.v.addScaledVector(_h.normal, -1.4 * e.v.dot(_h.normal)).multiplyScalar(0.5); } } else e.p.addScaledVector(d, l); if (!e.dort) e.q.premultiply(_q.setFromAxisAngle(_a.copy(e.w).normalize(), e.w.length() * dt)); } const s = e.k * Math.max(0, Math.min(1, (e.vie - e.t) * 1.5)); this.E.setMatrixAt(i, _m.compose(e.p, e.q, _a.setScalar(Math.max(0.001, s)))); } if (bouge) this.E.instanceMatrix.needsUpdate = true; }
  nettoie() { for (const e of this.ecl) e.t = Math.max(e.t, e.vie - 0.3); }
  dispose() { const g = this.game; if (this.main !== null) { g.tenus[this.main] = null; this.main = null; } while (this.L.length) this.ote(0); if (this.tenue) { this.tenue.removeFromParent(); this.tenue.material.dispose(); } this.E.removeFromParent(); this.E.geometry.dispose(); this.E.material.dispose(); if (this.siennes) this.boules.dispose(); }
}
const _k = new THREE.Color();
export const vec = (a, max) => (Array.isArray(a) && a.length === 3 && a.every((x) => typeof x === 'number' && Math.abs(x) < max) ? V().fromArray(a) : null);
