// Personnages animés (marchand, moutons, Veilleur) : un même modèle peut servir plusieurs fois.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { glb } from '../core/level.js';
import { dyn } from '../core/materials.js';
const _v = new THREE.Vector3();
export class Perso extends THREE.Group {
  static async cree(nom, opt) { return new Perso(await glb(`modeles/${nom}.glb`), opt); }
  constructor(g, { ech = 1, teinte = 0xffffff, rim = 0.22, gloss = 0, rayon = 4, chunk = '', uniforms = {} } = {}) {
    super(); this.modele = clone(g.scene); this.add(this.modele); this.modele.scale.setScalar(ech); this.mat = dyn({ vertexColors: true, color: teinte, rim, gloss, chunk, uniforms }); this.clips = {}; this.os = {};
    this.modele.traverse((o) => { if (o.isBone) this.os[o.name] = o; if (o.isMesh) { o.geometry.garde = true; o.material = this.mat; this.peau = o; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, rayon * 0.5, 0), rayon * 1.6); } });
    this.mixer = new THREE.AnimationMixer(this.modele); for (const a of g.animations) this.clips[a.name] = this.mixer.clipAction(a); this.mixer.addEventListener('finished', () => { const f = this.apres; this.apres = null; f?.(); });
  }
  joue(nom, { fondu = 0.25, vit = 1, boucle = true, apres = null, depuis = 0 } = {}) {
    const a = this.clips[nom]; if (!a) return console.warn('animation absente', nom); a.timeScale = vit; if (this.act === a && boucle) return a; this.apres = apres; a.reset(); a.time = depuis; a.enabled = true; a.setLoop(boucle ? THREE.LoopRepeat : THREE.LoopOnce); a.clampWhenFinished = true; if (this.act && this.act !== a) { a.crossFadeFrom(this.act, fondu, false); } a.play(); this.act = a; this.nom = nom; return a;
  }
  // accroche un objet à un os ; m : place de l'objet dans le repère du modèle au repos (à faire avant la première animation)
  accroche(os, o, m) { this.updateMatrixWorld(true); const b = this.os[os]; o.matrixAutoUpdate = false; o.matrix.copy(b.matrixWorld).invert().multiply(this.modele.matrixWorld).multiply(m); b.add(o); return o; }
  vitesse(v) { if (this.act) this.act.timeScale = v; }
  update(dt) { this.mixer.update(dt); }
  probe(c) { this.mat.uniforms.uProbe.value.set(c.r, c.g, c.b); }
  regarde(p, k = 1) { _v.copy(p).sub(this.position); const y = Math.atan2(_v.x, _v.z); let d = y - this.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.rotation.y += d * Math.min(1, k); return Math.abs(d); }
  dispose() { this.mixer.stopAllAction(); this.mat.dispose(); this.peau?.skeleton?.dispose(); }
}
