// De petites pièces en couleur, collées ensemble : de quoi fabriquer un meuble ou un outil sans fichier à charger.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const _c = new THREE.Color();
// une géométrie et sa couleur, un peu plus sombre vers le bas
export function piece(g, couleur, bas = 0.2) {
  if (g.index) g = g.toNonIndexed(); g.computeBoundingBox(); const b = g.boundingBox, P = g.attributes.position, C = new Float32Array(P.count * 3); _c.set(couleur);
  for (let i = 0; i < P.count; i++) { const k = 1 - bas * (1 - (P.getY(i) - b.min.y) / Math.max(1e-4, b.max.y - b.min.y)); C.set([_c.r * k, _c.g * k, _c.b * k], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(n)) g.deleteAttribute(n); return g;
}
export const colle = (L) => mergeGeometries(L);
// un pavé aux bords ronds, posé au centre
export function pave(l, h, p, r = 0.04) { const x = l / 2, y = h / 2, s = new THREE.Shape(); r = Math.min(r, x * 0.95, y * 0.95); s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); const b = Math.min(0.02, p * 0.2, r * 0.6); return new THREE.ExtrudeGeometry(s, { depth: p - 2 * b, bevelEnabled: true, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, -p / 2 + b); }
