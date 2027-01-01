// Les portes des rêves : un tourbillon de couleur que l'on traverse.
import * as THREE from 'three';
import { G, GLSL } from '../core/materials.js';
import { Placard } from './placard.js';
import { Dessin, police, lignes, COUL, TITRE, TEXTE, FORT } from '../core/ui3d.js';
const _v = new THREE.Vector3(), _m = new THREE.Matrix4();
export function tourbillon(a, b, w, h) {
  const m = new THREE.ShaderMaterial({ uniforms: { uTime: G.uTime, uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uR: { value: w / h }, uFogA: G.uFogA, uFogB: G.uFogB, uFogD: G.uFogD, uFogMax: G.uFogMax, uGrade: G.uGrade, uPlonge: G.uPlonge }, vertexShader: 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec2 vU; varying vec3 vW; uniform vec3 uA, uB; uniform float uR; ${GLSL.common}
      void main(){ vec2 p = (vU-.5)*vec2(uR,1.)*2.; float r = length(p); vec3 v = normalize(vW - cameraPosition); p += v.xy*.12; float a = atan(p.y,p.x) + 2.6/(r+.35) - uTime*.7; vec2 q = vec2(cos(a),sin(a))*r*2.6; float n = bruit(q + uTime*.12)*.6 + bruit(q*2.3 - uTime*.2)*.4;
        vec3 c = mix(uA*.32, uB, smoothstep(.28,.8,n)); c += uB*smoothstep(.62,.0,r)*.55; vec2 k = (q+9.)*7., fk = fract(k)-.5; float s = step(.985, hash(floor(k)))*smoothstep(.5,.12,length(fk))*(.5+.5*sin(uTime*4.+q.x*9.)); /* des étoiles rondes et douces, au lieu d'éclats qui clignotent */ c += s*.7; vec2 e = min(vU, 1.-vU)*vec2(uR,1.); c += uB*smoothstep(.09,.0,min(e.x,e.y))*.8; gl_FragColor = linearToOutputTexel(vec4(etalonne(brume(c, vW)), 1.)); }` });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
export const REVES = [
  { id: 'moutons', nom: 'Compter les moutons', etoiles: 1, a: 0x4fae5a, b: 0xd6ff9a }, { id: 'bains', nom: 'Les Bains', etoiles: 2, a: 0x2489a8, b: 0x9ff6ff },
  { id: 'hotel', nom: 'Hôtel Insomnie', etoiles: 3, a: 0xa83224, b: 0xffb37a }, { id: 'foret', nom: 'Le Bois Dormant', sous: 'Jouer à chat, seul ou avec des amis', a: 0x5a3bc0, b: 0xd9b8ff },
  { id: 'vote', nom: 'Be The Monster', sous: 'Un monstre, des survivants : à toi de choisir', a: 0x0c0002, b: 0xb40e07, placard: 'placard' },
  { id: 'sandbox', nom: 'Le Bac à sable', sous: 'Monstres, bots et machines', a: 0xb0641c, b: 0xffe39a },
  { id: 'vote_l', nom: 'Le sol est en lave', sous: 'Grimpe vite : le dernier debout gagne', a: 0x3a0a02, b: 0xff7a1e },
  { id: 'vote_p', nom: 'Patate chaude', sous: 'Passe la bombe avant qu’elle explose !', a: 0xd1301a, b: 0xffc23c },
  { id: 'famille', nom: 'Ma famille doudou', sous: 'Prends bien soin d’elle !', a: 0xd0588a, b: 0xffe0b8 }];
export class Portes {
  constructor(level) {
    this.level = level; this.game = level.game; this.L = REVES.map((r, i) => { const M = r.placard && level.at(r.placard), pl = M ? level.actif(new Placard(level, i, { mur: [M.p.x, M.p.z], yaw: M.yaw })) : null, m = level.at('porte' + i), o = tourbillon(r.a, r.b, m.s.x, m.s.y); level.pose(o, 'porte' + i); const e = level.at('enseigne' + i), rec = this.game.save.d.record[r.id], d = pl ? pl.ecriteau(r.nom, r.sous) : new Dessin({ w: e.s.x, h: e.s.y, px: 720, draw: (c, W, H) => { let s = 82; do { c.font = police(TITRE, s); s -= 3; } while (c.measureText(r.nom).width > W * 0.92); c.fillStyle = COUL.creme; c.fillText(r.nom, W / 2, H * 0.36); c.font = police(TEXTE, 38); c.fillStyle = COUL.or; c.fillText(r.sous || `Peur : ${'★'.repeat(r.etoiles)}${'☆'.repeat(3 - r.etoiles)}${rec ? `    Record ${Math.floor(rec / 60)}:${String(Math.floor(rec % 60)).padStart(2, '0')}` : ''}`, W / 2, H * 0.77); } }); level.pose(d, 'enseigne' + i); return { r, m, o, inv: new THREE.Matrix4().compose(m.p, m.q, new THREE.Vector3(1, 1, 1)).invert() }; });
  }
  update() { const g = this.game; if (g.etat !== 'jeu' || g.occupe) return; for (const p of this.L) { _v.copy(g.player.head).applyMatrix4(p.inv); if (Math.abs(_v.x) < p.m.s.x * 0.5 && Math.abs(_v.y) < 1.45 && _v.z < 0.34 && _v.z > -1) { g.va(p.r.id, { couleur: p.r.b }); return; } } }
}
