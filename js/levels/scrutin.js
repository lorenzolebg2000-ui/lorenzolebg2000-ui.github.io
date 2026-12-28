// Une salle de vote : chacun choisit une carte, le chef du salon compte les votes et fait partir tout le monde ensemble.
// Le monte-charge de « Be The Monster » (vote.js) et le plateau de « Patate chaude » et du « Sol est en lave » (votejeu.js) marchent tous les deux ainsi.
import * as THREE from 'three';
import { Level } from '../core/level.js';
import { tourbillon } from '../entities/portes.js';
import { Graphe } from '../entities/graphe.js';
import { Bot, BOTS } from '../entities/bot.js';
import { adresse } from '../core/fichiers.js';
const DUREE = 20, TOTAL = 6, _v = new THREE.Vector3(), _w = new THREE.Vector3(), al = Math.random;
export const borne = (x, a, b) => Math.min(b, Math.max(a, x)), image = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = adresse(src); });
export class Scrutin extends Level {
  // ids : les cartes ; places : où se tiennent les singes ordinateurs [x, z, vers où ils regardent] ; son : le bruit d'un vote ; suite : on revient d'une partie
  ouvre({ ids, places, son, voix = 0.8 }) {
    this.ids = ids; this.places = places; this.son = son; this.age = 0; this.t = this.opt?.suite ? DUREE - 4 : DUREE; this.sec = -1; this.ph = 0; this.V = new Map(); this.bots = []; this.force = 1; this.graphe = new Graphe({ noeuds: [[0, 0, 1, 0]], liens: [[]], montees: [], surf: [0] }); this.gagne = -1; this.nj = 0; this.volume = voix;
    const m = this.m = this.at('retour'); this.porte = tourbillon(0x3a5bc0, 0xcfe0ff, m.s.x, m.s.y); this.pose(this.porte, 'retour', 0, 0, 0.03); this.inv = new THREE.Matrix4().compose(m.p, m.q, new THREE.Vector3(1, 1, 1)).invert();
  }
  // --- ce que chaque salle peut changer ---
  get ferme() { return false; } // on ne peut pas encore voter
  code() { return 0; } // un choix en plus de la carte (le rôle, dans « Be The Monster ») : son numéro…
  choix_(v) { return { v }; } // … et l'inverse
  tirage() { return {}; } // ce que le chef tire au sort en plus de la carte
  verifie() { return {}; } // et ce que l'on en garde quand cela vient d'un autre ordinateur (null : message faux)
  annonce() {}
  anime() {}
  occupee() { const g = this.game; g.audio.play('erreur'); g.hud.dit('Une partie est en cours ici. Choisis une autre carte !', { dur: 2 }); return false; }

  // --- voter ---
  carte(i) { return Number.isInteger(i) && i >= 0 && i < this.ids.length; }
  moi() { const id = this.game.net.moi.id; let q = this.V.get(id); if (!q) this.V.set(id, (q = this.choix_(-1))); return q; }
  nom(id) { const g = this.game; return (id === g.net.moi.id ? g.save.d.nom : id >= 100 ? BOTS[id - 100]?.nom : g.net.J.get(id)?.nom) || '?'; }
  enCours(i) { for (const j of this.game.net.J.values()) if (j.niveau === this.ids[i]) return true; return false; }
  vote(i) { const g = this.game; if (this.ph || this.ferme) return false; if (this.enCours(i)) return this.occupee(i); const q = this.moi(); if (q.v === i) return false; q.v = i; g.audio.play(this.son, { pos: this.cartes[i].position, vol: this.volume }); g.haptique(0, 0.5, 60); g.haptique(1, 0.5, 60); this.dis(); this.redessine(); return true; }
  dis() { const q = this.moi(); this.game.net.evt('voeu', { v: q.v, r: this.code(q) }); }
  joueursIci() { return this.game.net.cibles().map((c) => c.id); }

  // --- les autres singes qui attendent avec nous ---
  peuple() { const n = borne(TOTAL - this.joueursIci().length, 0, BOTS.length); while (this.bots.length > n) { const b = this.bots.pop(); this.V.delete(b.id); b.dispose(); } while (this.bots.length < n) { const i = this.bots.length, b = new Bot(this, i), P = this.places[i]; b.fige = 1e9; b.gestes = (h, s, a, q) => { void q; if (h === 1 && b.leve > 0 && b.regard) { _v.copy(b.regard).sub(b.av.head).setY(0).normalize(); a.copy(b.av.head).addScaledVector(_v, 0.35); a.y += 0.32 * Math.min(1, b.leve * 3); } }; b.naît(_w.set(P[0], P[3] || 0, P[1]), P[2]); b.leve = 0; b.tv = 2.5 + al() * 9 + i * 0.6; this.bots.push(b); } }
  estPris() { return false; } menaces() { return []; } proies() { return []; } visee() { return 0; }

  // --- départ : le chef compte ---
  decide() {
    const g = this.game, J = this.joueursIci(), n = this.ids.map(() => 0), libre = this.ids.map((_, i) => i).filter((i) => !this.enCours(i)); if (!libre.length) { this.t = 5; return; } for (const [id, q] of this.V) if (q.v >= 0) n[q.v] += J.includes(id) ? 100 : 1; /* les vrais joueurs décident, l'ordinateur ne fait que départager */ const max = Math.max(...libre.map((i) => n[i])), L = libre.filter((i) => n[i] === max);
    const d = { carte: L[al() * L.length | 0], ...this.tirage(J), joueurs: J }; g.net.evt('part', d); this.pars(d);
  }
  pars(d) { if (this.ph) return; this.ph = 1; this.tp = 2.9; this.choix = d; this.gagne = d.carte; this.redessine(); this.game.audio.play('ding', { vol: 0.9 }); this.game.hud.vide(); this.game.hud.but(''); this.annonce(d); }
  signature() { let s = ''; for (const [i, q] of this.V) s += i + ':' + q.v + ','; for (let i = 0; i < this.ids.length; i++) s += this.enCours(i) ? 1 : 0; return s; }

  update(dt) {
    super.update(dt); const g = this.game, P = g.player, chef = this.chef; this.age += dt; const J = this.joueursIci(); if (J.length !== this.nj) { if (J.length > this.nj && this.nj && chef) this.t = Math.max(this.t, 10); this.nj = J.length; for (const id of [...this.V.keys()]) if (id < 100 && !J.includes(id)) this.V.delete(id); this.peuple(); this.sec = -1; if (this.moi().v >= 0) this.dis(); }
    // les singes ordinateurs votent aussi
    for (const b of this.bots) { b.update(dt); b.leve = Math.max(0, b.leve - dt); if (this.ph || this.ferme || !chef) continue; if ((b.tv -= dt) < 0) { b.tv = 1e9; const L = this.ids.map((_, i) => i).filter((i) => !this.enCours(i)); if (L.length) this.vois(b.id, this.choix_(L[al() * L.length | 0])); } }
    if (this.ph === 0) { const seul = !g.net.actif || J.length < 2; if (!(seul && this.ferme) && !g.net.renoue) this.t -= dt; if (chef && !g.net.renoue) { if (this.t > 3.2 && !this.ferme && J.every((id) => (this.V.get(id)?.v ?? -1) >= 0)) this.t = 3.2; if (this.t <= 0) this.decide(); } const s = Math.max(0, Math.ceil(this.t)); if (s !== this.sec) { this.sec = s; this.horloge(s); if (s <= 5 && s > 0 && !this.ferme) g.audio.play('tic', { vol: 0.8, rate: 0.7 }); } }
    else if ((this.tp -= dt) < 0 && !this.parti && !g.occupe) { this.parti = true; this.emmene(this.choix); return; }
    if ((this.ts = (this.ts || 0) - dt) < 0) { this.ts = 0.25; if (this.signature() !== this.sig) this.redessine(); }
    this.anime(dt); if (g.etat === 'jeu' && !g.occupe && this.ph === 0) { _v.copy(P.head).applyMatrix4(this.inv); if (Math.abs(_v.x) < this.m.s.x * 0.5 && _v.z < 0.4 && _v.z > -1 && Math.abs(_v.y) < 1.5) g.rentrer(); }
  }
  vois(id, q) { this.V.set(id, q); const b = this.bots.find((x) => x.id === id); if (b && q.v >= 0) { b.regard = this.cartes[q.v].position; b.leve = 1.4; } if (q.v >= 0) this.game.audio.play(this.son, { pos: this.cartes[q.v].position, vol: this.volume * 0.62, rate: 1.1 }); }
  tombe() { this.game.replace(); }

  // --- à plusieurs ---
  etatReseau() { return this.ph ? { p: this.choix } : { t: Math.round(this.t * 10) / 10, v: [...this.V].map(([i, q]) => [i, q.v, this.code(q)]) }; }
  // l'hôte du salon est parti : les numéros des joueurs ont changé
  renumerote(f) { const V = [...this.V], c = this.choix; this.V.clear(); for (const [i, q] of V) if (f(i) >= 0) this.V.set(f(i), q); if (c) this.choix = { ...c, ...this.renomme(c, f), joueurs: c.joueurs.map(f).filter((i) => i >= 0) }; this.redessine(); }
  renomme() { return {}; }
  recoit(d) { if (d.p) return this.part(d.p); if (Number.isFinite(d.t)) this.t = borne(d.t, 0.05, 60); if (!Array.isArray(d.v)) return; const moi = this.game.net.moi.id; for (const e of d.v.slice(0, 20)) { if (!Array.isArray(e) || !Number.isInteger(e[0]) || e[0] === moi) continue; const v = this.carte(e[1]) ? e[1] : -1, a = this.V.get(e[0]); if (!a || a.v !== v) this.vois(e[0], this.choix_(v, e[2])); } }
  part(d) { if (this.ph || !d || !this.carte(d.carte) || !Array.isArray(d.joueurs)) return; const e = this.verifie(d); if (e) this.pars({ carte: d.carte, ...e, joueurs: d.joueurs.filter(Number.isInteger).slice(0, 8) }); }
  evenement(k, d, j) { if (k === 'voeu') { if (d.v === -1 || this.carte(d.v)) this.vois(j.id, this.choix_(d.v, d.r)); } else if (k === 'part' && j.id < this.game.net.id) this.part(d); }
  dispose() { for (const b of this.bots) b.dispose(); this.bots.length = 0; super.dispose(); }
}
