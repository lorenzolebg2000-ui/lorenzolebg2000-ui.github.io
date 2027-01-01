// Songe VR — point d'entrée : boucle de jeu, passage d'un rêve à l'autre, casque ou écran.
import * as THREE from 'three';
import { Save, auHasard } from './core/save.js';
import { Audio } from './core/audio.js';
import { World, SURFACES, newHit } from './core/world.js';
import { Player } from './core/player.js';
import { XRInput } from './core/input.js';
import { Flat } from './core/flat.js';
import { Interact, polices } from './core/ui3d.js';
import { Fx, Voile } from './core/fx.js';
import { Hud } from './core/hud.js';
import { Avatar, prepare } from './core/avatar.js';
import { glb } from './core/level.js';
import { essais } from './core/fichiers.js';
import { G } from './core/materials.js';
import { habille } from './core/cosmetiques.js';
import { Net } from './core/net.js';
import { Createur, reserve } from './core/createurs.js';
import { Saisie } from './core/saisie.js';
import { Magie } from './entities/magie.js';
import { peauDe, PEAUX, LISTE_PEAUX } from './entities/peaux.js';

const $ = (id) => document.getElementById(id), _c = new THREE.Color(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _t = new THREE.Vector3(), _hl = newHit(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), UN = new THREE.Vector3(1, 1, 1), BAS = new THREE.Vector3(0, -1, 0), _h = newHit(), _p = new THREE.Vector3();
const NIVEAUX = { chambre: () => import('./levels/chambre.js'), moutons: () => import('./levels/moutons.js'), bains: () => import('./levels/bains.js'), hotel: () => import('./levels/hotel.js'), foret: () => import('./levels/foret.js'), vote: () => import('./levels/vote.js'), hopital: () => import('./levels/monstre.js'), camp: () => import('./levels/monstre.js'), usine: () => import('./levels/monstre.js'), foire: () => import('./levels/monstre.js'), sandbox: () => import('./levels/sandbox.js'), salon: () => import('./levels/salon.js'), cuisine: () => import('./levels/cuisine.js'), vote_p: () => import('./levels/votejeu.js'), vote_l: () => import('./levels/votejeu.js'), classe_p: () => import('./levels/cuisine.js'), classe_l: () => import('./levels/salon.js'), bateau_p: () => import('./levels/cuisine.js'), bateau_l: () => import('./levels/salon.js'), famille: () => import('./levels/famille.js') };

class Jeu {
  constructor() {
    this.renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); this.renderer.xr.enabled = true; this.renderer.setClearColor(0x14132f);
    this.scene = new THREE.Scene(); this.rig = new THREE.Group(); this.camera = new THREE.PerspectiveCamera(74, 1, 0.04, 420); this.rig.add(this.camera); this.scene.add(this.rig);
    this.save = new Save(); this.audio = new Audio(this.save); this.world = new World(); this.player = new Player(this.world, this.rig); this.interact = new Interact(this); this.fx = new Fx(this); this.voile = new Voile(this.scene); this.hud = new Hud(this); this.xr = new XRInput(this); this.flat = new Flat(this); this.createur = new Createur(this); this.net = new Net(this); this.magie = new Magie(this); this.saisie = new Saisie(this);
    this.time = 0; this.level = null; this.etat = 'titre'; this.occupe = false; this.butin = 0; this.siege = null; /* la place où l'on est assis, dans un manège */ this.tenus = [null, null]; this.sondes = []; this.sondeI = 0; this.rates = 0;
    const P = this.player; P.onHit = (h, s, v, p) => this.choc(h, s, v, p); P.onSplash = (p, v) => { this.audio.play(v > 2.2 ? 'plouf' : 'goutte', { pos: p, vol: Math.min(1, 0.3 + v * 0.16) }); this.fx.gerbe(p, 8, { sorte: 0, vit: 1, haut: 1.6, gravite: 6, couleur: 0xd8f6ff, taille: 0.05 }); }; P.onLand = (v, s) => { if (v > 3.5) { this.audio.play(SURFACES[s].son, { vol: Math.min(1, v * 0.1), rate: 0.75 }); this.level?.bruit?.(P.head, v * 0.7, SURFACES[s]); } }; P.onFall = () => this.level?.tombe?.() ?? this.replace();
    for (const id of LISTE_PEAUX) if (PEAUX[id].niveau && this.save.rang >= PEAUX[id].niveau) this.save.debloque(id); /* un monstre ajouté après coup, pour qui a déjà le niveau */ this.save.onRang = (n, a) => this.monte(n, a); this.createur.pret.then(() => { const d = this.save.d; if (reserve(d.nom) && !this.createur.actif) { d.nom = auHasard(); this.save.write(); } this.boutons(); });
    addEventListener('resize', () => this.taille()); this.taille(); this.menus();
  }
  taille() { if (this.renderer.xr.isPresenting) return; const w = innerWidth, h = innerHeight; this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.tactile ? 1.5 : 1.75)); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.fov = w > h ? 74 : 88; this.camera.updateProjectionMatrix(); }
  async lance() {
    const V = $('vr'), E = $('ecran'), casque = async () => { const vr = await XRInput.dispo(), pret = !!this.level; V.hidden = !vr; E.hidden = vr && !pret; if (pret) { V.disabled = E.disabled = false; V.textContent = 'Entrer en VR'; E.textContent = vr ? "Jouer sur l'écran" : 'Jouer'; } if (!this.rates) $('infovr').textContent = vr ? '' : 'Pour jouer en VR, ouvre cette page dans le navigateur de ton casque.'; };
    await casque(); navigator.xr?.addEventListener?.('devicechange', () => { if (this.etat === 'titre') casque(); });
    try { await polices(); const g = await glb('modeles/singe.glb'); let geo; g.scene.traverse((o) => { if (o.isMesh) geo = o.geometry; }); prepare(geo); } catch (e) { return this.panne(e); }
    this.me = this.doudou = new Avatar({ local: true }); this.scene.add(this.me.root); this.look(); this.me.root.visible = false; this.sonde(this.me); this.monOmbre = this.fx.ombre(0.3); this.monOmbre.visible = false;
    this.renderer.setAnimationLoop((t, f) => { try { this.boucle(t, f); } catch (e) { this.souci(e); } }); await this.va('chambre', { titre: true }); if (this.level) await casque();
  }
  // une erreur en plein jeu ne doit pas figer le casque : on continue, et on l'écrit sur la page d'accueil pour pouvoir la réparer
  souci(e) { if (!this.rates++) console.error(e); $('infovr').textContent = `Petit souci pendant le jeu : ${e?.message || e}. Recopie ce texte pour le faire réparer.`; if (this.rates === 200) this.xr.session?.end?.().catch?.(() => {}); }
  panne(e) { console.error(e); $('vr').hidden = true; $('ecran').hidden = false; $('ecran').textContent = 'Le jeu n’a pas pu se charger'; $('infovr').textContent = 'Recharge la page, ou réessaie dans quelques minutes.'; }
  menus() {
    $('ecran').onclick = () => { if (this.level) this.joue(false); }; $('vr').onclick = async () => { this.audio.unlock(); try { await this.xr.start(); this.joue(true); } catch (e) { console.warn(e); $('infovr').textContent = `Le casque n’a pas voulu ouvrir la VR (${e?.name || e}). Réessaie, ou joue sur l’écran.`; this.xr.session?.end?.().catch?.(() => {}); } };
    $('p-reprendre').onclick = () => this.pause(false); $('p-lit').onclick = () => { this.pause(false); if (this.level.id !== 'chambre') this.rentrer(); }; $('b-pause').addEventListener('click', () => this.pause(true));
    const s = this.save.d; for (const [id, k] of [['p-mus', 'volMus'], ['p-son', 'volSon'], ['p-sens', 'sens']]) { $(id).value = s[k]; $(id).oninput = (e) => { s[k] = +e.target.value; this.save.write(); this.audio.volumes(); }; }
    const M = $('micro'), mic = (t) => { M.textContent = t || (this.save.d.micro ? 'Micro activé' : 'Activer mon micro'); M.classList.toggle('oui', this.save.d.micro && !t); }; mic(); M.onclick = async () => { M.disabled = true; const ok = await this.net.permis(!this.save.d.micro); M.disabled = false; mic(ok ? '' : 'Micro refusé'); $('infovr').textContent = ok ? this.save.d.micro ? 'Tes amis t’entendront dès que vous serez dans le même salon.' : 'Ton micro reste coupé.' : 'Le navigateur bloque le micro : autorise-le dans les réglages du site, puis réessaie.'; };
    $('b-mic').addEventListener('click', () => this.net.bascule()); $('b-admin').addEventListener('click', () => this.magie.bascule()); $('mic').addEventListener('click', () => this.net.bascule());
    addEventListener('visibilitychange', () => { const c = this.audio.ctx; if (!c) return; if (document.hidden) c.suspend(); else c.resume(); });
  }
  joue(vr) {
    this.audio.unlock(); document.body.classList.remove('titre'); this.vr = vr; this.hud.vr = vr; this.tactile = !vr && matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches; $('hud').hidden = vr; $('tactile').hidden = !this.tactile; this.me.root.visible = true; this.monOmbre.visible = true;
    if (!vr) { this.flat.start(this.tactile); if (!this.tactile) this.flat.verrou(); $('touches').innerHTML = (this.tactile ? [['Pouce gauche', 'avancer'], ['Glisser à droite', 'regarder'], ['Toucher', 'appuyer, attraper'], ['Lancer', 'jeter, ou flairer si tu es le monstre'], ['Bûche', 'bûche explosive du Bûcheron'], ['Dans un manège', 'le pouce gauche conduit, les boutons font le reste'], ['Micro', 'parler dans un salon d’amis']] : [['Z Q S D', 'avancer (ou les flèches)'], ['Souris', 'regarder'], ['Clic', 'appuyer, attraper'], ['Espace', 'sauter'], ['Contre un mur', 'avancer pour grimper'], ['F ou clic droit', 'lancer, ou flairer si tu es le monstre'], ['R', 'bûche explosive du Bûcheron'], ['Dans un manège', 'Z Q S D conduire, E toi ou le robot, F surprise, Espace descendre'], ['V', 'ouvrir ou couper le micro (salon d’amis)'], ...(this.createur.actif ? [['P', 'panneau admin'], ['Espace deux fois', 'voler (Owner)']] : [])]).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); }
    this.aPlacer = vr; /* en VR, on se place une fois la hauteur du casque connue */ this.camera.position.set(0, 0, 0); this.camera.quaternion.identity(); this.etat = 'jeu'; this.hud.maj(); this.boutons(); this.debut(); this.level.entre?.(true);
  }
  // boutons qui n'apparaissent que quand ils servent : micro (dans un salon), panneau (créateurs)
  boutons() { const n = this.net, on = n?.actif, m = !!n?.micOk; $('mic').hidden = !on || this.vr || this.tactile; $('mic').classList.toggle('on', m); $('mic-t').textContent = m ? 'Micro ouvert' : 'Micro coupé'; $('b-mic').hidden = !on; $('b-mic').classList.toggle('oui', m); $('b-mic').textContent = m ? 'Micro ouvert' : 'Micro coupé'; $('b-admin').hidden = !this.createur.actif; this.hud?.maj(); }
  async renomme(nom) { const d = this.save.d; d.nom = nom; this.save.write(); if (this.net.actif) await this.net.scelle(); this.net.envoieLook(); this.net.change(); this.level?.lookChange?.(); this.boutons(); if (!this.createur.actif) this.magie.ferme(); }
  // un niveau de plus : fête, prime de sable, et les monstres exclusifs aux niveaux 20 et 50
  monte(n, avant) {
    this.net.envoieLook(); if (n > avant) { this.save.d.sable += 10 * Math.min(20, n - avant) * this.save.fois; const neufs = LISTE_PEAUX.filter((id) => PEAUX[id].niveau && n >= PEAUX[id].niveau && this.save.debloque(id)); if (this.etat === 'jeu') { if (!this.level?.horreur) this.fx.confettis(_v.set(0, 0, -1).applyQuaternion(this.player.headWorldQuat).multiplyScalar(1.4).add(this.player.head)); this.audio.play('gagne', { vol: 0.6 }); this.hud.dit(`Niveau ${n} !`, { dur: 2, couleur: '#ffc44d' }); for (const id of neufs) this.hud.dit(`Tu as gagné le monstre « ${PEAUX[id].nom} » ! Il t’attend au palais Exclusif.`, { dur: 5, couleur: PEAUX[id].couleur }); } for (const id of neufs) this.level?.debloque?.(id); } this.hud.maj(); this.level?.lookChange?.();
  }
  peau() { return peauDe(this.save); }
  finVR() { this.vr = false; this.magie.ferme(); this.hud.vr = false; this.hud.vide(); this.etat = 'titre'; document.body.classList.add('titre'); $('hud').hidden = true; this.player.frozen = true; this.me.root.visible = false; this.monOmbre.visible = false; setTimeout(() => this.taille(), 60); if (this.level?.id !== 'chambre') this.va('chambre', { titre: true }); else if (this.level) this.debut(); }
  pause(on) { if (this.vr || this.etat === 'titre') return; this.enPause = on; $('pause').hidden = !on; if (on) { this.flat.lie = false; if (document.pointerLockElement) document.exitPointerLock(); this.flat.k = {}; } else if (!this.tactile) this.flat.verrou(); }
  look() { const s = { ...this.save.d, ...(this.level?.essai || {}) }; habille(this.doudou, s, this); this.level?.lookChange?.(); this.net?.envoieLook(); }
  // le joueur prend le corps de la bête (bete = null : il retrouve le sien)
  costume(bete) { const v = this.me.root.visible; if (this.bete) { this.bete.dispose(); this.bete = null; this.me = this.doudou; } if (bete) { this.bete = bete; this.me.root.visible = false; this.me = bete.av; } this.me.root.visible = v; this.me.first = true; this.monOmbre.r = 0.3 * this.me.scale; const b = $('b-buche'); if (b) { const s = !!this.bete?.X.scie; b.hidden = !s && this.bete?.X.modele !== 'bucheron'; b.textContent = s ? 'Foncer' : 'Bûche'; b.setAttribute('aria-label', s ? 'Foncer' : 'Bûche explosive'); } }
  debut(nom = 'depart') { this.siege?.quitte(); const m = this.level.mark[nom] || this.level.at('depart'), P = this.player, p = _p.copy(m.p); p.y += 0.35; const d = this.world.ray(p, BAS, 3, _h); p.y = d < 3 ? _h.point.y + 0.02 : m.p.y; /* bien posé sur le sol */ if (this.net.actif && !/^(naissance|monstre|loge)/.test(nom)) this.ecarte(p, m.yaw); P.rig.quaternion.identity(); if (this.vr) P.teleport(p, m.yaw); else { P.headLocal.set(0, 0, 0); P.headQuat.identity(); P.rig.position.set(p.x, p.y + P.corps.yeux + 0.03, p.z); this.flat.yaw = m.yaw; P.reset(); this.flat.face(m.yaw); } P.frozen = this.etat === 'titre'; this.me.first = true; this.me.bodyYaw = m.yaw; }
  // à plusieurs, on n'arrive pas tous exactement au même endroit
  ecarte(p, yaw) { const [x, z] = [[0, 0], [0.8, 0], [-0.8, 0], [0.45, 0.8], [-0.45, 0.8], [1.5, 0.2], [-1.5, 0.2], [0, 1.5]][this.net.id % 8] || [0, 0]; if (!x && !z) return; const W = this.world, s = Math.sin(yaw), c = Math.cos(yaw), o = _t.copy(p); o.y += 0.45; _w.set(c * x + s * z, 0, c * z - s * x); const l = _w.length(); if (W.ray(o, _w.divideScalar(l), l + 0.35, _h) < l + 0.35) return; o.addScaledVector(_w, l); const d = W.ray(o, BAS, 1.1, _h); if (d < 1.1) p.copy(_h.point).y += 0.02; }
  replace() { this.voile.vers(1, 0.15).then(() => { this.debut(this.level.reprise || 'depart'); this.voile.vers(0, 0.4); }); }

  // --- changer de rêve ---
  async va(id, opt = {}) {
    if (this.occupe) return; this.occupe = true; this.siege?.quitte(); const P = this.player; P.frozen = true; this.lache(0); this.lache(1); if (this.etat === 'jeu') this.audio.play('portail', { vol: 0.8 });
    await this.voile.vers(1, opt.vite ? 0.12 : 0.4, opt.couleur ?? 0x0b0a1e); this.hud.vide(); this.hud.but(''); this.voile.bord(0, 0); this.audio.playAmb(null); this.audio.playMusic(null, 0.8); this.audio.under(false); this.sousEau = false; G.uPlonge.value.w = 0;
    this.net.niveau(''); this.level?.dispose(); this.level = null; this.interact.clear(); this.world.clear(); this.butin = 0; P.setSpeed(false); P.taille(1); this.costume(null); this.flat.geste = null; this.fantome = false; P.noGravity = false; P.water = 0; this.magie.vide(); this.attenteTexte(true);
    try { const { default: L } = await essais(NIVEAUX[id]), l = new L(this, id); l.opt = opt; await l.load(); if (this.renderer.extensions.has('KHR_parallel_shader_compile')) await this.renderer.compileAsync(l.root, this.camera, this.scene); /* sans figer le casque */ this.scene.add(l.root); this.level = l; document.body.classList.toggle('horreur', !!l.horreur); this.debut(opt.repere); l.start(opt); this.renderer.compile(this.scene, this.camera); this.xr.nouveauReve(); this.net.niveau(id); this.magie.arrive(); }
    catch (e) { console.error('niveau', id, e); this.attenteTexte(false); this.occupe = false; if (id !== 'chambre') { this.hud.dit('Ce rêve ne veut pas s’ouvrir. Retour au lobby !'); return this.va('chambre'); } return this.panne(e); }
    this.attenteTexte(false); this.occupe = false; P.frozen = this.etat === 'titre'; if (this.etat === 'jeu') this.level.entre?.(false); await this.voile.vers(0, 0.6);
  }
  attenteTexte(on) { this.hud.charge(on); }
  rentrer(opt = {}) { if (this.level?.id !== 'chambre') this.va('chambre', opt); }
  // un monstre nous attrape : petit sursaut, puis réveil dans le lit
  attrape(monstre, texte = 'Tu t’es réveillé en sursaut !') {
    if (this.pris || this.occupe || this.etat !== 'jeu') return; this.pris = true; const P = this.player; P.frozen = true; this.hud.vide(); this.audio.play('sursaut', { vol: 1 }); this.haptique(0, 1, 400); this.haptique(1, 1, 400); this.voile.bord(0xff2040, 0.75); if (monstre) { monstre.sursaut(P, this.cote(monstre.p)); if (!this.vr) this.flat.vise = monstre.visage; }
    const perdu = Math.floor(this.butin / 2); setTimeout(() => { this.pris = false; if (perdu) this.save.gain(-perdu); this.va('chambre', { vite: true, couleur: 0xf4f0ff, reveil: texte + (perdu ? `\nTu as perdu ${perdu} sable en route.` : '') }); }, 950);
  }
  // de quel côté du joueur le monstre montre sa tête : à l'écran, là où il est (on tourne la vue vers lui) ; en VR on ne tourne jamais la vue, donc devant les yeux s'il y a la place
  cote(p) {
    const P = this.player, d = new THREE.Vector3().copy(p).sub(P.head).setY(0); if (d.lengthSq() < 1e-4) d.set(0, 0, 1); d.normalize(); if (!this.vr) return d; const f = _v.set(0, 0, -1).applyQuaternion(P.headWorldQuat).setY(0); if (f.lengthSq() < 0.02 || f.normalize().dot(d) > 0.85) return d;
    const a = Math.atan2(f.x, f.z); for (const e of [0, 0.3, -0.3, 0.55, -0.55]) { const q = new THREE.Vector3(Math.sin(a + e), 0, Math.cos(a + e)); if (this.world.ray(P.head, q, 1.6, _h) === Infinity) return q; } return d;
  }
  trouve(n, p) { this.butin += this.save.gain(n); this.audio.play('sable', { pos: p, vol: 0.8 }); if (p) this.fx.gerbe(p, 7, { sorte: 1, vit: 0.7, haut: 0.9, taille: 0.05, couleur: 0xffd76a, gravite: 1.5 }); }

  // --- objets que l'on tient ---
  tient(i) { return this.tenus[i]; }
  prend(o, i) { const a = this.tenus.indexOf(o); if (a >= 0) this.tenus[a] = null; if (this.tenus[i]) this.lache(i); this.tenus[i] = o; o.pris?.(i); this.audio.play('prise', { pos: o.position }); this.haptique(i, 0.4, 40); }
  lache(i, v = null) { const o = this.tenus[i]; if (!o) return; this.tenus[i] = null; o.lache?.(v || (this.vr ? this.player.elan(i, _v) : this.player.hands[i].vel), i); }
  // mode écran : l'objet part de la main vers le point visé, en tenant compte de la chute ; un petit coup de pouce aide à toucher les monstres
  lanceObjet(i) {
    const o = this.tenus[i], P = this.player; if (!o) return; const V = 9.5, f = _v.set(0, 0, -1).applyQuaternion(P.headWorldQuat), T = _t.copy(P.head); let D = Math.min(5, this.world.ray(P.head, f, 5, _hl)), c = null, b = 0.94;
    for (const x of this.level?.lancables?.cibles || []) { _w.copy(x.position).y += (x.haut || 0) * 0.55; const l = _w.sub(P.head).length(), k = _w.dot(f) / l; if (l > 0.6 && l < 13 && k > b) { b = k; c = x; D = l; } }
    T.addScaledVector(f, D); if (c) T.lerp(_w.copy(c.position).setY(c.position.y + (c.haut || 0) * 0.55), 0.5); T.sub(o.position); D = T.length(); T.multiplyScalar(V / Math.max(0.3, D)); T.y += 4.9 * D / V; T.x += P.v.x * 0.35; T.z += P.v.z * 0.35; this.audio.play('lance'); this.lache(i, T);
  }
  main(i, o, d) { return this.level?.clic?.(i, o, d); }
  bouton(i, k) { if (this.etat !== 'jeu') return; if (i === 0 && k === 'stick') return this.net.bascule(); if (this.siege) return this.level?.bouton?.(i, k); if (i === 0 && k === 'b' && this.createur.actif) return this.magie.bascule(); this.level?.bouton?.(i, k); }
  haptique(i, f, ms) { if (this.vr && i !== null && i >= 0) this.xr.vibre(i, f, ms); }
  choc(h, s, v, p) { const S = SURFACES[s], k = Math.min(1, 0.12 + v * 0.16); if (v < 0.12) return; this.audio.play(S.son, { pos: h ? p : null, vol: k, rate: 1.05 - k * 0.12 }); if (h) this.haptique(h.i, 0.15 + k * 0.6, 18 + k * 30); if (v > 2.2 && h) this.fx.poussiere(p, h.normal, v); this.level?.bruit?.(p, v, S); this.net.choc?.(p, s, k); }

  // éclaire les personnages avec la lumière du sol, à tour de rôle
  sonde(o) { o.lum = new THREE.Color(1, 1, 1); this.sondes.push(o); return o; }
  oteSonde(o) { const i = this.sondes.indexOf(o); if (i >= 0) this.sondes.splice(i, 1); }
  eclaire(dt) { const S = this.sondes, n = Math.min(3, S.length); for (let k = 0; k < n; k++) { const o = S[this.sondeI = (this.sondeI + 1) % S.length], p = o.head || o.position; if (!p) continue; this.world.lightAt(p, _c); const m = Math.max(_c.r, _c.g, _c.b), s = Math.min(1.5, Math.max(0.24, m)) / Math.max(0.001, m); (o.but ??= new THREE.Color(1, 1, 1)).copy(_c).multiplyScalar(s).lerp(_c.setScalar(Math.min(1.5, Math.max(0.24, m))), 0.35); } for (const o of S) if (o.but) { o.lum.lerp(o.but, Math.min(1, dt * 5)); o.probe(this.level?.lampe ? this.level.lampe(o, _c.copy(o.lum)) : o.lum); } }

  boucle(t, frame) {
    const dt = Math.min(0.05, Math.max(0.0005, (t - (this.dernier ?? t - 16)) / 1000)); this.dernier = t; this.time += dt; G.uTime.value = this.time; const P = this.player, L = this.level;
    if (this.etat === 'jeu' && L && !this.enPause) {
      if (this.vr) { if (frame && this.xr.update(frame, dt) && this.aPlacer) { this.aPlacer = false; this.debut(); } } else this.flat.update(dt);
      L.avant?.(dt); this.magie.avant(dt); P.update(dt); this.plonge(this.world.waterAt(P.head) > 0.01); const me = this.me; me.head.copy(P.head); me.quat.copy(P.headWorldQuat); for (const h of P.hands) { const H = me.hands[h.i]; H.p.copy(h.last); H.q.copy(h.quat); H.curl += ((this.tenus[h.i] ? 0.55 : h.grab ? 0.9 : h.touching ? 0.05 : 0.18 + h.grip * 0.7) - H.curl) * Math.min(1, dt * 18); } (this.bete || me).update(dt); this.fx.poseOmbre(this.monOmbre, P.head, 0.6 * P.ech); if (this.fantome || this.siege) this.monOmbre.visible = false;
      for (const i of [0, 1]) { const o = this.tenus[i], h = P.hands[i]; if (o) { o.position.copy(_v.set(i ? -0.02 : 0.02, -0.02, -(o.loin || 0.06)).applyQuaternion(h.quat).add(h.last)); o.quaternion.copy(h.quat); if (this.vr && h.grip < 0.35 && !(o.garde && this.xr.btn[i].a)) this.lache(i); } }
      this.interact.update(dt); L.update(dt); this.net.update(dt); this.magie.update(dt); this.hud.update(dt); this.voile.vig = !this.vr || !this.save.d.vignette ? 0 : this.siege ? THREE.MathUtils.clamp((this.siege.vit - 4) / 9, 0, 0.6) : THREE.MathUtils.clamp((P.v.length() - 5) / 6, 0, 0.75); if (!this.vr) this.viseur();
    } else if (L && this.etat === 'titre') L.vitrine?.(this.camera, this.time, dt);
    else if (!L && this.etat === 'jeu') { if (this.vr && frame) this.xr.update(frame, dt); P.update(dt); this.hud.update(dt); } // un rêve se charge
    if (this.etat === 'jeu' && !this.vr) { this.camera.position.copy(P.headLocal); this.camera.quaternion.copy(P.headQuat); }
    this.eclaire(dt); this.voile.update(dt); if (this.etat === 'jeu') this.audio.listener(_m.compose(P.head, P.headWorldQuat, UN)); this.renderer.render(this.scene, this.camera);
  }
  // la tête passe sous l'eau : couleurs, sons étouffés
  plonge(on) { const u = G.uPlonge.value; if (on) { const c = this.level.teinteEau || [0.05, 0.42, 0.5]; u.set(c[0], c[1], c[2], this.level.troubleEau || 0.07); } else u.w = 0; if (on === !!this.sousEau) return; this.sousEau = on; this.audio.under(on); if (on) { this.ambAvant = this.audio.ambName; this.audio.playAmb('sous_eau', 1.2); this.audio.play('bulle', { vol: 0.7 }); } else if (this.audio.ambName === 'sous_eau') this.audio.playAmb(this.ambAvant); }
  viseur() { const P = this.player; if (this.siege) { if (this.interact.vise) { this.interact.vise.survol = false; this.interact.vise = null; } if (this.aideT) { this.aideT = ''; $('aide').textContent = ''; } $('viseur').classList.remove('vise'); return; } _v.set(0, 0, -1).applyQuaternion(P.headWorldQuat); const o = this.interact.pick(P.head, _v), e = $('viseur'); e.classList.toggle('vise', !!o || !!this.level?.visable?.(P.head, _v)); const a = o?.aide || ''; if (a !== this.aideT) { this.aideT = a; $('aide').textContent = a; } }
}
const jeu = new Jeu(); window.__songe = jeu; jeu.lance();
