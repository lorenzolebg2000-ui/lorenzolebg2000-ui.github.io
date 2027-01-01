// « Qu'est-ce que tu arraches ? » : le petit panneau du joueur-monstre. Touches 1 à 4 sur ordinateur, le doigt sur téléphone ;
// dans le casque, on tire pour de vrai avec l'autre main (voir carnage.js).
import { J } from './morceaux.js';
// vus par le monstre : le bras droit du doudou est à gauche de l'écran
const P = [[J.epauleD, 'Bras gauche', 'bg'], [J.cou, 'Tête', 'tete'], [J.epauleG, 'Bras droit', 'bd'], [J.taille, 'Bas du corps', 'bas']];
const DOUDOU = { bg: '<path d="M38 74 Q10 88 12 122" />', bd: '<path d="M82 74 Q110 88 108 122" />', tete: '<circle cx="60" cy="36" r="25"/><circle cx="33" cy="33" r="9"/><circle cx="87" cy="33" r="9"/>', bas: '<path d="M39 106 H81 Q86 132 74 138 H46 Q34 132 39 106Z"/>' };
export class Choix {
  constructor(game, presse) { this.game = game; this.presse = presse; this.on = false; this.touche = (e) => { if (!this.on || e.repeat) return; const m = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (m) { e.preventDefault(); this.prend(+m[1] - 1); } }; addEventListener('keydown', this.touche); }
  prend(i) { if (this.on && this.presse(P[i][0]) !== false) this.game.audio.play('valide', { vol: 0.5 }); }
  faire() {
    const o = this.o = document.createElement('div'); o.id = 'choix'; o.hidden = true; o.innerHTML = `<b>Choisis la partie à arracher</b><div class="corps"><svg viewBox="0 0 120 145" aria-hidden="true"><path class="torse" d="M40 62 H80 Q88 84 82 103 H38 Q32 84 40 62Z"/>${Object.entries(DOUDOU).map(([k, d]) => `<g class="${k}">${d}</g>`).join('')}</svg>${P.map(([, n, k], i) => `<button type="button" class="${k}"><kbd>${i + 1}</kbd>${n}</button>`).join('')}</div>`;
    this.b = [...o.querySelectorAll('button')]; this.b.forEach((b, i) => { b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.prend(i); }); }); document.body.append(o);
  }
  ouvre() { if (this.game.vr) return; if (!this.o) this.faire(); this.on = true; this.o.hidden = false; this.maj(new Set()); }
  // fait : ce qui est déjà arraché ; cours : ce que l'on est en train de tirer
  maj(fait, cours = -1) { if (!this.on) return; P.forEach(([j, , k], i) => { const b = this.b[i], g = this.o.querySelector('g.' + k); b.disabled = fait.has(j); b.classList.toggle('cours', j === cours); g.classList.toggle('fait', fait.has(j)); g.classList.toggle('cours', j === cours); }); }
  ferme() { this.on = false; if (this.o) this.o.hidden = true; }
  dispose() { this.ferme(); removeEventListener('keydown', this.touche); this.o?.remove(); this.o = null; }
}
