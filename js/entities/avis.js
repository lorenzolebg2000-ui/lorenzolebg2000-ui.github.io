// La première fois que l'on arrive dans un endroit violent : on prévient, et chacun choisit de jouer avec ou sans sang.
import * as THREE from 'three';
import { Dessin, Bouton, police, rond, lignes, COUL, TEXTE } from '../core/ui3d.js';
const HORREUR = '%px Creepster, Impact, sans-serif';
export class Avis {
  // texte : ce que l'on dit ; p, yaw : devant le joueur, à hauteur de poitrine ; suite(sang) : une fois le choix fait
  constructor(level, { texte, p, yaw = 0, suite }) {
    const g = level.game, o = this.o = new THREE.Group(); o.position.copy(p); o.rotation.y = yaw; level.root.add(o);
    const f = new Dessin({ w: 1.24, h: 0.66, px: 900, transparent: true, draw: (c, W, H) => { c.fillStyle = 'rgba(16,8,8,.97)'; rond(c, 6, 6, W - 12, H - 12, 40); c.fill(); c.lineWidth = 8; c.strokeStyle = '#a01810'; c.stroke(); c.fillStyle = '#ff4a34'; c.font = police(HORREUR, 86); c.fillText('ATTENTION', W / 2, 78); c.fillStyle = '#fff0dc'; c.font = police(TEXTE, 41); let y = 162; for (const l of lignes(c, texte, W * 0.88)) { c.fillText(l, W / 2, y); y += 52; } } }); f.position.y = 0.2; o.add(f);
    const fini = (sang) => { const d = g.save.d; d.sang = sang; d.avertiMonstre = true; g.save.write(); this.ferme(); suite(sang); }, B = (t, x, w, couleur, encre, presse) => { const b = new Bouton(g, { w, h: 0.15, texte: t, couleur, encre, presse, portee: 4, size: 0.4 }); b.position.set(x, -0.24, 0.02); o.add(b); return b; };
    this.g = g; this.B = [B('Avec du sang', -0.42, 0.4, '#c8202a', '#fff4dc', () => fini(true)), B('Sans sang', 0.0, 0.38, '#fff4dc', COUL.nuit, () => fini(false)), B('Retour au lobby', 0.42, 0.4, '#7cc0ff', COUL.nuit, () => g.rentrer())];
  }
  ferme() { for (const b of this.B) this.g.interact.remove(b); this.o.removeFromParent(); }
}
