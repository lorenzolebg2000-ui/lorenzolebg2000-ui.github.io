// Les peaux de la bête : on les choisit au palais Exclusif ou dans le Bac à sable, et on les porte dans « Be The Monster ».
// fur : pelage, peau : endroits sans poils, oeil : yeux, veine + vk : fissures lumineuses et leur force, roche : 1 = croûte de pierre au lieu de poils ; exclu + niveau : à gagner à ce niveau, ou avec un code cadeau
export const PEAUX = {
  bete: { nom: 'La Bête', sous: 'Celle de tes cauchemars', fur: 0x3a2b25, peau: [0.105, 0.058, 0.05], oeil: 0xff5a14, couleur: '#ff6a4a' },
  yeti: { nom: 'Le Yéti', sous: 'Descendu de la montagne', fur: 0xc4d6e4, peau: [0.15, 0.2, 0.29], oeil: 0x46c4ff, couleur: '#a8e0ff' },
  toxique: { nom: 'Le Toxique', sous: 'Il brille dans le noir', fur: 0x24351c, peau: [0.075, 0.12, 0.05], oeil: 0xb9ff24, veine: [0.32, 1, 0.06], vk: 0.62, couleur: '#b9ff5a' },
  lave: { nom: 'Démon de Lave', sous: 'La peau exclusive', exclu: true, niveau: 20, fur: 0x0e0b0a, peau: [0.03, 0.022, 0.02], oeil: 0xffc02a, veine: [1, 0.24, 0.015], vk: 1, roche: 1, cornes: true, couleur: '#ff9a3a' },
  // pas une peau : un autre monstre, avec son propre corps et sa bûche explosive (voir bucheron.js)
  bucheron: { nom: 'Le Bûcheron', sous: 'Un vrai nouveau monstre', exclu: true, niveau: 50, modele: 'bucheron', vit: 5.5, voix: 0.78, fur: 0x6e4d33, oeil: 0x57ffc4, couleur: '#7dffd0' },
  // un bricoleur en colère : casque de soudeur, et une tronçonneuse dans la main gauche (voir scie.js)
  tronconneur: { nom: 'Le Tronçonneur', sous: 'Un bricoleur très en colère', exclu: true, niveau: 35, scie: true, vit: 6.1, fur: 0x46586a, peau: [0.15, 0.1, 0.075], oeil: 0xffd23a, couleur: '#ffb02e' },
};
export const LISTE_PEAUX = Object.keys(PEAUX);
// peut-on porter cette peau ?
export const possede = (save, id) => !!PEAUX[id] && (!PEAUX[id].exclu || save.a(id));
export const peauDe = (save) => (possede(save, save.d.peau) ? save.d.peau : 'bete');
