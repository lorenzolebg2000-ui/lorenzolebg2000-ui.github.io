// Salon d'amis : les joueurs sont reliés directement entre eux (PeerJS / WebRTC). Le premier qui tape le code fait l'hôte et relaie les messages.
// On n'entre que par un code secret choisi entre amis ; la voix reste coupée tant qu'on n'ouvre pas son micro soi-même.
import * as THREE from 'three';
import { Distant, encode, propre, lookSur } from './singes.js';
import { SURFACES } from './world.js';
import { place } from './audio.js';
import { reserve, authentique } from './createurs.js';
import { RANG_MAX } from './progres.js';
import { PEAUX } from '../entities/peaux.js';
const PRE = 'songe-vr-1-', MAX = 8, NIVEAUX = ['chambre', 'moutons', 'bains', 'hotel', 'foret', 'vote', 'hopital', 'camp', 'usine', 'foire', 'sandbox', 'salon', 'cuisine', 'vote_p', 'vote_l', 'classe_p', 'classe_l', 'bateau_p', 'bateau_l', 'famille'], NOMS = { famille: 'avec sa famille doudou', chambre: 'dans le lobby', moutons: 'avec les moutons', bains: 'aux bains', hotel: 'à l’hôtel', foret: 'dans la forêt', vote: 'dans le monte-charge', hopital: 'face au monstre', camp: 'face au monstre', usine: 'face au monstre', foire: 'face au monstre', sandbox: 'au bac à sable', salon: 'au-dessus de la lave', classe_l: 'au-dessus de la lave', bateau_l: 'au-dessus de la lave', vote_l: 'au-dessus de la lave', cuisine: 'à la patate chaude', classe_p: 'à la patate chaude', bateau_p: 'à la patate chaude', vote_p: 'à la patate chaude' }, _v = new THREE.Vector3();
const COULS = ['#ffc44d', '#7cc0ff', '#ff9fc4', '#93dd8a', '#c3bdf2', '#ff7b6b', '#8fe8e0', '#ffd2a8'];
let module = null;
const charge = () => (module ??= new Promise((ok, non) => { if (window.Peer) return ok(); const s = document.createElement('script'); s.src = 'vendor/peerjs.min.js'; s.onload = () => (window.Peer ? ok() : non()); s.onerror = () => { module = null; non(); }; document.head.append(s); }));
// ?peer=hote:port sert seulement à essayer le jeu avec un serveur à soi
function options() { const m = /^([\w.-]+):(\d+)$/.exec(new URLSearchParams(location.search).get('peer') || ''); return m ? { host: m[1], port: +m[2], path: '/', secure: location.protocol === 'https:', debug: 0, config: { iceServers: [] } } : { debug: 0 }; }

export class Net {
  constructor(game) {
    this.game = game; this.etat = 'seul'; this.erreur = ''; this.code = ''; this.id = 0; this.hote = false; this.J = new Map(); this.L = new Map(); this.no = 0; this.niv = ''; this.tp = 0; this.ts = 0; this.surChange = null; this.micOk = false; this.appels = new Map(); this.ancien = this.avant = this.tRes = 0; this.attendus = new Set();
    const P = game.player; this.moi = { id: 0, local: true, head: P.head, v: P.v, hands: P.hands.map((h) => h.last), get dansEau() { return P.water > 0.1; }, r_: new THREE.Vector3(), get regard() { return this.r_.set(0, 0, -1).applyQuaternion(P.headWorldQuat); }, get avatar() { return game.me; } }; this.C = [this.moi];
    addEventListener('pagehide', () => this.peer?.destroy());
  }
  get actif() { return this.etat === 'salon'; }
  // l'hôte vient de partir : tant que tout le monde n'est pas revenu, on ne décide rien dans la partie en cours
  get renoue() { return this.etat === 'connexion' ? this.ancien > 0 : this.attendus.size > 0 && performance.now() < this.tRes; }
  // les numéros changent alors : le rêve en cours en garde parfois la trace (le monstre, les morts, les votes…). -1 : il est parti
  renumerote(L) { const m = new Map(L); this.game.level?.renumerote?.((i) => m.get(i) ?? i); }
  // le « chef » d'un rêve fait bouger ses créatures : c'est le plus petit numéro présent
  get chef() { if (!this.actif) return true; for (const j of this.J.values()) if (j.id < this.id && j.niveau === this.niv) return false; return true; }
  cibles() { return this.C; }
  liste() { const g = this.game, d = g.save.d; return [{ moi: true, nom: d.nom, lieu: NOMS[this.niv] || 'en route', couleur: COULS[this.id % 8], rang: g.save.rang, mic: this.micOk, createur: g.createur.actif }, ...[...this.J.values()].sort((a, b) => a.id - b.id).map((j) => ({ j, nom: j.nom, lieu: NOMS[j.niveau] || 'en route', couleur: COULS[j.id % 8], rang: j.rang, mic: j.mic, sourd: j.sourd, createur: j.createur }))]; }
  change() { this.surChange?.(); }

  // --- entrer dans un salon, en sortir ---
  async rejoint(code) {
    code = String(code).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10); if (code.length < 3) return; this.quitte(true); this.code = code; this.erreur = ''; this.etat = 'connexion'; const no = ++this.no; this.change();
    if (!window.RTCPeerConnection) return this.rate(no, 'Ici, le jeu en ligne est bloqué. Il marche quand le jeu est sur son propre site.');
    try { await charge(); } catch { return this.rate(no, 'Le jeu en ligne ne répond pas. Vérifie ta connexion internet.'); } if (no !== this.no) return; clearTimeout(this.minuteur); this.minuteur = setTimeout(() => { if (this.etat === 'connexion') this.rate(no, 'Impossible de se connecter. Réessaie dans un moment.'); }, 22000); this.tente(no, 0);
  }
  tente(no, n) { // on essaie d'abord d'être l'hôte ; si le code est déjà pris, on devient invité
    if (no !== this.no) return; this.peer?.destroy(); const p = this.peer = new window.Peer(PRE + this.code, options()); p.on('open', async () => { if (this.etat === 'salon') return; /* simple reconnexion */ await this.scelle(p.id); if (no !== this.no) return p.destroy(); this.hote = true; this.id = 0; this.salon(); }); p.on('connection', (c) => this.accueille(c)); p.on('call', (c) => this.appel(c)); p.on('disconnected', () => { if (no === this.no && !p.destroyed) setTimeout(() => { if (!p.destroyed && p.disconnected) p.reconnect(); }, 1500); });
    p.on('error', (e) => { if (no !== this.no || p !== this.peer) return; if (e.type === 'unavailable-id' && this.etat !== 'salon') { p.destroy(); this.invite(no, n); } else this.panne(no, e); });
  }
  invite(no, n) {
    const p = this.peer = new window.Peer(options()); p.on('call', (c) => this.appel(c)); p.on('open', async () => { if (this.etat === 'salon') return; await this.scelle(p.id); if (no !== this.no) return p.destroy(); const c = p.connect(PRE + this.code, { reliable: true, serialization: 'json' }); c.on('open', () => { this.L.set(0, c); c.vu = performance.now(); c.send(['moi', 0, { ...this.fiche(), pid: p.id, veut: this.ancien }]); }); c.on('data', (m) => { c.vu = performance.now(); if (no === this.no) this.recu(m, 0); }); c.on('close', () => this.coupe(no)); });
    p.on('error', (e) => { if (no !== this.no || p !== this.peer) return; if (e.type === 'peer-unavailable') { p.destroy(); if (n < 5) setTimeout(() => this.tente(no, n + 1), 900 + Math.random() * 1400); else this.rate(no, 'Ce salon ne répond pas. Réessaie ou choisis un autre code.'); } else this.panne(no, e); });
  }
  panne(no, e) { console.warn('salon', e.type || e); if (this.etat === 'salon') return; const net = ['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type); this.rate(no, net ? 'Le serveur de rendez-vous ne répond pas. Vérifie ta connexion internet.' : 'La connexion a échoué. Réessaie.'); }
  rate(no, texte) { if (no !== this.no) return; this.quitte(true); this.erreur = texte; this.game.audio.play('erreur'); this.change(); }
  async scelle(pid = this.peer?.id) { this.sceau = await this.game.createur.signe(pid); }
  salon() { clearTimeout(this.minuteur); this.etat = 'salon'; this.moi.id = this.id; this.essais = 0; this.tRes = this.ancien ? performance.now() + 8000 : 0; this.avant = this.hote ? this.ancien : 0; this.ancien = 0; clearInterval(this.bat); this.bat = setInterval(() => this.pouls(), 2500); this.game.audio.play('valide'); this.game.hud.dit(this.hote && !this.J.size ? `Salon ${this.code} ouvert ! Donne le code à tes amis.` : `Te voilà dans le salon ${this.code} !`); this.niveau(this.game.level?.id || ''); this.change(); if (this.game.save.d.micro || this.veutMic) this.micro(true); else this.game.hud.dit(this.game.vr ? 'Chat vocal : clique sur le joystick gauche pour parler' : this.game.tactile ? 'Chat vocal : bouton Micro pour parler' : 'Chat vocal : touche V pour parler', { dur: 4 }); this.game.boutons?.(); }
  quitte(muet = false) { this.no++; clearTimeout(this.minuteur); clearInterval(this.bat); if (this.micOk) this.micro(false); for (const j of [...this.J.values()]) this.enleve(j); this.L.clear(); try { this.peer?.destroy(); } catch { /* déjà fermé */ } this.peer = null; const a = this.etat, k = this.id; this.etat = 'seul'; this.hote = false; this.id = this.moi.id = this.ancien = 0; this.attendus.clear(); if (a === 'salon' && k) this.renumerote([[0, -1], [k, 0]]); this.groupe(); if (!muet) { if (a === 'salon') this.game.hud.dit('Tu as quitté le salon.'); this.code = ''; this.veutMic = false; this.change(); } this.game.boutons?.(); }
  // l'hôte est parti : le plus petit numéro qui reste reprend le salon
  coupe(no) { if (no !== this.no || this.etat !== 'salon') return; const code = this.code, id = this.id, n = (this.essais || 0) + 1, eux = [...this.J.keys()].filter((i) => i > 0); this.quitte(true); if (n > 4) { this.erreur = 'Le salon s’est fermé.'; return this.change(); } this.essais = n; this.code = code; this.etat = 'connexion'; this.ancien = id; for (const i of eux) this.attendus.add(i); const m = ++this.no; this.game.hud.dit('L’hôte est parti, on se retrouve…'); this.change(); this.minuteur = setTimeout(() => { if (this.etat === 'connexion') this.rate(m, 'Le salon s’est fermé.'); }, 25000); setTimeout(() => this.tente(m, 0), 200 + (id - 1) * 1100); }
  pouls() { const t = performance.now(); this.envoie('.', 0, false); for (const [id, c] of this.L) if (t - (c.vu || t) > 16000) { c.close(); if (this.hote) this.sorti(id); else this.coupe(this.no); } }

  // --- messages : [type, numéro de l'expéditeur, contenu] ---
  fiche() { const d = this.game.save.d, l = { ...d, ...(this.game.level?.essai || {}) }; return { nom: d.nom, look: { fur: l.fur, motif: l.motif, tete: l.tete, visage: l.visage, dos: l.dos }, niveau: this.niv, pid: this.peer?.id, rang: this.game.save.rang, vip: this.game.save.a('vip'), og: this.game.save.a('og'), yt: this.game.save.a('yt'), fl: this.game.save.a('flari'), peau: d.peau, mic: this.micOk, sceau: this.game.createur.actif ? this.sceau : null, ech: this.game.magie.ech }; }
  envoie(t, d, ici = true) { if (!this.actif) return; const m = [t, this.id, d]; if (this.hote) this.relaie(m, 0, ici ? this.niv : null); else { const c = this.L.get(0); if (c?.open) c.send(m); } }
  relaie(m, sauf, niveau) { for (const [id, c] of this.L) if (id !== sauf && c.open && (niveau === null || this.J.get(id)?.niveau === niveau)) c.send(m); }
  accueille(c) { // (hôte) quelqu'un frappe à la porte
    let id = 0, n = 0, t0 = performance.now(); c.vu = t0; const no = this.no; c.on('close', () => id && this.sorti(id)); c.on('error', () => {});
    c.on('data', (m) => {
      if (no !== this.no || !Array.isArray(m)) return; const t = c.vu = performance.now(); if (t - t0 > 1000) { t0 = t; n = 0; } if (++n > 160) return;
      if (!id) { if (m[0] !== 'moi') return; /* celui qui revient reprend son numéro ; un nouveau n'en prend pas un qui est attendu */ const v = m[2]?.veut | 0, garde = t < this.tRes + 22000 ? this.attendus : null; if (v > 0 && v < MAX && !this.J.has(v)) id = v; else { for (id = 1; id < MAX && (this.J.has(id) || garde?.has(id)); id++); if (id >= MAX) for (id = 1; id < MAX && this.J.has(id); id++); } if (id >= MAX) { id = 0; c.send(['plein', 0, 0]); setTimeout(() => c.close(), 400); return; } this.L.set(id, c); const j = this.ajoute({ ...m[2], id, pid: c.peer }); c.send(['bienvenue', 0, { id, avant: t < this.tRes + 22000 ? this.avant : 0, joueurs: [{ ...this.fiche(), id: 0 }, ...[...this.J.values()].filter((q) => q !== j).map(resume)] }]); this.relaie(['arrive', 0, resume(j)], id, null); return; }
      m[1] = id; const ici = ['p', 'e', 's', 'c'].includes(m[0]); if (ici) this.relaie(m, id, this.J.get(id)?.niveau); else if (['look', 'niv', 'mic', '.'].includes(m[0])) this.relaie(m, id, null); else if (m[0] !== 'dehors') return; this.recu(m, id);
    });
  }
  sorti(id) { const j = this.J.get(id); if (!j) return; this.L.get(id)?.close(); this.L.delete(id); this.enleve(j); this.relaie(['part', 0, id], 0, null); this.annonce(`${j.nom} est parti.`); }
  recu(m, de) {
    if (!Array.isArray(m)) return; const [t, i, d] = m; void de;
    if (!this.hote) {
      if (t === 'bienvenue' && this.etat !== 'salon' && d) { this.id = this.moi.id = Math.min(MAX - 1, Math.max(1, d.id | 0)); const a = d.avant | 0, R = [[0, this.id]]; if (this.ancien && a > 0) { R.push([a, 0]); this.attendus.delete(a); } this.renumerote(R); for (const f of (Array.isArray(d.joueurs) ? d.joueurs : []).slice(0, MAX)) this.ajoute(f, true); return this.salon(); }
      if (t === 'plein') return this.rate(this.no, 'Ce salon est complet (8 joueurs).'); if (t === 'dehors' && !i) return this.renvoye(); if (t === 'arrive') { this.ajoute(d); return; } if (t === 'part') { const j = this.J.get(d); if (j) { this.enleve(j); this.annonce(`${j.nom} est parti.`); } return; }
    }
    const j = this.J.get(i); if (!j) return; const L = this.game.level, ici = j.niveau === this.niv && L && L.id === this.niv;
    if (t === 'p') { if (ici && j.singe) j.singe.recu(d); } else if (t === 'niv') { j.niveau = NIVEAUX.includes(d) ? d : ''; this.voir(j); this.change(); } else if (t === 'look' && d) { j.look = lookSur(d.look); this.infos(j, d); j.singe?.habille(j.look); L?.surLook?.(j); this.identite(j, d).then(() => this.change()); }
    else if (t === 'mic') { j.mic = !!d; if (j.singe) j.singe.mic = j.mic; this.change(); } else if (t === 'dehors') { if (this.hote && j.createur) this.expulse(d | 0, true); }
    else if (!ici || !d) return; else if (t === 'c') { const S = SURFACES[d[3] | 0]; if (S && d.every(Number.isFinite)) { this.game.audio.play(S.son, { pos: _v.set(d[0], d[1], d[2]), vol: Math.min(1, Math.max(0, d[4])) * 0.8 }); L.contact?.(j, _v); } } else if (t === 's') { if (i < this.id) L.recoit?.(d); } else if (t === 'e' && d.d) { if (d.k === 'prend' || d.k === 'lance') { if (L.lancables && (d.k === 'prend' || [...(d.d.p || []), ...(d.d.v || [])].filter(Number.isFinite).length === 6)) L.lancables.distant(d.k, d.d, j); } else if (d.k === 'magie') this.game.magie.recoit(d.d, j); else L.evenement?.(d.k, d.d, j); }
  }
  annonce(t) { if (this.game.etat === 'jeu') this.game.hud.dit(t, { dur: 2.2 }); this.change(); }

  // --- qui est qui ---
  infos(j, f) { j.rang = Math.min(RANG_MAX, Math.max(1, f.rang | 0)); j.vip = f.vip === true; j.og = f.og === true; j.yt = f.yt === true; j.fl = f.fl === true; j.peau = PEAUX[f.peau] ? f.peau : 'bete'; j.ech = Number(f.ech) || 1; }
  // le pseudo d'un créateur ne s'affiche qu'une fois sa signature vérifiée ; en attendant, ou si c'est un imposteur : « Doudou »
  async identite(j, f) {
    const nom = j.brut = propre(f.nom), n = j.tour = (j.tour || 0) + 1; j.sceau = Array.isArray(f.sceau) ? [Number(f.sceau[0]), String(f.sceau[1]).slice(0, 120)] : null; if (!reserve(nom)) { j.nom = nom; j.createur = false; } else { if (!j.createur || j.nom !== nom) { j.nom = 'Doudou'; j.createur = false; } const ok = await authentique(nom, j.pid, j.sceau); if (j.tour !== n) return; j.createur = ok; j.nom = ok ? nom : 'Doudou'; }
    if (j.cible) j.cible.nom = j.nom; j.singe?.decrit(this.tag(j)); this.game.magie.mesure(j);
  }
  tag(j) { return { nom: j.nom, couleur: COULS[j.id % 8], rang: j.rang, vip: j.vip, og: j.og, yt: j.yt, fl: j.fl, createur: j.createur }; }
  // un créateur peut faire sortir quelqu'un qui embête les autres ; c'est l'hôte qui ferme sa connexion
  expulse(id, ordre = false) { if (!this.actif || (!ordre && !this.game.createur.actif)) return; if (!this.hote) return this.envoie('dehors', id, false); if (id === this.id) return this.renvoye(); const c = this.L.get(id), j = this.J.get(id); if (!c || j?.createur) return; c.send(['dehors', 0, 0]); setTimeout(() => this.sorti(id), 300); }
  renvoye() { this.quitte(true); this.erreur = 'Un Owner t’a fait sortir du salon.'; this.game.audio.play('erreur'); this.game.hud.dit(this.erreur); this.change(); }

  // --- les autres joueurs ---
  ajoute(f, muet = false) { const id = f?.id | 0; if (id === this.id && !this.hote && this.actif) return null; this.attendus.delete(id); let j = this.J.get(id); if (!j) { j = { id }; this.J.set(id, j); } j.look = lookSur(f.look); j.niveau = NIVEAUX.includes(f.niveau) ? f.niveau : ''; j.pid = typeof f.pid === 'string' ? f.pid.slice(0, 64) : ''; j.mic = f.mic === true; this.infos(j, f); const qui = this.identite(j, f); this.voir(j); qui.then(() => { if (!muet && this.J.get(id) === j) this.annonce(j.createur ? `${j.nom} (Owner) est là !` : `${j.nom} est arrivé !`); this.change(); }); if (this.micOk) this.appelle(j); this.change(); return j; }
  enleve(j) { this.muet(j); this.appels.get(j.id)?.close(); this.appels.delete(j.id); j.singe?.dispose(); j.singe = null; this.J.delete(j.id); this.groupe(); }
  voir(j) { // on ne montre que ceux qui sont dans le même rêve
    const ici = this.niv && j.niveau === this.niv; if (ici && !j.singe) { const s = j.singe = new Distant(this.game, { look: j.look, ...this.tag(j) }); s.mic = j.mic; s.sourd = j.sourd; const w = this.game.world; /* le corps peut changer (la bête) : on lit toujours celui du moment */ j.cible = { id: j.id, local: false, nom: j.nom, get head() { return s.av.head; }, get v() { return s.av.vel; }, get hands() { return s.av.hands.map((h) => h.p); }, get dansEau() { return w.waterAt(s.av.head) > 0.1; }, r_: new THREE.Vector3(), get regard() { return this.r_.set(0, 0, -1).applyQuaternion(s.av.quat); }, get avatar() { return s.av; }, singe: s }; this.game.magie.mesure(j); } else if (!ici && j.singe) { j.singe.dispose(); j.singe = null; j.cible = null; } this.groupe();
  }
  groupe() { this.C = [this.moi]; for (const j of this.J.values()) if (j.singe) this.C.push(j.cible); }
  // appelé quand on quitte un rêve ('' pendant le chargement) et quand on arrive dans le suivant
  niveau(id) { this.niv = id || ''; for (const j of this.J.values()) if (j.singe) { j.singe.dispose(); j.singe = null; j.cible = null; } if (this.niv) for (const j of this.J.values()) this.voir(j); this.groupe(); this.envoie('niv', this.niv, false); this.change(); }
  envoieLook() { if (this.actif) this.envoie('look', this.fiche(), false); }
  evt(k, d) { this.envoie('e', { k, d }); }
  choc(p, s, k) { if (!this.actif || this.C.length < 2 || k < 0.2) return; const t = performance.now(); if (t - (this.tc || 0) < 90) return; this.tc = t; this.envoie('c', [r1(p.x), r1(p.y), r1(p.z), s | 0, Math.round(k * 100) / 100]); }

  update(dt) {
    if (!this.J.size) return; for (const j of this.J.values()) { const s = j.singe; if (!s) { if (j.voix) j.voix.g.gain.value = 0; continue; } s.update(dt); s.montre(s.vu > 0 && performance.now() - s.vu < 6000); if (j.voix) this.ecoute(j); }
    if (!this.actif || this.C.length < 2) return; const t = performance.now(), g = this.game; if (t - this.tp > 64) { this.tp = t; this.envoie('p', g.siege ? g.siege.encode() : encode(g.me.head, g.me.quat, g.me.hands)); } if (t - this.ts > 100 && this.chef && g.level?.etatReseau) { this.ts = t; const e = g.level.etatReseau(); if (e) this.envoie('s', e); }
  }

  // --- la voix (coupée tant qu'on ne l'ouvre pas soi-même) ---
  get parole() { return { echoCancellation: true, noiseSuppression: true, autoGainControl: true }; }
  // page d'accueil : le navigateur demande l'autorisation du micro avant d'entrer en VR (dans le casque, il ne peut plus poser la question)
  async permis(on) { const d = this.game.save.d; if (on) try { if (!navigator.mediaDevices?.getUserMedia) throw 0; (await navigator.mediaDevices.getUserMedia({ audio: this.parole })).getTracks().forEach((t) => t.stop()); } catch { d.micro = false; this.game.save.write(); return false; } d.micro = !!on; this.game.save.write(); if (this.actif && this.micOk !== d.micro) this.micro(d.micro); return true; }
  bascule() { if (!this.actif) { this.game.hud.dit('Le chat vocal marche dans un salon d’amis : va à l’ordinateur du lobby.'); return; } const on = !this.micOk; this.veutMic = on; if (!on) this.game.save.d.micro = false; this.micro(on).then((ok) => this.game.hud.dit(ok ? 'Micro ouvert : tes amis t’entendent' : on ? '' : 'Micro coupé', { dur: 1.8, couleur: ok ? '#93dd8a' : '#ff9fc4' })); }
  async micro(on) {
    const n = this.nMic = (this.nMic || 0) + 1;
    if (!on) { for (const c of this.appels.values()) c.close(); this.appels.clear(); this.flux?.getTracks().forEach((t) => t.stop()); this.flux = null; const a = this.micOk; this.micOk = false; if (a) this.dit(); return false; }
    if (!this.actif) { this.game.hud.dit('Entre d’abord dans un salon d’amis.'); return false; } if (this.micOk) return true;
    let f; try { f = await navigator.mediaDevices.getUserMedia({ audio: this.parole }); } catch { this.veutMic = false; this.game.hud.dit(this.game.vr ? 'Le micro n’est pas autorisé. Sors de la VR et touche « Activer mon micro » sur la page du jeu.' : 'Le micro n’est pas autorisé dans ton navigateur.', { dur: 4 }); return false; }
    if (n !== this.nMic || !this.actif) { f.getTracks().forEach((t) => t.stop()); return this.micOk; } this.flux = f; this.micOk = true; f.getAudioTracks()[0]?.addEventListener('ended', () => { if (this.flux === f) this.micro(false); }); for (const j of this.J.values()) this.appelle(j); this.dit(); return true;
  }
  dit() { this.envoie('mic', this.micOk, false); this.change(); this.game.boutons?.(); }
  // on peut faire taire quelqu'un pour soi
  sourdine(j) { j.sourd = !j.sourd; if (j.singe) j.singe.sourd = j.sourd; this.change(); }
  appelle(j) { if (!this.flux || !j.pid || !this.peer || this.appels.has(j.id)) return; const c = this.peer.call(j.pid, this.flux); if (c) { this.appels.set(j.id, c); c.on('error', () => {}); c.on('close', () => { if (this.appels.get(j.id) === c) this.appels.delete(j.id); }); } }
  appel(c) { const j = [...this.J.values()].find((q) => q.pid && q.pid === c.peer); if (!j) { if (!c.vieux) { c.vieux = true; setTimeout(() => this.appel(c), 1200); } else c.close(); return; } /* la voix peut arriver un peu avant l'annonce du joueur */ c.answer(); c.on('stream', (s) => { if (j.appel !== c) this.voix(j, s); j.appel = c; }); c.on('close', () => { if (j.appel === c) this.muet(j); }); c.on('error', () => {}); }
  voix(j, s) { this.muet(j); const A = this.game.audio, x = A.ctx; if (!x) return; const a = new window.Audio(); a.srcObject = s; a.muted = true; a.play().catch(() => {}); const src = x.createMediaStreamSource(s), an = x.createAnalyser(), g = x.createGain(), p = A.panner(_v.set(0, 0, 0), 1.6, 40, 1); an.fftSize = 256; g.gain.value = 0; src.connect(an); src.connect(g).connect(p).connect(A.voice); j.voix = { a, src, an, g, p, b: new Uint8Array(an.fftSize) }; }
  muet(j) { const v = j.voix; if (!v) return; try { v.src.disconnect(); v.g.disconnect(); v.p.disconnect(); v.a.srcObject = null; } catch { /* déjà coupé */ } j.voix = j.appel = null; if (j.singe) j.singe.av.mouth = 0; }
  ecoute(j) { const v = j.voix, av = j.singe.av; v.an.getByteTimeDomainData(v.b); let m = 0; for (const q of v.b) m += Math.abs(q - 128); const tu = j.sourd || this.game.level?.muette?.(j); av.mouth = tu ? 0 : Math.min(1, m / v.b.length / 9); v.g.gain.value = tu ? 0 : 1; place(v.p, av.head); }
}
const r1 = (x) => Math.round(x * 10) / 10, resume = (j) => ({ id: j.id, nom: j.brut, look: j.look, niveau: j.niveau, pid: j.pid, rang: j.rang, vip: j.vip, og: j.og, yt: j.yt, fl: j.fl, peau: j.peau, mic: j.mic, sceau: j.sceau, ech: j.ech });
