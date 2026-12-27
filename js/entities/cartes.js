// Les quatre cartes du mode « Be The Monster » : noms, couleurs, lumières et sons.
export const CARTES = {
  hopital: { nom: 'L’Hôpital', sous: 'Les lits sont encore tièdes', couleur: 0x9fd8c0,
    emis: { neon: 0xe8fff0, ampoule: 0xffc070, rouge: 0xff2010, lune: 0x2c3f5e },
    air: { brumeA: 0x0b1412, brumeB: 0x05080a, dens: 0.055, max: 0.97, ciel: 0x9fb4b0, sol: 0x3c4440, soleil: 0x8fa09c, dir: [0.2, 0.9, 0.3], expo: 1.25, sat: 0.95 },
    groupes: [[0.95, 1.12, 0.92], [0.34, 0.5, 0.82], [0.45, 0.03, 0.02]], lampes: [[0.95, 1.1, 0.95], [0.4, 0.58, 0.95], [1, 0.1, 0.06]], vacille: 0.9, amb: 'hopital', echo: [1.5, 0.2, 0.42], reveil: 'Les secours ont ouvert la porte' },
  camp: { nom: 'Le Camp', sous: 'Colo de la Lune Noire, fermée depuis l’été', couleur: 0xffa04a,
    emis: { ampoule: 0xffb060, rouge: 0xff2010, braise: 0xff5a14, neon: 0xe8fff0, lune: 0x2c3f5e },
    air: { brumeA: 0x0b1312, brumeB: 0x050609, dens: 0.045, max: 0.97, ciel: 0x7f93b8, sol: 0x2c2a26, soleil: 0x9fb4dc, dir: [0.45, 0.62, -0.5], expo: 1.6, sat: 0.95 },
    groupes: [[1, 0.62, 0.28], [0.36, 0.5, 0.8], [1, 0.34, 0.08]], lampes: [[1, 0.66, 0.32], [0.45, 0.6, 0.95], [1, 0.42, 0.12]], vacille: 0.35, amb: 'camp', echo: [1.1, 0.07, 0.65], dehors: true, foyer: true, reveil: 'Les gardes forestiers arrivent' },
  usine: { nom: 'L’Abattoir 13', sous: '365 jours sans accident', couleur: 0xc8202a,
    emis: { neon: 0xe8fff0, ampoule: 0xffc070, rouge: 0xff2010, lune: 0x2c3f5e, braise: 0xff5a14 },
    air: { brumeA: 0x0b120e, brumeB: 0x050606, dens: 0.032, max: 0.97, ciel: 0xa8a090, sol: 0x40382e, soleil: 0xb0a088, dir: [0.3, 0.85, 0.2], expo: 1.3, sat: 0.95 },
    groupes: [[1, 0.8, 0.55], [0.3, 0.42, 0.7], [0.8, 0.12, 0.04]], lampes: [[1, 0.82, 0.58], [0.4, 0.55, 0.9], [1, 0.2, 0.08]], vacille: 0.6, amb: 'usine', echo: [2.2, 0.22, 0.4], reveil: 'La police a forcé la grille' },
  foire: { nom: 'La Fête foraine', sous: 'Le manège tourne encore tout seul', couleur: 0xff4f8a,
    emis: { ampoule: 0xffb660, chasse: 0xffd27a, rose: 0xff3f8e, rouge: 0xff2010, lune: 0x2c3f5e },
    air: { brumeA: 0x0d1018, brumeB: 0x060509, dens: 0.036, max: 0.97, ciel: 0x8391bd, sol: 0x33291f, soleil: 0x9fb4dc, dir: [0.45, 0.62, -0.5], expo: 1.55, sat: 1.02 },
    groupes: [[1, 0.62, 0.28], [0.36, 0.5, 0.8], [1, 0.2, 0.45]], lampes: [[1, 0.66, 0.32], [0.45, 0.6, 0.95], [1, 0.24, 0.5]], vacille: 0.45, amb: 'foire', echo: [1.1, 0.07, 0.65], dehors: true, reveil: 'Les pompiers ont ouvert le portail' },
};
export const IDS = Object.keys(CARTES);
