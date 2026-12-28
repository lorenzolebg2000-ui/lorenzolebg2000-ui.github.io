// Sons : bruitages (un seul fichier découpé), sons placés dans l'espace, ambiances et musiques en fondu.
import { json, octets } from './fichiers.js';
import { RECETTES, fabrique } from './bruits.js';
const DIR = 'assets/sons/';
export class Audio {
  constructor(save) { this.save = save; this.ctx = null; this.sons = {}; this.lots = {}; this.cache = {}; this.wet = 0; this.loops = new Map(); this.last = {}; this.music = null; this.amb = null; this.wantMusic = null; this.wantAmb = null; }
  // les navigateurs n'autorisent le son qu'après un clic
  unlock() {
    if (this.ctx) { this.ctx.resume?.().catch(() => {}); return; }
    try { this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch { return; }
    const c = this.ctx; this.master = c.createGain(); this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -10; this.comp.ratio.value = 5; this.comp.attack.value = 0.003;
    this.filter = c.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 20000;
    this.sfx = c.createGain(); this.mus = c.createGain(); this.voice = c.createGain(); this.dry = c.createGain(); this.rev = c.createConvolver(); this.wetG = c.createGain(); this.wetG.gain.value = 0;
    this.sfx.connect(this.dry).connect(this.filter); this.sfx.connect(this.rev).connect(this.wetG).connect(this.filter); this.mus.connect(this.filter); this.voice.connect(this.master); this.filter.connect(this.master); this.master.connect(this.comp).connect(c.destination);
    this.reverb(1.2, 0); this.volumes(); this.load(); if (this.peur) this.horreur();
  }
  volumes() { if (!this.ctx) return; const s = this.save.d; this.sfx.gain.value = s.volSon; this.mus.gain.value = s.volMus; this.voice.gain.value = 1.6 * (s.volVoix ?? 1); }
  // réverbération : salle carrelée, couloir, forêt...
  reverb(dur, wet, damp = 0.5) {
    if (!this.ctx) { this.pendingRev = [dur, wet, damp]; return; }
    const c = this.ctx, n = Math.floor(dur * c.sampleRate), b = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const e = Math.exp(-5.5 * i / n); l += ((Math.random() * 2 - 1) - l) * (1 - damp * (0.35 + 0.6 * i / n)); d[i] = l * e; } }
    this.rev.buffer = b; this.wetG.gain.setTargetAtTime(wet, c.currentTime, 0.3);
  }
  async load() {
    await this.lot('sons', 'bruitages');
    if (this.pendingRev) { this.reverb(...this.pendingRev); this.pendingRev = null; }
    if (this.wantMusic) { const m = this.wantMusic; this.wantMusic = null; this.playMusic(m); } if (this.wantAmb) { const m = this.wantAmb; this.wantAmb = null; this.playAmb(m); }
  }
  // un lot de bruitages : un seul fichier, et la liste des moments
  lot(liste, fichier) {
    return this.lots[liste] ??= (async () => {
      try {
        const [j, a] = await Promise.all([json(DIR + liste + '.json'), octets(DIR + fichier + '.mp3')]), b = await this.ctx.decodeAudioData(a), d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < 0.4) i++;
        const dec = Math.max(-0.1, Math.min(0.3, i / b.sampleRate - j.repere)); for (const [n, L] of Object.entries(j.sons)) this.sons[n] = { L, b, dec };
      } catch (e) { console.warn('sons indisponibles', e); delete this.lots[liste]; }
    })();
  }
  // une explosion, fabriquée par calcul : un claquement, un souffle qui s'étouffe, un coup grave, et des débris qui retombent
  explosion() {
    if (!this.ctx || this.sons.boum) return; const c = this.ctx, R = c.sampleRate, n = R * 2.4 | 0, b = c.createBuffer(1, n, R), d = b.getChannelData(0); let g = 0, r = 0, f = 0, k = 0, m = 0;
    for (let i = 0; i < n; i++) { const t = i / R, w = Math.random() * 2 - 1; g += (w - g) * Math.min(1, (90 + 5200 * Math.exp(-t * 9)) * 6.28 / R); r += (w - r) * 0.011; f += (30 + 95 * Math.exp(-t * 11)) / R; if (t > 0.35 && Math.random() < 22 / R * Math.exp(-(t - 0.35) * 1.6)) k = 0.25 + Math.random() * 0.3; k *= 0.9975; const x = w * Math.exp(-t * 70) * 0.9 + g * 2.6 * Math.exp(-t * 4.2) + Math.sin(6.2832 * f) * 1.15 * Math.exp(-t * 4.6) + r * 5 * Math.exp(-t * 1.9) + w * k * 0.16; d[i] = Math.tanh(x * 1.5) * Math.min(1, (n - i) / (R * 0.4)); m = Math.max(m, Math.abs(d[i])); }
    for (let i = 0; i < n; i++) d[i] *= 0.95 / m; this.sons.boum = { L: [[0, 2.38]], b, dec: 0.001 };
  }
  // les autres bruits fabriqués par calcul (bruits.js) ; on peut les préparer d'avance pour éviter un petit accroc
  calcule(nom) { if (!this.ctx || !RECETTES[nom]) return null; return (this.sons[nom] ??= { L: [[0, RECETTES[nom][0] - 0.03]], b: fabrique(this.ctx, nom), dec: 0.001 }); }
  prepare(...L) { if (this.ctx) for (const n of L) this.calcule(n); }
  // les sons du mode « Be The Monster » ne se chargent que si l'on y joue
  horreur() { this.peur = true; if (!this.ctx) return null; this.clip('mus_traque'); return this.lot('sons2', 'bruitages2'); }
  // un morceau plus long, dans son propre fichier, que l'on joue ensuite comme un bruit (la comptine du manège)
  async morceau(nom) { if (!this.ctx || this.sons[nom]) return; const b = await this.clip(nom); if (b) this.sons[nom] = { L: [[0, b.duration - 0.05]], b, dec: 0.001 }; }
  // pos : THREE.Vector3 (son placé) ou null (dans la tête)
  play(name, { pos = null, vol = 1, rate = 1, vary = 0.06, i = -1, ref = 1.4, max = 60, rolloff = 1.1, delay = 0 } = {}) {
    const son = this.sons[name] || this.calcule(name); if (!son || this.ctx.state !== 'running') return null;
    const { L, b, dec } = son; let k = i >= 0 ? i % L.length : Math.floor(Math.random() * L.length); if (i < 0 && L.length > 1 && k === this.last[name]) k = (k + 1) % L.length; this.last[name] = k;
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), r = rate * (1 + (Math.random() * 2 - 1) * vary); s.buffer = b; s.playbackRate.value = r; g.gain.value = vol; s.connect(g);
    let p = null; if (pos) { p = this.panner(pos, ref, max, rolloff); g.connect(p).connect(this.sfx); } else g.connect(this.sfx);
    const [a, l] = L[k]; s.start(c.currentTime + delay, a + dec - 0.001, l + 0.02); s.onended = () => { g.disconnect(); p?.disconnect(); };
    return { s, g, p };
  }
  // un bruit en boucle (le vent, les rails) : on règle ensuite son volume, sa vitesse et sa place. null tant que le son n'est pas permis
  boucle(nom, { pos = null, ref = 1.4, max = 60, rolloff = 1.1 } = {}) {
    if (this.ctx?.state !== 'running') return null; const son = this.calcule(nom); if (!son) return null; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), p = pos && this.panner(pos, ref, max, rolloff); let v = 0, r = 1; s.buffer = son.b; s.loop = true; g.gain.value = 0; s.connect(g); if (p) g.connect(p).connect(this.sfx); else g.connect(this.sfx); s.start(0, Math.random() * son.b.duration); s.onended = () => { g.disconnect(); p?.disconnect(); };
    return { regle: (vol, rate = 1, ou = null) => { const t = c.currentTime; if (Math.abs(vol - v) > 0.004) g.gain.setTargetAtTime(v = vol, t, 0.09); if (Math.abs(rate - r) > 0.004) s.playbackRate.setTargetAtTime(r = rate, t, 0.09); if (p && ou) place(p, ou); }, stop: () => { const t = c.currentTime; g.gain.setTargetAtTime(0, t, 0.12); s.stop(t + 0.8); } };
  }
  panner(pos, ref = 1.4, max = 60, rolloff = 1.1) { const p = this.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.maxDistance = max; p.rolloffFactor = rolloff; place(p, pos); return p; }
  async clip(name) { return (this.cache[name] ??= octets(DIR + name + '.mp3').then((a) => this.ctx.decodeAudioData(a)).catch((e) => { console.warn('son absent', name); delete this.cache[name]; return null; })); }
  async playMusic(name, fade = 1.6) {
    if (!this.ctx) { this.wantMusic = name; return; } if (this.musicName === name) return; this.musicName = name;
    const c = this.ctx, old = this.music; this.music = null; if (old) { old.g.gain.setTargetAtTime(0, c.currentTime, fade / 3); old.s.stop(c.currentTime + fade * 1.6); }
    if (!name) return; const b = await this.clip('mus_' + name); if (!b || this.musicName !== name) return;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(1, c.currentTime, fade / 3); s.connect(g).connect(this.mus); s.start(); this.music = { s, g };
  }
  async playAmb(name, vol = 1) {
    if (!this.ctx) { this.wantAmb = name; return; } if (this.ambName === name) return; this.ambName = name;
    const c = this.ctx, old = this.amb; this.amb = null; if (old) { old.g.gain.setTargetAtTime(0, c.currentTime, 0.5); old.s.stop(c.currentTime + 2.5); }
    if (!name) return; const b = await this.clip('amb_' + name); if (!b || this.ambName !== name) return;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(vol, c.currentTime, 0.7); s.connect(g).connect(this.sfx); s.start(); this.amb = { s, g };
  }
  under(on) { if (!this.ctx || this.isUnder === on) return; this.isUnder = on; this.filter.frequency.setTargetAtTime(on ? 520 : 20000, this.ctx.currentTime, 0.06); }
  duck(k) { if (this.ctx) this.mus.gain.setTargetAtTime(this.save.d.volMus * k, this.ctx.currentTime, 0.25); }
  listener(m) { // m : matrice monde de la tête
    if (!this.ctx) return; const l = this.ctx.listener, e = m.elements, t = this.ctx.currentTime;
    if (l.positionX) { const q = (p, v) => p.setTargetAtTime(v, t, 0.015); q(l.positionX, e[12]); q(l.positionY, e[13]); q(l.positionZ, e[14]); q(l.forwardX, -e[8]); q(l.forwardY, -e[9]); q(l.forwardZ, -e[10]); q(l.upX, e[4]); q(l.upY, e[5]); q(l.upZ, e[6]); }
    else { l.setPosition(e[12], e[13], e[14]); l.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]); }
  }
  stopAll() { this.playAmb(null); }
}
export function place(p, v) { if (!p) return; if (p.positionX) { p.positionX.value = v.x; p.positionY.value = v.y; p.positionZ.value = v.z; } else p.setPosition(v.x, v.y, v.z); }
