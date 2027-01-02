// Chargement d'un niveau préparé dans Blender : décor, lumière cuite, collisions et repères (@nom).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { baked, G } from './materials.js';
import { adresse, essais, garde, LEGER } from './fichiers.js';

const NET = LEGER ? 4 : 12; // les sols et les murs restent nets même vus de loin, en biais
const TL = new THREE.TextureLoader(), GL = new GLTFLoader(), texCache = {}, glbCache = {};
export function texture(nom, { repeat = true, srgb = true, mip = true, flip = true } = {}) { return garde(texCache, nom, () => TL.loadAsync(adresse('assets/' + nom)).then((t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = NET; t.generateMipmaps = mip; t.flipY = flip; if (!mip) t.minFilter = THREE.LinearFilter; return t; })); }
// Certains hébergeurs ne servent pas les fichiers .glb : la page peut demander la même chose en glTF texte
// (<html data-modeles="json">, fichiers préparés par tools/demo.mjs). On remonte alors le .glb en mémoire.
const EN_TEXTE = document.documentElement.dataset.modeles === 'json';
async function gltfTexte(nom) {
  const r = await fetch('assets/' + nom.replace(/\.glb$/, '.gltf.json')); if (!r.ok) throw new Error(`${nom} : ${r.status}`);
  const j = await r.json(), b = j.buffers[0], s = b.uri.slice(b.uri.indexOf(',') + 1); delete b.uri;
  const bin = Uint8Array.fromBase64 ? Uint8Array.fromBase64(s) : Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), tete = new TextEncoder().encode(JSON.stringify(j));
  const lj = (tete.length + 3) & ~3, lb = (bin.length + 3) & ~3, out = new ArrayBuffer(28 + lj + lb), v = new DataView(out), u = new Uint8Array(out), mot = (i, x) => v.setUint32(i, x, true);
  mot(0, 0x46546c67); mot(4, 2); mot(8, out.byteLength); mot(12, lj); mot(16, 0x4e4f534a); u.fill(32, 20, 20 + lj); u.set(tete, 20); mot(20 + lj, lb); mot(24 + lj, 0x004e4942); u.set(bin, 28 + lj);
  return GL.parseAsync(out, '');
}
export const glb = (nom) => garde(glbCache, nom, () => (EN_TEXTE ? gltfTexte(nom) : GL.loadAsync(adresse('assets/' + nom))));
export const TEX = { parquet: 'parquet.jpg', planches: 'planches.jpg', papier: 'papier.jpg', laine: 'laine.jpg', laine_rose: 'laine_rose.jpg', velours_rouge: 'laine_rose.jpg', capiton: 'capiton.jpg', sable: 'sable.jpg', sable_mouille: 'sable.jpg', danger: 'danger.jpg', couette: 'couette.jpg', herbe: 'herbe.jpg', carrelage: 'carrelage.jpg', carrelage_bleu: 'carrelage_bleu.jpg', damier: 'damier.jpg', platre: 'platre.jpg', roche: 'roche.jpg', ecorce: 'ecorce.jpg', moquette: 'moquette.jpg', papier_hotel: 'papier_hotel.jpg', beton: 'beton.jpg', carrelage_sale: 'carrelage_sale.jpg', lino: 'lino.jpg', peinture: 'peinture.jpg', rouille: 'rouille.jpg', tole: 'tole.jpg', terre: 'terre.jpg', bois_use: 'bois_use.jpg', brique: 'brique.jpg', viande: 'viande.jpg', ecorce_morte: 'ecorce_morte.jpg', papier_salon: 'papier_salon.jpg', velours_or: 'laine_rose.jpg', velours_violet: 'laine_rose.jpg', sisal: 'laine_rose.jpg', capiton_rouge: 'capiton.jpg', damier_cuisine: 'damier_cuisine.jpg', faience: 'faience.jpg', plan_bois: 'parquet.jpg', vichy: 'vichy.jpg', goudron: 'goudron.jpg', toile: 'toile_cirque.jpg', peint: 'foire_peint.webp', mosaique: 'mosaique.jpg', dalles: 'dalles.jpg', panneaux: 'panneaux.webp', affiches: 'classe.webp', voiles: 'pirate.webp', enseignes: 'manege.webp' };
const DROITS = ['peint', 'panneaux', 'affiches', 'voiles', 'enseignes']; // les affiches peintes ont un haut et un bas

export class Level {
  constructor(game, id) { this.game = game; this.id = id; this.root = new THREE.Group(); this.mark = {}; this.mats = {}; this.mobile = {}; this.jetables = []; this.actifs = []; this.suivis = []; this.reglages = { echelle: 3, teintes: {}, chunk: null }; }
  async decor({ echelle = 3, emis = {}, chunks = {}, teintes = {}, side = {}, mobiles = ['manege', 'chevaux'], avec = [], decale = {} } = {}) { // mobiles : matières qui bougent (pas de collision fixe ; voir this.mobile) ; avec : d'autres morceaux de la carte, chacun avec ses fichiers (leurs matières s'appellent « parc/sable ») ; decale : de combien on déplace un de ces morceaux, avec tout ce qu'il porte
    const W = this.game.world, noms = [this.fichier || this.id, ...avec] /* fichier : plusieurs modes peuvent partager le même décor */, L = await Promise.all(noms.map((n) => Promise.all([glb(`niveaux/${n}.glb`), essais(() => TL.loadAsync(adresse(`assets/niveaux/${n}.webp`)))]))); this.morceaux = L.map(([gl], z) => { if (decale[noms[z]]) gl.scene.position.fromArray(decale[noms[z]]); return gl.scene; });
    await Promise.all(L.map(([gl, lm], z) => this.morceau(gl, lm, z, z ? noms[z] + '/' : '', { echelle, emis, chunks, teintes, side, mobiles }))); for (const n of noms) delete glbCache[`niveaux/${n}.glb`];
    W.build(); this.lightReader(L.map(([, lm]) => lm.image), echelle); this.root.add(...this.morceaux); return this.morceaux[0];
  }
  async morceau(gl, lm, z, q, { echelle, emis, chunks, teintes, side, mobiles }) {
    const W = this.game.world; lm.colorSpace = THREE.SRGBColorSpace; lm.flipY = false; lm.anisotropy = LEGER ? 2 : 4; if (!z) this.lm = lm; this.jetables.push(lm); const list = []; gl.scene.updateMatrixWorld(true); gl.scene.traverse((o) => list.push(o));
    await Promise.all(list.filter((o) => o.isMesh && o.name.startsWith('M_')).map(async (o) => {
      const m0 = o.name.slice(2).replace(/_\d+$/, ''), k = q + m0, t = TEX[m0], map = t ? await texture('textures/' + t, { flip: !DROITS.includes(m0) }) : null; o.geometry.attributes.uv1 ??= o.geometry.attributes.uv;
      const m = this.mats[k] ?? (emis[k] ? baked({ lightMap: lm, scale: 0.2, color: 0x000000, emissive: emis[k], chunk: chunks[k] || '' }) : baked({ map, lightMap: lm, scale: echelle, color: teintes[k] ?? 0xffffff, vertexColors: !t, side: side[k] ?? THREE.FrontSide, chunk: chunks[k] || chunks[q + '*'] || '' })); if (emis[k] && !this.mats[k]) m.uniforms.uEmi.value.multiplyScalar(2.2); /* une matière coupée en plusieurs zones n'est réglée qu'une fois */
      o.material = m; o.matrixAutoUpdate = false; this.mats[k] = m; this.jetables.push(m, o.geometry); if (mobiles.includes(k)) this.mobile[k] = o; else W.addStatic(o.geometry, o.matrixWorld, 'pierre', z * 2);
    }));
    for (const o of list) { if (o.isMesh && o.name.startsWith('COL')) { W.addStatic(o.geometry, o.matrixWorld); o.visible = false; } else if (o.userData?.name?.startsWith?.('@') || o.name.startsWith('@')) { const n = (o.userData.name || o.name).slice(1), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); o.matrixWorld.decompose(p, q, s); this.mark[n] = { p, q, s, yaw: new THREE.Euler().setFromQuaternion(q, 'YXZ').y, d: o.userData }; } }
  }
  // petite copie de chaque lightmap pour connaître la lumière sous chaque personnage
  lightReader(imgs, ech) {
    const n = 512, T = imgs.map((img) => { const cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0, n, n); return c.getImageData(0, 0, n, n).data; }), L = new Float32Array(256); for (let i = 0; i < 256; i++) L[i] = Math.pow(i / 255, 2.2) * ech;
    this.game.world.light = { sample: (u, v, out) => { const z = Math.min(T.length - 1, Math.max(0, u / 2 | 0)), D = T[z], x = Math.min(n - 1, Math.max(0, (u - z * 2) * n | 0)), y = Math.min(n - 1, Math.max(0, v * n | 0)), i = (y * n + x) * 4, r = L[D[i]], g = L[D[i + 1]], b = L[D[i + 2]], a = G.uL0.value, e = G.uL1.value, f = G.uL2.value; return out.setRGB(a.x * r + e.x * g + f.x * b, a.y * r + e.y * g + f.y * b, a.z * r + e.z * g + f.z * b); } };
  }
  // ambiance : couleurs de la brume et de la lumière sur les objets mobiles
  ambiance({ brumeA = 0xcfe6ff, brumeB = 0x6fb4ff, dens = 0.006, max = 0.96, ciel = 0xffffff, sol = 0x9a8c80, soleil = 0xffffff, dir = [0.4, 0.8, 0.3], groupes = null, expo = 1, sat = 1, doux = 0 } = {}) {
    G.uFogA.value.set(brumeA); G.uFogB.value.set(brumeB); G.uFogD.value = dens; G.uFogMax.value = max; G.uSky.value.set(ciel); G.uGround.value.set(sol); G.uSun.value.set(soleil); G.uSunDir.value.set(...dir).normalize(); G.uGrade.value.set(expo, sat, doux);
    const L = groupes || [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; G.uL0.value.set(...L[0]); G.uL1.value.set(...L[1]); G.uL2.value.set(...L[2]);
  }
  at(nom) { const m = this.mark[nom]; if (!m) console.warn('repère absent', nom); return m || { p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(1, 1, 1), yaw: 0, d: {} }; }
  pose(o, nom, dx = 0, dy = 0, dz = 0) { const m = this.at(nom); o.position.copy(m.p); o.quaternion.copy(m.q); if (dx || dy || dz) o.position.add(new THREE.Vector3(dx, dy, dz).applyQuaternion(m.q)); this.root.add(o); return o; }
  // éclairé par la lumière du sol / mis à jour à chaque image
  suit(o) { this.suivis.push(o); return this.game.sonde(o); }
  oublie(o) { const i = this.suivis.indexOf(o); if (i >= 0) this.suivis.splice(i, 1); this.game.oteSonde(o); }
  actif(o) { this.actifs.push(o); return o; }
  start() {}
  get chef() { return this.game.net.chef; } // celui qui fait bouger les créatures (toujours vrai quand on joue seul)
  joueurs() { return this.game.net.cibles(); }
  // le rêve est gagné : récompense, record, retour au lobby
  echappe(texte, gain, rapide = 240) {
    if (this.fini) return; this.fini = true; const g = this.game, s = g.save.d, t = this.chrono || 0, avant = s.record[this.id], rec = !avant || t < avant, bonus = Math.max(0, Math.round((rapide - t) / 4)); if (rec) s.record[this.id] = Math.round(t * 10) / 10; s.gagne[this.id] = (s.gagne[this.id] || 0) + 1; const recu = g.save.gain(gain + bonus); g.save.point(60);
    const m = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; g.va('chambre', { couleur: 0xfff3d0, gagne: `${texte}\nTemps : ${m}${rec && avant ? ' (nouveau record !)' : ''}\nTu gagnes ${recu + g.butin} grains de sable${g.save.mention}` });
  }
  update(dt) { for (const a of this.actifs) a.update(dt); }
  clic(i, o, d) { return this.lancables?.clic(i, o, d); }
  visable(o, d) { return !!this.lancables?.proche(o, d); }
  dispose() { for (const o of [...this.suivis]) this.oublie(o); for (const a of this.actifs) a.dispose?.(); this.actifs.length = 0; this.mort = true; this.root.removeFromParent(); this.root.traverse((o) => { o.dispose?.(); if (o.isMesh && !o.geometry?.garde) o.geometry?.dispose?.(); }); for (const j of this.jetables) j.dispose?.(); this.jetables.length = 0; }
}
