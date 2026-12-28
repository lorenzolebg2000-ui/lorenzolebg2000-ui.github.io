// Les dix manèges du parc d'attractions : comment chacun bouge, où sont ses places, et ce que l'on peut lui commander.
// Repère d'un manège : son centre au sol, z vers les visiteurs. Repère d'une place : l'assise à l'origine, -z droit devant, y vers le haut.
// Les mesures viennent de assets/niveaux/manege.json (tools/manege_plan.py) ; les pièces, de assets/modeles/attractions.glb (tools/manege_objets.py).
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), { sin, cos, abs, min, max, sqrt, floor, sign } = Math, TOUR = Math.PI * 2, RAD = Math.PI / 180, al = Math.random;
const _m = M4(), _n = M4(), _t = M4(), _p = V(), _d = V(), _x = V(), _y = V(), _z = V(), _o = V();
export const borne = (x, a, b) => min(b, max(a, x)), plie = (a) => Math.atan2(sin(a), cos(a)), vers = (x, but, pas) => x + borne(but - x, -pas, pas), doux = (x) => { x = borne(x, 0, 1); return x * x * (3 - 2 * x); };
const T = (m, x, y, z) => m.multiply(_t.makeTranslation(x, y, z)), RX = (m, a) => m.multiply(_t.makeRotationX(a)), RY = (m, a) => m.multiply(_t.makeRotationY(a)), RZ = (m, a) => m.multiply(_t.makeRotationZ(a)), r2 = (x) => Math.round(x * 100) / 100, r3 = (x) => Math.round(x * 1000) / 1000;
export const VIVES = ['#ff5a5f', '#ffc42e', '#3fa9f5', '#38c98b', '#9b6bff', '#ff8a3c', '#ff8ac0', '#2cc3cf'];
const POILS = ['#a8683c', '#e0a050', '#5b8fe0', '#e07ab8', '#6fbf73', '#f2c94c', '#8c6bd6', '#d9cfe8', '#c4553f', '#4fb8b0'];
// toujours le même hasard sur tous les ordinateurs
export const tirage = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

export class Manege {
  constructor(A, i) {
    const p = A.plan, l = p.lieu[i]; this.A = A; this.i = i; this.g = A.game; this.c = p.cotes[p.noms[i]]; this.O = RY(T(M4().copy(A.ile), l[0], 0, l[1]), l[2]); this.centre = V().setFromMatrixPosition(this.O); this.vue = 7; this.haut = 3; /* la boule qui contient tout le manège, et jusqu'où il monte */
    this.m = 0; /* 0 : le robot conduit, 1 : un joueur */ this.on = 0; this.v = 3; this.d = 1; this.n = i + 1; /* le numéro du tour : il choisit les passagers */ this.t = 1 + tirage(i, 3, 5) * 6; this.tn = 9; this.sp = 0; this.repos = 8; this.dure = 38; this.gare = true; this.L = []; this.places = 0; this.plein = 0.5; this.vides = [];
  }
  // une pièce, en plusieurs exemplaires ; teintes : la couleur de chacun
  lot(nom, n = 1, teintes = null) { const o = this.A.lot(nom, n, this.i, teintes); this.L.push(o); return o; }
  // --- le robot : il fait monter, il lance le tour, il arrête, et il recommence (seul le chef du salon décide) ---
  robot(dt) { this.t -= dt; if (this.on) { if (this.t <= 0) this.on = 0; } else if (this.gare && this.t <= 0) { this.on = 1; this.t = this.dure; this.A.annonce(this, 'depart'); } }
  // le manège vient de s'arrêter : les passagers changent
  arrive() { this.gare = true; if (this.A.chef && !this.m) { this.n = (this.n % 997) + 1; this.tn = 0; this.t = this.repos; } this.A.annonce(this, 'arrive'); }
  // quelqu'un s'assoit : le robot n'attend plus longtemps, et le tour en cours dure assez pour en profiter
  bienvenue() { if (this.m) return; if (!this.on) this.t = min(this.t, 3.4); else if (this.t < this.dure * 0.7) this.t = this.dure * 0.7; }
  // y a-t-il un doudou à cette place ? (jamais là où un joueur est assis)
  doudou(k) { return !this.vides.includes(k) && tirage(this.i + 1, this.n, k + 1) < this.plein && !this.A.occupe(this.i, k); }
  libre(k) { return !this.A.occupe(this.i, k); }
  // la meilleure place libre pour qui est là (h : sa tête) ; on préfère celles où il n'y a pas de doudou
  mieux(h) { let b = -1, bd = 1e9; for (let k = 0; k < this.places; k++) { if (!this.libre(k)) continue; const d = this.note(k, h) + (this.doudou(k) ? 40 : 0); if (d < bd) { bd = d; b = k; } } return b; }
  note(k, h) { return this.siege(k, _n) && _p.setFromMatrixPosition(_n).distanceTo(h); }
  special() { this.sp = 5; }
  durs() { return []; }
  ombres() {}
  manche() { return false; }
  phase() { return []; }
  recale() {}
  // le milieu de ce qui bouge
  foyer(v) { v.copy(this.centre).y += this.haut * 0.5; return v; }
  // les mains du joueur, posées sur la barre (repère de la place ; s : -1 à gauche, 1 à droite)
  prise(o, s) { return o.set(s * 0.13, 0.28, -0.3); }
  gens(P) { for (let k = 0; k < this.places; k++) { const on = this.doudou(k), e = on ? borne((this.tn - 0.2 - (k % 7) * 0.09) / 0.28, 0, 1) : 0; if (e <= 0) { P.cache(k); continue; } this.siege(k, _n); const s = e * (1 + 0.35 * sin(e * 3.1416)); T(_n, 0, abs(sin(this.g.time * 5.2 + k * 1.9)) * 0.03 * min(1, this.elan * 3), 0); P.met(k, _n.multiply(_t.makeScale(s, s, s)), POILS[floor(tirage(k + 3, this.n, this.i) * POILS.length)]); } P.fin(); }
  get elan() { return this.on ? 1 : 0; }
  // une ombre douce au sol, à la hauteur y, sous le point (x, z) du repère m : large de r, longue de l
  tache(f, m, r, y = 0.03, l = r, x = 0, z = 0) { _o.set(x, 0, z).applyMatrix4(m); const e = m.elements, h = Math.hypot(e[0], e[2]) || 1, c = e[0] / h, s = e[2] / h; f(_t.set(c * r, 0, -s * l, _o.x, 0, 1, 0, y, s * r, 0, c * l, _o.z, 0, 0, 0, 1)); }
}
// durs() : les choses que l'on touche. [forme, sa place (faux : pas là en ce moment), emporte-t-elle celui qui monte dessus ?, son rayon]
const pave = (l, h, p, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(l, h, p).translate(x, y, z), rondin = (r, y0, y1, n = 32) => new THREE.CylinderGeometry(r, r, y1 - y0, n).translate(0, (y0 + y1) / 2, 0);

// --- tout ce qui tourne autour d'un axe : W, la vitesse de chaque cran (radians par seconde) ---
class Rond extends Manege {
  constructor(A, i, W, acc) { super(A, i); this.W = W; this.acc = acc; this.a = tirage(i, 1, 1) * 6; this.w = 0; }
  cible() { return this.on ? this.d * this.W[this.v - 1] : 0; }
  pas(dt) { this.w = vers(this.w, this.cible(), this.acc * dt); this.a = (this.a + this.w * dt) % TOUR; if (abs(this.w) > 0.02) this.gare = false; else if (!this.on && !this.gare && abs(this.w) < 0.004) this.arrive(); }
  get elan() { return abs(this.w) / this.W[4]; }
  phase() { return [r3(this.a), r3(this.w)]; }
  recale(P) { const d = plie(P[0] - this.a); this.a += abs(d) > 0.6 ? d : d * 0.3; this.w += (P[1] - this.w) * 0.4; }
}

// 1. Le Dragon des Nuages : les montagnes russes. s : où est la tête du train, en mètres depuis la gare
class Dragon extends Manege {
  constructor(A, i) { super(A, i); this.C = A.plan.circuit; this.s = this.c.arret; this.k = 0; this.dd = 1; this.vit = 0; this.places = 2 * this.c.n; this.vides = [0, 1]; this.plein = 0.55; this.repos = 9; this.vue = 8; this.haut = 7; this.wagons = this.lot('wagon', this.c.n); this.tete = this.lot('dragon_tete'); this.queue = this.lot('dragon_queue'); this.feu = 0; this.cran = 0; }
  // la voie à s mètres du départ : le milieu des rails, le devant vers -z, et le haut du côté des passagers
  voie(s, m) {
    const { L, n, P, U } = this.C, u = ((s % L) + L) % L / L * n, i = floor(u) % n, f = u - floor(u), a = (i + n - 1) % n * 3, b = i * 3, c = (i + 1) % n * 3, d = (i + 2) % n * 3, g = f * f, h = g * f, A = -0.5 * h + g - 0.5 * f, B = 1.5 * h - 2.5 * g + 1, C = -1.5 * h + 2 * g + 0.5 * f, D = 0.5 * h - 0.5 * g, a1 = -1.5 * g + 2 * f - 0.5, b1 = 4.5 * g - 5 * f, c1 = -4.5 * g + 4 * f + 0.5, d1 = 1.5 * g - f;
    _p.set(A * P[a] + B * P[b] + C * P[c] + D * P[d], A * P[a + 1] + B * P[b + 1] + C * P[c + 1] + D * P[d + 1], A * P[a + 2] + B * P[b + 2] + C * P[c + 2] + D * P[d + 2]); _z.set(a1 * P[a] + b1 * P[b] + c1 * P[c] + d1 * P[d], a1 * P[a + 1] + b1 * P[b + 1] + c1 * P[c + 1] + d1 * P[d + 1], a1 * P[a + 2] + b1 * P[b + 2] + c1 * P[c + 2] + d1 * P[d + 2]).normalize().negate();
    _y.set(U[b] + (U[c] - U[b]) * f, U[b + 1] + (U[c + 1] - U[b + 1]) * f, U[b + 2] + (U[c + 2] - U[b + 2]) * f); _x.crossVectors(_y, _z).normalize(); _y.crossVectors(_z, _x); return m.makeBasis(_x, _y, _z).setPosition(_p).premultiply(this.O);
  }
  allure(s) { const { L, n, V: W } = this.C, u = ((s % L) + L) % L / L * n, i = floor(u) % n; return W[i] + (W[(i + 1) % n] - W[i]) * (u - floor(u)); }
  robot(dt) { this.t -= dt; if (this.t > 0) return; if (this.gare) { this.on = 1; this.t = 6; this.A.annonce(this, 'depart'); } else this.on = 0; } // un tour, puis il freine en gare
  bienvenue() { if (!this.m && this.gare) this.t = min(this.t, 3.4); }
  pas(dt) {
    const { L } = this.C, R = this.c.arret, reste = ((this.d > 0 ? R - this.s : this.s - R) % L + L) % L; this.dd = vers(this.dd, this.d, dt * 1.1); if (this.feu > 0) this.feu -= dt; if (this.gare) { if (!this.on) { this.vit = this.k = 0; return; } this.gare = false; this.dd = this.d; }
    this.k = min(1, this.k + dt / 2.4); let v = this.allure(this.s) * [0.7, 0.85, 1, 1.15, 1.32][this.v - 1] * this.k; if (!this.on && reste < 9 && this.dd * this.d > 0) v = min(v, sqrt(0.9 * reste) + 0.03); const ds = v * dt; this.vit = v * this.dd;
    if (!this.on && this.dd * this.d > 0 && (reste <= ds + 0.01 || reste > L - 0.02)) { this.s = R; this.vit = this.k = 0; this.arrive(); } else this.s = ((this.s + ds * this.dd) % L + L) % L;
  }
  get elan() { return abs(this.vit) / 13; }
  pose() { const c = this.c, W = this.wagons; this.tete.met(0, this.voie(this.s, _m)); for (let k = 0; k < c.n; k++) W.met(k, this.voie(this.s - c.pas * (k + 1), _m)); this.queue.met(0, this.voie(this.s - c.pas * (c.n + 1), _m)); W.fin(); this.tete.fin(); this.queue.fin(); }
  foyer(v) { return v.setFromMatrixPosition(this.voie(this.s - this.c.pas * 3, _n)); }
  durs() { return Array.from({ length: this.c.n + 2 }, (_, k) => [pave(1.24, 0.92, 1.5, 0, 0.46, 0), (m) => this.gare && this.voie(this.s - this.c.pas * k, m), true, 1.2]); } // en gare seulement
  siege(k, m) { const c = this.c; return T(this.voie(this.s - c.pas * ((k >> 1) + 1), m), k % 2 ? c.siege[0] : -c.siege[0], c.siege[1], 0.08); }
  note(k) { return k; } // devant, c'est le plus drôle
  special() { this.feu = 1.5; this.g.audio.play('rugir', { pos: _p.setFromMatrixPosition(this.voie(this.s, _m)), vol: 1, ref: 5, max: 90 }); }
  gueule(p, d) { this.voie(this.s, _m); p.set(0, 0.72, -1.05).applyMatrix4(_m); return d.set(0, 0.02, -1).transformDirection(_m); }
  phase() { return [r2(this.s), r2(this.k), this.gare ? 1 : 0]; }
  recale(P) { const L = this.C.L; if (P[2] && !this.gare) { if (abs(P[0] - this.s) < 6) return; this.s = P[0]; this.k = 0; this.gare = true; return; } let d = (P[0] - this.s) % L; if (d > L / 2) d -= L; if (d < -L / 2) d += L; this.s = ((this.s + (abs(d) > 9 ? d : d * 0.15)) % L + L) % L; if (!P[2]) this.gare = false; this.k += (P[1] - this.k) * 0.3; }
}

// 2. La Grande Roue
class Roue extends Rond {
  constructor(A, i) { super(A, i, [0.09, 0.15, 0.21, 0.3, 0.42], 0.07); this.places = 2 * this.c.n; this.plein = 0.42; this.dure = 62; this.repos = 9; this.vue = 10.5; this.haut = 19.8; this.roue = this.lot('roue'); this.nac = this.lot('nacelle', this.c.n, VIVES); this.bal = 0; this.vb = 0; }
  pas(dt) { const w = this.w; super.pas(dt); this.vb += (-this.bal * 7 - this.vb * 0.9 - (this.w - w) / max(dt, 1e-3) * 1.6) * dt; this.bal = borne(this.bal + this.vb * dt, -0.3, 0.3); }
  nacelle(k, m) { const c = this.c, a = this.a + (18 + 36 * k) * RAD; return RZ(T(m.copy(this.O), c.R * sin(a), c.H + c.R * cos(a), 0), this.bal * 0.6 + sin(this.g.time * 1.1 + k * 1.7) * 0.018); }
  pose() { const c = this.c; this.roue.met(0, RZ(T(_m.copy(this.O), 0, c.H, 0), -this.a)); this.roue.fin(); for (let k = 0; k < c.n; k++) this.nac.met(k, this.nacelle(k, _m)); this.nac.fin(); }
  siege(k, m) { return RY(T(this.nacelle(k >> 1, m), k % 2 ? 0.3 : -0.3, this.c.siege[1], -0.06), Math.PI); }
  note(k) { return 1 + cos(this.a + (18 + 36 * (k >> 1)) * RAD) + (k % 2) * 0.01; } // la nacelle la plus basse
  special() { this.sp = 6.5; this.tf = 0; } // un feu d'artifice
  prise(o, s) { return o.set(s * 0.3, 0.2, -0.34); }
}

// 3. Le Carrousel : douze animaux qui montent et descendent
const BETES = ['m_cheval', 'm_lapin', 'm_elephant', 'm_dino'];
class Carrousel extends Rond {
  constructor(A, i) { super(A, i, [0.22, 0.38, 0.55, 0.75, 1], 0.2); this.places = 12; this.plein = 0.45; this.dure = 46; this.vue = 5.4; this.haut = 5.4; this.f = 0; this.car = this.lot('carrousel'); this.b = BETES.map((n, k) => this.lot(n, 3, [VIVES[k], VIVES[k + 3], VIVES[(k + 5) % 8]])); }
  pas(dt) { super.pas(dt); this.f = (this.f + this.w * dt * (this.sp > 0 ? 9 : 4.5)) % TOUR; }
  cible() { return super.cible() * (this.sp > 0 ? 1.45 : 1); } // au galop
  bete(k, m) { const c = this.c, d = k > 7, r = c.rangs[d ? 1 : 0][0], a = d ? (k - 7.5) * 90 * RAD : k * 45 * RAD; return T(RY(T(RY(m.copy(this.O), this.a + a), 0, c.y + c.siege + c.monte * sin(this.f + k * 1.9), r), -Math.PI / 2), 0, 0, 0.22); }
  pose() { this.car.met(0, RY(_m.copy(this.O), this.a)); this.car.fin(); for (let k = 0; k < 12; k++) this.b[k % 4].met(floor(k / 4), this.bete(k, _m)); for (const b of this.b) b.fin(); }
  durs() { const c = this.c, sol = (m) => RY(m.copy(this.O), this.a); return [[rondin(c.r, 0.14, c.y, 48), sol, true, c.r], [rondin(0.84, c.y, 3.2, 12), sol, true, 1], ...Array.from({ length: 12 }, (_, k) => [pave(0.4, 0.62, 1.02, 0, -0.29, -0.02), (m) => this.bete(k, m), true, 0.8])]; }
  siege(k, m) { return T(this.bete(k, m), 0, 0.04, 0.02); }
  special() { this.sp = 8; }
  prise(o, s) { return o.set(s * 0.05, 0.3 + s * 0.06, -0.26); }
}

// 4. Les autos tamponneuses : chaque voiture a sa place, son cap et son élan. Un joueur conduit la sienne sur son propre ordinateur.
const DL = 0.78, DW = 0.55, face_ = (u, nx, nz) => { const f = sin(u.a) * nx + cos(u.a) * nz; return 1 / sqrt(f * f / (DL * DL) + (1 - f * f) / (DW * DW)); }; // demi-longueur et demi-largeur d'une auto ; face_ : du milieu au pare-chocs, dans une direction
class Autos extends Manege {
  constructor(A, i) {
    super(A, i); const c = this.c; this.places = c.n; this.plein = 2; this.dure = 48; this.repos = 7; this.vue = 7; this.haut = 2; this.bx = c.L / 2 + 0.05 - DW; this.bz = c.l / 2 + 0.05 - DW; this.auto = this.lot('auto', c.n, VIVES); this.p = 0;
    this.U = Array.from({ length: c.n }, (_, k) => ({ x: ((k % 4) - 1.5) * 2.3, z: k < 4 ? -1.5 : 1.5, a: k < 4 ? 0 : Math.PI, vx: 0, vz: 0, w: 0, gaz: 0, vol: 0, but: V(), tb: 0, rec: 0, turbo: 0, tj: 9, net: null }));
  }
  get elan() { return this.p; }
  pas(dt) {
    this.p = vers(this.p, this.on ? 1 : 0, dt * 0.8); if (this.p > 0.05) this.gare = false; else if (!this.on && !this.gare && this.U.every((u) => abs(u.vx) + abs(u.vz) < 0.15)) this.arrive();
    const A = this.A, U = this.U, F = [0.55, 0.75, 1, 1.3, 1.65][this.v - 1]; U.forEach((u, k) => {
      const q = A.qui(this.i, k); if (q === -1 ? !A.chef : q !== A.moi) { this.loin(u, dt); return; } u.tj += dt; u.net = null; if (u.tj > (this.m ? 1e9 : 3.5) || q === -1) this.pilote(u, k, dt); /* sans les mains d'un joueur, c'est le robot qui conduit */ u.turbo = max(0, u.turbo - dt);
      const fx = -sin(u.a), fz = -cos(u.a), g = u.gaz * this.p * F * (u.turbo > 0 ? 2 : 1) * 6.4; u.vx += fx * g * dt; u.vz += fz * g * dt; const al_ = u.vx * fx + u.vz * fz, k1 = Math.exp(-2.1 * dt), k2 = Math.exp(-6 * dt), lx = u.vx - fx * al_, lz = u.vz - fz * al_; u.vx = fx * al_ * k1 + lx * k2; u.vz = fz * al_ * k1 + lz * k2;
      u.w += (-u.vol * 3 * min(1, 0.35 + abs(al_) * 0.6) * this.p * (al_ < -0.25 && u.gaz < 0 ? -1 : 1) - u.w) * min(1, 9 * dt); u.a = plie(u.a + u.w * dt); u.x += u.vx * dt; u.z += u.vz * dt;
      const s1 = sin(u.a), c1 = cos(u.a); for (const [s, b] of [['x', this.c.L / 2 + 0.05 - Math.hypot(s1 * DL, c1 * DW)], ['z', this.c.l / 2 + 0.05 - Math.hypot(c1 * DL, s1 * DW)]]) if (abs(u[s]) > b) { u[s] = b * sign(u[s]); const v = u['v' + s]; if (v * u[s] > 0) { u['v' + s] = -v * 0.55; if (abs(v) > 0.7) this.choc(k, abs(v)); } }
    });
    for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) { // les chocs entre voitures : chacun corrige les siennes
      const a = U[i], b = U[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > 2 * DL || d < 1e-4) continue; const nx = dx / d, nz = dz / d, e = face_(a, nx, nz) + face_(b, nx, nz) - d; if (e < 0) continue; const ma = !a.net, mb = !b.net, v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, s = ma && mb ? 0.5 : 1; if (ma) { a.x -= nx * e * s; a.z -= nz * e * s; } if (mb) { b.x += nx * e * s; b.z += nz * e * s; }
      if (v > 0) { const J = v * 0.92; if (ma) { a.vx -= nx * J; a.vz -= nz * J; a.w += (al() - 0.5) * v * 1.4; } if (mb) { b.vx += nx * J; b.vz += nz * J; b.w += (al() - 0.5) * v * 1.4; } if (v > 0.7) this.choc(i, v, j); }
    }
  }
  // la voiture de quelqu'un d'autre : on suit ce que son ordinateur dit
  loin(u, dt) { const N = u.net ??= { x: u.x, z: u.z, a: u.a, vx: 0, vz: 0 }; N.x += N.vx * dt; N.z += N.vz * dt; const k = 1 - Math.exp(-9 * dt), x = u.x, z = u.z; u.x += (N.x - u.x) * k; u.z += (N.z - u.z) * k; u.a = plie(u.a + plie(N.a - u.a) * k); u.vx = (u.x - x) / max(dt, 1e-3); u.vz = (u.z - z) / max(dt, 1e-3); }
  unite(k) { const u = this.U[k]; return [r2(u.x), r2(u.z), r2(u.a), r2(u.vx), r2(u.vz)]; }
  recoitUnite(k, P) { const u = this.U[k]; if (!u) return; u.net = { x: borne(P[0], -this.bx, this.bx), z: borne(P[1], -this.bz, this.bz), a: P[2], vx: borne(P[3], -9, 9), vz: borne(P[4], -9, 9) }; if (Math.hypot(u.x - P[0], u.z - P[1]) > 3) { u.x = u.net.x; u.z = u.net.z; } }
  // le robot au volant : il vise un endroit ou une autre voiture, et recule quand il est coincé
  pilote(u, k, dt) { if ((u.tb -= dt) <= 0) { u.tb = 1.6 + al() * 2.6; const c = al() < 0.6 ? this.U[floor(al() * this.U.length)] : null; if (c && c !== u) u.but.set(c.x, 0, c.z); else u.but.set((al() * 2 - 1) * (this.bx - 0.5), 0, (al() * 2 - 1) * (this.bz - 0.5)); } if (u.rec > 0) { u.rec -= dt; u.gaz = -0.8; u.vol = k % 2 ? 1 : -1; return; } const d = plie(Math.atan2(-(u.but.x - u.x), -(u.but.z - u.z)) - u.a); u.vol = borne(-d * 1.5, -1, 1); u.gaz = abs(d) > 1.6 ? 0.35 : 0.75; if (this.on && Math.hypot(u.vx, u.vz) < 0.22) { if ((u.tc = (u.tc || 0) + dt) > 0.7) { u.tc = 0; u.rec = 0.7 + al() * 0.5; u.tb = 0; } } else u.tc = 0; }
  manche(x, y, dt, k) { const u = this.U[k]; if (abs(x) > 0.12 || abs(y) > 0.12) u.tj = 0; if (u.tj < 3.5 || this.m) { u.vol = x; u.gaz = y; } return true; }
  choc(k, v, j = -1) { this.A.tape(this, k, v, j); }
  voiture(k, m) { const u = this.U[k]; return RY(T(m.copy(this.O), u.x, this.c.y, u.z), u.a); }
  pose() { for (let k = 0; k < this.places; k++) this.auto.met(k, this.voiture(k, _m)); this.auto.fin(); }
  siege(k, m) { return T(this.voiture(k, m), 0, this.c.siege, 0.17); }
  special(k) { const u = this.U[k]; if (u) u.turbo = 1.3; this.g.audio.play('klaxon', { pos: k >= 0 ? _p.setFromMatrixPosition(this.voiture(k, _m)) : this.centre, vol: 0.8, ref: 3 }); }
  prise(o, s) { return o.set(s * 0.12, 0.2, -0.33); }
  phase() { return [r2(this.p)]; }
  recale(P) { this.p += (P[0] - this.p) * 0.4; }
  // les voitures dont cet ordinateur s'occupe, à la suite : [numéro, x, z, cap, vx, vz, numéro, …]
  etatVoitures() { const P = []; this.U.forEach((u, k) => { if (!u.net) P.push(k, ...this.unite(k)); }); return P; }
  recoitVoitures(P) { for (let q = 0; q + 5 < P.length; q += 6) if (this.U[P[q]] && this.A.qui(this.i, P[q]) !== this.A.moi) this.recoitUnite(P[q], P.slice(q + 1, q + 6)); }
  durs() { return this.U.map((_, k) => [pave(1.02, 0.6, 1.46, 0, 0.32, 0), (m) => this.voiture(k, m), true, 0.95]); }
  ombres(f) { for (let k = 0; k < this.places; k++) this.tache(f, this.voiture(k, _m), 0.74, this.c.y + 0.014, 1.02); }
}

// 5. Les Chaises volantes : plus ça tourne vite, plus elles s'écartent
class Chaises extends Rond {
  constructor(A, i) { super(A, i, [0.45, 0.65, 0.85, 1.02, 1.2], 0.085); this.places = this.c.n; this.plein = 0.5; this.dure = 42; this.vue = 6.6; this.haut = 7; this.ec = 0; this.on_ = 0; this.fo = 0; this.co = this.lot('couronne_chaises'); this.ch = this.lot('chaise', this.c.n, VIVES); }
  pas(dt) { super.pas(dt); const c = this.c, w2 = this.w * this.w; for (let q = 0; q < 3; q++) this.ec += (Math.atan(w2 * (c.R + c.chaine * sin(this.ec)) / 9.8) - this.ec) * 0.5; this.on_ = vers(this.on_, this.sp > 0 ? 1 : 0, dt * 0.45); this.fo = (this.fo - 0.9 * dt) % TOUR; }
  couronne(m) { const c = this.c; T(m.copy(this.O), 0, c.H + c.haut * doux(abs(this.w) / 1.05), 0); if (this.on_ > 0) { const t = 0.085 * doux(this.on_); m.multiply(_t.makeRotationAxis(_d.set(cos(this.fo), 0, sin(this.fo)), t)); } return RY(m, this.a); }
  pose() { this.co.met(0, this.couronne(_m)); this.co.fin(); for (let k = 0; k < this.places; k++) this.ch.met(k, this.chaise(k, _m)); this.ch.fin(); }
  chaise(k, m) { const t = this.g.time; return RX(RZ(RY(T(RY(this.couronne(m), k * 30 * RAD), 0, 0.02, this.c.R), -Math.PI / 2), this.ec + sin(t * 1.7 + k * 2.1) * 0.012), sin(t * 1.3 + k * 1.3) * 0.016); }
  ombres(f) { for (let k = 0; k < this.places; k++) { T(this.chaise(k, _m), 0, -this.c.chaine, 0); const r = Math.hypot(_m.elements[12] - this.centre.x, _m.elements[14] - this.centre.z); if (r < 4.1 || r > 4.5) this.tache(f, _m, 0.42, r < 4.3 ? 0.176 : 0.03); } }
  siege(k, m) { return T(this.chaise(k, m), 0, -this.c.chaine, 0.03); }
  special() { this.sp = 11; } // la vague
  prise(o, s) { return o.set(s * 0.25, 0.5, -0.03); }
}

// 6. Le Drakkar : un grand pendule. th : l'angle, q : sa vitesse
const W0 = 1.6;
class Drakkar extends Manege {
  constructor(A, i) { super(A, i); this.places = 8; this.plein = 0.5; this.dure = 44; this.vue = 5.8; this.haut = 10.8; this.th = 0; this.q = 0; this.p = 0; this.bo = 0; this.bat = this.lot('drakkar'); }
  pas(dt) {
    const but = this.on ? [22, 38, 54, 68, 82][this.v - 1] * RAD : 0; this.p = vers(this.p, but, dt * (this.on ? 0.16 : 0.24)); const n = 3, h = dt / n; if (this.on) this.gare = false; let tour = this.bo > 0;
    for (let k = 0; k < n; k++) { const E = this.q * this.q / 2 + W0 * (1 - cos(this.th)), B = tour ? W0 * 2.55 : W0 * (1 - cos(this.p)), sq = abs(this.q) > 0.02 ? sign(this.q) : this.on ? 1 : 0, u = borne((B - E) * 1.1, -0.75, tour ? 1.1 : 0.42) * sq; this.q += (-W0 * sin(this.th) + u - (this.on ? 0 : this.q * (0.15 + 1.1 * Math.exp(-8 * E)))) * h; const a = this.th; this.th += this.q * h; if (tour && sign(sin(this.th)) !== sign(sin(a)) && cos(this.th) < 0 && --this.bo <= 0) tour = false; }
    this.th = plie(this.th); if (!this.on && !this.gare && abs(this.th) < 0.03 && abs(this.q) < 0.05) { this.th = this.q = 0; this.arrive(); } if (this.gare) { this.th *= 0.9; this.q = 0; }
  }
  get elan() { return borne(abs(this.q) / 2 + (this.on ? 0.1 : 0), 0, 1); }
  bateau(m) { return RZ(T(m.copy(this.O), 0, this.c.H, 0), this.th); }
  pose() { this.bat.met(0, this.bateau(_m)); this.bat.fin(); }
  ombres(f) { this.tache(f, T(this.bateau(_m), 0, -this.c.R, 0), 1.7 + abs(cos(this.th)) * 0.9, 0.176, 1.15); }
  siege(k, m) { const x = this.c.rangs[[0, 3, 1, 2][k >> 1]]; return RY(T(this.bateau(m), x, -this.c.R, k % 2 ? this.c.large : -this.c.large), x > 0 ? Math.PI / 2 : -Math.PI / 2); }
  note(k) { return k; } // aux deux bouts, c'est là que ça monte le plus haut
  special() { if (this.on || this.m) { this.on = 1; this.bo = 3; } } // trois loopings
  prise(o, s) { return o.set(s * 0.16, 0.24, -0.33); }
  phase() { return [r3(this.th), r3(this.q), r2(this.p), this.bo]; }
  recale(P) { const d = plie(P[0] - this.th); this.th = plie(this.th + (abs(d) > 1.2 ? d : d * 0.3)); this.q += (P[1] - this.q) * (abs(d) > 1.2 ? 1 : 0.35); this.p += (P[2] - this.p) * 0.5; this.bo = borne(P[3] | 0, 0, 3); if (abs(P[0]) + abs(P[1]) > 0.08) this.gare = false; }
}

// 7. La Tour de chute. e : 0 en bas, 1 monte, 2 attend en haut, 3 tombe, 4 finit de descendre
class Tour extends Manege {
  constructor(A, i) { super(A, i); this.places = this.c.n; this.plein = 0.5; this.repos = 8; this.vue = 2.6; this.haut = 9; this.y = this.c.bas; this.vy = 0; this.e = 0; this.te = 0; this.my = 0; this.ann = this.lot('anneau_tour'); }
  robot(dt) { this.t -= dt; if (this.gare && !this.on && this.t <= 0) { this.on = 1; this.A.annonce(this, 'depart'); } }
  bienvenue() { if (!this.m && this.gare) this.t = min(this.t, 3.4); }
  lache() { if (this.e === 3 || this.y < this.c.bas + 3) return false; this.e = 3; this.te = 0; this.vy = 0; this.A.annonce(this, 'chute'); return true; }
  pas(dt) {
    const c = this.c, up = [0.9, 1.3, 1.8, 2.5, 3.4][this.v - 1], f = c.bas + 4.1; this.te += dt; this.my *= Math.exp(-4 * dt);
    if (this.e === 3) { if (this.y > f) this.vy -= 10.5 * dt; else this.vy += min(26, max(0, this.vy * this.vy / (2 * max(0.25, this.y - c.bas - 0.45)))) * dt; this.y += this.vy * dt; if ((this.y < f && this.vy > -0.7) || this.y < c.bas + 0.4) { this.e = 4; this.vy = max(this.vy, -0.7); } }
    else if (this.e === 4) { this.vy = -min(0.8, 0.12 + (this.y - c.bas) * 1.1); this.y += this.vy * dt; if (this.y <= c.bas + 0.01) { this.y = c.bas; this.vy = 0; this.e = this.on = 0; this.arrive(); } }
    else { // on monte ; tout en haut, on attend : le robot lâche quand il veut, le joueur quand il appuie
      const but = this.m && abs(this.my) > 0.15 ? this.my * up : this.on ? up : this.e ? -1.6 : 0; this.vy = vers(this.vy, but, dt * 2.4); this.y = borne(this.y + this.vy * dt, c.bas, c.haut); if (this.y > c.bas + 0.02) { this.gare = false; if (this.e === 0) this.e = 1; } if (this.y >= c.haut) { this.vy = min(0, this.vy); if (this.e !== 2) { this.e = 2; this.te = 0; } } else if (this.y <= c.bas && this.vy <= 0) { if (this.e) { this.e = 0; this.arrive(); } this.vy = 0; } else if (this.e === 2 && this.y < c.haut - 0.1) this.e = 1;
      if (this.e === 2 && !this.m && this.A.chef && this.te > 1 + tirage(3, this.n, 7) * 2.6) this.lache();
    }
  }
  get elan() { return borne(abs(this.vy) / 9, 0, 1); }
  foyer(v) { return v.copy(this.centre).setY(this.centre.y + this.y); }
  ombres(f) { this.tache(f, this.O, 1.9 + this.y * 0.02, 0.31); }
  manche(x, y) { if (this.m) this.my = y; return !!this.m; }
  pose() { this.ann.met(0, T(_m.copy(this.O), 0, this.y, 0)); this.ann.fin(); }
  siege(k, m) { return T(RY(T(RY(T(m.copy(this.O), 0, this.y, 0), k * 45 * RAD), 0, 0, this.c.R), Math.PI), 0, 0.01, -0.02); }
  special() { if (!this.lache()) { this.on = 1; } }
  prise(o, s) { return o.set(s * 0.17, 0.5, -0.16); }
  phase() { return [r2(this.y), r2(this.vy), this.e]; }
  recale(P) { const e = borne(P[2] | 0, 0, 4), d = P[0] - this.y; if (e !== this.e || abs(d) > 3) { if (e === 3 && this.e !== 3) this.A.annonce(this, 'chute'); this.e = e; this.y = P[0]; this.vy = P[1]; this.gare = e === 0; } else { this.y = borne(this.y + d * 0.25, this.c.bas, this.c.haut); this.vy += (P[1] - this.vy) * 0.3; } }
}

// 8. Les Tasses folles : le plateau tourne, et chaque tasse tourne sur elle-même. b : son angle, w : son élan
class Tasses extends Rond {
  constructor(A, i) { super(A, i, [0.2, 0.34, 0.5, 0.68, 0.9], 0.16); this.places = 18; this.plein = 0.3; this.dure = 40; this.vue = 5; this.haut = 2; this.pl = this.lot('plateau_tasses'); this.ta = this.lot('tasse', 6, VIVES); this.U = Array.from({ length: 6 }, (_, k) => ({ b: k, w: 0, x: 0, tj: 9, net: null })); }
  pas(dt) {
    super.pas(dt); const A = this.A, e = abs(this.w) / 0.5; this.U.forEach((u, k) => { const q = A.maitre(this.i, k); u.tj += dt; if (q !== -1 && q !== A.moi) { const N = u.net; if (N) { N.b += N.w * dt; const d = plie(N.b - u.b); u.b += d * min(1, 8 * dt); u.w = N.w; } return; } u.net = null; const main = q === A.moi && (this.m || u.tj < 5), but = (main ? u.x * 4.6 : sin(this.g.time * 0.33 + k * 1.3) * 1.5 * e) + (this.sp > 0 ? 4.4 : 0) * (k % 2 ? -1 : 1); u.w += (but - u.w) * min(1, dt * (main ? 1.6 : 0.8)); u.b = (u.b + u.w * dt) % TOUR; });
  }
  tasse(k, m) { const c = this.c; return RY(T(RY(m.copy(this.O), this.a + k * 60 * RAD), 0, c.y, c.R), this.U[k].b); }
  pose() { this.pl.met(0, RY(_m.copy(this.O), this.a)); this.pl.fin(); for (let k = 0; k < 6; k++) this.ta.met(k, this.tasse(k, _m)); this.ta.fin(); }
  durs() { const c = this.c, sol = (m) => RY(m.copy(this.O), this.a); return [[rondin(4.12, 0.14, c.y, 48), sol, true, 4.2], [rondin(0.8, c.y, 1.5, 14), sol, true, 1], ...this.U.map((_, k) => [rondin(0.94, 0, 0.8, 18), (m) => this.tasse(k, m), true, 1])]; }
  ombres(f) { for (let k = 0; k < 6; k++) this.tache(f, this.tasse(k, _m), 1.16, this.c.y + 0.012); }
  siege(k, m) { const a = (k % 3) * 120 * RAD; return RY(T(this.tasse(floor(k / 3), m), 0.5 * sin(a), this.c.siege, 0.5 * cos(a)), a); }
  manche(x, y, dt, k) { const u = this.U[floor(k / 3)]; if (abs(x) > 0.12) u.tj = 0; u.x = x; return false; }
  unite(k) { const u = this.U[floor(k / 3)]; return [r2(u.b), r2(u.w)]; }
  recoitUnite(k, P) { const u = this.U[floor(k / 3)]; if (u) u.net = { b: P[0], w: borne(P[1], -12, 12) }; }
  special() { this.sp = 5; }
  prise(o, s) { return o.set(s * 0.13, 0.28, -0.34); }
}

// 9. Les Fusées : chacun fait monter et descendre la sienne. h : 0 en bas, 1 tout en haut
class Fusees extends Rond {
  constructor(A, i) { super(A, i, [0.3, 0.45, 0.62, 0.8, 1], 0.16); this.places = this.c.n; this.plein = 0.5; this.dure = 42; this.vue = 5.8; this.haut = 4; this.mo = this.lot('moyeu_fusees'); this.br = this.lot('bras_fusee', 8); this.fu = this.lot('fusee', 8, VIVES); this.U = Array.from({ length: 8 }, () => ({ h: 0, y: 0, vh: 0, tj: 9, net: null })); }
  pas(dt) {
    super.pas(dt); const A = this.A, e = doux(abs(this.w) / 0.4), t = this.g.time; this.U.forEach((u, k) => { const q = A.qui(this.i, k), a = u.h; u.tj += dt; if (q !== -1 && q !== A.moi) { if (u.net) u.h += (min(e, u.net.h) - u.h) * min(1, 6 * dt); } else { u.net = null; if (q === A.moi && (this.m || u.tj < 6)) u.h = borne(u.h + u.y * 0.55 * dt, 0, e); else u.h = vers(u.h, e * (0.5 + 0.5 * sin(t * 0.5 + k * 2.4)) * (this.sp > 0 ? 1 : 0.9), dt * 0.4); if (this.sp > 0) u.h = vers(u.h, e, dt * 0.9); u.h = min(u.h, e); } u.vh += ((u.h - a) / max(dt, 1e-3) - u.vh) * min(1, 5 * dt); });
  }
  bras(k, m) { const c = this.c; return RX(T(RY(T(m.copy(this.O), 0, c.H, 0), this.a + k * 45 * RAD), 0, 0, c.R), -this.angle(k)); }
  angle(k) { const c = this.c; return (c.bas + (c.haut - c.bas) * this.U[k].h) * RAD; }
  fusee(k, m) { return RX(RY(RX(T(this.bras(k, m), 0, 0, this.c.bras), this.angle(k)), -Math.PI / 2), borne(this.U[k].vh * 0.7, -0.35, 0.35)); }
  pose() { this.mo.met(0, RY(T(_m.copy(this.O), 0, this.c.H, 0), this.a)); this.mo.fin(); for (let k = 0; k < 8; k++) { this.br.met(k, this.bras(k, _m)); this.fu.met(k, this.fusee(k, _m)); } this.br.fin(); this.fu.fin(); }
  ombres(f) { for (let k = 0; k < 8; k++) { this.fusee(k, _m); const r = Math.hypot(_m.elements[12] - this.centre.x, _m.elements[14] - this.centre.z); this.tache(f, _m, 0.5, r < 4.4 ? 0.136 : 0.03, 1); } }
  siege(k, m) { return T(this.fusee(k, m), 0, -0.07, 0.12); }
  manche(x, y, dt, k) { const u = this.U[k]; if (abs(y) > 0.12) u.tj = 0; u.y = y; return true; }
  unite(k) { return [r2(this.U[k].h)]; }
  recoitUnite(k, P) { const u = this.U[k]; if (u) u.net = { h: borne(P[0], 0, 1) }; }
  special() { this.sp = 4.5; this.g.audio.play('fusee', { pos: this.centre, vol: 0.55, ref: 5, max: 60 }); }
  prise(o, s) { return o.set(s * 0.12, 0.27, -0.34); }
}

// 10. Le Petit Train : le tour du parc, tranquillement. a : l'angle de la locomotive
class Train extends Manege {
  constructor(A, i) { super(A, i); const c = this.c; this.places = 1 + 4 * c.n; this.vides = [0]; this.plein = 0.45; this.repos = 9; this.vue = 5.5; this.haut = 1; this.a = c.arret * RAD; this.w = 0; this.arret = 0; this.lo = this.lot('loco'); this.wa = this.lot('wagon_train', c.n, [VIVES[1], VIVES[3], VIVES[6]]); this.fum = 0; }
  robot(dt) { this.t -= dt; if (this.t > 0) return; if (this.gare) { this.on = 1; this.t = 8; this.A.annonce(this, 'depart'); } else this.on = 0; }
  bienvenue() { if (!this.m && this.gare) this.t = min(this.t, 3.4); }
  pas(dt) {
    const c = this.c, R = c.R, S = c.arret * RAD, reste = ((this.d > 0 ? S - this.a : this.a - S) % TOUR + TOUR) % TOUR * R; if (this.gare) { if (!this.on) { this.w = 0; return; } this.gare = false; }
    let v = [1.1, 1.8, 2.6, 3.4, 4.4][this.v - 1]; if (!this.on && reste < 7) v = min(v, sqrt(0.7 * reste) + 0.04); if (this.A.chef) this.arret = this.A.devant(this) ? 0.6 : max(0, this.arret - dt); if (this.arret > 0) v = 0; this.w = vers(this.w, this.d * v, dt * (this.arret > 0 ? 5 : 0.9)); const ds = this.w * dt;
    if (!this.on && this.w * this.d > 0 && (reste <= abs(ds) + 0.01 || reste > TOUR * R - 0.02)) { this.a = S; this.w = 0; this.arrive(); } else this.a = (this.a + ds / R + TOUR) % TOUR;
  }
  get elan() { return abs(this.w) / 4.4; }
  voie(a, m) { return RY(T(RY(m.copy(this.O), a), 0, this.c.y - 0.1, this.c.R), -Math.PI / 2); }
  pose() { const c = this.c; this.lo.met(0, this.voie(this.a, _m)); for (let k = 0; k < c.n; k++) this.wa.met(k, this.voie(this.a - c.pas * (k + 1) / c.R, _m)); this.lo.fin(); this.wa.fin(); }
  foyer(v) { return v.setFromMatrixPosition(this.voie(this.a - this.c.pas * 1.5 / this.c.R, _n)); }
  durs() { return Array.from({ length: this.c.n + 1 }, (_, k) => [k ? pave(1.06, 0.82, 1.74, 0, 0.45, 0) : pave(0.86, 1.06, 2, 0, 0.55, -0.05), (m) => this.voie(this.a - this.c.pas * k / this.c.R, m), true, 1.15]); }
  ombres(f) { for (let k = 0; k <= this.c.n; k++) this.tache(f, this.voie(this.a - this.c.pas * k / this.c.R, _m), 0.72, 0.05, 1.2); }
  siege(k, m) { const c = this.c; if (!k) return T(this.voie(this.a, m), 0, 0.62, 0.52); const w = (k - 1) >> 2, q = (k - 1) % 4; return T(this.voie(this.a - c.pas * (w + 1) / c.R, m), q % 2 ? 0.24 : -0.24, 0.57, q < 2 ? -0.34 : 0.44); }
  note(k) { return k; } // la locomotive d'abord
  special() { this.g.audio.play('tchou', { pos: _p.setFromMatrixPosition(this.voie(this.a, _m)), vol: 0.9, vary: 0.02, ref: 5, max: 90 }); this.fum = 1.2; }
  prise(o, s) { return o.set(s * 0.16, 0.26, -0.3); }
  phase() { return [r3(this.a), r2(this.w), this.gare ? 1 : 0, this.arret > 0 ? 1 : 0]; }
  recale(P) { const d = plie(P[0] - this.a); this.a = (this.a + (abs(d) > 0.3 ? d : d * 0.2) + TOUR) % TOUR; this.w += (P[1] - this.w) * 0.4; if (P[2]) { if (!this.gare && abs(d) < 0.02) { this.gare = true; this.w = 0; } } else this.gare = false; this.arret = P[3] ? 0.6 : 0; }
}

export const TOURS = [Dragon, Roue, Carrousel, Autos, Chaises, Drakkar, Tour, Tasses, Fusees, Train];
