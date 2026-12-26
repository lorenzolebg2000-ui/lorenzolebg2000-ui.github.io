// La tenue du pack OG (casquette noire à visière dorée, lunettes « pixel », grosse chaîne à médaillon) et celle du Pack Youtuber (casque à micro, lunettes « Play / Pause », drone-caméra). Fabriquées ici, sans fichier à charger.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _c = new THREE.Color(), PI = Math.PI, OR = 0xffc832, OR2 = 0xeba016, NOIR = 0x15131b;
// une pièce : géométrie + couleur, un peu plus sombre vers le bas
function teint(g, couleur, bas = 0.25) {
  if (g.index) g = g.toNonIndexed(); g.computeBoundingBox(); const b = g.boundingBox, P = g.attributes.position, C = new Float32Array(P.count * 3); if (Array.isArray(couleur)) _c.setRGB(...couleur); else _c.set(couleur); /* [r, g, b] au-dessus de 1 : une lampe, voir LAMPES_YT */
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

// --- Pack Youtuber ---
const LED = [2.4, 0.14, 0.2], REC = [3.2, 0.06, 0.08], BLANC = 0xf3f1f7, ROUGE = 0xd6172b, GRIS = 0x33313d;
const tube = (p, r, coul, n = 24, m = 7, bas = 0.15) => teint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => V(...q))), n, r, m), coul, bas);
// une forme plate de l'épaisseur e, posée face à -z ; trou : le même contour en plus petit
function plaque(pts, e, coul, trou = null, biseau = 0.0022) { const f = (L) => { const s = new THREE.Shape(); L.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; }, s = f(pts); if (trou) s.holes.push(f([...trou].reverse())); return teint(new THREE.ExtrudeGeometry(s, { depth: e, bevelEnabled: biseau > 0, bevelSize: biseau, bevelThickness: biseau, bevelSegments: 1 }).translate(0, 0, -e / 2), coul, 0); }
// un polygone aux coins arrondis
function doux(P, r, n = 4) { const L = []; P.forEach((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), A = [p[0] + u[0] / lu * r, p[1] + u[1] / lu * r], C = [p[0] + v[0] / lv * r, p[1] + v[1] / lv * r]; for (let k = 0; k <= n; k++) { const t = k / n; L.push([0, 1].map((j) => (1 - t) ** 2 * A[j] + 2 * t * (1 - t) * p[j] + t * t * C[j])); } }); return L; }
const triangle = (r, k = 1) => doux([[r * 0.52, r * 0.88], [r * 0.52, -r * 0.88], [-r, 0]].map(([x, y]) => [x * k, y * k]), r * 0.3 * k); // « lecture » : vu de face, il pointe vers la droite
const barre = (l, h, x) => doux([[x - l, -h], [x + l, -h], [x + l, h], [x - l, h]], Math.min(l, h) * 0.55);
// le casque de gamer : arceau rembourré, coques avec un anneau lumineux, micro devant la bouche
function casqueYT() {
  const L = [], cy = 0.03, cz = 0.055, arc = (rx, ry, r, coul, ap, a0 = 0.05) => { const P = []; for (let i = 0; i <= 14; i++) { const a = a0 + (PI - 2 * a0) * i / 14; P.push(V(Math.cos(a) * rx, Math.sin(a) * ry, 0)); } L.push(teint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 34, r, 8).scale(1, 1, ap).translate(0, cy, cz), coul, 0.2)); };
  arc(0.219, 0.253, 0.0125, NOIR, 2.5); arc(0.203, 0.228, 0.013, ROUGE, 1.9, 0.42); arc(0.2325, 0.2665, 0.0035, LED, 3.4, 0.5);
  for (const s of [-1, 1]) {
    const c = (g, x, coul, bas = 0.25) => L.push(teint(g.rotateZ(PI / 2).translate(s * x, cy - 0.012, cz), coul, bas)); c(new THREE.TorusGeometry(0.058, 0.024, 8, 22).rotateX(PI / 2), 0.187, GRIS); c(new THREE.CylinderGeometry(0.073, 0.08, 0.044, 26), 0.215 , NOIR); c(new THREE.CylinderGeometry(0.056, 0.073, 0.017, 26).rotateX(s > 0 ? PI : 0), 0.2455, ROUGE);
    c(new THREE.TorusGeometry(0.0625, 0.0052, 6, 28).rotateX(PI / 2), 0.2475, LED, 0); L.push(plaque(triangle(0.03), 0.007, BLANC).rotateY(s * PI / 2).translate(s * 0.257, cy - 0.012, cz)); L.push(teint(new THREE.BoxGeometry(0.02, 0.07, 0.034).rotateZ(s * -0.1).translate(s * 0.2245, cy + 0.07, cz), GRIS));
  }
  L.push(tube([[-0.236, -0.012, 0.03], [-0.232, -0.055, -0.03], [-0.19, -0.094, -0.115], [-0.12, -0.112, -0.165], [-0.062, -0.108, -0.178]], 0.0052, NOIR), teint(new THREE.SphereGeometry(0.0215, 12, 9).scale(1.35, 1, 1).translate(-0.045, -0.107, -0.178), GRIS), teint(new THREE.TorusGeometry(0.0125, 0.0036, 6, 16).rotateY(PI / 2).translate(-0.076, -0.109, -0.177), [0.3, 2.3, 0.6], 0)); return fond(L);
}
// les lunettes « Play / Pause »
function lunettesYT() {
  const L = [], z = -0.15, y = 0.018, T = (g, x, dz = 0) => L.push(g.translate(x, y, z + dz)), cadre = (f, x) => { T(plaque(f(1.24), 0.015, BLANC, f(0.94)), x); T(plaque(f(0.95), 0.006, LED, null, 0), x, 0.002); }; cadre((k) => triangle(0.054, k), 0.057); for (const s of [-1, 1]) cadre((k) => barre(0.0135 + (k - 1) * 0.04, 0.044 + (k - 1) * 0.045, s * 0.0235), -0.062);
  L.push(teint(new THREE.BoxGeometry(0.03, 0.009, 0.009).translate(-0.0085, y + 0.006, z + 0.001), BLANC, 0), teint(new THREE.BoxGeometry(0.02, 0.009, 0.009).translate(-0.062, y + 0.02, z + 0.001), BLANC, 0)); for (const [s, x] of [[1, 0.092], [-1, 0.104]]) L.push(tube([[s * x, y + 0.012, z], [s * 0.132, y + 0.014, -0.118], [s * 0.172, y + 0.014, -0.06], [s * 0.19, y + 0.01, 0.04]], 0.005, BLANC, 18, 6, 0)); return fond(L);
}
// le drone-caméra : il vole au-dessus de l'épaule droite et filme son youtubeur. uv = centre de l'hélice qui tourne, (0, 0) pour le reste
const DRONE = V(0.43, 0.27, -0.05), TOURNE = 1.18;
function droneYT() {
  const L = [], R = 0.082, zero = (g) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0, 0); return g; }; const boite = (x, y, z, l, h, p, coul, r = 0.012) => { const s = new THREE.Shape(doux([[-l / 2, -p / 2], [l / 2, -p / 2], [l / 2, p / 2], [-l / 2, p / 2]], r).map((q) => new THREE.Vector2(...q))); return zero(teint(new THREE.ExtrudeGeometry(s, { depth: h - 0.006, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 1 }).rotateX(-PI / 2).translate(x, y - h / 2 + 0.003, z), coul, 0.3)); };
  L.push(boite(0, 0, 0, 0.074, 0.034, 0.118, BLANC, 0.026), boite(0, 0.019, 0.006, 0.044, 0.012, 0.07, ROUGE, 0.016), boite(0, -0.019, 0.012, 0.05, 0.012, 0.07, GRIS)); L.push(zero(teint(new THREE.SphereGeometry(0.0075, 10, 8).translate(0, 0.029, -0.022), REC, 0)));
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = a * R, z = b * R; L.push(zero(tube([[a * 0.025, 0, b * 0.035], [a * 0.055, 0.004, b * 0.06], [x, 0.008, z]], 0.0065, GRIS, 8, 6)), zero(teint(new THREE.CylinderGeometry(0.0095, 0.0105, 0.02, 10).translate(x, 0.014, z), NOIR)), zero(teint(new THREE.TorusGeometry(0.05, 0.0035, 6, 26).rotateX(PI / 2).translate(x, 0.018, z), b < 0 ? ROUGE : NOIR, 0)));
    for (const k of [0, 1, 2]) { const g = teint(new THREE.BoxGeometry(0.042, 0.0018, 0.0085).rotateX(0.3).translate(0.024, 0, 0).rotateY(k * PI * 2 / 3 + a).translate(x, 0.0265, z), GRIS, 0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, x, z); L.push(g); } }
  L.push(zero(teint(new THREE.SphereGeometry(0.0235, 14, 10).translate(0, -0.026, -0.052), NOIR)), zero(teint(new THREE.CylinderGeometry(0.0155, 0.0175, 0.022, 16).rotateX(PI / 2).translate(0, -0.028, -0.074), GRIS)), zero(teint(new THREE.CylinderGeometry(0.0118, 0.0118, 0.003, 16).rotateX(PI / 2).translate(0, -0.028, -0.086), [0.1, 0.34, 0.75], 0)), zero(teint(new THREE.SphereGeometry(0.0036, 6, 5).translate(0.0045, -0.0235, -0.0875), [1.25, 1.25, 1.25], 0)), zero(teint(new THREE.SphereGeometry(0.0045, 8, 6).translate(0.018, -0.012, -0.0665), REC, 0)));
  const c = Math.cos(TOURNE), s = Math.sin(TOURNE); for (const g of L) { g.rotateY(TOURNE).translate(DRONE.x, DRONE.y, DRONE.z); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) { const x = u.getX(i), z = u.getY(i); if (x) u.setXY(i, x * c + z * s + DRONE.x, z * c - x * s + DRONE.z); } } return fond(L);
}
// lampes (rec : clignote), et pour le drone : hélices et petit balancement
const VIE = { main: 'float lm_ = max(vCol.r, max(vCol.g, vCol.b)); if(lm_ > 1.3){ float on_ = vCol.r > 2.9 ? step(.42, fract(uTime*.8)) : 1.; alb = vCol/lm_*(.12 + .5*on_); emi += vCol*.42*on_; }' };
export const VIES = { casque_yt: VIE, lunettes_yt: VIE, drone_yt: { ...VIE, vpars: 'uniform float uTime;', vert: `if(abs(uv.x) > .001){ float a_ = uTime*41.; vec2 d_ = transformed.xz - uv; transformed.xz = uv + vec2(d_.x*cos(a_) + d_.y*sin(a_), d_.y*cos(a_) - d_.x*sin(a_)); } transformed.xy += vec2(transformed.y - ${DRONE.y}, ${DRONE.x} - transformed.x)*(.1*sin(uTime*1.3)); transformed += vec3(sin(uTime*1.1)*.014, sin(uTime*1.9)*.02, cos(uTime*.8)*.014);` } };
let F = null;
export const parure = () => (F ??= { casquette_og: casquette(), lunettes_og: lunettes(), chaine_og: chaine(), casque_yt: casqueYT(), lunettes_yt: lunettesYT(), drone_yt: droneYT() });
