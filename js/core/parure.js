// La tenue du pack OG (casquette noire à visière dorée, lunettes « pixel », grosse chaîne à médaillon), celle du Pack Youtuber (casque à micro, lunettes « Play / Pause », drone-caméra) et les déguisements qui bougent (hélice, bombe, cheveux de feu, ballons, ailes de dragon). Fabriqués ici, sans fichier à charger.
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
  L.push(visiere(c, rx, rz, OR));
  L.push(...lettres(0.082, 0.5).map((x) => x.rotateX(0.5).translate(0, c.y + 0.093, c.z - rz * 0.872))); return fond(L);
}
// une visière : deux faces et une tranche, bien plate comme sur une vraie « snapback »
function visiere(c, rx, rz, coul) {
  const n = 16, m = 5, P = [], I = [], pt = (u, v, h) => { const a = u * 1.12, l = 0.128 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6))) * v; return [Math.sin(a) * (rx - 0.012 + l * 0.35), c.y + 0.016 + h - 0.016 * u * u - 0.02 * v, c.z - Math.cos(a) * (rz - 0.012) - l]; };
  for (const h of [0.006, -0.006]) for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) P.push(...pt(i / n * 2 - 1, j / m, h)); const w = n + 1, N = w * (m + 1);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * w + i; I.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); I.push(N + a, N + a + w, N + a + 1, N + a + 1, N + a + w, N + a + w + 1); } for (let i = 0; i < n; i++) { const a = m * w + i; I.push(a, a + 1, N + a, a + 1, N + a + 1, N + a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); const v = g.toNonIndexed(); v.computeVertexNormals(); return teint(v, coul, 0);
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
// --- les déguisements qui bougent --- (uv dit au dessin ce qui remue : voir VIES)
const marque = (g, u, v) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, typeof u === 'function' ? u(g.attributes.position, i) : u, typeof v === 'function' ? v(g.attributes.position, i) : v); return g; }, fixe = (g) => marque(g, 0, 0), HEL = [0, 0.285, 0.055];
// la casquette à hélice
function helice() {
  const L = [], c = V(0, 0.072, 0.055), rx = 0.186, ry = 0.178, rz = 0.198, K = [0xe8352c, 0xffc832, 0x2f8fe0, 0x45b04e, 0xe8352c, 0xffc832, 0x2f8fe0, 0x45b04e]; K.forEach((k, i) => L.push(fixe(teint(new THREE.SphereGeometry(1, 4, 9, i * PI / 4, PI / 4, 0, PI / 2).scale(rx, ry, rz).translate(c.x, c.y, c.z), k, 0.3))));
  L.push(fixe(teint(new THREE.TorusGeometry(1, 0.04, 6, 30).rotateX(PI / 2).scale(rx * 1.004, 0.3, rz * 1.004).translate(c.x, c.y + 0.004, c.z), 0x2f8fe0, 0)), fixe(visiere(c, rx, rz, 0xe8352c)), fixe(teint(new THREE.CylinderGeometry(0.026, 0.036, 0.014, 14).translate(0, c.y + ry + 0.002, c.z), 0xffc832)), fixe(teint(new THREE.CylinderGeometry(0.0055, 0.0055, 0.036, 8).translate(0, c.y + ry + 0.02, c.z), 0xc9ced9)));
  for (const s of [-1, 1]) { const S = new THREE.Shape(doux([[0.006, -0.012], [0.05, -0.024], [0.128, -0.02], [0.128, 0.016], [0.05, 0.018], [0.006, 0.01]], 0.008).map((q) => new THREE.Vector2(...q))); L.push(marque(teint(new THREE.ExtrudeGeometry(S, { depth: 0.005, bevelEnabled: false }).translate(0, 0, -0.0025).rotateX(-PI / 2 + 0.42).rotateY(s > 0 ? 0 : PI).translate(...HEL), s > 0 ? 0xffc832 : 0xe8352c, 0), 0, 1)); } L.push(marque(teint(new THREE.SphereGeometry(0.0125, 10, 8).translate(...HEL), BLANC, 0), 0, 1)); return fond(L);
}
// la bombe de la patate chaude : la mèche brûle vraiment
const MECHE = [0.118, 0.418, 0.083];
function bombe() {
  const L = [], c = V(0, 0.135, 0.055), R = 0.204, N2 = 0x17161f; L.push(fixe(teint(new THREE.SphereGeometry(R, 30, 16, 0, PI * 2, 0, 1.98).translate(c.x, c.y, c.z), N2, 0.35)), fixe(teint(new THREE.TorusGeometry(R * Math.sin(1.98), 0.0095, 7, 32).rotateX(PI / 2).translate(c.x, c.y + R * Math.cos(1.98), c.z), 0x3b3a48)));
  L.push(fixe(teint(new THREE.CylinderGeometry(0.046, 0.052, 0.042, 20).translate(0, c.y + R + 0.008, c.z), 0x3b3a48)), fixe(tube([[0, 0.35, 0.055], [0.004, 0.39, 0.058], [0.036, 0.428, 0.066], [0.082, 0.436, 0.076], MECHE], 0.0085, 0xd8b679, 18, 7)));
  L.push(fixe(plaque(doux([[0, 0.052], [0.052, -0.036], [-0.052, -0.036]], 0.014), 0.004, 0xffc832, null, 0).rotateX(0.1).translate(0, 0.172, c.z - R - 0.0005)), fixe(plaque(barre(0.0062, 0.0165, 0), 0.004, N2, null, 0).rotateX(0.1).translate(0, 0.178, c.z - R - 0.0035)), fixe(teint(new THREE.SphereGeometry(0.0068, 8, 6).scale(1, 1, 0.5).translate(0, 0.149, c.z - R - 0.005), N2, 0))); /* attention, danger ! */
  for (let i = 0; i < 9; i++) { const a = i * 2.4, b = Math.acos(1 - 2 * (i + 0.5) / 9), d = V(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)); L.push(marque(teint(new THREE.ConeGeometry(0.0085, 0.05, 5).translate(0, 0.026, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d)).translate(...MECHE), i % 2 ? [3, 1.5, 0.25] : [3, 0.75, 0.12], 0), 0.1 + i / 9, 1)); } L.push(marque(teint(new THREE.SphereGeometry(0.0175, 10, 8).translate(...MECHE), [3.2, 2.5, 1.1], 0), 0.5, 1)); return fond(L);
}
// les cheveux de feu
function flammes() {
  const L = [], T = [[0, 0.2, 0.055, 0.25, 0.062, 0, 0.35], [0, 0.178, -0.055, 0.2, 0.054, 0, -0.1], [0, 0.165, 0.155, 0.22, 0.058, 0, 0.9]]; for (const [a, r, h, w, y] of [[0.75, 0.1, 0.19, 0.05, 0.17], [1.57, 0.115, 0.17, 0.05, 0.165], [2.4, 0.11, 0.19, 0.052, 0.165], [0.2, 0.15, 0.12, 0.042, 0.115], [1.1, 0.16, 0.12, 0.044, 0.105], [2.05, 0.16, 0.13, 0.044, 0.1], [2.85, 0.15, 0.14, 0.046, 0.1]]) for (const s of [-1, 1]) T.push([s * Math.sin(a) * r, y, 0.055 - Math.cos(a) * r, h, w, s * Math.sin(a) * 0.55, -Math.cos(a) * 0.25 + 0.3]);
  T.forEach(([x, y, z, h, w, px, pz], k) => { const P = []; for (let i = 0; i <= 9; i++) { const t = i / 9; P.push(new THREE.Vector2(Math.max(0.0004, w * Math.pow(Math.sin(PI * Math.pow(t * 0.94 + 0.06, 0.55)), 0.9)), t * h)); } const g = teint(new THREE.LatheGeometry(P, 9), 0xffffff, 0), Q = g.attributes.position, C = g.attributes.color, U = g.attributes.uv; for (let i = 0; i < Q.count; i++) { const t = Q.getY(i) / h, b = t * t * h, c1 = [2.6, 1.75, 0.5], c2 = [2.3, 0.72, 0.09], c3 = [1.5, 0.12, 0.03], m = t < 0.45 ? t / 0.45 : (t - 0.45) / 0.55, A = t < 0.45 ? c1 : c2, B = t < 0.45 ? c2 : c3; C.setXYZ(i, ...A.map((v, j) => v + (B[j] - v) * m)); Q.setXYZ(i, Q.getX(i) + x + px * b, Q.getY(i) + y - 0.022, Q.getZ(i) + z + pz * b); U.setXY(i, k * 0.37 % 1, t); } g.computeVertexNormals(); L.push(g); }); return fond(L);
}
// les bretelles, posées sur le corps du singe (points calculés par drape() dans tools/deguisements.py)
const HARNAIS = [[0, -0.203, 0.185], [0.027, -0.182, 0.176], [0.055, -0.161, 0.162], [0.08, -0.138, 0.135], [0.096, -0.12, 0.099], [0.101, -0.115, 0.056], [0.098, -0.139, 0.002], [0.086, -0.191, -0.037], [0.084, -0.246, -0.055], [0.092, -0.298, -0.061], [0.113, -0.34, -0.058], [0.145, -0.371, -0.037], [0.174, -0.391, 0.007], [0.183, -0.405, 0.067], [0.163, -0.416, 0.126], [0.126, -0.421, 0.167], [0.087, -0.423, 0.192], [0.044, -0.425, 0.206], [0, -0.429, 0.211]];
// trois ballons de la fête foraine
function ballons() {
  const L = [], M0 = V(0, -0.2, 0.19), corde = (a, b, u) => { const P = []; for (let i = 0; i <= 10; i++) { const t = i / 10; P.push(V().lerpVectors(a, b, t).add(V(0, -0.03 * Math.sin(PI * t), 0.03 * Math.sin(PI * t)))); } const g = teint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 12, 0.0026, 4), 0xf3f1f7, 0); return marque(g, u, (p, i) => Math.min(1, Math.max(0, (p.getY(i) - a.y) / (b.y - a.y)))); };
  for (const [x, y, z, r, k, u] of [[-0.15, 0.5, 0.25, 0.108, 0xe8352c, 0.15], [0.14, 0.56, 0.27, 0.112, 0x2f8fe0, 0.5], [-0.01, 0.76, 0.3, 0.116, 0xffc832, 0.85]]) { const n = [new THREE.SphereGeometry(r, 18, 13).scale(1, 1.17, 1).translate(x, y, z), new THREE.ConeGeometry(0.017, 0.024, 8).translate(x, y - r * 1.17 - 0.007, z)]; for (const g of n) { const q = g.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) < y - r * 0.3) { const t = (y - r * 0.3 - q.getY(i)) / r; q.setX(i, x + (q.getX(i) - x) * (1 - 0.16 * t)); q.setZ(i, z + (q.getZ(i) - z) * (1 - 0.16 * t)); } L.push(marque(teint(g, k, 0.3), u, 1)); } L.push(marque(teint(new THREE.SphereGeometry(r * 0.2, 8, 6).scale(0.7, 1.2, 0.35).rotateX(0.35).rotateY(PI + 0.5).translate(x - r * 0.42, y + r * 0.55, z - r * 0.76), 0xffffff, 0), u, 1), corde(M0, V(x, y - r * 1.17 - 0.016, z), u)); }
  L.push(fixe(teint(new THREE.SphereGeometry(0.014, 10, 8).translate(M0.x, M0.y, M0.z), 0xe8352c))); for (const s of [-1, 1]) L.push(fixe(tube(HARNAIS.map(([x, y, z]) => [x * s, y, z]), 0.0095, 0xe8352c, 44, 6))); return fond(L);
}
// les ailes de dragon : trois doigts, une griffe et une peau tendue
function ailesDragon() {
  const L = [], PEAU = 0xa3202c, OS = 0x3d0f1a; for (const s of [-1, 1]) {
    const p = (x, y, z) => V(s * x, y, z), S = p(0.045, -0.19, 0.18), E = p(0.2, 0.07, 0.27), W = p(0.36, 0.2, 0.28), T = [p(0.68, 0.17, 0.3), p(0.66, -0.06, 0.32), p(0.5, -0.24, 0.31), p(0.3, -0.34, 0.27)], R = p(0.06, -0.36, 0.2), bord = [...T, R];
    const P = [], tri = (a, b, c) => P.push(...a.toArray(), ...b.toArray(), ...c.toArray()), creux = (a, b, t, o) => V().lerpVectors(a, b, t).lerp(o, 0.3 * Math.sin(PI * t)); for (let i = 0; i < 4; i++) { const o = i < 3 ? W : E; for (let k = 0; k < 6; k++) tri(o, creux(bord[i], bord[i + 1], k / 6, o), creux(bord[i], bord[i + 1], (k + 1) / 6, o)); } tri(W, T[3], E); tri(E, R, S);
    const D = [], Q = []; for (let i = 0; i < P.length; i += 9) { const a = P.slice(i, i + 3), b = P.slice(i + 3, i + 6), c = P.slice(i + 6, i + 9); D.push(...a, ...b, ...c); for (const v of [a, c, b]) Q.push(v[0], v[1], v[2] + 0.004); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...D, ...Q], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(D.length / 3 * 4), 2)); g.computeVertexNormals(); L.push(marque(teint(g, PEAU, 0.55), s, 1));
    const os = (l, r) => L.push(marque(tube(l.map((v) => [v.x, v.y, v.z + 0.002]), r, OS, 14, 6, 0), s, 1)); os([S, V().lerpVectors(S, E, 0.5).add(p(-0.02, 0.03, 0)), E], 0.0175); os([E, V().lerpVectors(E, W, 0.5).add(p(0, 0.015, 0)), W], 0.0145); for (let i = 0; i < 4; i++) { const o = i < 3 ? W : E; os([o, V().lerpVectors(o, T[i], 0.5).add(p(0.015, 0.012, 0)), T[i]], 0.0088); }
    for (const [o, d] of [[W, p(0.02, 0.09, -0.035)], [T[0], p(0.05, -0.012, 0)]]) L.push(marque(teint(new THREE.ConeGeometry(0.0145, d.length(), 7).translate(0, d.length() / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())).translate(o.x, o.y, o.z), 0xf0dfb4, 0), s, 1));
  } return fond(L);
}
// lampes (rec : clignote), et pour le drone : hélices et petit balancement
const VIE = { main: 'float lm_ = max(vCol.r, max(vCol.g, vCol.b)); if(lm_ > 1.3){ float on_ = vCol.r > 2.9 ? step(.42, fract(uTime*.8)) : 1.; alb = vCol/lm_*(.12 + .5*on_); emi += vCol*.42*on_; }' };
export const VIES = { casque_yt: VIE, lunettes_yt: VIE, drone_yt: { ...VIE, vpars: 'uniform float uTime;', vert: `if(abs(uv.x) > .001){ float a_ = uTime*41.; vec2 d_ = transformed.xz - uv; transformed.xz = uv + vec2(d_.x*cos(a_) + d_.y*sin(a_), d_.y*cos(a_) - d_.x*sin(a_)); } transformed.xy += vec2(transformed.y - ${DRONE.y}, ${DRONE.x} - transformed.x)*(.1*sin(uTime*1.3)); transformed += vec3(sin(uTime*1.1)*.014, sin(uTime*1.9)*.02, cos(uTime*.8)*.014);` },
  helice: { vpars: 'uniform float uTime;', vert: `if(uv.y > .5){ float a_ = uTime*14.; vec2 d_ = transformed.xz - vec2(${HEL[0].toFixed(3)}, ${HEL[2].toFixed(3)}); transformed.xz = vec2(${HEL[0].toFixed(3)}, ${HEL[2].toFixed(3)}) + vec2(d_.x*cos(a_) + d_.y*sin(a_), d_.y*cos(a_) - d_.x*sin(a_)); }` },
  bombe: { vpars: 'uniform float uTime;', vert: `if(uv.y > .5){ vec3 o_ = vec3(${MECHE.map((x) => x.toFixed(3)).join(', ')}); transformed = o_ + (transformed - o_)*(.75 + .5*sin(uTime*(23. + uv.x*17.) + uv.x*40.)); }`, main: 'float lm_ = max(vCol.r, max(vCol.g, vCol.b)); if(lm_ > 1.3){ alb = vCol/lm_*.3; emi += vCol*(.42 + .12*sin(uTime*37.)); }' },
  flammes: { vpars: 'uniform float uTime;', vert: 'float h_ = uv.y, f_ = uv.x*6.283; transformed += vec3(sin(uTime*6.3 + f_ - h_*3.2)*.034, sin(uTime*9.1 + f_*2.)*.026, cos(uTime*5.2 + f_*1.7 - h_*2.6)*.03)*h_*h_;', main: 'alb = vCol*.12; emi += vCol*(.4 + .07*sin(uTime*13. + vW.y*50.));' },
  ballons: { vpars: 'uniform float uTime;', vert: 'float h_ = uv.y*uv.y, f_ = uv.x*9.; transformed += vec3(sin(uTime*.9 + f_)*.055, sin(uTime*1.3 + f_*1.7)*.016, cos(uTime*.7 + f_*1.3)*.05)*h_;' },
  ailes_dragon: { vpars: 'uniform float uTime;', vert: 'if(uv.y > .5){ float a_ = uv.x*(.2*sin(uTime*2.4) + .06*sin(uTime*4.8 + .6)); vec2 o_ = vec2(uv.x*.045, -.19), d_ = transformed.xy - o_; transformed.xy = o_ + vec2(d_.x*cos(a_) - d_.y*sin(a_), d_.y*cos(a_) + d_.x*sin(a_)); transformed.z += abs(d_.x)*(.1 + .12*cos(uTime*2.4)); }' },
};
let F = null;
export const parure = () => (F ??= { casquette_og: casquette(), lunettes_og: lunettes(), chaine_og: chaine(), casque_yt: casqueYT(), lunettes_yt: lunettesYT(), drone_yt: droneYT(), helice: helice(), bombe: bombe(), flammes: flammes(), ballons: ballons(), ailes_dragon: ailesDragon() });
