// Sauvegarde sur l'appareil (sable, objets achetés, réglages). Si le navigateur la refuse, le jeu marche quand même.
const KEY = 'songe-vr';
const NOMS = ['Doudou', 'Ouistiti', 'Plume', 'Biscotte', 'Pompon', 'Nuage', 'Chouquette', 'Tournicoti', 'Pantoufle', 'Marmotte', 'Caramel', 'Bidule'];
export const DEFAUT = () => ({ v: 1, nom: NOMS[Math.floor(Math.random() * NOMS.length)] + Math.floor(10 + Math.random() * 89), sable: 100, fur: '#a8683c', motif: 'uni', tete: null, visage: null, dos: null, achetes: [], bananes: [], cadeau: '', gagne: {}, record: {},
  tour: 'cran', angle: 45, main: 'gauche', vignette: true, volMus: 0.55, volSon: 1, micro: false, taille: 1, tuto: false, sens: 1, force: 0.85, sang: true, role: 'hasard', avertiMonstre: false, forceBete: 0.8 });
export class Save {
  constructor() { this.d = DEFAUT(); this.ok = false; try { const s = localStorage.getItem(KEY); if (s) { const o = JSON.parse(s); for (const k in this.d) if (o[k] !== undefined && typeof o[k] === typeof this.d[k] || (this.d[k] === null && (typeof o[k] === 'string'))) this.d[k] = o[k]; } this.ok = true; } catch { /* navigation privée */ } }
  write() { clearTimeout(this.t); this.t = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { /* tant pis */ } }, 200); }
  gain(n) { this.d.sable = Math.max(0, this.d.sable + n); this.write(); this.onSable?.(this.d.sable, n); }
}
