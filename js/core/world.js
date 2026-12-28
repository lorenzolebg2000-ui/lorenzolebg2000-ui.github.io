// Monde physique : tout ce que les mains et le corps peuvent toucher.
// Les collisions utilisent un arbre de triangles (three-mesh-bvh).
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';

// mu : frottement du corps, slip : glisse de la main, bounce : rebond, grab : on peut s'y agripper
export const SURFACES = [
  { id: 'pierre', son: 'pierre', mu: 0.65, slip: 0.001 },
  { id: 'herbe', son: 'herbe', mu: 0.65, slip: 0.001 },
  { id: 'bois', son: 'bois', mu: 0.6, slip: 0.001 },
  { id: 'tapis', son: 'tapis', mu: 0.8, slip: 0.001 },
  { id: 'carrelage', son: 'carrelage', mu: 0.35, slip: 0.004 },
  { id: 'metal', son: 'metal', mu: 0.4, slip: 0.004 },
  { id: 'tissu', son: 'tissu', mu: 0.8, slip: 0.001, bounce: 0.35 },
  { id: 'nuage', son: 'nuage', mu: 0.8, slip: 0.001, bounce: 0.25 },
  { id: 'rebond', son: 'rebond', mu: 0.6, slip: 0.001, bounce: 0.92 },
  { id: 'glisse', son: 'tapis', mu: 0.015, slip: 0.9 },
  { id: 'prise', son: 'bois', mu: 0.6, slip: 0.0, grab: true },
  { id: 'plastique', son: 'plastique', mu: 0.5, slip: 0.001 },
  { id: 'mur', son: 'mur', mu: 0.4, slip: 0.001 },
  { id: 'verre', son: 'verre', mu: 0.3, slip: 0.02 },
];
// les matières où les mains accrochent assez pour escalader un mur droit
for (const s of SURFACES) s.escalade = !['verre', 'mur', 'carrelage', 'glisse', 'rebond', 'prise'].includes(s.id);
export const SURF_ID = Object.fromEntries(SURFACES.map((s, i) => [s.id, i]));

const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3();
const _tp = new THREE.Vector3(), _cp = new THREE.Vector3(), _box = new THREE.Box3(), _seg = new THREE.Line3(), _segW = new THREE.Line3();
const _ray = new THREE.Ray(), _hit = {}, _m = new THREE.Matrix4(), _tri = new THREE.Triangle(), _bc = new THREE.Vector3();

export class World {
  constructor() { this.clear(); }

  clear() {
    this.chunks = []; this.bvh = null; this.geo = null; this.grabBvh = null; this.grabGeo = null; this.movers = []; this.water = null; this.light = null;
    this.killY = -60;
  }

  // geometry : BufferGeometry non transformée ; surf : nom de surface ou attribut _surf déjà présent
  // du : décalage de la lumière cuite (2 par morceau de carte)
  addStatic(geometry, matrix, surf = 'pierre', du = 0) {
    const g = geometry.index ? geometry : null;
    const pos = geometry.attributes.position, n = pos.count;
    const P = new Float32Array(n * 3), S = new Uint8Array(n), U = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      _p.fromBufferAttribute(pos, i); if (matrix) _p.applyMatrix4(matrix);
      P[i * 3] = _p.x; P[i * 3 + 1] = _p.y; P[i * 3 + 2] = _p.z;
    }
    const sa = geometry.attributes._surf, ua = geometry.attributes.uv1;
    let ks = 16; if (sa) for (let i = 0; i < n; i++) if (sa.getX(i) > 0.9) { ks = 1; break; }
    if (sa) for (let i = 0; i < n; i++) S[i] = Math.max(0, Math.round(sa.getX(i) * ks)); else S.fill(SURF_ID[surf] ?? 0);
    if (ua) for (let i = 0; i < n; i++) { U[i * 2] = ua.getX(i) + du; U[i * 2 + 1] = ua.getY(i); } else U.fill(-1);
    let I;
    const src = g ? geometry.index.array : null, ni = src ? src.length : n; I = new Uint32Array(ni); let k = 0; const J = []; // J : les prises (barreaux, cordes)
    for (let t = 0; t < ni; t += 3) { const a = src ? src[t] : t, b = src ? src[t + 1] : t + 1, c = src ? src[t + 2] : t + 2; if (sa && sa.getX(a) < 0) continue; if (SURFACES[S[a]].grab) { J.push(a, b, c); continue; } I[k++] = a; I[k++] = b; I[k++] = c; } // _surf négatif : simple décor
    if (k) this.chunks.push({ P, S, U, I: I.subarray(0, k), n }); if (J.length) this.chunks.push({ P, S, U, I: new Uint32Array(J), n, grab: true });
  }

  // Les surfaces « prise » (barreaux, cordes) ne bloquent rien : on les traverse, mais on peut les agripper.
  build() {
    const solid = this.chunks.filter((c) => !c.grab), grab = this.chunks.filter((c) => c.grab); this.chunks = [];
    if (solid.length) { this.geo = this._merge(solid); this.bvh = new MeshBVH(this.geo, { maxLeafSize: 8 }); }
    if (grab.length) { this.grabGeo = this._merge(grab); this.grabBvh = new MeshBVH(this.grabGeo, { maxLeafSize: 8 }); }
    return this;
  }
  _merge(chunks) {
    let nv = 0, ni = 0;
    for (const c of chunks) { nv += c.n; ni += c.I.length; }
    const P = new Float32Array(nv * 3), S = new Uint8Array(nv), U = new Float32Array(nv * 2), I = new Uint32Array(ni);
    let v = 0, k = 0;
    for (const c of chunks) {
      P.set(c.P, v * 3); S.set(c.S, v); U.set(c.U, v * 2);
      for (let i = 0; i < c.I.length; i++) I[k + i] = c.I[i] + v;
      v += c.n; k += c.I.length;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('surf', new THREE.BufferAttribute(S, 1));
    g.setAttribute('uv1', new THREE.BufferAttribute(U, 2));
    g.setIndex(new THREE.BufferAttribute(I, 1));
    return g;
  }

  // Objet solide qui bouge (porte, plateforme…). object : Object3D dont on suit la matrice.
  // grab : l'objet se traverse mais s'agrippe (corde qui balance…)
  addMover(geometry, object, surf = 'bois') {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', geometry.attributes.position.clone());
    if (geometry.index) g.setIndex(geometry.index.clone());
    const m = { bvh: new MeshBVH(g), geo: g, object, inv: new THREE.Matrix4(), surf: SURF_ID[surf] ?? 0, active: true, scale: 1, grab: !!SURFACES[SURF_ID[surf] ?? 0].grab };
    this.movers.push(m); this.syncMover(m); return m;
  }
  syncMover(m) { m.object.updateWorldMatrix(true, false); if (m.porte) (m.delta ??= new THREE.Matrix4()).multiplyMatrices(m.object.matrixWorld, m.inv); /* ce qu'il a bougé : il emporte ceux qui sont dessus */ m.inv.copy(m.object.matrixWorld).invert(); m.scale = m.object.matrixWorld.getMaxScaleOnAxis(); }
  syncMovers() { for (const m of this.movers) if (m.active) this.syncMover(m); }

  // Point de surface le plus proche de p, à moins de max. Renvoie la distance (Infinity sinon).
  closest(p, max, out) {
    let best = Infinity;
    if (this.bvh) {
      _hit.distance = Infinity;
      const r = this.bvh.closestPointToPoint(p, _hit, 0, max);
      if (r && r.distance < max) {
        best = r.distance; out.point.copy(r.point); const i = this.geo.index.array[r.faceIndex * 3];
        out.surf = this.geo.attributes.surf.array[i]; out.face = r.faceIndex; out.mover = null;
        if (best < 1e-5) this._triNormal(this.geo, r.faceIndex, out.normal); else out.normal.copy(p).sub(r.point).divideScalar(best);
      }
    }
    for (const m of this.movers) {
      if (!m.active || m.grab) continue;
      _q.copy(p).applyMatrix4(m.inv);
      const r = m.bvh.closestPointToPoint(_q, { point: _tp }, 0, Math.min(max, best) / m.scale);
      if (!r) continue;
      const w = _tp.applyMatrix4(m.object.matrixWorld), d = w.distanceTo(p);
      if (d < best) { best = d; out.point.copy(w); out.surf = m.surf; out.mover = m; out.face = -1; out.normal.copy(p).sub(w); if (d > 1e-5) out.normal.divideScalar(d); else out.normal.set(0, 1, 0); }
    }
    return best;
  }
  // Prise la plus proche (barreau, corde). Renvoie la distance.
  nearestGrab(p, max, out) {
    let best = Infinity; out.mover = null;
    if (this.grabBvh) { const r = this.grabBvh.closestPointToPoint(p, _hit, 0, max); if (r && r.distance < max) { best = r.distance; out.point.copy(r.point); out.surf = this.grabGeo.attributes.surf.array[this.grabGeo.index.array[r.faceIndex * 3]]; } }
    for (const m of this.movers) {
      if (!m.active || !m.grab) continue;
      _q.copy(p).applyMatrix4(m.inv); const r = m.bvh.closestPointToPoint(_q, { point: _tp }, 0, Math.min(max, best) / m.scale);
      if (r) { _tp.applyMatrix4(m.object.matrixWorld); const d = _tp.distanceTo(p); if (d < best) { best = d; out.point.copy(_tp); out.surf = m.surf; out.mover = m; } }
    }
    return best;
  }
  _triNormal(geo, f, out) {
    const I = geo.index.array, P = geo.attributes.position;
    _tri.a.fromBufferAttribute(P, I[f * 3]); _tri.b.fromBufferAttribute(P, I[f * 3 + 1]); _tri.c.fromBufferAttribute(P, I[f * 3 + 2]);
    return _tri.getNormal(out);
  }

  // Balaye une sphère de rayon r depuis start le long de delta.
  // Renvoie true si on touche ; out.end = centre final, out.normal, out.surf.
  sweep(start, delta, r, out) {
    const L = delta.length();
    out.end.copy(start); out.hit = false;
    if (L < 1e-7) { return false; }
    _d.copy(delta).divideScalar(L);
    let t = 0;
    for (let it = 0; it < 24; it++) {
      const max = r + (L - t) + 0.002, d = this.closest(out.end, max, out);
      if (d === Infinity) { out.end.copy(start).addScaledVector(delta, 1); return false; }
      const gap = d - r;
      if (gap < 0.0008) {
        const vn = _d.dot(out.normal);
        if (gap < -0.0008) { out.end.addScaledVector(out.normal, -gap); start = _p.copy(out.end).addScaledVector(_d, -t); }
        if (vn < -1e-4) { out.hit = true; return true; }
        // on s'éloigne ou on frôle : petit pas pour se dégager
        t += Math.max(0.004, r * 0.15);
      } else t += gap;
      if (t >= L) {
        out.end.copy(start).addScaledVector(_d, L);
        const e = this.closest(out.end, r, out);
        if (e < r - 0.0008) { out.end.addScaledVector(out.normal, r - e); if (_d.dot(out.normal) < -1e-4) { out.hit = true; return true; } }
        return false;
      }
      out.end.copy(start).addScaledVector(_d, t);
    }
    out.hit = true; return true;
  }

  // Lancer de rayon. Renvoie la distance (Infinity sinon) ; out.point, out.normal, out.surf
  ray(origin, dir, far, out) {
    let best = far, ok = false;
    _ray.origin.copy(origin); _ray.direction.copy(dir);
    if (this.bvh) {
      const h = this.bvh.raycastFirst(_ray, THREE.DoubleSide, 0, far);
      if (h && h.distance < best) {
        ok = true; best = h.distance; out.point.copy(h.point); out.normal.copy(h.face.normal); out.face = h.faceIndex;
        out.surf = this.geo.attributes.surf.array[this.geo.index.array[h.faceIndex * 3]]; out.mover = null;
      }
    }
    for (const m of this.movers) {
      if (!m.active || m.grab) continue;
      _ray.origin.copy(origin).applyMatrix4(m.inv); _ray.direction.copy(dir).transformDirection(m.inv);
      const h = m.bvh.raycastFirst(_ray, THREE.DoubleSide, 0, best / m.scale);
      if (h) { const w = h.point.applyMatrix4(m.object.matrixWorld), d = w.distanceTo(origin); if (d < best) { ok = true; best = d; out.point.copy(w); out.normal.copy(h.face.normal).transformDirection(m.object.matrixWorld); out.surf = m.surf; out.mover = m; out.face = -1; } }
    }
    if (ok && out.normal.dot(dir) > 0) out.normal.negate();
    return ok ? best : Infinity;
  }
  // le décor seulement, sans les objets qui bougent : y a-t-il un mur avant « far » ?
  mur(origin, dir, far) { _ray.origin.copy(origin); _ray.direction.copy(dir); return !!this.bvh?.raycastFirst(_ray, THREE.DoubleSide, 0, far); }
  clear_(a, b) { // ligne de vue libre entre a et b
    _d.copy(b).sub(a); const L = _d.length(); if (L < 1e-4) return true; _n.copy(_d).divideScalar(L);
    return this.ray(a, _n, L, _scratch) === Infinity;
  }
  lineClear(a, b) { return this.clear_(a, b); }

  // Repousse une capsule (a en haut, b en bas) hors des murs. contacts : liste {n, surf}
  capsule(a, b, r, contacts) {
    contacts.length = 0; _segW.start.copy(a); _segW.end.copy(b);
    for (let pass = 0; pass < 4; pass++) {
      let moved = this._capsuleOne(this.bvh, null, r, contacts);
      for (const m of this.movers) if (m.active && !m.grab) moved = this._capsuleOne(m.bvh, m, r, contacts) || moved;
      if (!moved) break;
    }
    a.copy(_segW.start); b.copy(_segW.end);
    return contacts.length > 0;
  }
  _capsuleOne(bvh, m, r, contacts) {
    if (!bvh) return false;
    let moved = false; const rl = m ? r / m.scale : r;
    _seg.start.copy(_segW.start); _seg.end.copy(_segW.end);
    if (m) { _seg.start.applyMatrix4(m.inv); _seg.end.applyMatrix4(m.inv); }
    _box.makeEmpty().expandByPoint(_seg.start).expandByPoint(_seg.end); _box.min.addScalar(-rl); _box.max.addScalar(rl);
    const surf = this.geo?.attributes.surf.array, I = this.geo?.index.array;
    bvh.shapecast({
      intersectsBounds: (b) => b.intersectsBox(_box),
      intersectsTriangle: (tri, ti) => {
        const d = tri.closestPointToSegment(_seg, _tp, _cp);
        if (d < rl) {
          const depth = rl - d; _n.copy(_cp).sub(_tp);
          if (_n.lengthSq() < 1e-10) tri.getNormal(_n); else _n.normalize();
          _seg.start.addScaledVector(_n, depth); _seg.end.addScaledVector(_n, depth);
          if (depth > 0.0005) moved = true;
          const w = _n.clone(); if (m) w.transformDirection(m.object.matrixWorld);
          let dup = false; for (const c of contacts) if (c.n.dot(w) > 0.98) { dup = true; break; }
          if (!dup) contacts.push({ n: w, surf: m ? m.surf : surf[I[ti * 3]], mover: m });
        }
      },
    });
    if (m) { _seg.start.applyMatrix4(m.object.matrixWorld); _seg.end.applyMatrix4(m.object.matrixWorld); }
    _segW.start.copy(_seg.start); _segW.end.copy(_seg.end);
    return moved;
  }

  // Lumière ambiante au point p, lue dans la lightmap du sol (pour éclairer les personnages).
  // this.light = { data, w, h, mix:[r,g,b colonnes], scale }
  lightAt(p, out) {
    const L = this.light; if (!L || !this.bvh) return out.setRGB(1, 1, 1);
    _ray.origin.copy(p); _ray.origin.y += 0.1; _ray.direction.set(0, -1, 0);
    const I = this.geo.index.array, P = this.geo.attributes.position, U = this.geo.attributes.uv1.array; let h = null, a, b, c;
    for (let k = 0; k < 3; k++) { h = this.bvh.raycastFirst(_ray, THREE.DoubleSide, 0, 12); if (!h) return out.setRGB(1, 1, 1); const f = h.faceIndex * 3; a = I[f]; b = I[f + 1]; c = I[f + 2]; if (U[a * 2] >= 0) break; if (k === 2) return out.setRGB(1, 1, 1); _ray.origin.y -= h.distance + 0.002; } // une surface invisible (la pente lisse d'un escalier) : on lit la lumière juste dessous
    _tri.a.fromBufferAttribute(P, a); _tri.b.fromBufferAttribute(P, b); _tri.c.fromBufferAttribute(P, c); _tri.getBarycoord(h.point, _bc);
    const u = U[a * 2] * _bc.x + U[b * 2] * _bc.y + U[c * 2] * _bc.z, v = U[a * 2 + 1] * _bc.x + U[b * 2 + 1] * _bc.y + U[c * 2 + 1] * _bc.z;
    return L.sample(u, v, out);
  }

  waterAt(p) { // hauteur d'eau au-dessus de p (0 si au sec)
    if (!this.water) return 0; let h = 0;
    for (const w of this.water) if (p.x > w.min.x && p.x < w.max.x && p.z > w.min.z && p.z < w.max.z && p.y > w.min.y - 0.5 && p.y < w.level) h = Math.max(h, w.level - p.y);
    return h;
  }
}
const _scratch = { point: new THREE.Vector3(), normal: new THREE.Vector3(), surf: 0 };
export const newHit = () => ({ point: new THREE.Vector3(), normal: new THREE.Vector3(0, 1, 0), end: new THREE.Vector3(), surf: 0, hit: false, face: -1, mover: null });
