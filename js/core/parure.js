// La tenue du pack OG : casquette noire à visière dorée, lunettes « pixel » et grosse chaîne à médaillon. Fabriquée ici, sans fichier à charger.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _c = new THREE.Color(), PI = Math.PI, OR = 0xffc832, OR2 = 0xeba016, NOIR = 0x15131b;
// une pièce : géométrie + couleur, un peu plus sombre vers le bas
function teint(g, couleur, bas = 0.25) {
  if (g.index) g = g.toNonIndexed(); g.computeBoundingBox(); const b = g.boundingBox, P = g.attributes.position, C = new Float32Array(P.count * 3); _c.set(couleur);
  for (let i = 0; i < P.count; i++) { const k = 1 - bas * (1 - (P.getY(i) - b.min.y) / Math.max(1e-4, b.max.y - b.min.y)); C[i * 3] = _c.r * k; C[i * 3 + 1] = _c.g * k; C[i * 3 + 2] = _c.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) g.deleteAttribute(n); return g;
}
const fond = (L) => { const g = mergeGeometries(L); g.garde = true; return g; };
// les lettres « OG » en relief, tournées vers l'avant du doudou (-z)
export function lettres(t, ep = 0.3, couleur = OR) {
  const r = t * 0.36, e = t * 0.13, o = new THREE.TorusGeometry(r, e, 7, 20).scale(0.86, 1.12, ep).translate(-t * 0.47, 0, 0), g = new THREE.TorusGeometry(r, e, 7, 18, PI * 1.62).rotateZ(PI * 0.27).scale(0.86, 1.12, ep).translate(t * 0.47, 0, 0), b = new THREE.BoxGeometry(t * 0.26, e * 1.9, e * 2 * ep).translate(t * 0.66, -t * 0.05, 0), c = new THREE.BoxGeometry(e * 1.9, t * 0.3, e * 2 * ep).translate(t * 0.75, -t * 0.15, 0);
  return [o, g, b, c].map((x) => teint(x.rotateY(PI), couleur, 0.15));
}
function casquette() {
  const L = [], c = V(0, 0.07, 0.055), rx = 0.184, ry = 0.182, rz = 0.196; L.push(teint(new THREE.SphereGeometry(1, 24, 9, 0, PI * 2, 0, PI * 0.5).scale(rx, ry, rz).translate(c.x, c.y, c.z), NOIR, 0.35));
  for (let i = 0; i < 3; i++) { const a = i * PI / 3, p = []; for (let k = 0; k <= 14; k++) { const t = PI * k / 14; p.push(V(Math.cos(t) * Math.sin(a) * rx * 1.004, Math.sin(t) * ry * 1.004, Math.cos(t) * Math.cos(a) * rz * 1.004).add(c)); } L.push(teint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 26, 0.0032, 4), OR2, 0)); }
  L.push(teint(new THREE.SphereGeometry(0.017, 10, 6).scale(1, 0.7, 1).translate(0, c.y + ry, c.z), OR)); L.push(teint(new THREE.TorusGeometry(1, 0.034, 5, 30).rotateX(PI / 2).scale(rx * 1.005, 0.3, rz * 1.005).translate(c.x, c.y + 0.006, c.z), OR2, 0));
  // la visière : deux faces et une tranche, bien plate comme sur une vraie « snapback »
  const n = 16, m = 5, P = [], I = [], pt = (u, v, h) => { const a = u * 1.12, l = 0.128 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6))) * v; return [Math.sin(a) * (rx - 0.012 + l * 0.35), c.y + 0.016 + h - 0.016 * u * u - 0.02 * v, c.z - Math.cos(a) * (rz - 0.012) - l]; };
  for (const h of [0.006, -0.006]) for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) P.push(...pt(i / n * 2 - 1, j / m, h)); const w = n + 1, N = w * (m + 1);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * w + i; I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); I.push(N + a, N + a + w, N + a + 1, N + a + 1, N + a + w, N + a + w + 1); } for (let i = 0; i < n; i++) { const a = m * w + i; I.push(a, a + 1, N + a, a + 1, N + a + 1, N + a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); const v = g.toNonIndexed(); v.computeVertexNormals(); L.push(teint(v, OR, 0));
  L.push(...lettres(0.082, 0.5).map((x) => x.rotateX(0.5).translate(0, c.y + 0.093, c.z - rz * 0.872))); return fond(L);
}
// les lunettes en gros pixels
function lunettes() {
  const D = ['######################', '.#ooo#####..#ooo#####.', '.##ooo####..##ooo####.', '..#######....#######..', '...#####......#####...'], e = 0.0172, L = [];
  D.forEach((l, j) => { for (let i = 0; i < l.length;) { const k = l[i]; let n = 1; while (l[i + n] === k) n++; if (k !== '.') L.push(teint(new THREE.BoxGeometry(e * n, e, k === 'o' ? 0.017 : 0.014).translate(-(i + n / 2 - l.length / 2) * e, 0.052 - j * e, -0.148), k === 'o' ? 0xf4f4ff : NOIR, 0)); i += n; } });
  for (const s of [-1, 1]) L.push(teint(new THREE.BoxGeometry(0.01, e, 0.17).translate(s * e * 10.7, 0.052, -0.066), NOIR, 0)); return fond(L);
}
// la chaîne suit la poitrine et passe derrière le cou : [angle, hauteur, distance à l'axe du corps]
const TOUR = [[0, -0.335, 0.136], [10, -0.325, 0.135], [20, -0.295, 0.13], [30, -0.255, 0.127], [40, -0.215, 0.123], [50, -0.18, 0.117], [60, -0.156, 0.112], [75, -0.137, 0.109], [90, -0.129, 0.112], [110, -0.125, 0.106], [130, -0.122, 0.101], [155, -0.12, 0.097], [180, -0.12, 0.096]];
function chaine() {
  const L = [], P = [], f = (a, y, r, s) => P.push(V(Math.sin(a * PI / 180) * (r + 0.014) * s, y, 0.05 - Math.cos(a * PI / 180) * (r + 0.014))); for (const [a, y, r] of TOUR) f(a, y, r, 1); for (const [a, y, r] of TOUR.slice(1, -1).reverse()) f(a, y, r, -1);
  const C = new THREE.CatmullRomCurve3(P, true), n = 2 * Math.round(C.getLength() / 0.034 / 2), q = new THREE.Quaternion(), m = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), t = V(), p = V();
  for (let i = 0; i < n; i++) { C.getPointAt(i / n, p); C.getTangentAt(i / n, t); X.copy(t); Z.copy(p).setY(0).sub(V(0, 0, 0.05)); Z.addScaledVector(X, -Z.dot(X)).normalize(); Y.crossVectors(Z, X); m.makeBasis(X, Y, Z); q.setFromRotationMatrix(m); const g = new THREE.TorusGeometry(0.0165, 0.0066, 5, 10).scale(1.32, 1, 1); if (i % 2) g.rotateX(1.15); else g.rotateX(0.2); L.push(teint(g.applyQuaternion(q).translate(p.x, p.y, p.z), i % 2 ? OR2 : OR, 0.2)); }
  const M = V(0, -0.412, -0.118); L.push(teint(new THREE.CylinderGeometry(0.06, 0.06, 0.014, 26).rotateX(PI / 2).translate(M.x, M.y, M.z), OR2, 0.3), teint(new THREE.TorusGeometry(0.058, 0.0085, 6, 28).translate(M.x, M.y, M.z - 0.004), OR, 0.25), teint(new THREE.TorusGeometry(0.014, 0.005, 5, 10).rotateY(PI / 2).translate(0, M.y + 0.068, M.z), OR, 0)); L.push(...lettres(0.05, 0.6, 0xfff0a8).map((x) => x.translate(M.x, M.y, M.z - 0.0095)));
  return fond(L);
}
let F = null;
export const parure = () => (F ??= { casquette_og: casquette(), lunettes_og: lunettes(), chaine_og: chaine() });
