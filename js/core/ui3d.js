// Panneaux et boutons en 3D : on appuie dessus avec la main (casque) ou en cliquant (écran).
import * as THREE from 'three';
import { glow, dyn } from './materials.js';
import { LEGER } from './fichiers.js';

export const COUL = { nuit: '#24224d', nuit2: '#37356f', creme: '#fff4dc', or: '#ffc44d', rose: '#ff9fc4', bleu: '#7cc0ff', vert: '#93dd8a', rouge: '#ff7b6b', lavande: '#c3bdf2' };
export const TITRE = '600 %px DynaPuff, "Trebuchet MS", sans-serif', TEXTE = '700 %px Nunito, "Trebuchet MS", sans-serif', FORT = '900 %px Nunito, "Trebuchet MS", sans-serif';
export const police = (f, px) => f.replace('%', px);
export async function polices() { try { await Promise.all(['600 20px DynaPuff', '700 20px Nunito', '900 20px Nunito'].map((f) => document.fonts.load(f, 'Aé'))); } catch { /* police de secours */ } }

export function rond(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
export function lignes(c, t, max) { // coupe un texte en lignes
  const out = []; for (const p of String(t).split('\n')) { let l = ''; for (const m of p.split(' ')) { const e = l ? l + ' ' + m : m; if (c.measureText(e).width > max && l) { out.push(l); l = m; } else l = e; } out.push(l); } return out;
}
// Surface dessinée : draw(ctx, w, h)
export class Dessin extends THREE.Mesh {
  constructor({ w = 1, h = 0.5, px = 512, draw = null, transparent = true, intensity = 1, depthTest = true, fog = true, side = THREE.FrontSide }) {
    const cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round(px * h / w); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LEGER ? 4 : 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
    super(new THREE.PlaneGeometry(w, h), glow({ map: t, transparent, intensity, depthTest, fog, side })); this.cv = cv; this.c = cv.getContext('2d'); this.t = t; this.w = w; this.h = h; this.draw_ = draw; if (draw) this.refait(draw);
  }
  refait(draw = this.draw_) { this.draw_ = draw; const { c, cv } = this; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.textAlign = 'center'; c.textBaseline = 'middle'; draw(c, cv.width, cv.height); this.t.needsUpdate = true; return this; }
  dispose() { this.geometry.dispose(); this.t.dispose(); this.material.dispose(); }
}
// Texte simple sur fond arrondi
export function panneau(txt, { w = 1, h = 0.3, px = 512, bg = COUL.nuit, fg = COUL.creme, font = TITRE, size = 0.42, bord = null, ...o } = {}) {
  const p = new Dessin({ w, h, px, ...o }); p.texte = (t, f = fg, b = bg) => { p.refait((c, W, H) => { if (b) { c.fillStyle = b; rond(c, 3, 3, W - 6, H - 6, Math.min(W, H) * 0.24); c.fill(); if (bord) { c.lineWidth = H * 0.06; c.strokeStyle = bord; c.stroke(); } }
    let s = size * H, L; do { c.font = police(font, s); L = lignes(c, t, W * 0.9); s *= 0.93; } while ((L.length * s * 1.18 > H * 0.92 || L.some((l) => c.measureText(l).width > W * 0.92)) && s > 8); c.fillStyle = f; L.forEach((l, i) => c.fillText(l, W / 2, H / 2 + (i - (L.length - 1) / 2) * s * 1.25 + s * 0.04)); }); return p; };
  return p.texte(txt);
}

const boites = {};
function boite(w, h, d, r) { // pavé aux bords ronds, face avant vers +z
  const k = [w, h, d, r].map((v) => v.toFixed(3)).join(); if (boites[k]) return boites[k];
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const b = Math.min(0.012, d * 0.3), g = new THREE.ExtrudeGeometry(s, { depth: d - b, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.8, bevelOffset: -b * 0.8, bevelSegments: 2, curveSegments: 5 }); g.translate(0, 0, -d); return (boites[k] = g);
}

// Bouton que l'on enfonce. L'objet est orienté : face vers +z.
export class Bouton extends THREE.Group {
  constructor(game, { w = 0.3, h = 0.12, d = 0.05, texte = '', couleur = COUL.or, encre = COUL.nuit, font = FORT, size = 0.52, presse = null, son = 'clic', delai = 0.3, aide = '', portee = 3.2 } = {}) {
    super(); this.game = game; this.w = w; this.h = h; this.d = d; this.presse = presse; this.son = son; this.delai = delai; this.aide = aide; this.portee = portee; this.face = true; this.enfonce = 0; this.actif = true; this.dernier = -9; this.couleur = couleur; this.encre = encre;
    this.mat = dyn({ color: couleur, rim: 0.15 }); this.corps = new THREE.Mesh(boite(w, h, d, Math.min(w, h) * 0.3), this.mat); this.add(this.corps);
    this.etiq = panneau(texte, { w: w * 0.96, h: h * 0.9, px: Math.min(512, Math.round(180 * w / h)), bg: null, fg: encre, font, size }); this.etiq.position.z = 0.003; this.corps.add(this.etiq); this.txt = texte;
    this.demi = new THREE.Vector3(w / 2, h / 2, 0.055); game.interact.add(this);
  }
  texte(t, couleur = null, encre = null) { if (t !== this.txt || encre) { this.txt = t; if (encre) this.encre = encre; this.etiq.texte(t, this.encre); } if (couleur && couleur !== this.couleur) { this.couleur = couleur; this.mat.uniforms.uColor.value.set(couleur); } return this; }
  appuie(main) { const g = this.game, t = g.time; if (!this.actif || !this.visible || t - this.dernier < this.delai) return false; this.dernier = t; this.enfonce = 1; g.audio.play(this.son, { pos: this.getWorldPosition(_w), vol: 0.9 }); g.haptique(main, 0.5, 30); this.presse?.(main); return true; }
  update(dt) { this.enfonce = Math.max(0, this.enfonce - dt * 5); this.corps.position.z = -this.enfonce * this.d * 0.55; const s = this.survol ? 1.06 : 1; this.corps.scale.x += (s - this.corps.scale.x) * 0.3; this.corps.scale.y = this.corps.scale.x; this.mat.uniforms.uEmi.value.setScalar(this.survol ? 0.12 : 0); }
}
const _w = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3(), _m = new THREE.Matrix4(), _r = new THREE.Ray(), _b = new THREE.Box3(), _v = new THREE.Vector3();

// Tout ce qui réagit à la main. Un élément : Object3D avec demi (demi-tailles), appuie(main), portee, aide.
export class Interact {
  constructor(game) { this.game = game; this.items = []; this.choix = [null, null]; this.ecart = [0, 0]; this.quand = [-9, -9]; }
  add(o) { this.items.push(o); return o; }
  // zone invisible autour d'un objet
  zone(object, demi, appuie, { aide = '', portee = 3.2, tenir = null, delai = 0.35 } = {}) { const g = this.game; let dernier = -9; const o = object; o.demi = demi; o.aide = aide; o.portee = portee; o.actif = true; o.tenir = tenir; o.appuie = (m) => { if (!o.actif || g.time - dernier < delai) return false; dernier = g.time; return appuie(m) !== false; }; return this.add(o); }
  remove(o) { const i = this.items.indexOf(o); if (i >= 0) this.items.splice(i, 1); }
  clear() { this.items.length = 0; this.vise = null; }
  vivant(o) { if (o.actif === false) return false; for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; }
  update(dt) {
    const P = this.game.player, t = this.game.time, C = this.choix; C[0] = C[1] = null;
    for (const o of this.items) {
      o.update?.(dt); o.dans ??= [false, false]; if (P.flat) continue; if (!this.vivant(o)) { o.dans[0] = o.dans[1] = false; o.avant = null; continue; }
      o.getWorldPosition(_w);
      for (const h of P.hands) { let in_ = false, z = 9; if (h.tracked && _w.distanceToSquared(h.last) < 9) { _p.copy(h.last).applyMatrix4(_m.copy(o.matrixWorld).invert()); const s = o.demi, r = o.marge ?? 0.05; z = _p.z; in_ = Math.abs(_p.x) < s.x + r && Math.abs(_p.y) < s.y + r && Math.abs(_p.z) < s.z + 0.05; if (in_ && !o.dans[h.i]) { if (!o.face) o.appuie(h.i); else if ((o.avant?.[h.i] ?? 9) > s.z * 0.6 && t - this.quand[h.i] > 0.35) { const e = Math.max(Math.abs(_p.x) - s.x, Math.abs(_p.y) - s.y); if (!C[h.i] || e < this.ecart[h.i]) { C[h.i] = o; this.ecart[h.i] = e; } } } if (in_ && o.tenir && h.grip > 0.5) o.tenir(h, dt); } o.dans[h.i] = in_; if (o.face) (o.avant ??= [9, 9])[h.i] = z; }
    }
    // un vrai bouton s'enfonce par devant, un seul à la fois : la main qui glisse sur le panneau n'appuie pas sur le voisin
    for (let i = 0; i < 2; i++) if (C[i]) { this.quand[i] = t; C[i].appuie(i); }
  }
  // mode écran : élément visé par le regard
  pick(orig, dir) {
    let best = null, bd = Infinity; const L = (this.la ??= []); L.length = 0; for (const o of this.items) { if (!this.vivant(o)) continue; o.getWorldPosition(_w); if (_w.distanceTo(orig) <= o.portee + 1.5) L.push(o); }
    // d'abord les boutons tels qu'on les voit ; si on n'en vise aucun, avec un peu de marge autour
    for (let tour = 0; tour < 2 && !best; tour++) for (const o of L) { if (o.mur) continue; _m.copy(o.matrixWorld).invert(); _r.origin.copy(orig).applyMatrix4(_m); _d.copy(orig).add(dir).applyMatrix4(_m); _r.direction.copy(_d.sub(_r.origin)); const l = _r.direction.length(); _r.direction.divideScalar(l); if (o.touche) { _b.max.set(o.demi.x, 0.008, o.demi.z); _b.min.set(-o.demi.x, -0.045, -o.demi.z); } else if (o.face && !tour) { _b.min.set(-o.demi.x, -o.demi.y, -o.d); _b.max.set(o.demi.x, o.demi.y, 0.012); } else { _b.min.copy(o.demi).multiplyScalar(-1.12); _b.max.copy(o.demi).multiplyScalar(1.12); _b.min.z -= 0.03; _b.max.z += 0.05; }
      const h = _r.intersectBox(_b, _v); if (!h) continue; const d = h.distanceTo(_r.origin) / l; if (d < o.portee && d < bd) { bd = d; best = o; } }
    // un panneau tenu devant soi cache ce qui est derrière : on ne clique pas au travers
    if (best) for (const o of L) if (o.mur) { _m.copy(o.matrixWorld).invert(); _r.origin.copy(orig).applyMatrix4(_m); _d.copy(orig).add(dir).applyMatrix4(_m); _r.direction.copy(_d.sub(_r.origin)); const l = _r.direction.length(); _r.direction.divideScalar(l); _b.max.copy(o.demi); _b.min.copy(o.demi).negate(); const h = _r.intersectBox(_b, _v); if (h && h.distanceTo(_r.origin) / l < bd) { best = null; break; } }
    if (best && !best.sansMur) { const w = this.game.world; if (w.ray(orig, dir, Math.max(0.01, bd - 0.12), this._h ??= { point: new THREE.Vector3(), normal: new THREE.Vector3() }) !== Infinity) best = null; }
    if (this.vise !== best) { if (this.vise) this.vise.survol = false; if (best) best.survol = true; this.vise = best; } this.dist = bd; return best;
  }
}
