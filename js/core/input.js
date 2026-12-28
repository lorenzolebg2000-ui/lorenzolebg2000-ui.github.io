// Entrées du casque : tête, manettes (ou mains nues), rotation au joystick, vibrations.
import * as THREE from 'three';
const _p = new THREE.Vector3();
// Quand le casque a du mal à suivre, on allège l'image par étapes : fréquence, flou sur les bords, taille de l'image, quantité d'herbe.
const NIVEAUX = [{ hz: 90, flou: 0.5, taille: 1, herbe: 1 }, { hz: 72, flou: 0.7, taille: 1, herbe: 1 }, { hz: 72, flou: 1, taille: 0.88, herbe: 0.8 }, { hz: 72, flou: 1, taille: 0.76, herbe: 0.55 }, { hz: 72, flou: 1, taille: 0.64, herbe: 0.35 }];
export class XRInput {
  constructor(game) { this.game = game; this.sticks = [{ x: 0, y: 0 }, { x: 0, y: 0 }]; this.btn = [{}, {}]; this.src = [null, null]; this.snap = false; this.active = false; this.niv = this.n = this.lents = 0; this.repos = 3; }
  static async dispo() { try { return !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr'); } catch { return false; } }
  async start() {
    const g = this.game, r = g.renderer; r.xr.setReferenceSpaceType('local-floor');
    const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['layers', 'hand-tracking'] });
    this.session = s; s.addEventListener('end', () => { this.active = false; this.herbe(); g.finVR(); }); await r.xr.setSession(s); this.active = true; this.niveau(0); this.repos = 3;
    r.xr.getReferenceSpace()?.addEventListener?.('reset', () => { if (g.siege) g.siege.recentre(); else g.player.reset(); });
  }
  // --- fluidité ---
  niveau(n) {
    this.niv = n; this.repos = 1.5; this.n = this.lents = 0; const N = NIVEAUX[n], s = this.session; this.game.renderer.xr.setFoveation(N.flou); this.herbe();
    try { const w = Math.max(...[...(s.supportedFrameRates || [])].filter((x) => x <= N.hz)); if (w > 0 && w !== s.frameRate) s.updateTargetFrameRate?.(w)?.catch?.(() => {}); } catch { /* fréquence par défaut */ }
  }
  herbe() { const k = this.active ? NIVEAUX[this.niv].herbe : 1; for (const o of this.game.level?.herbes || []) o.geometry.instanceCount = Math.round(o.total * k); }
  nouveauReve() { if (!this.active) return; if (this.niv > 1) this.niveau(this.niv - 1); this.repos = 2.5; this.herbe(); } // un autre rêve est peut-être plus léger
  regle(vues, dt) { // compte les images en retard ; un tiers de retards sur une seconde : on allège
    const N = NIVEAUX[this.niv]; for (const v of vues) v.requestViewportScale?.(N.taille); if (this.game.occupe || (this.repos -= dt) > 0) { this.n = this.lents = 0; return; }
    this.n++; if (dt > 1.4 / (this.session.frameRate || N.hz)) this.lents++; if (this.n < 90) return; if (this.lents > 30 && this.niv < NIVEAUX.length - 1) this.niveau(this.niv + 1); this.n = this.lents = 0;
  }
  update(frame, dt) {
    const g = this.game, P = g.player, ref = g.renderer.xr.getReferenceSpace(), v = frame.getViewerPose(ref); if (!v) return false; this.regle(v.views, dt);
    const t = v.transform; P.headLocal.set(t.position.x, t.position.y, t.position.z); P.headQuat.set(t.orientation.x, t.orientation.y, t.orientation.z, t.orientation.w);
    const seen = [false, false];
    for (const s of this.session.inputSources) {
      const i = s.handedness === 'left' ? 0 : s.handedness === 'right' ? 1 : -1; if (i < 0) continue; const h = P.hands[i]; this.src[i] = s;
      if (s.hand && frame.getJointPose) this.joints(frame, ref, s, h, i, seen);
      else {
        const gp = s.gripSpace && frame.getPose(s.gripSpace, ref), rp = frame.getPose(s.targetRaySpace, ref); if (!gp && !rp) continue; const o = (rp || gp).transform.orientation, q = (gp || rp).transform.position;
        h.localQuat.set(o.x, o.y, o.z, o.w); h.localPos.set(q.x, q.y, q.z).add(_p.set(0, 0, -0.05).applyQuaternion(h.localQuat)); seen[i] = true;
        const b = s.gamepad?.buttons || [], a = s.gamepad?.axes || []; h.trigger = b[0]?.value || 0; h.grip = Math.max(b[1]?.value || 0, h.trigger > 0.6 ? h.trigger : 0); this.sticks[i].x = a[2] ?? a[0] ?? 0; this.sticks[i].y = a[3] ?? a[1] ?? 0;
        const n = { a: !!b[4]?.pressed, b: !!b[5]?.pressed, stick: !!b[3]?.pressed }; for (const k in n) if (n[k] && !this.btn[i][k]) g.bouton(i, k); this.btn[i] = n;
      }
    }
    for (const h of P.hands) { if (h.tracked && !seen[h.i]) { h.tracked = false; } else if (!h.tracked && seen[h.i]) { h.tracked = true; h.last.copy(P.head); h.was = false; } }
    P.manche = this.sticks; this.tourne(dt); return true;
  }
  joints(frame, ref, s, h, i, seen) { // mains nues : la paume pousse, le pincement agrippe
    const J = (n) => { const j = s.hand.get(n); return j && frame.getJointPose(j, ref); }, w = J('wrist'), m = J('middle-finger-metacarpal') || J('middle-finger-phalanx-proximal'), t = J('thumb-tip'), x = J('index-finger-tip'); if (!w || !m) return;
    const o = w.transform.orientation; h.localQuat.set(o.x, o.y, o.z, o.w); h.localPos.set(m.transform.position.x, m.transform.position.y, m.transform.position.z); seen[i] = true;
    if (t && x) { const d = _p.set(t.transform.position.x - x.transform.position.x, t.transform.position.y - x.transform.position.y, t.transform.position.z - x.transform.position.z).length(); h.trigger = h.grip = THREE.MathUtils.clamp((0.045 - d) / 0.025, 0, 1); }
  }
  tourne(dt) {
    const s = this.game.save.d, x = this.sticks[1].x || (s.unJoystick ? this.sticks[0].x : 0), P = this.game.player; if (P.frozen) return;
    if (s.tour === 'doux') { if (Math.abs(x) > 0.2) P.turn(-x * 2.4 * dt); }
    else if (s.tour === 'cran') { if (Math.abs(x) > 0.65 && !this.snap) { this.snap = true; P.turn(-Math.sign(x) * s.angle * Math.PI / 180); this.game.audio.play('tic', { vol: 0.5 }); } else if (Math.abs(x) < 0.35) this.snap = false; }
  }
  vibre(i, force, ms) { try { const g = this.src[i]?.gamepad, a = g?.hapticActuators?.[0] || g?.vibrationActuator; if (a?.pulse) a.pulse(Math.min(1, force), ms); else a?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: force, weakMagnitude: force }); } catch { /* pas de vibration */ } }
}
