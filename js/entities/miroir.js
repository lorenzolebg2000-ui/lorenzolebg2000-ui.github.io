// Miroir : la chambre est redessinée à l'envers derrière la glace, avec le reflet des singes.
// Ordre d'affichage : fond, reflets, puis un « bouchon » de profondeur ; le vrai mur passe ensuite derrière.
import * as THREE from 'three';
import { baked, dyn, G, GLSL } from '../core/materials.js';
const _v = new THREE.Vector3(), _d = new THREE.Vector3();
export class Miroir {
  constructor(level, m, portee = 7.5) {
    this.level = level; this.m = m; this.portee = portee; const n = this.n = new THREE.Vector3(0, 0, 1).applyQuaternion(m.q), k = 2 * m.p.dot(n); this.R = new THREE.Matrix4().set(1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.z, k * n.x, -2 * n.x * n.y, 1 - 2 * n.y * n.y, -2 * n.y * n.z, k * n.y, -2 * n.x * n.z, -2 * n.y * n.z, 1 - 2 * n.z * n.z, k * n.z, 0, 0, 0, 1);
    const g = this.g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(this.R); level.root.add(g); const geo = new THREE.PlaneGeometry(m.s.x, m.s.y), pose = (o, r) => { o.position.copy(m.p); o.quaternion.copy(m.q); o.renderOrder = r; o.frustumCulled = true; level.root.add(o); return o; };
    this.fond = pose(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x2b2a5c, depthTest: false, depthWrite: false })), -50); this.bouchon = pose(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthFunc: THREE.AlwaysDepth })), -46);
    this.voile = pose(new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { uTime: G.uTime, uK: { value: 1 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 vU; uniform float uTime, uK; void main(){ float d = vU.x*.7 + vU.y - .35; float s = smoothstep(.0,.02,d)*smoothstep(.16,.14,d) + smoothstep(.2,.21,d)*smoothstep(.25,.24,d); vec3 c = mix(vec3(.17,.17,.42), vec3(.55,.62,.95), vU.y*.7); float a = mix(.10 + .10*s, .96, uK); gl_FragColor = linearToOutputTexel(vec4(mix(c, vec3(.9,.95,1.), s*(1.-uK)*.8 + s*uK*.12), a)); }' })), 5); this.voile.material.toneMapped = false;
    const uM = { uMp: { value: m.p }, uMn: { value: n } }, chunk = { pars: 'uniform vec3 uMp, uMn;', main: 'if(dot(vW - uMp, uMn) > -.004) discard;' };
    level.root.traverse((o) => { if (!o.isMesh || !o.name.startsWith('M_')) return; const s = o.material.uniforms, r = baked({ side: THREE.FrontSide, vertexColors: o.material.vertexColors, chunk, uniforms: uM }); for (const u of ['map', 'lightMap', 'uColor', 'uLm', 'uEmi', 'uRep']) r.uniforms[u] = s[u]; const q = new THREE.Mesh(o.geometry, r); q.matrixAutoUpdate = false; q.matrix.copy(o.matrixWorld); q.renderOrder = -49; this.list ??= []; this.list.push(q); level.jetables.push(r); });
    this.list.forEach((q) => g.add(q)); this.reflets = new Map(); g.visible = false;
  }
  // reflet d'un singe (ses os sont partagés : il bouge tout seul)
  reflete(av) {
    const mat = av.material.clone(); mat.uniforms = { ...av.material.uniforms, uHideHead: { value: 0 } }; const s = new THREE.SkinnedMesh(av.mesh.geometry, mat); s.bindMode = THREE.DetachedBindMode; s.bind(av.skeleton, new THREE.Matrix4()); s.frustumCulled = false; s.matrixAutoUpdate = false; s.renderOrder = -48; this.g.add(s);
    const r = { av, s, mat, anc: {}, sig: '' }; for (const k of ['tete', 'dos']) { const a = r.anc[k] = new THREE.Group(); a.matrixAutoUpdate = false; this.g.add(a); } this.reflets.set(av, r); return r;
  }
  oublie(av) { const r = this.reflets.get(av); if (!r) return; r.s.removeFromParent(); r.mat.dispose(); for (const a of Object.values(r.anc)) a.removeFromParent(); this.reflets.delete(av); }
  update(dt, tete, regard) {
    _v.copy(tete).sub(this.m.p); const devant = _v.dot(this.n), d = _v.length(); _d.set(0, 0, -1).applyQuaternion(regard); const voit = devant > 0.02 && d < this.portee + 0.5 && _d.dot(_v) / Math.max(d, 0.01) < 0.35; this.g.visible = voit;
    this.voile.material.uniforms.uK.value = THREE.MathUtils.smoothstep(d, this.portee - 2, this.portee); if (!voit) return; this.bouchon.visible = true;
    for (const r of this.reflets.values()) { r.s.visible = r.av.root.visible; let sig = ''; for (const k of ['tete', 'visage', 'dos']) sig += (r.av.porte?.[k]?.name || '-') + ','; if (sig !== r.sig) { r.sig = sig; for (const a of Object.values(r.anc)) a.clear(); for (const k of ['tete', 'visage', 'dos']) { const o = r.av.porte?.[k]; if (!o) continue; const c = o.clone(); c.traverse((q) => { q.renderOrder = -48; q.frustumCulled = false; }); r.anc[k === 'dos' ? 'dos' : 'tete'].add(c); } } for (const k of ['tete', 'dos']) { r.anc[k].matrix.copy(r.av.anchor[k].matrix); r.anc[k].matrixWorldNeedsUpdate = true; r.anc[k].visible = r.av.root.visible; } }
  }
  dispose() { for (const av of [...this.reflets.keys()]) this.oublie(av); }
}
