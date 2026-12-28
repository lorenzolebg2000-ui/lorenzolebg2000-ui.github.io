// Les cartes des modes « Patate chaude » et « Le sol est en lave » : noms, lumières, et ce qui change d'un endroit à l'autre.
// Une carte jouable dans les deux modes a deux identifiants (classe_p et classe_l) mais un seul décor (f : le nom de ses fichiers).
import * as THREE from 'three';
const C = (h) => new THREE.Color(h);
// loge : le coin de ceux qui ont perdu (au-dessus de y, derrière z, entre -x et x) ; perche : la hauteur de leurs munitions ; bouton : « Retour au lobby »
// patate.amb : la carte tranquille, puis quand la bombe va exploser ; lave.amb : la carte au calme, puis quand la lave est là (l, n, v : les trois groupes de lumière cuite)
// lave : foyer (d'où elle sort), mer (sa surface), large (elle s'étale plus loin), depart (sa hauteur quand elle arrive), bas (sa hauteur quand elle dort), monde (où volent les braises), dos (on arrive en tournant le dos au milieu, face à ce qui s'escalade)
// ciel et ambiance d'une carte peuvent changer selon le mode : le matin pour la patate, le soir pour la lave
export const LIEUX = {
  cuisine: {
    f: 'cuisine', nom: 'La Cuisine géante', sous: 'Évier, frigo et grande marmite', couleur: 0xffc23c, decor: { emis: { ampoule: 0xffd9a0, braise: 0xff5a18 }, teintes: { platre: 0xfffaea } }, ciel: { haut: 0x3f8fe0, milieu: 0x8cc8f6, bas: 0xdff0fb, etoiles: 0, nuages: 0.9, tn: 0xffffff },
    ambiance: { dens: 0.004, max: 0.7, dir: [0.2, 0.5, -0.84], expo: 1.02, sat: 1.08, doux: 0.5 }, loge: { x: 5.1, y: 7.05, z: 7.7, perche: 7, bouton: [3.3, 8.3, 9.9] },
    patate: { de: 'de la marmite', attend: 'La marmite bout', eau: true, poussiere: [-3.6, 3.2, -7.6, 5.6, 2.6, 4], amb: [
      { l: [1.14, 1.1, 1.02], n: [0.86, 0.72, 0.52], fa: C(0xcfe9fb), fb: C(0xa9d8fb), ci: C(0xf2f7ff), so: C(0xcdbfa6), sl: C(0xfff2d8) },
      { l: [0.8, 0.66, 0.6], n: [0.66, 0.42, 0.3], fa: C(0xf0b09a), fb: C(0xd88a80), ci: C(0xffd8cc), so: C(0xc08a78), sl: C(0xffc8a8) }] } },
  salon: {
    f: 'salon', nom: 'Le Salon géant', sous: 'Canapé, bibliothèque et cheminée', couleur: 0xff7a1e, decor: { emis: { ampoule: 0xffb35c, fond_lave: 0xff5a10 }, teintes: { velours_or: 0xffcb61, velours_violet: 0xaa86e7, sisal: 0xf6dfb5, velours_rouge: 0xce5259, capiton_rouge: 0xce5961 } },
    ambiance: { dens: 0.006, max: 0.85, dir: [0.3, 0.85, 0.35], expo: 1.04, sat: 1.08, doux: 0.6 }, loge: { x: 5, y: 7.1, z: 7.15, perche: 7.2, bouton: [3.3, 8.25, 9.4], vitre: [0, 7.55, 7.45, 9.2, 0.42] },
    lave: { sur: 'sur les meubles', foyer: [0, -8.65], mare: [2.66, 1.52, 0, 0.235, -8.62], braises: [0, 0.3, -8.1, 2.2, 0.8], amb: [
      { l: [1.0, 0.84, 0.62], n: [0.40, 0.52, 0.98], v: [0.34, 0.12, 0.03], fa: C(0x3a3560), fb: C(0x2c2f5e), d: 0.006, ci: C(0xfff0dc), so: C(0x8a6a58), sl: C(0xffe6c0) },
      { l: [0.62, 0.38, 0.24], n: [0.22, 0.18, 0.44], v: [2.1, 0.66, 0.12], fa: C(0x7a2408), fb: C(0x3a1020), d: 0.022, ci: C(0xd8a898), so: C(0xff6a20), sl: C(0xffa860) }] } },
  classe: {
    f: 'classe', nom: 'La Salle de classe', sous: 'Pupitres, tableau et volcan', couleur: 0x57b25a, decor: { emis: { ampoule: 0xfff0d0, fond_lave: 0xff5a10 }, teintes: { platre: 0xffedbe, parquet: 0xfff0d6 } }, ciel: { haut: 0x4a9aea, milieu: 0x94cdf6, bas: 0xe2f2fb, etoiles: 0, nuages: 0.8, tn: 0xffffff },
    ambiance: { dens: 0.004, max: 0.7, dir: [0.8, 0.55, -0.2], expo: 1.02, sat: 1.08, doux: 0.5 }, loge: { x: 5, y: 7.1, z: 7.15, perche: 7.2, bouton: [3.3, 7.9, 9.34] },
    patate: { de: 'du volcan', attend: 'Le volcan gronde', rouge: 0.4, poussiere: [4, 2.4, -6, 7, 3.6, 11], amb: [
      { l: [1.12, 1.06, 0.96], n: [0.42, 0.40, 0.36], fa: C(0xdcecf6), fb: C(0xb8dcf6), ci: C(0xf6f8ff), so: C(0xd0b894), sl: C(0xfff0d0) },
      { l: [0.78, 0.62, 0.54], n: [0.40, 0.26, 0.20], fa: C(0xf0b89a), fb: C(0xd89080), ci: C(0xffdccc), so: C(0xc88a68), sl: C(0xffc8a0) }] },
    lave: { sur: 'sur les pupitres et les armoires', foyer: [0.4, 0.4], mare: [1.2, 1.2, 0.4, 3.02, 0.4, true], braises: [0.4, 3.3, 0.4, 0.9, 0.9], ciel: { haut: 0x3a3a86, milieu: 0xd8705c, bas: 0xffc074, etoiles: 0.25, nuages: 0.7, tn: 0xffb08a }, amb: [
      { l: [1.05, 0.60, 0.34], n: [0.66, 0.60, 0.62], v: [0.40, 0.14, 0.04], fa: C(0x8a5a5a), fb: C(0x5a4a78), d: 0.005, ci: C(0xffe2d0), so: C(0x9a6a50), sl: C(0xffc890) },
      { l: [0.62, 0.32, 0.18], n: [0.30, 0.22, 0.34], v: [1.9, 0.60, 0.11], fa: C(0x7a2810), fb: C(0x3a1424), d: 0.018, ci: C(0xd8a898), so: C(0xff6a20), sl: C(0xffa860) }] } },
  bateau: {
    f: 'bateau', nom: 'Le Bateau pirate', sous: 'Canon, mâts et nid de pie', couleur: 0x2a8fc8, decor: { emis: { ampoule: 0xffc070, fond_lave: 0xff5a10 }, teintes: { bois_use: 0xfff8df, roche: 0xffdeb2 } }, mer: { y: -1.4 }, ciel: { haut: 0x2f86e0, milieu: 0x7cc4f4, bas: 0xd8f0fb, etoiles: 0, nuages: 1, tn: 0xffffff },
    ambiance: { dens: 0.0035, max: 0.75, dir: [0.45, 0.72, 0.42], expo: 1.04, sat: 1.1, doux: 0.45 }, loge: { x: 5.6, y: 7.1, z: 9.2, perche: 7.1, bouton: [3.3, 7.97, 12.52] },
    patate: { de: 'du canon', attend: 'La mèche brûle', rouge: 0.35, amb: [
      { l: [1.16, 1.08, 0.96], n: [0.62, 0.74, 0.92], fa: C(0xcfe9f8), fb: C(0x9ad4f4), ci: C(0xeef8ff), so: C(0xb8a88a), sl: C(0xfff0d0) },
      { l: [0.86, 0.64, 0.54], n: [0.48, 0.42, 0.50], fa: C(0xf0b89a), fb: C(0xd89080), ci: C(0xffdccc), so: C(0xc08a68), sl: C(0xffc8a0) }] },
    lave: { sur: 'dans les mâts', dos: true, foyer: [-26, -44], bas: -1.4, depart: -1.3, large: 2.6, mer: { w: 420, d: 420 }, monde: [-22, 22, -16, 14], ciel: { haut: 0x2c2a66, milieu: 0xc8583c, bas: 0xffa050, etoiles: 0.4, nuages: 0.8, tn: 0xff9a70 }, amb: [
      { l: [1.05, 0.58, 0.32], n: [0.46, 0.40, 0.62], v: [0.36, 0.12, 0.03], fa: C(0xb06a50), fb: C(0x6a4a78), d: 0.004, ci: C(0xffdcc8), so: C(0x8a5a48), sl: C(0xffc080) },
      { l: [0.70, 0.36, 0.20], n: [0.26, 0.20, 0.36], v: [1.8, 0.56, 0.10], fa: C(0x8a3010), fb: C(0x4a1828), d: 0.012, ci: C(0xd8a898), so: C(0xff6a20), sl: C(0xffa860) }] } },
};
// les deux modes : la salle de vote, la ligne du tableau des scores, les trois cartes
export const MODES = {
  patate: { vote: 'vote_p', cle: 'cuisine', nom: 'Patate chaude', cartes: ['cuisine', 'classe_p', 'bateau_p'] },
  lave: { vote: 'vote_l', cle: 'salon', nom: 'Le sol est en lave', cartes: ['salon', 'classe_l', 'bateau_l'] },
};
export const lieu = (id) => LIEUX[id.replace(/_[pl]$/, '')];
