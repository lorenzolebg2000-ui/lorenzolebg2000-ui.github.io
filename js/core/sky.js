// Ciel dessiné par calcul : dégradé, étoiles, voile de nuages.
import * as THREE from 'three';
import { G, GLSL } from './materials.js';
export function ciel({ haut = 0x141640, milieu = 0x4a4596, bas = 0xd18fc0, etoiles = 1, nuages = 0.5, tn = 0xb9a8e8, brume = 0 } = {}) {
  const C = (h) => ({ value: new THREE.Color(h) }), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: { uTime: G.uTime, uFogA: G.uFogA, uFogB: G.uFogB, uFogD: G.uFogD, uFogMax: G.uFogMax, uGrade: G.uGrade, uPlonge: G.uPlonge, uH: C(haut), uM: C(milieu), uB: C(bas), uTn: C(tn), uEt: { value: etoiles }, uNu: { value: nuages }, uBr: { value: brume } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*viewMatrix*vec4(position*300. + cameraPosition, 1.); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uH, uM, uB, uTn; uniform float uEt, uNu, uBr; ${GLSL.common}
      float fb(vec2 p){ return bruit(p)*.5 + bruit(p*2.1+3.)*.28 + bruit(p*4.3+7.)*.15 + bruit(p*9.1)*.07; }
      void main(){ vec3 d = normalize(vD); float y = d.y; vec3 c = mix(uB, uM, smoothstep(-.06,.28,y)); c = mix(c, uH, smoothstep(.2,.85,y));
        if(uEt > 0. && y > -.05){ vec2 q = vec2(atan(d.x,d.z)*9., asin(clamp(y,-1.,1.))*9.); for(int i=0;i<2;i++){ vec2 g = q*(i==0?2.2:4.6) + float(i)*7.3, f = fract(g)-.5; float h = hash(floor(g)); vec2 o = (vec2(h, fract(h*31.7))-.5)*.7; float r = length((f-o)*vec2(max(.25,cos(asin(clamp(y,-1.,1.)))),1.)); float s = smoothstep(.055,.0,r)*step(.62,h); c += s*(.55+.45*sin(uTime*(1.+h*2.5)+h*60.))*uEt*mix(vec3(1.,.9,.7),vec3(.75,.85,1.),fract(h*9.)); } }
        if(uNu > 0. && y > .01){ vec2 p = d.xz/(y+.22)*1.5 + uTime*.006; float n = smoothstep(.5,.78,fb(p*1.3)); c = mix(c, uTn, n*uNu*smoothstep(.01,.22,y)*(1.-smoothstep(.65,1.,y)*.6)); }
        c = mix(c, uFogA, uBr*(1.-smoothstep(-.02,.22,y)));
        gl_FragColor = linearToOutputTexel(vec4(etalonne(c), 1.)); }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), m); o.frustumCulled = false; o.renderOrder = 10; return o; // dessiné après le décor : on ne calcule que le ciel visible
}
