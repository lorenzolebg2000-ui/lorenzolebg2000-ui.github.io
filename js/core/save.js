// Sauvegarde sur l'appareil (sable, niveau, objets achetés, réglages). Si le navigateur la refuse, le jeu marche quand même.
import { rang, seuil, RANG_MAX } from './progres.js';
const KEY = 'songe-vr';
const NOMS = ['Doudou', 'Ouistiti', 'Plume', 'Biscotte', 'Pompon', 'Nuage', 'Chouquette', 'Tournicoti', 'Pantoufle', 'Marmotte', 'Caramel', 'Bidule'];
export const auHasard = () => NOMS[Math.floor(Math.random() * NOMS.length)] + Math.floor(10 + Math.random() * 89);
export const DEFAUT = () => ({ v: 1, nom: auHasard(), sable: 100, xp: 0, fur: '#a8683c', motif: 'uni', tete: null, visage: null, dos: null, peau: 'bete', achetes: [], exclus: [], bananes: [], tobs: [], mans: [], cadeau: '', famille: {}, gagne: {}, record: {},
  tour: 'cran', angle: 45, main: 'gauche', vignette: true, volMus: 0.55, volSon: 1, volVoix: 1, micro: false, taille: 1, tuto: false, sens: 1, force: 0.85, sang: true, role: 'hasard', avertiMonstre: false, vuSable: false, vuLave: false, vuPatate: false, annonces: 0, forceBete: 0.8 });
export class Save {
  constructor() {
    this.d = DEFAUT(); this.ok = false; try { const s = localStorage.getItem(KEY); if (s) { const o = JSON.parse(s); for (const k in this.d) if (o[k] !== undefined && typeof o[k] === typeof this.d[k] || (this.d[k] === null && (typeof o[k] === 'string'))) this.d[k] = o[k];
      if (typeof o.xp !== 'number') this.d.xp = Math.min(3000, 100 * Object.values(this.d.gagne).reduce((a, n) => a + (+n || 0), 0) + 40 * this.d.bananes.length); /* une partie d'avant les niveaux : on compte ce qui est déjà gagné */ } this.ok = true; } catch { /* navigation privée */ }
  }
  write() { clearTimeout(this.t); this.t = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch { /* tant pis */ } }, 200); }
  // le Pack VIP double tout ce que l'on gagne : le sable et l'expérience
  get fois() { return this.a('vip') ? 2 : 1; }
  get mention() { return this.a('vip') ? ' (VIP x2)' : ''; }
  // le sable gagné fait aussi monter de niveau ; rend la somme vraiment reçue
  gain(n) { if (n > 0) n *= this.fois; this.d.sable = Math.max(0, this.d.sable + n); if (n > 0) this.xp(n); this.write(); this.onSable?.(this.d.sable, n); return n; }
  get rang() { return rang(this.d.xp); }
  point(n) { this.xp(n * this.fois); }
  xp(n) { const a = this.rang; this.d.xp = Math.min(seuil(RANG_MAX), Math.max(0, this.d.xp + n)); this.write(); const b = this.rang; if (b !== a) this.onRang?.(b, a); }
  versRang(n) { this.xp(seuil(Math.max(1, Math.min(RANG_MAX, n))) - this.d.xp); }
  a(article) { return this.d.exclus.includes(article); } // article spécial débloqué (peau « lave », pack « og », « vip »…)
  debloque(article) { if (this.a(article)) return false; this.d.exclus.push(article); this.write(); return true; }
}
