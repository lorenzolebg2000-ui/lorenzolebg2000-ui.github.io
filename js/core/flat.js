// Jouer sans casque : clavier + souris, ou doigts. Les bras sont animés tout seuls (course sur les poings, escalade, nage).
import * as THREE from 'three';
import { SURFACES, newHit } from './world.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), DOWN = V(0, -1, 0), _f = V(), _r = V(), _a = V(), _b = V(), _w = V(), _h = newHit(), _h2 = newHit(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
const CODES = { KeyW: 'av', ArrowUp: 'av', KeyS: 'ar', ArrowDown: 'ar', KeyA: 'g', ArrowLeft: 'g', KeyD: 'd', ArrowRight: 'd', Space: 'saut', KeyE: 'main', ShiftLeft: 'vite', KeyF: 'lance', KeyR: 'buche', KeyV: 'micro', KeyP: 'admin' };

export class Flat {
  constructor(game) {
    this.game = game; this.yaw = 0; this.pitch = 0; this.k = {}; this.joy = { x: 0, y: 0 }; this.on = false; this.tactile = false; this.reach = 0; this.reachP = V(); this.held = false; this.climb = 0; this.climbT = 0; this.coyote = 0; this.saut = 0;
    this.m = [0, 1].map((i) => ({ i, p: V(), q: new THREE.Quaternion(), plant: V(), from: V(), t: 1, swing: false, n: V(0, 1, 0), phase: i * 0.5 })); this.wall = V(); this.doigt = V(); this.bob = 0; this.wish = V(); this.pente = V(); this.desc = 0; this.tVu = 9;
    const el = game.renderer.domElement; this.el = el;
    addEventListener('keydown', (e) => { if (!this.on) return; const c = CODES[e.code]; if (c) { if (!this.k[c]) this.appui(c); this.k[c] = true; e.preventDefault(); } if (e.code === 'Escape') this.game.pause?.(true); });
    addEventListener('keyup', (e) => { const c = CODES[e.code]; if (c) { this.k[c] = false; if (c === 'main') this.relache(); } }); addEventListener('blur', () => { this.k = {}; this.relache(); });
    el.addEventListener('mousedown', (e) => { if (!this.on || this.tactile) return; if (document.pointerLockElement !== el && !this.sansVerrou) { this.verrou(); return; } if (e.button === 0) this.clic(this.sansVerrou ? this.rayon(e.clientX, e.clientY) : null); if (e.button === 2 && !(this.game.level?.droit && this.buche())) this.lance(); }); addEventListener('mouseup', () => { if (!this.tactile) this.relache(); }); el.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('mousemove', (e) => { if (!this.on || this.tactile) return; if (document.pointerLockElement === el || (this.sansVerrou && e.buttons & 3)) { const s = 0.0023 * this.game.save.d.sens; this.regarde(-Math.max(-200, Math.min(200, e.movementX)) * s, -Math.max(-200, Math.min(200, e.movementY)) * s); } });
    document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === el; if (this.on && !this.tactile && !l && this.lie) this.game.pause?.(true); this.lie = l; });
    this.doigts();
  }
  verrou() { const el = this.el; try { const p = el.requestPointerLock?.(); p?.catch?.(() => { this.sansVerrou = true; }); if (!el.requestPointerLock) this.sansVerrou = true; } catch { this.sansVerrou = true; } }
  regarde(dy, dp) { this.tVu = 0; this.yaw += dy; this.pitch = THREE.MathUtils.clamp(this.pitch + dp, -1.45, 1.45); }
  face(yaw) { this.vise = null; this.yaw = yaw; this.pitch = 0; const P = this.game.player; P.rig.quaternion.identity(); this.pose(); for (const h of this.m) { h.plant.set(1e3, 0, 0); h.t = 1; h.swing = false; } }
  pose() { const P = this.game.player; P.headLocal.set(0, 0, 0); P.headQuat.setFromEuler(_e.set(this.pitch, this.yaw, 0)); }
  start(tactile) { this.on = true; this.tactile = tactile; const P = this.game.player; P.flat = true; for (const h of P.hands) h.tracked = true; }
  stop() { this.on = false; this.game.player.flat = false; if (document.pointerLockElement) document.exitPointerLock(); }
  appui(c) { const g = this.game, S = g.siege; if (S) { if (c === 'saut') S.descend(); else if (c === 'main') S.bascule(); else if (c === 'lance') S.action(); else if (c === 'buche') S.marche(); else if (c === 'micro') g.net.bascule(); return; } if (c === 'saut') { this.saut = 0.14; const t = performance.now(); if (t - (this.tSaut || 0) < 280 && g.createur.actif) { g.magie.vole(!g.player.vole); this.saut = 0; this.tSaut = 0; } else this.tSaut = t; } if (c === 'main') this.clic(); if (c === 'lance') this.lance(); if (c === 'buche') this.buche(); if (c === 'micro') g.net.bascule(); if (c === 'admin') g.magie.bascule(); }
  // la direction de ce que l'on voit à cet endroit de l'écran
  rayon(x, y) { const c = this.game.camera; return this.doigt.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(c).sub(_w.setFromMatrixPosition(c.matrixWorld)).normalize(); }
  // clic : tend la main vers ce que l'on vise, ou vers ce que l'on touche du doigt (d)
  clic(d_ = null, seul = false) {
    const g = this.game, P = g.player; if (g.siege) { if (!this.tactile && !this.sansVerrou) g.siege.action(); return; } let o = null, fait = false; if (d_) { g.level?.previse?.(d_); o = g.interact.pick(P.head, d_); if (!o && seul) return; if (!o && !g.tenus[1]) fait = !!g.main(1, P.head, d_); }
    if (o || fait) _f.copy(d_); else { _f.set(0, 0, -1).applyQuaternion(P.headQuat); o = g.interact.pick(P.head, _f); } const max = 1.15 * P.ech; let d = max; const hit = g.world.ray(P.head, _f, max, _h); if (hit < max) d = hit - 0.05; if (o) d = Math.min(g.interact.dist, max);
    this.reachP.copy(_f).multiplyScalar(Math.max(0.35, d)); this.reach = 0.3; this.held = true; P.hands[1].grip = P.hands[1].trigger = 1; this.cible = o; if (o) o.appuie(1); else if (!fait) g.main(1, P.head, _f); g.audio.play('lance', { vol: 0.18, rate: 1.3 });
  }
  relache() { this.held = false; this.cible = null; const h = this.game.player.hands[1]; h.grip = h.trigger = 0; }
  // la bûche explosive du Bûcheron (vrai s'il en porte)
  buche() { if (this.game.siege || !this.game.level?.buche?.()) return false; this.reach = 0.25; this.reachP.set(0.1, 0.1, -1.1).applyQuaternion(this.game.player.headQuat); return true; }
  lance() { if (this.game.siege) return this.game.siege.action(); if (this.game.level?.pouvoir?.()) return; this.game.lanceObjet?.(1); this.reach = 0.25; this.reachP.set(0, 0, -0.9).applyQuaternion(this.game.player.headQuat); }

  update(dt) {
    const g = this.game, P = g.player, k = this.k; this.pose(); if (g.siege) { this.saut = 0; g.siege.pousse(THREE.MathUtils.clamp((k.d ? 1 : 0) - (k.g ? 1 : 0) + this.joy.x, -1, 1), THREE.MathUtils.clamp((k.av ? 1 : 0) - (k.ar ? 1 : 0) + this.joy.y, -1, 1), dt); g.siege.mains(dt); return; } P.rig.quaternion.identity(); if (P.frozen) { if (this.vise) { _a.copy(this.vise).sub(P.head); const k = 1 - Math.exp(-13 * dt), d = Math.atan2(-_a.x, -_a.z) - this.yaw; this.regarde(Math.atan2(Math.sin(d), Math.cos(d)) * k, (Math.atan2(_a.y, Math.hypot(_a.x, _a.z)) - this.pitch) * k); } this.mains(dt); return; } // un monstre nous a attrapé : on le regarde
    let x = (k.d ? 1 : 0) - (k.g ? 1 : 0) + this.joy.x, y = (k.av ? 1 : 0) - (k.ar ? 1 : 0) + this.joy.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    _f.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); _r.set(-_f.z, 0, _f.x); const wish = this.wish.set(0, 0, 0).addScaledVector(_f, y).addScaledVector(_r, x); if (P.vole) { const sp = 7 * P.vole * (k.vite ? 2 : 1), c = Math.cos(this.pitch); _a.set(_f.x * y * c + _r.x * x, Math.sin(this.pitch) * y + (k.saut ? 1 : 0), _f.z * y * c + _r.z * x).multiplyScalar(sp); P.v.lerp(_a, 1 - Math.exp(-7 * dt)); this.saut = 0; this.climb = 0; this.mains(dt); return; } // un créateur qui vole
    const fast = P.jumpMul > 1.2, sp = (P.allure?.vit ?? (fast ? 6 : 4.8)) * P.boost, W = P.world, e = P.ech;
    this.saut = Math.max(0, this.saut - dt); this.coyote = P.grounded ? 0.12 : Math.max(0, this.coyote - dt); if (P.grounded) this.tobo = SURFACES[P.groundSurf]?.id === 'glisse' ? 0.3 : 0; else this.tobo = Math.max(0, (this.tobo || 0) - dt); const tobo = this.tobo > 0 && P.water <= 0;
    // paroi devant : on grimpe
    this.climb = Math.max(0, this.climb - dt * 6); let wall = false, tete = false;
    const marche = this.marche; this.marche = false; if (wish.lengthSq() > 0.05 && P.water <= 0 && !marche) { // marche : le niveau dit qu'ici on ne fait que marcher
      for (const dy of [-0.02, -0.38, -0.56]) { _a.copy(P.head); _a.y += dy * e; _b.copy(wish).normalize(); const d = W.ray(_a, _b, 0.42 * e, _h); if (d < 0.42 * e && Math.abs(_h.normal.y) < 0.72) { const id = SURFACES[_h.surf]?.id; if (tobo && id === 'glisse') break; /* le bord du toboggan : on ne l'escalade pas, on tourne avec lui */ const bas = _w.copy(P.head).setY(P.head.y - 0.02), low = W.ray(bas, _b, 0.7 * e, _h2) === Infinity; if (low || !['verre', 'mur', 'carrelage', 'glisse'].includes(id)) { wall = true; tete = dy > -0.1; this.wall.copy(_h.normal); } break; } }
      if (!wall && W.grabBvh) { _a.copy(P.head).addScaledVector(_b.copy(wish).normalize(), 0.24 * e); _a.y -= 0.2 * e; if (W.nearestGrab(_a, 0.3 * e, _h) < 0.3 * e) { wall = true; this.wall.copy(_b).negate(); } } // une échelle
      if (wall) { this.climb = 1; const up = 2.5; P.v.y += (up - P.v.y) * Math.min(1, dt * 14); P.v.x += (-this.wall.x * 0.6 - P.v.x) * Math.min(1, dt * 8); P.v.z += (-this.wall.z * 0.6 - P.v.z) * Math.min(1, dt * 8); this.climbT += dt; 
        if (W.ray(P.head, UP, 0.27 * e, _h2) < 0.27 * e) { if (!tete) { P.v.y = Math.min(P.v.y, 0.3); _b.copy(wish).normalize(); P.v.x = _b.x * 2.2; P.v.z = _b.z * 2.2; } else if (P.grounded || W.ray(P.head, DOWN, 0.75 * e, _h2) < 0.75 * e) { wall = false; P.v.y = Math.min(P.v.y, 0); } else this.recul = 0.3; } } // plafond bas : on se glisse sur le rebord
      if (wall && !(this.recul > 0)) { if (P.head.distanceToSquared(this.pb ??= V(0, -99, 0)) > 0.015) { this.pb.copy(P.head); this.tb = 0; } else if ((this.tb += dt) > 0.55) { this.tb = 0; this.recul = 0.45; } } else this.tb = 0; // coincé : on se décolle
      if (this.recul > 0) { this.recul -= dt; P.v.x = this.wall.x * 2.4; P.v.z = this.wall.z * 2.4; P.v.y = Math.max(P.v.y, 1.2); this.climb = 1; wall = true; } // un surplomb : on s'écarte pour passer par-dessus
    }
    P.grimpe = wall; P.arret = l < 0.03; this.tVu += dt; if (!wall && tobo) { // S = le sens de la descente
      const v = Math.hypot(P.v.x, P.v.z), S = this.pente; this.desc += ((v > 0.5 ? P.v.y / v : 0) - this.desc) * Math.min(1, dt * 3); if (v > 0.8 && this.desc < -0.02) S.set(P.v.x / v, 0, P.v.z / v); else if (P.grounded && P.groundNy > 0.999) S.multiplyScalar(Math.exp(-2 * dt));
      if (l > 0.03) { const fr = Math.min(0, wish.x * S.x + wish.z * S.z), po = 5 * dt * Math.max(0, 1 + 1.6 * fr); /* pousser à contresens ne freine pas, sinon on s'arrête dans les virages quand on garde la touche appuyée */ P.v.x += (wish.x - S.x * fr) * po; P.v.z += (wish.z - S.z * fr) * po; const w = Math.hypot(P.v.x, P.v.z), m = Math.max(v, sp); if (w > m) { P.v.x *= m / w; P.v.z *= m / w; } }
      if (v > 1.6 && this.tVu > 0.45 && S.lengthSq() > 0.5) { const d = Math.atan2(-S.x, -S.z) - this.yaw, f = Math.min(1, (this.tVu - 0.45) / 0.6); this.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-7 * f * dt)); this.pitch += (-0.16 - this.pitch) * (1 - Math.exp(-1.5 * f * dt)); } // le regard suit le toboggan, tant qu'on ne regarde pas ailleurs
    } // dans un toboggan : on se laisse porter, les touches servent à pousser et à se pencher
    else if (!wall) { if (P.grounded || P.water > 0) { this.pente.set(0, 0, 0); this.desc = 0; } const acc = P.water > 0 ? 5 : P.grounded ? 11 : 2.6, t = P.water > 0 ? sp * 0.85 : sp; if (l > 0.03 || P.grounded) { P.v.x += (wish.x * t - P.v.x) * Math.min(1, acc * dt); P.v.z += (wish.z * t - P.v.z) * Math.min(1, acc * dt); } }
    P.hisse(_b.copy(wish)); // au bord : on se hisse hors de l'eau
    this.plong = Math.max(0, (this.plong || 0) - dt); if (this.saut > 0 && P.water > 0 && P.water < 0.5 && !this.plong) { this.saut = 0; this.plong = 0.6; P.v.y = 5.2; this.game.audio.play('goutte', { vol: 0.6 }); }
    if (P.water > 0) { const s = Math.sin(this.pitch); if (k.saut) P.v.y += 9 * dt; P.v.y += (s > 0 ? s * 5 : Math.min(0, s + 0.38) * 14) * Math.max(0, y) * dt; /* on ne plonge que si l'on regarde franchement vers le bas */ if (k.vite) P.v.y -= 10 * dt; }
    if (this.saut > 0 && (this.coyote > 0 || (wall || this.climb > 0.5)) && P.water <= 0.25) { this.saut = 0; this.coyote = 0; P.grounded = false; const j = (P.allure?.saut ?? (fast ? 6.6 : 5.9)) * Math.sqrt(P.boost); if (this.climb > 0.5 && !this.coyote) { P.v.addScaledVector(this.wall, 3.4); } P.v.y = Math.max(P.v.y, 0) * 0.3 + j; this.climb = 0; g.audio.play('lance', { vol: 0.3 }); }
    this.mains(dt);
  }

  // --- animation des mains ---
  mains(dt) {
    const P = this.game.player, W = P.world, e = P.ech, sp = Math.hypot(P.v.x, P.v.z) / e, eye = P.head; this.reach = Math.max(0, this.reach - (this.held ? 0 : dt)); _f.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); _r.set(-_f.z, 0, _f.x);
    for (const h of this.m) {
      const s = h.i ? 1 : -1; let stiff = 18; _q2.setFromEuler(_e.set(-0.25, this.yaw, 0));
      if (this.geste?.(h, _a, _q2)) { stiff = 24; h.swing = false; h.plant.set(1e3, 0, 0); } // mains animées par une scène (mise à mort)
      else if (h.i === 1 && this.reach > 0) { _a.copy(eye).add(this.reachP).addScaledVector(_r, 0.05 * e); _q2.setFromEuler(_e.set(this.pitch, this.yaw, -0.2)); stiff = 26; h.swing = false; h.plant.set(1e3, 0, 0); }
      else if (this.game.tient?.(h.i)) { const bas = this.game.tient(h.i).bas || 0; /* un gros objet se tient plus bas et plus sur le côté */ _a.copy(eye).addScaledVector(_f, 0.5 * e).addScaledVector(_r, (0.26 + bas * 0.55) * s * e); _a.y -= (0.16 + bas) * e; _q2.setFromEuler(_e.set(0.35, this.yaw + 0.25 * s, 0)); h.plant.set(1e3, 0, 0); }
      else if (P.water > 0.1) { const t = this.game.time * (sp > 0.6 ? 5 : 2.2) + h.i * Math.PI; _a.copy(eye).addScaledVector(_f, 0.42 + Math.sin(t) * 0.26).addScaledVector(_r, s * (0.3 + Math.max(0, Math.cos(t)) * 0.16)); _a.y += -0.2 + Math.cos(t) * 0.12; h.plant.set(1e3, 0, 0); stiff = 9; }
      else if (this.climb > 0.4) { // main après main contre la paroi
        const ph = (this.climbT * 2.3 + h.i * 0.5) % 1, up = ph < 0.35 ? ph / 0.35 : 1 - (ph - 0.35) / 0.65; _b.copy(this.wall).negate().setY(0).normalize(); _a.copy(eye).addScaledVector(_r, s * 0.24 * e); _a.y += (-0.22 + up * 0.55) * e; const d = W.ray(_a, _b, e, _h); if (d < e) _a.copy(_h.point).addScaledVector(_h.normal, (0.05 + (ph < 0.35 ? 0.09 * Math.sin(ph / 0.35 * Math.PI) : 0)) * e); else _a.addScaledVector(_b, 0.4 * e);
        if (ph >= 0.35 && !(h.lp >= 0.35)) this.pas(h, 1.4, _h.surf); h.lp = ph; _q2.setFromUnitVectors(UP, this.wall).multiply(_q.setFromAxisAngle(UP, Math.atan2(this.wall.x, this.wall.z))); _q2.setFromEuler(_e.set(1.2, Math.atan2(this.wall.x, this.wall.z), 0)); stiff = 22; h.plant.set(1e3, 0, 0);
      } else if (P.allure?.griffes && P.grounded && !P.frozen && sp < 0.4) { // le monstre à l'arrêt : griffes levées, prêtes
        const t = this.game.time; _a.copy(eye).addScaledVector(_f, 0.5 * e).addScaledVector(_r, 0.27 * s * e); _a.y += (-0.3 + Math.sin(t * 1.7 + h.i * 1.3) * 0.02) * e; _q2.setFromEuler(_e.set(0.32 + Math.sin(t * 1.2 + h.i) * 0.07, this.yaw + 0.28 * s, -0.4 * s)); h.plant.set(1e3, 0, 0); h.swing = false; stiff = 7;
      } else if (P.grounded || (P.airTime < 0.12 && !P.frozen) || P.frozen) { // course sur les poings
        const bete = P.allure?.griffes ? 1 : 0; // ses griffes montent plus haut à chaque foulée
        const reach = 0.36 + Math.min(0.32, sp * 0.055) + 0.1 * bete, T = sp > 0.5 ? THREE.MathUtils.clamp(0.62 / sp, 0.13, 0.3) : 0.3;
        if (h.swing) { h.t += dt / T; if (h.t >= 1) { h.t = 1; h.swing = false; if (sp > 0.8) this.pas(h, 0.8 + sp * 0.35, h.surf, h.plant); } }
        _w.copy(h.plant).sub(eye); const ahead = _w.dot(_f) / e, far = _w.lengthSq() / (e * e), other = this.m[1 - h.i], lat = Math.abs(_w.dot(_r) * s / e - 0.24);
        if (!h.swing && (far > 1.0 || ahead < (sp > 0.5 ? -0.12 : 0.05) || ahead > 0.85 || lat > 0.3) && (!other.swing || other.t > 0.5 || far > 1.6)) {
          _a.copy(eye).addScaledVector(_f, reach * e).addScaledVector(_r, 0.24 * s * e); if (sp > 0.3) _a.addScaledVector(P.v, T * 0.9); _b.set(0, -1, 0); const d = W.ray(_a, _b, 1.4 * e, _h); if (d < 1.4 * e) { h.plant.copy(_h.point).addScaledVector(_h.normal, 0.05 * e); h.n.copy(_h.normal); h.surf = _h.surf; } else { h.plant.copy(_a); h.plant.y = eye.y - 0.45 * e; h.n.set(0, 1, 0); } h.from.copy(h.p); h.t = far > 9 && !bete ? 1 : 0; h.swing = h.t < 1;
        }
        const k = h.t < 1 ? h.t * h.t * (3 - 2 * h.t) : 1; _a.lerpVectors(h.swing ? h.from : h.plant, h.plant, k); if (h.swing) { _a.y += Math.sin(h.t * Math.PI) * (0.16 + 0.13 * bete + Math.min(0.16, sp * 0.03)) * e; }
        _q2.setFromUnitVectors(UP, h.n).multiply(_q.setFromEuler(_e.set(-0.85 + (h.swing ? 0.75 * Math.sin(h.t * Math.PI) : 0), this.yaw, 0))); stiff = 40;
      } else { const t = this.game.time * 9 + h.i * 2; _a.copy(eye).addScaledVector(_f, 0.46 * e).addScaledVector(_r, 0.31 * s * e); _a.y += ((P.v.y > 0 ? -0.05 : 0.1) + Math.sin(t) * 0.03) * e; _q2.setFromEuler(_e.set(0.5, this.yaw, -0.3 * s)); h.plant.set(1e3, 0, 0); stiff = 13; }
      if (h.p.distanceToSquared(_a) > 6) h.p.copy(_a); h.p.addScaledVector(P.v, P.frozen ? 0 : dt * 0.85).lerp(_a, 1 - Math.exp(-stiff * dt)); h.q.slerp(_q2, 1 - Math.exp(-16 * dt)); const H = P.hands[h.i]; H.localPos.copy(h.p).sub(P.rig.position).divideScalar(e); H.localQuat.copy(h.q);
    }
  }
  pas(h, force, surf, p = h.p) { const P = this.game.player; P.onHit?.(P.hands[h.i], surf ?? 0, force, p); }

  // --- écran tactile : pouce gauche = se déplacer, reste = regarder / toucher ---
  doigts() {
    const el = this.el, T = new Map(); this.zone = document.getElementById('manche'); this.bille = document.getElementById('bille');
    const fin = (e) => { for (const t of e.changedTouches) { const s = T.get(t.identifier); if (!s) continue; T.delete(t.identifier); const tape = e.type === 'touchend' && performance.now() - s.t0 < 280 && s.d < 12; if (s.k === 'joy') { this.joy.x = this.joy.y = 0; if (this.zone) this.zone.style.opacity = 0; } if (tape && this.on) { this.clic(this.rayon(t.clientX, t.clientY), s.k === 'joy'); this.relache(); } } };
    el.addEventListener('touchstart', (e) => { if (!this.on) return; e.preventDefault(); this.tactile = true; for (const t of e.changedTouches) { const joy = t.clientX < innerWidth * 0.42 && ![...T.values()].some((s) => s.k === 'joy'); T.set(t.identifier, { k: joy ? 'joy' : 'vue', x: t.clientX, y: t.clientY, x0: t.clientX, y0: t.clientY, t0: performance.now(), d: 0 }); if (joy && this.zone) { this.zone.style.opacity = 1; this.zone.style.left = t.clientX + 'px'; this.zone.style.top = t.clientY + 'px'; this.bille.style.transform = ''; } } }, { passive: false });
    el.addEventListener('touchmove', (e) => { if (!this.on) return; e.preventDefault(); for (const t of e.changedTouches) { const s = T.get(t.identifier); if (!s) continue; s.d += Math.abs(t.clientX - s.x) + Math.abs(t.clientY - s.y); if (s.k === 'joy') { let x = (t.clientX - s.x0) / 52, y = (t.clientY - s.y0) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.joy.x = x; this.joy.y = -y; if (this.bille) this.bille.style.transform = `translate(${x * 40}px,${y * 40}px)`; } else { const dx = t.clientX - s.x, dy = t.clientY - s.y; this.regarde(-dx * 0.0062 * this.game.save.d.sens, -dy * 0.0052 * this.game.save.d.sens); } s.x = t.clientX; s.y = t.clientY; } }, { passive: false });
    el.addEventListener('touchend', fin); el.addEventListener('touchcancel', fin);
    const b = (id, down, up) => { const q = document.getElementById(id); if (!q) return; q.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); q.classList.add('on'); down(); }, { passive: false }); q.addEventListener('touchend', (e) => { e.preventDefault(); q.classList.remove('on'); up?.(); }, { passive: false }); };
    b('b-saut', () => { if (this.game.siege) return this.game.siege.descend(); this.k.saut = true; this.saut = 0.16; }, () => { this.k.saut = false; }); b('b-main', () => (this.game.siege ? this.game.siege.bascule() : this.clic()), () => this.relache()); b('b-lance', () => this.lance()); b('b-buche', () => this.buche());
  }
}
