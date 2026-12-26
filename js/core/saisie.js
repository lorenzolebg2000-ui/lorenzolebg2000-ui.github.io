// Petite fenêtre pour écrire avec le clavier de l'ordinateur ou du téléphone. Au casque, on tape avec les mains sur le clavier de la télé.
const $ = (id) => document.getElementById(id);
export class Saisie {
  constructor(game) { this.game = game; this.ouvert = false; $('saisie-f').addEventListener('submit', (e) => { e.preventDefault(); this.ferme($('saisie-t').value, true); }); $('saisie-non').addEventListener('click', () => this.ferme(null, true)); $('saisie-t').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') this.ferme(null, false); }); $('achat-non').addEventListener('click', () => this.rend(true)); $('achat').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') this.rend(false); }); }
  // le jeu lâche la souris et le clavier, puis les reprend
  prend(id) { const F = this.game.flat; this.ouvert = id; F.on = false; F.k = {}; F.joy.x = F.joy.y = 0; F.relache(); F.lie = false; if (document.pointerLockElement) document.exitPointerLock(); $(id).hidden = false; }
  rend(geste) { if (!this.ouvert) return; $(this.ouvert).hidden = true; this.ouvert = false; document.activeElement?.blur?.(); const F = this.game.flat; if (this.game.etat === 'jeu' && !this.game.vr) { F.on = true; if (geste && !F.tactile && !F.sansVerrou) F.verrou(); } }
  // renvoie le texte écrit, ou null si on a changé d'avis
  demande({ titre, texte = '', aide = '', max = 12, majuscules = false }) {
    if (this.game.vr || this.ouvert) return Promise.resolve(null); const t = $('saisie-t'); $('saisie-h').textContent = titre; $('saisie-a').textContent = aide; t.value = texte; t.maxLength = max; t.style.textTransform = majuscules ? 'uppercase' : ''; this.prend('saisie'); t.focus(); t.select(); return new Promise((ok) => { this.ok = ok; });
  }
  ferme(v, geste) { if (this.ouvert !== 'saisie') return; this.rend(geste); const f = this.ok; this.ok = null; f?.(v === null ? null : v.trim()); }
  // un achat : on explique, et la page de paiement du créateur du jeu s'ouvre dans un autre onglet (le jeu ne demande jamais de carte)
  achat({ titre, texte, lien }) { if (this.game.vr || this.ouvert) return; $('achat-h').textContent = titre; $('achat-p').textContent = texte; $('achat-l').href = lien; this.prend('achat'); $('achat-non').focus(); }
}
