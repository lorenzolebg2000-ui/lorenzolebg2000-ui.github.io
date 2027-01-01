// Catalogue de la boutique et habillage des singes.
import * as THREE from 'three';
import { glb } from './level.js';
import { dyn, MOTIFS } from './materials.js';
import { parure, VIES } from './parure.js';
export const RAYONS = [['tete', 'Têtes'], ['visage', 'Visages'], ['dos', 'Dos'], ['motif', 'Pelages']];
export const ARTICLES = [
  { id: 'bonnet_nuit', r: 'tete', nom: 'Bonnet de nuit', prix: 40 }, { id: 'oeuf', r: 'tete', nom: 'Œuf au plat', prix: 50 }, { id: 'cupcake', r: 'tete', nom: 'Cupcake', prix: 80 }, { id: 'champignon', r: 'tete', nom: 'Champignon', prix: 80 }, { id: 'burger', r: 'tete', nom: 'Burger', prix: 100 }, { id: 'cactus', r: 'tete', nom: 'Cactus', prix: 110 },
  { id: 'glace', r: 'tete', nom: 'Glace', prix: 120 }, { id: 'hotdog', r: 'tete', nom: 'Hot-dog', prix: 130 }, { id: 'canard_tete', r: 'tete', nom: 'Petit canard', prix: 150 }, { id: 'pizza', r: 'tete', nom: 'Pizza', prix: 150 }, { id: 'citrouille', r: 'tete', nom: 'Citrouille', prix: 180 }, { id: 'ananas', r: 'tete', nom: 'Ananas', prix: 200 },
  { id: 'abat_jour', r: 'tete', nom: 'Abat-jour', prix: 220 }, { id: 'casque_audio', r: 'tete', nom: 'Casque audio', prix: 250 }, { id: 'gateau', r: 'tete', nom: 'Gâteau', prix: 280 }, { id: 'bonnet_ours', r: 'tete', nom: 'Bonnet ours', prix: 320 }, { id: 'pasteque', r: 'tete', nom: 'Casque pastèque', prix: 350 }, { id: 'chapeau_mage', r: 'tete', nom: 'Chapeau de mage', prix: 420 }, { id: 'casque_chevalier', r: 'tete', nom: 'Heaume', prix: 500 }, { id: 'couronne', r: 'tete', nom: 'Couronne', prix: 900 },
  { id: 'nez_clown', r: 'visage', nom: 'Nez rouge', prix: 40 }, { id: 'moustache', r: 'visage', nom: 'Moustache', prix: 90 }, { id: 'lunettes', r: 'visage', nom: 'Lunettes rondes', prix: 120 }, { id: 'masque_sommeil', r: 'visage', nom: 'Masque de nuit', prix: 160 }, { id: 'lunettes_soleil', r: 'visage', nom: 'Lunettes de soleil', prix: 220 }, { id: 'lunettes_etoile', r: 'visage', nom: 'Lunettes étoiles', prix: 380 },
  { id: 'oreiller', r: 'dos', nom: 'Oreiller', prix: 90 }, { id: 'sac', r: 'dos', nom: 'Sac à dos', prix: 160 }, { id: 'cape_rouge', r: 'dos', nom: 'Cape rouge', prix: 260 }, { id: 'cape_etoile', r: 'dos', nom: 'Cape de mage', prix: 300 }, { id: 'ailes_chauve', r: 'dos', nom: 'Ailes de nuit', prix: 450 }, { id: 'ailes', r: 'dos', nom: 'Ailes d’ange', prix: 600 }, { id: 'fusee', r: 'dos', nom: 'Fusées', prix: 750 },
  { id: 'zebre', r: 'motif', nom: 'Rayures', prix: 120 }, { id: 'patchwork', r: 'motif', nom: 'Patchwork', prix: 180 }, { id: 'leopard', r: 'motif', nom: 'Léopard', prix: 220 }, { id: 'nuages', r: 'motif', nom: 'Nuages', prix: 260 }, { id: 'etoiles', r: 'motif', nom: 'Étoiles', prix: 300 }, { id: 'arcenciel', r: 'motif', nom: 'Arc-en-ciel', prix: 500 }, { id: 'galaxie', r: 'motif', nom: 'Galaxie', prix: 800 }, { id: 'or', r: 'motif', nom: 'Tout en or', prix: 1500 },
  // les nouveautés : la cuisine, la fête foraine et les grandes aventures (premier onglet de la boutique)
  ...[['bombe', 'tete', 'Bombe', 450], ['chapiteau', 'tete', 'Chapiteau', 400], ['flammes', 'tete', 'Cheveux de feu', 1100], ['ballons', 'dos', 'Ballons', 200], ['lave', 'motif', 'Lave', 1000], ['ailes_dragon', 'dos', 'Ailes de dragon', 950],
    ['toque', 'tete', 'Toque de chef', 90], ['popcorn', 'tete', 'Pop-corn', 140], ['lapin', 'tete', 'Oreilles de lapin', 160], ['marmite', 'tete', 'Marmite', 170], ['barbe_a_papa', 'tete', 'Barbe à papa', 190], ['helice', 'tete', 'Casquette à hélice', 240], ['cowboy', 'tete', 'Chapeau de cow-boy', 260], ['haut_forme', 'tete', 'Haut-de-forme', 300], ['pirate', 'tete', 'Chapeau de pirate', 340], ['viking', 'tete', 'Casque de Viking', 380], ['astronaute', 'tete', 'Casque d’astronaute', 650],
    ['lunettes_3d', 'visage', 'Lunettes 3D', 70], ['ninja', 'visage', 'Bandeau de ninja', 130], ['barbe', 'visage', 'Grande barbe', 150], ['monocle', 'visage', 'Monocle', 180], ['plongee', 'visage', 'Masque et tuba', 240], ['hockey', 'visage', 'Masque de hockey', 420],
    ['carapace', 'dos', 'Carapace', 280], ['surf', 'dos', 'Planche de surf', 320], ['guitare', 'dos', 'Guitare', 420], ['sabres', 'dos', 'Deux sabres', 520],
    ['vache', 'motif', 'Vache', 140], ['tigre', 'motif', 'Tigre', 240], ['camouflage', 'motif', 'Camouflage', 240], ['melon', 'motif', 'Pastèque', 320], ['squelette', 'motif', 'Squelette', 650], ['neon', 'motif', 'Robot néon', 1200]].map(([id, r, nom, prix]) => ({ id, r, nom, prix, neuf: true })),
  // le pack OG : la boutique ne les montre qu'à ceux qui l'ont
  { id: 'casquette_og', r: 'tete', nom: 'Casquette OG', pack: 'og' }, { id: 'lunettes_og', r: 'visage', nom: 'Lunettes OG', pack: 'og' }, { id: 'chaine_og', r: 'dos', nom: 'Chaîne OG', pack: 'og' }, { id: 'royal', r: 'motif', nom: 'Noir et or', pack: 'og' },
  // le Pack Youtuber : pareil
  { id: 'casque_yt', r: 'tete', nom: 'Casque de gamer', pack: 'yt' }, { id: 'lunettes_yt', r: 'visage', nom: 'Lunettes Play / Pause', pack: 'yt' }, { id: 'drone_yt', r: 'dos', nom: 'Drone-caméra', pack: 'yt' }, { id: 'sweat', r: 'motif', nom: 'Sweat rouge', pack: 'yt' },
  // le Pack VIP : pareil
  { id: 'couronne_vip', r: 'tete', nom: 'Couronne royale', pack: 'vip' }, { id: 'lunettes_vip', r: 'visage', nom: 'Lunettes VIP', pack: 'vip' }, { id: 'cape_vip', r: 'dos', nom: 'Cape royale', pack: 'vip' }, { id: 'vip', r: 'motif', nom: 'Violet royal', pack: 'vip' },
  // le Pack Flari (Gamer VR) : pareil
  { id: 'chapeau_flari', r: 'tete', nom: 'Chapeau de paille', pack: 'flari' }, { id: 'lunettes_flari', r: 'visage', nom: 'Lunettes pixel', pack: 'flari' }, { id: 'casque_vr', r: 'visage', nom: 'Casque VR', pack: 'flari' }, { id: 'sac_flari', r: 'dos', nom: 'Sac de gamer VR', pack: 'flari' }, { id: 'flari', r: 'motif', nom: 'Violet pixel', pack: 'flari' },
  // le Pack SCP : pareil
  { id: 'casque_scp', r: 'tete', nom: 'Casque de garde', pack: 'scp' }, { id: 'masque_scp', r: 'visage', nom: 'Masque à gaz', pack: 'scp' }, { id: 'sac_scp', r: 'dos', nom: 'Bocal de confinement', pack: 'scp' }, { id: 'scp', r: 'motif', nom: 'Combinaison orange', pack: 'scp' },
];
export const PAR_ID = Object.fromEntries(ARTICLES.map((a) => [a.id, a])), TENUE_OG = { motif: 'royal', tete: 'casquette_og', visage: 'lunettes_og', dos: 'chaine_og' }, TENUE_YT = { motif: 'sweat', tete: 'casque_yt', visage: 'lunettes_yt', dos: 'drone_yt' }, TENUE_VIP = { motif: 'vip', tete: 'couronne_vip', visage: 'lunettes_vip', dos: 'cape_vip' }, TENUE_FLARI = { motif: 'flari', tete: 'chapeau_flari', visage: 'lunettes_flari', dos: 'sac_flari' }, TENUE_SCP = { motif: 'scp', tete: 'casque_scp', visage: 'masque_scp', dos: 'sac_scp' };
// la matière d'un objet : dorures des packs OG et VIP, lampes et hélices du Pack Youtuber et du Pack Flari
export const matiere = (id, gloss = 0.08) => (PAR_ID[id]?.pack === 'og' ? { gloss: 0.75, rim: 0.4 } : PAR_ID[id]?.pack === 'vip' ? { gloss: 0.8, rim: 0.42, chunk: VIES[id] } : id === 'chapeau_flari' ? { gloss: 0.04, rim: 0.12, chunk: VIES[id] } : VIES[id] ? { gloss: 0.45, rim: 0.3, chunk: VIES[id] } : { gloss });
let noeuds = null;
export async function objets() { if (!noeuds) { const G = await Promise.all(['objets', 'deguisements'].map((n) => glb(`modeles/${n}.glb`))); noeuds = {}; for (const g of G) { g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh) { o.geometry.garde = true; noeuds[o.name] = o; } }); } for (const [n, geo] of Object.entries(parure())) noeuds[n] = new THREE.Mesh(geo); } return noeuds; }
// Copie d'un objet du catalogue (mêmes sommets, matière à part si besoin)
const partage = {};
export function objet(nom, opt = null) { const s = noeuds?.[nom]; if (!s) { console.warn('objet absent', nom); return new THREE.Group(); } const m = opt ? dyn({ vertexColors: true, ...opt }) : (partage.m ??= dyn({ vertexColors: true, gloss: 0.08 })), o = new THREE.Mesh(s.geometry, m), g = new THREE.Group(); o.position.copy(s.position); o.quaternion.copy(s.quaternion); o.scale.copy(s.scale); g.add(o); g.mesh = o; g.name = nom; return g; }
const OREILLES = ['casque_audio', 'casque_yt', 'couronne', 'lapin', 'flammes']; // ceux-là laissent voir les oreilles
export const motifN = (id) => Math.max(0, MOTIFS.indexOf(id));
// look : { fur, motif, tete, visage, dos }
export function habille(av, look) {
  if (!av) return; av.setLook({ fur: look.fur, motif: typeof look.motif === 'number' ? look.motif : motifN(look.motif) }); av.porte ??= {}; av.material.uniforms.uChapeau.value = look.tete && !OREILLES.includes(look.tete) ? 1 : 0;
  objets().then(() => { for (const k of ['tete', 'visage', 'dos']) { const id = look[k] && PAR_ID[look[k]] ? look[k] : null; if (av.porte[k]?.name === id) continue; av.porte[k]?.removeFromParent(); av.porte[k] = null; if (!id) continue; const o = objet(id, matiere(id)); o.mesh.material.uniforms.uProbe = av.material.uniforms.uProbe; av.porte[k] = o; av.anchor[k === 'dos' ? 'dos' : 'tete'].add(o); if (k === 'dos') o.position.set(0, 0.25, -0.06); } });
}
