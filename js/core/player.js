// Le corps du joueur et la locomotion « gorille » : on se propulse avec les mains.
// Principe inspiré de GorillaLocomotion (Another Axiom, licence MIT), réécrit pour le Web.
import * as THREE from 'three';
import { SURFACES, newHit } from './world.js';

const V = () => new THREE.Vector3();
const _a = V(), _b = V(), _c = V(), _m = V(), _t = V(), _h1 = newHit(), _h2 = newHit(), _h3 = newHit(), _h4 = newHit(), _q = new THREE.Quaternion(), _bas = new THREE.Vector3(0, -1, 0);
const UP = new THREE.Vector3(0, 1, 0);

export const CORPS = { rayon: 0.17, longueur: 0.42, yeux: 0.59 }; // capsule sous la tête ; yeux = hauteur des yeux au repos
const MAIN_R = 0.055, FLOTTE = 0.36, REPOS = 0.23; // l'eau se mesure 36 cm sous les yeux ; au repos, on flotte avec 23 cm d'eau à cet endroit : les yeux restent au-dessus

function newHand(i) {
  return {
    i, tracked: false, localPos: new THREE.Vector3(i ? 0.25 : -0.25, 0.9, -0.3), localQuat: new THREE.Quaternion(),
    target: V(), quat: new THREE.Quaternion(), last: V(), prevTarget: V(), vel: V(),
    touching: false, was: false, normal: new THREE.Vector3(0, 1, 0), surf: 0, slipping: false,
    grip: 0, trigger: 0, grab: null, first: V(), col: false, inWater: false, lastHit: -9, airTime: 0, speed: 0, bras: V(), prevLocal: V(), mou: 0, colle: false,
  };
}

export class Player {
  constructor(world, rig) {
    this.world = world; this.rig = rig; this.v = V();
    this.headLocal = new THREE.Vector3(0, 1.5, 0); this.headQuat = new THREE.Quaternion(); this.head = V(); this.headWorldQuat = new THREE.Quaternion();
    this.hands = [newHand(0), newHand(1)];
    this.hist = []; this.lastRig = V(); this.lastHead = V(); this.contacts = [];
    this.grounded = false; this.groundSurf = 0; this.airTime = 0; this.glT = 9; this.glOK = false; this.glN = new THREE.Vector3(0, 1, 0); this.frozen = true; this.time = 0; this.corps = { ...CORPS }; this.mainR = MAIN_R; this.ech = 1; this.allure = null;
    // réglages de base (le mode chat peut les accélérer)
    this.maxJump = 6.5; this.jumpMul = 1.1; this.limit = 0.3; this.maxArm = 1.5; this.unstick = 1.0; this.groundN = new THREE.Vector3(0, 1, 0); this.manche = null; this.gravity = 9.8;
    this.water = 0; this.bounceSkip = -1; this.libres = -1; this.onHit = null; this.onSplash = null; this.onLand = null; this.flat = false; this.fallSpeed = 0; this.boost = 1; this.vole = 0; this.traverse = false; // pouvoirs des créateurs : vitesse, vol, passe-muraille
  }

  // taille du corps : 1 pour un singe, plus pour le monstre (en VR, tout le monde lui paraît alors plus petit) ; allure : vitesses du mode écran
  taille(e = 1, allure = null) { this.ech = e; for (const k in CORPS) this.corps[k] = CORPS[k] * e; this.mainR = MAIN_R * e; this.maxArm = 1.5 * e; this.unstick = e; this.rig.scale.setScalar(e); this.allure = allure; this.reset(); }
  setSpeed(fast) { this.maxJump = fast ? 8.5 : 6.5; this.jumpMul = fast ? 1.3 : 1.1; }

  // positions monde de la tête et des mains à partir des positions suivies
  sync() {
    this.rig.updateMatrixWorld(true);
    this.head.copy(this.headLocal).applyMatrix4(this.rig.matrixWorld);
    this.headWorldQuat.copy(this.rig.quaternion).multiply(this.headQuat);
    for (const h of this.hands) {
      h.target.copy(h.localPos).applyMatrix4(this.rig.matrixWorld);
      _a.copy(h.target).sub(this.head); if (_a.length() > this.maxArm) h.target.copy(this.head).addScaledVector(_a.normalize(), this.maxArm);
      h.quat.copy(this.rig.quaternion).multiply(h.localQuat);
    }
  }
  _shift(d) { this.rig.position.add(d); this.head.add(d); for (const h of this.hands) h.target.add(d); }

  // vitesse d'un lancer : le meilleur élan des derniers instants (on ouvre toujours la main un peu tard)
  elan(i, out) { const h = this.hands[i], J = (h.elan || []).filter((e) => this.time - e.t < 0.11).sort((a, b) => b.v.lengthSq() - a.v.lengthSq()).slice(0, 3); out.set(0, 0, 0); if (!J.length) return out.copy(h.vel); for (const e of J) out.add(e.v); return out.multiplyScalar(1.25 / J.length); }
  teleport(p, yaw = null) {
    if (yaw !== null) { // le regard doit pointer vers yaw
      _q.copy(this.headQuat); const f = _a.set(0, 0, -1).applyQuaternion(_q); const cur = Math.atan2(-f.x, -f.z);
      this.rig.quaternion.setFromAxisAngle(UP, yaw - cur);
    }
    this.rig.position.set(0, 0, 0); this.sync();
    this.rig.position.set(p.x - this.head.x, p.y + this.corps.yeux + 0.02 - this.head.y, p.z - this.head.z);
    this.reset();
  }
  reset() {
    this.sync(); this.v.set(0, 0, 0); this.hist.length = 0; this.lastRig.copy(this.rig.position); this.lastHead.copy(this.head);
    // la main part de la tête : c'est toujours une zone libre, elle ne peut pas naître sous le sol
    for (const h of this.hands) { h.last.copy(this.head); h.prevTarget.copy(h.target); h.was = h.touching = false; h.grab = null; h.vel.set(0, 0, 0); h.lastHit = this.time + 0.3; }
  }
  turn(angle) {
    this.sync(); _q.setFromAxisAngle(UP, angle); _a.copy(this.head);
    this.rig.position.sub(_a).applyQuaternion(_q).add(_a); this.rig.quaternion.premultiply(_q);
    this.v.applyQuaternion(_q); for (const s of this.hist) s.d.applyQuaternion(_q);
    this.sync(); this.lastRig.copy(this.rig.position);
    for (const h of this.hands) { if (!h.touching) h.last.copy(h.target); h.prevTarget.copy(h.target); }
  }

  update(dt) {
    this.time += dt; this.sync();
    if (this.frozen) { for (const h of this.hands) { h.last.copy(h.target); h.touching = h.was = false; } this.lastRig.copy(this.rig.position); this.lastHead.copy(this.head); return; }
    this.world.syncMovers(); if (this.vole) return this._vole(dt); this._porte();
    this._integrate(dt);
    if (!this.flat) this._locomote(dt); else this._flatHands(dt);
    this._resolve(false);
    this.lastHead.copy(this.head);
    if (this.head.y < this.world.killY) this.onFall?.();
  }

  // sur un manège qui tourne, on est emporté avec lui : le corps debout dessus, et la main posée dessus
  _porte() {
    const m = this.grounded && this.groundMover; if (m && m.porte && m.active && m.delta) { _a.copy(this.head); _a.y -= this.corps.yeux; _b.copy(_a).applyMatrix4(m.delta).sub(_a); if (_b.lengthSq() < 0.09) { this._shift(_b); this.lastRig.add(_b); this.lastHead.add(_b); } }
    for (const h of this.hands) if (h.was && h.mover?.porte && h.mover.delta) { _a.copy(h.last).applyMatrix4(h.mover.delta); if (_a.distanceToSquared(h.last) < 0.09) h.last.copy(_a); }
  }

  _integrate(dt) {
    _a.copy(this.head); _a.y -= FLOTTE * this.ech;
    const w = this.world.waterAt(_a), was = this.water; this.water = w;
    if (w > 0) {
      const sub = Math.min(1, w / 0.2); this.v.y += Math.min(3.5, (w - REPOS) * 24) * dt; // on flotte tout seul, et on remonte tout seul
      this.v.multiplyScalar(Math.exp(-(0.5 + 0.34 * this.v.length()) * sub * dt)); if (w < 0.6 && Math.abs(this.v.y) < 2) this.v.y *= Math.exp(-3 * dt); // on glisse loin à chaque brasse, sans ballotter à la surface
      if (was <= 0) this.onSplash?.(this.head, Math.abs(this.v.y));
    } else if (!this.noGravity) this.v.y -= this.gravity * dt;
    this._plaque(dt, w); if (this.flat && w <= 0 && !this.noGravity) this._sol(dt); const L = this.v.length() * dt, n = Math.min(12, Math.max(1, Math.ceil(L / 0.08)));
    this.grounded = false; this.fallSpeed = -this.v.y;
    for (let i = 0; i < n; i++) { _m.copy(this.v).multiplyScalar(dt / n); this._shift(_m); this._resolve(true); }
    if (this.grounded && w <= 0 && SURFACES[this.groundSurf].id === 'glisse') this.v.multiplyScalar(Math.exp(-0.07 * this.v.length() * dt)); // dans un toboggan, l'air freine un peu : on va vite, mais on ne s'envole pas dans les virages
    if (this.grounded) { if (this.airTime > 0.25 && this.fallSpeed > 2) this.onLand?.(this.fallSpeed, this.groundSurf); this.airTime = 0; } else this.airTime += dt;
  }

  // Dans un toboggan, l'eau plaque au fond : sur une pente raide on suit la coque au lieu de la survoler. Un vrai saut, lui, reste libre
  _plaque(dt, w) {
    if (this.glT === 0) this.glOK = this.v.dot(this.glN) < 1.2; this.glT += dt; if (!this.glOK || this.glT > 1.2 || w > 0 || this.noGravity || this.v.y > 0.6) return;
    const y = this.corps.yeux, d = this.world.ray(this.head, _bas, y + 1.4 * this.ech, _h1); if (!(d < y + 1.4 * this.ech) || _h1.normal.y < 0.25 || _h1.normal.y > 0.985 || SURFACES[_h1.surf].id !== 'glisse') return;
    const N = _h1.normal, v = this.v, l = v.length(), vn = v.dot(N), but = -7 * Math.max(0, d - y) * N.y; if (vn <= but) return;
    v.addScaledVector(N, (but - vn) * Math.min(1, 14 * dt)); const m = v.length(); if (m > 0.1 && m < l) v.multiplyScalar(l / m); // la pente tourne la vitesse, elle ne la mange pas
  }

  // Au clavier ou aux doigts : sur une pente (un escalier, une rampe), on ne glisse pas à l'arrêt, et on la monte et la descend sans décoller (tPente : on vient d'en quitter une)
  _sol(dt) {
    this.tPente = Math.max(0, (this.tPente || 0) - dt); if (this.airTime > 0.12 || this.grimpe) return; const e = this.ech, d = this.world.ray(this.head, _bas, this.corps.yeux + 0.3 * e, _h1); if (!(d < this.corps.yeux + 0.3 * e)) return; const N = _h1.normal, s = SURFACES[_h1.surf], v = this.v, plat = N.y > 0.999; if (N.y < 0.75 || (plat && !this.tPente) || s.id === 'glisse' || s.bounce > 0.3 || v.dot(N) > 2.4) return;
    if (!plat) this.tPente = 0.3; const g = this.gravity * dt, vide = d - this.corps.longueur - this.corps.rayon / N.y; if (this.arret && vide < 0.012 && v.lengthSq() < 0.09) { v.copy(N).multiplyScalar(-0.03); return; } v.y += g; v.addScaledVector(N, -g * N.y); if (vide > 0.004) { const vn = v.dot(N), but = -Math.min(4, vide * N.y * 14); if (vn > but) v.addScaledVector(N, but - vn); }
  }

  // Un créateur qui vole : ni gravité, ni poussée des mains
  _vole(dt) {
    const n = Math.min(12, Math.max(1, Math.ceil(this.v.length() * dt / 0.08))); this.grounded = false; this.airTime = 0; this.water = 0; for (let i = 0; i < n; i++) { _m.copy(this.v).multiplyScalar(dt / n); this._shift(_m); if (!this.traverse) this._resolve(false); }
    for (const h of this.hands) { h.vel.copy(h.target).sub(h.prevTarget).divideScalar(Math.max(dt, 1e-4)); this._elan(h); h.prevTarget.copy(h.target); h.last.copy(h.target); h.touching = h.was = h.col = false; h.grab = null; } this._history(dt); this.lastHead.copy(this.head); if (this.head.y < this.world.killY) this.onFall?.();
  }
  _elan(h) { const J = h.elan ??= Array.from({ length: 10 }, () => ({ v: new THREE.Vector3(), t: -9 })), e = J[h.ie = ((h.ie | 0) + 1) % J.length]; e.v.copy(h.vel); e.t = this.time; }

  // Sort le corps des murs, et fait réagir la vitesse
  _resolve(respond) {
    _a.copy(this.head); _b.copy(this.head); _b.y -= this.corps.longueur; _c.copy(_a);
    if (!this.world.capsule(_a, _b, this.corps.rayon, this.contacts)) return;
    this._shift(_c.subVectors(_a, _c));
    for (const c of this.contacts) {
      const s = SURFACES[c.surf], vn = this.v.dot(c.n);
      if (c.n.y > (s.id === 'glisse' ? 0.2 : 0.7)) { this.glT = 0; this.glN.copy(c.n); } // on peut aussi entrer dans la glisse en courant depuis le plancher
      if (c.n.y > 0.5) { this.grounded = true; this.groundNy = c.n.y; this.groundN.copy(c.n); this.groundSurf = c.surf; this.groundMover = c.mover; }
      if (vn >= 0) continue;
      const e = s.bounce && vn < -1.6 && (!c.mover || c.mover.rebond) ? s.bounce : 0;
      this.v.addScaledVector(c.n, -vn * (1 + e));
      if (e > 0.5 && c.n.y > 0.5) this.onHit?.(null, c.surf, -vn, this.head);
      if (respond && !this.flat) { // frottement de Coulomb
        const k = this.v.dot(c.n); _t.copy(this.v).addScaledVector(c.n, -k); const vt = _t.length();
        if (vt > 1e-4) this.v.addScaledVector(_t, -Math.min(1, s.mu * -vn / vt));
      }
    }
  }

  // La main se colle à la première surface rencontrée, avec un peu de glisse
  _cast(start, move, single, out) {
    if (!this.world.sweep(start, move, this.mainR, _h1)) return false;
    const s = SURFACES[_h1.surf], slip = s.slip > 0.001 ? s.slip : single ? 0.001 : 0.03;
    out.normal.copy(_h1.normal); out.surf = _h1.surf; out.mover = _h1.mover; out.end.copy(_h1.end); out.slip = slip;
    _t.copy(start).add(move).sub(_h1.end); _t.addScaledVector(_h1.normal, -_t.dot(_h1.normal)).multiplyScalar(slip); // projection sur la surface
    if (_t.lengthSq() < 1e-12) return true;
    if (this.world.sweep(_h1.end, _t, this.mainR, _h2)) {
      if (slip > 0.1) { _c.copy(_h1.end).add(_t).sub(_h2.end); _c.addScaledVector(_h2.normal, -_c.dot(_h2.normal)); if (_c.lengthSq() > 1e-10) { this.world.sweep(_h2.end, _c, this.mainR, _h4); out.end.copy(_h4.end); return true; } } // un toboggan est fait de facettes : au creux entre deux, la main continue sur la suivante au lieu de s'y coincer
      out.end.copy(_h2.end); return true;
    }
    const p = _b.copy(_h1.end).add(_t); _c.copy(start).add(move).sub(p);
    if (this.world.sweep(p, _c, this.mainR, _h2)) out.end.copy(_h2.end);
    return true;
  }

  // Escalade d'un mur droit : la main reste collée tant qu'on ne l'écarte pas franchement (mv est ramené vers le mur)
  _colle(h, mv) {
    if (!h.was || h.slipping || Math.abs(h.normal.y) > 0.6 || !SURFACES[h.surf].escalade) return false;
    const k = mv.dot(h.normal); if (k > 0.1 || h.vel.dot(h.normal) > 0.8) return false;
    if (k > -0.004) mv.addScaledVector(h.normal, -k - 0.004); return true;
  }
  // appuyer doucement contre ce mur ne repousse pas le corps ; une vraie poussée, si
  _souple(h) {
    if (Math.abs(h.normal.y) > 0.6 || !SURFACES[h.surf].escalade) { h.mou = 0; return; }
    const k = h.first.dot(h.normal); if (!h.was) h.mou = 0;
    h.mou = Math.max(h.mou, Math.min(k, h.bras.dot(h.normal) > -2.2 ? 0.14 * this.ech : 0.05 * this.ech)); h.mou = Math.max(0, Math.min(h.mou, k)); h.first.addScaledVector(h.normal, -h.mou);
  }

  _locomote(dt) {
    const [L, R] = this.hands, g = _m.set(0, -2 * 9.8 * dt * dt, 0).y;
    for (const h of this.hands) {
      h.col = false; h.first.set(0, 0, 0);
      h.vel.copy(h.target).sub(h.prevTarget).divideScalar(Math.max(dt, 1e-4)); // vitesse de la main dans le monde
      this._elan(h);
      h.bras.copy(h.localPos).sub(h.prevLocal).divideScalar(Math.max(dt, 1e-4)).applyQuaternion(this.rig.quaternion); h.prevLocal.copy(h.localPos); h.colle = false;
      if (!h.tracked) { h.last.copy(h.target); continue; }
      h.libre = this.libres > this.time || (h.libre && !this.world.lineClear(this.head, h.target)); if (h.libre) { h.last.copy(h.target); h.grab = null; continue; } // on nage au joystick
      if (this.bounceSkip > this.time) continue;
      // agripper une prise (corde, barreau…) en serrant la poignée
      if (h.grab) {
        if (h.grip < 0.4) h.grab = null;
        else {
          if (h.grab.mover) h.last.copy(h.grab.local).applyMatrix4(h.grab.mover.object.matrixWorld);
          h.first.copy(h.last).sub(h.target); h.col = true; this.v.set(0, 0, 0); continue;
        }
      } else if (h.grip > 0.6 && !h.gripHeld) {
        const pr = 0.17 * this.ech, d = this.world.nearestGrab(h.target, pr, _h1);
        if (d < pr) {
          h.grab = { mover: _h1.mover, local: h.target.clone() }; if (_h1.mover) h.grab.local.applyMatrix4(_h1.mover.inv);
          h.last.copy(h.target); h.surf = _h1.surf; h.col = true; h.gripHeld = true; this._touch(h, 1.5); continue;
        }
      }
      h.gripHeld = h.grip > 0.6;
      const mv = _a.copy(h.target).sub(h.last); mv.y += g;
      h.colle = this._colle(h, mv);
      if (this._cast(h.last, mv, true, _h3)) {
        h.slipping = _h3.slip > 0.1; const vite = h.slipping && this.v.lengthSq() > 1.5; h.first.copy(h.was && !vite ? h.last : _h3.end).sub(h.target); if (vite) { const k = h.first.dot(this.v); if (k < 0) h.first.addScaledVector(this.v, -k / this.v.lengthSq()); } // lancé dans un toboggan, la main file sur le bord : elle ne retient jamais le corps
        h.normal.copy(_h3.normal); h.surf = _h3.surf; h.mover = _h3.mover; h.col = true;
        this._souple(h);
        if (!h.was) {
          const vn = this.v.dot(h.normal), e = SURFACES[h.surf].bounce;
          if (e > 0.5 && vn < -2) { // trampoline : on rebondit aussi sur les mains
            this.v.addScaledVector(h.normal, -vn * (1 + e)); this._touch(h, -vn); this.bounceSkip = this.time + 0.18; h.col = false; h.first.set(0, 0, 0); h.last.copy(_h3.end); continue;
          }
          this._touch(h, h.vel.length());
        }
        if (h.slipping) this.v.addScaledVector(h.normal, -Math.min(0, this.v.dot(h.normal))); else this.v.set(0, 0, 0);
      }
    }
    const both = (L.col || L.was) && (R.col || R.was);
    const mv = V_mv.copy(L.first).add(R.first); if (both) mv.multiplyScalar(0.5);
    // la tête ne traverse pas les murs
    if (mv.lengthSq() > 1e-12) {
      _a.copy(this.head).add(mv).sub(this.lastHead);
      if (this.world.sweep(this.lastHead, _a, this.corps.rayon * 0.98, _h2)) {
        // on garde la partie du mouvement qui glisse le long de l'obstacle
        _b.copy(_h2.end).sub(this.head); _c.copy(this.head).add(mv).sub(_h2.end); _c.addScaledVector(_h2.normal, -_c.dot(_h2.normal));
        const n = V_n.copy(_h2.normal), e = V_e.copy(_h2.end); mv.copy(_b);
        if (!this.world.sweep(e.addScaledVector(n, 0.002), _c, this.corps.rayon * 0.98, _h2)) mv.add(_c); else mv.copy(_h2.end).sub(this.head);
      }
      this._shift(mv);
    }
    for (const h of this.hands) {
      if (!h.tracked) continue;
      if (h.grab || h.libre) { h.prevTarget.copy(h.target); continue; }
      _a.copy(h.target).sub(h.last); if (h.colle && h.col) this._colle(h, _a);
      if (this.bounceSkip > this.time) { if (this.world.sweep(h.last, _a, this.mainR, _h3)) h.last.copy(_h3.end); else h.last.copy(h.target); }
      else if (this._cast(h.last, _a, !both, _h3)) { h.last.copy(_h3.end); if (!h.col) { h.normal.copy(_h3.normal); h.surf = _h3.surf; h.mover = _h3.mover; if (!h.was) this._touch(h, h.vel.length()); } h.col = true; } else h.last.copy(h.target);
      h.prevTarget.copy(h.target);
    }
    this._history(dt);
    // la poussée devient de l'élan
    if (L.col || R.col) {
      const slide = (L.col && L.slipping && !R.col) || (R.col && R.slipping && !L.col), sp = this.avg.length();
      if (!slide && sp > this.limit) {
        let mul = this.jumpMul * (1 + (this.boost - 1) * 0.45), max = this.maxJump * this.boost; const s = SURFACES[(L.col ? L : R).surf]; if (s.bounce > 0.5) { mul *= 1.25; max *= 1.3; }
        this.v.copy(this.avg).multiplyScalar(sp * mul > max ? max / sp : mul);
      }
    }
    // main coincée derrière un obstacle : on la libère
    for (const h of this.hands) {
      if (h.col && !h.grab) {
        const d = h.target.distanceTo(h.last);
        if (d > 0.12 * this.ech && this.world.lineClear(this.head, h.target) && (d > this.unstick || (h.slipping && this.v.lengthSq() > 1.5) || !this.world.lineClear(this.head, h.last))) { h.last.copy(h.target); h.col = false; }
      }
      if (h.was && !h.col) h.airTime = 0; else if (!h.col) h.airTime += dt;
      h.touching = h.was = h.col; if (h.grab) h.was = true;
    }
    this._swim(dt);
  }
  _touch(h, speed) { if (this.time - h.lastHit > 0.09) { h.lastHit = this.time; this.onHit?.(h, h.surf, speed, h.last); } }

  _history(dt) {
    const s = this.hist.length > 24 ? this.hist.shift() : { d: V(), dt: 0 };
    s.d.copy(this.rig.position).sub(this.lastRig); s.dt = dt; this.hist.push(s); this.lastRig.copy(this.rig.position);
    this.avg ??= V(); this.avg.set(0, 0, 0); let T = 0;
    for (let i = this.hist.length - 1; i >= 0 && T < 0.1; i--) { this.avg.add(this.hist[i].d); T += this.hist[i].dt; }
    if (T > 0) this.avg.divideScalar(T);
  }

  _swim(dt) { // dans l'eau, pousser l'eau en arrière fait avancer ; ramener les mains vers l'avant ne freine presque pas
    const f = V_n.set(0, 0, -1).applyQuaternion(this.headWorldQuat), M = this.manche; if (this.water > 0 && M) this._manche(M, f, dt); else if (this.tHisse > 0) { this.tHisse -= dt; const k = Math.min(1, 8 * dt); this.v.x += (V_hi.x * 2 - this.v.x) * k; this.v.z += (V_hi.z * 2 - this.v.z) * k; } // on vient de se hisser : on avance jusque sur le bord
    for (const h of this.hands) {
      const inW = this.world.waterAt(h.target) > 0;
      if (inW !== h.inWater) { h.inWater = inW; if (h.vel.length() > 0.8) this.onSplash?.(h.target, h.vel.length() * 0.5); }
      if (inW && !h.col && h.tracked) {
        _b.copy(this.v).sub(h.vel); const sp = _b.length(); if (sp < 0.4 || this.water <= 0 || this.v.length() > 4.6) continue; // mouvement du bras par rapport au corps, à l'envers : la poussée
        const p = _b.dot(f); if (p < 0) _b.addScaledVector(f, -p * 0.8); if (_b.y < 0 && f.y > -0.5) _b.y *= 0.3; this.v.addScaledVector(_b, Math.min(0.2, 2.6 * dt * Math.min(1.6, sp / 2)));
      }
    }
  }

  // au casque, le joystick aussi fait nager : on va où l'on regarde (sans couler tant qu'on ne regarde pas franchement vers le bas), et on se hisse tout seul au bord
  _manche([A, B], f, dt) {
    let y = Math.abs(A.y) > Math.abs(B.y) ? A.y : B.y, x = A.x; y = Math.abs(y) < 0.2 ? 0 : -y; x = Math.abs(x) < 0.2 ? 0 : x; if (!x && !y) return; this.libres = Math.max(this.libres, this.time + 0.06); /* les mains traversent tout : elles ne retiennent plus le corps */ const l = Math.hypot(f.x, f.z) || 1, bas = f.y < -0.45 || this.water > 0.8, d = V_mv;
    if (bas) d.copy(f).multiplyScalar(y); else d.set(f.x / l * y, 0, f.z / l * y); d.x -= f.z / l * x; d.z += f.x / l * x; const m = d.length(); if (m > 1) d.divideScalar(m); this.v.x += (d.x * 3.4 - this.v.x) * Math.min(1, 4 * dt); this.v.z += (d.z * 3.4 - this.v.z) * Math.min(1, 4 * dt); if (bas) this.v.y += d.y * 9 * dt; if (this.hisse(d.setY(0))) { this.tHisse = 0.5; this.libres = this.time + 0.5; V_hi.copy(d); }
  }
  // au bord de l'eau : on se hisse dehors (d = la direction où l'on veut aller, à plat)
  hisse(d) {
    if (!(this.water > 0 && this.water < 0.8) || d.lengthSq() < 0.05) return false; d.normalize(); let mur = false; for (const q of [0.42, 0.2, 0.02]) { _a.copy(this.head); _a.y -= q; if (this.world.ray(_a, d, 0.5, _h1) < 0.5 && Math.abs(_h1.normal.y) < 0.6) { mur = true; break; } }
    if (!mur) return false; _a.copy(this.head); _a.y += 0.85; if (this.world.ray(_a, d, 0.75, _h2) !== Infinity) return false; this.v.y = Math.max(this.v.y, 3.9); return true;
  }

  // Mode écran : les mains sont animées par flat.js, elles suivent simplement leur cible
  _flatHands() { for (const h of this.hands) { h.vel.copy(h.target).sub(h.prevTarget); h.prevTarget.copy(h.target); h.last.copy(h.target); } this._history(1 / 60); }

  get feetY() { return this.head.y - this.corps.yeux; }
}
const V_mv = V(), V_n = V(), V_e = V(), V_hi = V();
