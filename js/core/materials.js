// Matériaux du jeu. Tout est éclairé d'avance (lightmaps cuites dans Blender) ou très simplement,
// pour rester fluide dans le casque.
import * as THREE from 'three';

const C = (h) => new THREE.Color(h);
// Uniformes communs à toute la scène (un seul objet partagé : on change l'ambiance d'un coup)
export const G = {
  uTime: { value: 0 },
  uSky: { value: C(0xbfd8ff) }, uGround: { value: C(0x8a7f70) }, uSun: { value: C(0xfff0d0) }, uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() },
  uFogA: { value: C(0xcfe6ff) }, uFogB: { value: C(0x6fb4ff) }, uFogD: { value: 0.006 }, uFogMax: { value: 0.96 },
  uL0: { value: new THREE.Vector3(1, 0, 0) }, uL1: { value: new THREE.Vector3(0, 1, 0) }, uL2: { value: new THREE.Vector3(0, 0, 1) },
  uGrade: { value: new THREE.Vector3(1, 1, 0) }, // exposition, saturation, douceur des lumières très fortes
  uPlonge: { value: new THREE.Vector4(0.05, 0.42, 0.5, 0) },
};

export const GLSL = {
  common: /* glsl */`
    uniform float uTime; uniform vec3 uFogA, uFogB; uniform float uFogD, uFogMax; uniform vec3 uGrade; uniform vec4 uPlonge; // uPlonge : couleur et densité quand on a la tête sous l'eau
    vec3 brume(vec3 c, vec3 w){ vec3 v = w - cameraPosition; float d = length(v); float f = (1. - exp(-d*uFogD)); f = min(f*f*(3.-2.*f), uFogMax);
      c = mix(c, mix(uFogA, uFogB, smoothstep(-.05,.45,v.y/max(d,.001))), f); return uPlonge.w > 0. ? mix(c*mix(vec3(1.), uPlonge.rgb*2.2, .45), uPlonge.rgb, 1. - exp(-d*uPlonge.w)) : c; }
    vec3 etalonne(vec3 c){ c *= uGrade.x; float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, uGrade.y);
      c = max(c, 0.); vec3 k = max(c - .72, 0.); return min(c, .72) + .28*(1. - exp(-k/.28)); }
    float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
    float bruit(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }`,
  light: /* glsl */`
    uniform vec3 uSky, uGround, uSun, uSunDir; uniform vec3 uProbe;
    vec3 lumiere(vec3 n){ return uProbe * (mix(uGround, uSky, n.y*.5+.5) + uSun * max(dot(n,uSunDir)*.75+.25, 0.)); }`,
  end: /* glsl */`gl_FragColor = vec4(etalonne(brume(col, vW)), alpha); gl_FragColor = linearToOutputTexel(gl_FragColor);`,
};
const fogU = () => ({ uTime: G.uTime, uFogA: G.uFogA, uFogB: G.uFogB, uFogD: G.uFogD, uFogMax: G.uFogMax, uGrade: G.uGrade, uPlonge: G.uPlonge });
const lightU = () => ({ uSky: G.uSky, uGround: G.uGround, uSun: G.uSun, uSunDir: G.uSunDir, uProbe: { value: new THREE.Vector3(1, 1, 1) } });

const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.colorSpace = THREE.SRGBColorSpace; white.needsUpdate = true;
export const whiteTexture = white;

// Décor fixe : couleur × lightmap (3 groupes de lumière mélangés : on peut faire tomber la nuit ou clignoter les lampes)
export function baked({ map = null, lightMap, color = 0xffffff, scale = 1, emissive = 0x000000, emissiveMap = null, side = THREE.FrontSide, transparent = false, alphaTest = 0, vertexColors = false, chunk = '', uniforms = {}, repeat = null }) {
  const m = new THREE.ShaderMaterial({
    side, transparent, vertexColors,
    uniforms: { ...fogU(), uL0: G.uL0, uL1: G.uL1, uL2: G.uL2, map: { value: map || white }, lightMap: { value: lightMap || white }, uColor: { value: C(color) }, uLm: { value: scale }, uEmi: { value: C(emissive) }, uRep: { value: repeat || new THREE.Vector2(1, 1) }, uAt: { value: alphaTest }, ...uniforms },
    vertexShader: /* glsl */`
      attribute vec2 uv1; varying vec2 vUv, vLm; varying vec3 vW, vN; uniform vec2 uRep;
      ${vertexColors ? 'varying vec3 vCol;' : ''}
      void main(){ vUv = uv*uRep; vLm = uv1; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; ${vertexColors ? 'vCol = color.rgb;' : ''} gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D map, lightMap; uniform vec3 uColor, uEmi, uL0, uL1, uL2; uniform float uLm, uAt; varying vec2 vUv, vLm; varying vec3 vW, vN;
      ${vertexColors ? 'varying vec3 vCol;' : ''} ${GLSL.common}
      ${chunk && chunk.pars || ''}
      void main(){
        vec4 t = texture2D(map, vUv); ${alphaTest ? 'if(t.a < uAt) discard;' : ''}
        vec3 alb = t.rgb*uColor ${vertexColors ? '*vCol' : ''}; float alpha = ${transparent ? 't.a' : '1.'};
        vec3 lm = texture2D(lightMap, vLm).rgb*uLm; vec3 li = uL0*lm.r + uL1*lm.g + uL2*lm.b;
        float fort = max(max(li.r, li.g), li.b); if (fort > 1.) li *= (1. + (fort-1.)/(1. + uGrade.z*(fort-1.)))/fort; // sous une verrière, on voit encore le carrelage
        vec3 emi = uEmi;
        ${chunk && chunk.main || ''}
        vec3 col = alb*li + emi;
        ${GLSL.end} }`,
  });
  return m;
}

// Objets mobiles : lumière du ciel + soleil + reflet doux sur les bords
export function dyn({ map = null, color = 0xffffff, emissive = 0x000000, emissiveMap = null, rim = 0.25, vertexColors = false, side = THREE.FrontSide, transparent = false, opacity = 1, gloss = 0, chunk = '', uniforms = {} } = {}) {
  return new THREE.ShaderMaterial({
    side, transparent, vertexColors, depthWrite: !transparent,
    uniforms: { ...fogU(), ...lightU(), map: { value: map || white }, uColor: { value: C(color) }, uEmi: { value: C(emissive) }, emiMap: { value: emissiveMap || white }, uRim: { value: rim }, uOp: { value: opacity }, uGloss: { value: gloss }, ...uniforms },
    vertexShader: /* glsl */`
      varying vec2 vUv; varying vec3 vW, vN; ${vertexColors ? 'varying vec3 vCol;' : ''}
      #include <common>
      #include <skinning_pars_vertex>
      ${chunk && chunk.vpars || ''}
      void main(){ vUv = uv; ${vertexColors ? 'vCol = color.rgb;' : ''}
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        ${chunk && chunk.vert || ''}
        mat4 mm = modelMatrix;
        #ifdef USE_INSTANCING
          mm = modelMatrix*instanceMatrix;
        #endif
        vN = normalize(mat3(mm)*objectNormal); vec4 w = mm*vec4(transformed,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D map, emiMap; uniform vec3 uColor, uEmi; uniform float uRim, uOp, uGloss; varying vec2 vUv; varying vec3 vW, vN; ${vertexColors ? 'varying vec3 vCol;' : ''}
      ${GLSL.common} ${GLSL.light}
      ${chunk && chunk.pars || ''}
      void main(){
        vec4 t = texture2D(map, vUv); vec3 alb = t.rgb*uColor ${vertexColors ? '*vCol' : ''}; float alpha = ${transparent ? 't.a*uOp' : '1.'};
        vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n; vec3 v = normalize(cameraPosition - vW); vec3 emi = uEmi*texture2D(emiMap, vUv).rgb;
        ${chunk && chunk.main || ''}
        float f = pow(1. - max(dot(n,v),0.), 3.); vec3 li = lumiere(n);
        vec3 col = alb*li + uRim*f*uSky*uProbe + emi;
        if(uGloss > 0.){ vec3 h = normalize(v + uSunDir); col += uGloss*pow(max(dot(n,h),0.), 60.)*uSun*uProbe; }
        ${GLSL.end} }`,
  });
}

// Lumineux, sans éclairage (écrans, panneaux, halos)
export function glow({ map = null, color = 0xffffff, transparent = true, opacity = 1, additive = false, side = THREE.FrontSide, fog = true, depthTest = true, intensity = 1 } = {}) {
  return new THREE.ShaderMaterial({
    side, transparent, depthWrite: !transparent, depthTest, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { ...fogU(), map: { value: map || white }, uColor: { value: C(color) }, uOp: { value: opacity }, uI: { value: intensity } },
    vertexShader: /* glsl */`varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; mat4 mm = modelMatrix;
      #ifdef USE_INSTANCING
        mm = modelMatrix*instanceMatrix;
      #endif
      vec4 w = mm*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`uniform sampler2D map; uniform vec3 uColor; uniform float uOp, uI; varying vec2 vUv; varying vec3 vW; ${GLSL.common}
      void main(){ vec4 t = texture2D(map, vUv); vec3 col = t.rgb*uColor*uI; float alpha = t.a*uOp;
      ${additive ? 'float d = length(vW - cameraPosition); alpha *= exp(-d*uFogD);' : fog ? 'col = brume(col, vW);' : ''}
      gl_FragColor = linearToOutputTexel(vec4(col, alpha)); }`,
  });
}

// Le doudou-singe : pelage teinté, visage brodé, motifs achetables
export const MOTIFS = ['uni', 'zebre', 'etoiles', 'arcenciel', 'galaxie', 'patchwork', 'leopard', 'nuages', 'cauchemar', 'or', 'royal', 'sweat', 'vache', 'tigre', 'camouflage', 'melon', 'squelette', 'lave', 'neon', 'vip', 'flari', 'scp'];
// greffe : morceaux de shader en plus (utilisé par le mode « Be The Monster »)
export function peluche({ fur = 0x9a6a45, fur2 = 0xf3dcc0, motif = 0, greffe = null } = {}) {
  const X = greffe || {};
  return new THREE.ShaderMaterial({ side: X.side ?? THREE.FrontSide,
    uniforms: { ...fogU(), ...lightU(), uFur: { value: C(fur) }, uSkin: { value: C(fur2) }, uMotif: { value: motif }, uLid: { value: 0.3 }, uMouth: { value: 0 }, uCri: { value: 0 }, uFlash: { value: 0 }, uChapeau: { value: 0 }, uHideHead: { value: 0 }, uSang: { value: 0 }, ...X.uniforms },
    vertexShader: X.vertex || /* glsl */`
      attribute float _part, _ao; varying vec3 vW, vN, vR; varying float vPart, vAo; uniform float uMouth, uHideHead, uChapeau;
      #include <common>
      #include <skinning_pars_vertex>
      void main(){ vPart = _part; vAo = _ao; vR = position;
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        vec3 transformed = position; if(uChapeau > .5 && _part < .5 && position.y > .176) transformed = mix(vec3(0.,.176,.05), vec3(position.x,.176,position.z), .8); // la mèche rentre sous le chapeau
        if(_part < .5){ float m = smoothstep(-.085,-.105,position.y)*smoothstep(.0,-.05,position.z); transformed.y -= m*uMouth*.035; } // la mâchoire
        #include <skinning_vertex>
        vN = normalize(mat3(modelMatrix)*objectNormal); vec4 w = modelMatrix*vec4(transformed,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w;
        if(uHideHead > .5 && (_part < .5 || _part > 3.5)) gl_Position = vec4(2.,2.,2.,1.); }`,
    fragmentShader: /* glsl */`
      ${X.pars || 'uniform vec3 uFur, uSkin; uniform float uMotif;'} uniform float uLid, uFlash, uMouth, uSang, uCri; varying vec3 vW, vN, vR; varying float vPart, vAo;
      ${GLSL.common} ${GLSL.light} ${X.fonctions || ''}
      vec3 hue(float h){ return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); }
      float elli(vec2 p, vec2 r){ float k = length(p/r); return k < .001 ? -r.x : k*(k-1.)/length(p/(r*r)); }
      float smn(float a, float b, float k){ float h = clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
      vec3 teinteNeon(vec3 c){ float a = max(c.r,max(c.g,c.b)), b = min(c.r,min(c.g,c.b)); c = (c - b*.8)/max(a - b*.8, .02); return c*c*1.15 + .03; }
      float trait(float d, float e){ return smoothstep(.0014,-.0014, d - e); }
      float os(vec3 p, out vec3 emi){ int q = int(vPart+.5); float x = abs(p.x), k = 0.; /* les os : colonne, côtes, bassin, bras, doigts */
        if(q==1){ vec3 D = vec3(.72,-.62,-.31), a = vec3(x,p.yz) - vec3(.158,-.205,.06); float t = dot(a,D), s = dot(a, vec3(.653,.758,0.));
          if(x > .19){ float r = min(abs(t-.045), abs(t-.212)); k = max(trait(abs(s), .0085 + .0075*smoothstep(.03,.0,r))*step(.03,t)*step(t,.226), trait(abs(abs(s)-.0115), .0048 + .003*smoothstep(.026,.0,min(abs(t-.244),abs(t-.44))))*step(.236,t)*step(t,.452)); }
          else { float v = p.y + 2.3*x*x, c = fract((v+.2)*24.); k = trait(abs(c-.5)*.0417, .0088)*step(-.408,v)*step(v,-.2)*step(x,.142); k = max(k, trait(x, .0115 + .0042*cos(p.y*150.))*step(p.y,-.195)*step(-.47,p.y)); k = max(k, trait(abs(dot(vec2(x-.075,p.y+.196), vec2(.25,.97))), .0078)*step(x,.15)*step(.012,x));
            float b = max(elli(vec2(x-.036,p.y+.462), vec2(.056,.035)), -elli(vec2(x-.036,p.y+.472), vec2(.017,.014))); k = max(k, trait(b, 0.)); k = max(k, trait(abs(x-.082-(p.y+.5)*.1), .011)*step(p.y,-.492)); } }
        else if(q==2 || q==3){ float f = abs(fract(p.y*38.+.5)-.5)/38.; k = trait(f, .0052)*(1. - trait(abs(abs(p.z+.055)-.028), .0035))*step(-.13,p.z)*step(p.z,.035); }
        emi = vec3(.5,.62,.75)*k*.16; return k; }
      // la couleur du visage, du ventre et des paumes (d : distance au bord de la zone, négative dedans)
      vec3 peau(vec3 p, float d, int part, out vec3 emi){ emi = vec3(0.); if(uMotif < 11.5) return uSkin; int m = int(uMotif+.5);
        if(m==12) return vec3(.93,.6,.56); if(m==13) return vec3(.97,.89,.76); if(m==14) return vec3(.55,.5,.31);
        if(m==15){ vec2 g = p.xy*31.; if(part > 1) g = p.zy*31.; g.x += mod(floor(g.y),2.)*.5; vec2 f = fract(g)-.5; float s = step(.42,hash(floor(g)+2.))*smoothstep(.02,-.02,elli(f + vec2(0.,.1*f.y), vec2(.1,.19))); return mix(mix(vec3(.75,.9,.55), vec3(.94,.13,.17), smoothstep(-.001,-.011,d)), vec3(.03,.014,.012), s*step(d,-.014)); }
        if(m==16){ vec3 b = vec3(.88,.85,.74); emi = vec3(.5,.62,.75)*.12; if(part==0){ float ax = abs(p.x), y = p.y - (-.092 + 7.5*p.x*p.x), o = elli(vec2(ax-.057,p.y-.012), vec2(.042,.044)); o = smn(o, elli(vec2(ax-.009,p.y+.034), vec2(.012,.018)), .004); float n = smoothstep(.0012,-.002,o); n = max(n, smoothstep(.0021,.0011,abs(mod(p.x+.0075,.015)-.0075))*step(abs(y),.0165)*step(ax,.066)*step(p.z,-.06)*(1.-uCri)); b = mix(b, vec3(.02,.018,.026), n); emi *= 1.-n; } return b; }
        if(m==17){ float n = bruit(p.xy*36.+vec2(0.,-uTime*.35))*.6 + bruit(p.xy*77.-uTime*.2)*.4; emi = mix(vec3(.55,.05,.008), vec3(1.25,.42,.05), smoothstep(.35,.75,n))*(.62+.12*sin(uTime*1.7)); return vec3(.25,.05,.02); }
        if(m==19) return vec3(.99,.8,.5); if(m==20) return vec3(.46,.385,.31); if(m==21) return uSkin;
        vec3 k = teinteNeon(uFur); emi = k*(.05 + .05*step(.5,fract(p.y*90. - uTime*1.5)) + 1.1*smoothstep(.0035,.0015,abs(d+.004))); return vec3(.022,.026,.04); }
      vec3 motif(vec3 p, vec3 base, out vec3 emi){ emi = vec3(0.); int m = int(uMotif+.5); vec3 q = p*1.;
        if(m==1){ float s = sin(p.y*62. + sin(p.x*17.)*1.6 + sin(p.z*21.)*1.4); return mix(base, vec3(.03), smoothstep(.15,.3,s)); }
        if(m==2){ vec2 g = vec2(atan(p.x,p.z)*3.2, p.y*17.); vec2 c = fract(g)-.5; float h = hash(floor(g)); c -= (vec2(h, fract(h*7.))-.5)*.4; float a = atan(c.y,c.x), r = length(c); float st = step(r, .2+.09*cos(a*5.+h*6.)); return mix(base, vec3(1.,.86,.35), st*step(.35,h)); }
        if(m==3){ return pow(hue(p.y*1.7+p.x*.35+.1), vec3(1.4))*.9+.06; }
        if(m==4){ float n = bruit(p.xy*13.+p.z*9.)*.6 + bruit(p.yz*27.)*.4; vec3 c = mix(vec3(.02,.015,.07), vec3(.32,.05,.42), smoothstep(.35,.75,n)); c = mix(c, vec3(.05,.25,.5), smoothstep(.55,.9,bruit(p.zx*11.+3.)));
          vec2 g = vec2(p.x+p.z*.7,p.y+p.z*.3)*95.; float h = hash(floor(g)); float s = step(.955,h)*smoothstep(.45,.1,length(fract(g)-.5)); emi = c*.55 + s*(.6+.4*sin(uTime*3.+h*90.)); return c; }
        if(m==5){ vec2 g = vec2(p.x+p.z, p.y)*9.; float h = hash(floor(g)+7.); vec2 f = abs(fract(g)-.5); vec3 c = mix(base, hue(h)*.55+.35, .75); float e = max(f.x,f.y); return mix(c, vec3(.95,.9,.8), smoothstep(.45,.47,e)*step(.5, fract((f.x>f.y?g.y:g.x)*5.))); }
        if(m==6){ vec2 g = vec2(p.x*1.1+p.z*.8, p.y)*24.; float md = 9.; for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){ vec2 o = vec2(i,j), b = floor(g)+o; vec2 r = o + vec2(hash(b),hash(b+9.)) - fract(g); md = min(md, dot(r,r)); } float d = sqrt(md); return mix(base, vec3(.07,.035,.02), smoothstep(.46,.4,d)*smoothstep(.16,.24,d)); }
        if(m==7){ float n = bruit(p.xy*15.+p.z*11.)*.65+bruit(p.zy*31.)*.35; return mix(vec3(.28,.6,.95), vec3(1.), smoothstep(.45,.58,n)); }
        if(m==8){ float n = bruit(p.xy*19.+p.z*13.+uTime*.12), r = bruit(p.yz*27.-uTime*.2); float c = smoothstep(.09,.0,abs(n-.5)*r*1.6); emi = c*mix(vec3(.55,.05,1.),vec3(1.,.1,.35),r)*1.5; return vec3(.018,.01,.03); }
        if(m==9){ return vec3(1.,.68,.18); }
        if(m==10){ vec2 g = vec2(p.x + p.z*.8, p.y)*vec2(10.5, 8.); vec2 f = fract(vec2(g.x + g.y, g.x - g.y)) - .5; float l = .5 - max(abs(f.x), abs(f.y)), k = max(smoothstep(.05, .025, l), smoothstep(.15, .11, abs(f.x) + abs(f.y))); return mix(vec3(.018,.015,.024), vec3(1.,.58,.1), k); }
        if(m==11){ if(vPart < .5 || vPart > 1.5 || p.z > .215) return base; float x = abs(p.x); vec3 D = vec3(.72,-.62,-.31), r = vec3(.7,.016,.026), w = vec3(.92,.88,.85), c = r; float t = dot(vec3(x, p.yz) - vec3(.158,-.205,.06), D), bras = step(.2, x); // un sweat à capuche rouge, et un pantalon noir
          if(bras > .5){ c = mix(c, w, smoothstep(.452,.456,t)); c = mix(c, w, smoothstep(.0035,.0015,abs(abs(dot(vec3(x, p.yz) - vec3(.158,-.205,.06), normalize(vec3(.62,.72,0.)))) - .012))*step(t,.45)*step(0., p.y + .205 + .86*(x - .158))); }
          else { float y = p.y; c = mix(c, r*.5, smoothstep(-.178,-.172,y)); if(y < -.488) c = y > -.516 ? w : vec3(.028,.027,.036); if(p.z < .03 && y > -.488){ float l = min(abs(x - .026), 1.)*1.; c = mix(c, w, smoothstep(.0052,.0036,l)*step(y,-.172)*step(-.262,y)); c = mix(c, w, smoothstep(.0085,.007,length(vec2(x-.026,y+.268)))); float q = elli(vec2(p.x,y+.34), vec2(.052)); c = mix(c, w, smoothstep(.0015,-.0015,q)); vec2 k = vec2(-p.x, y+.34); float tr = max(-k.x - .017, abs(k.y)*.866 + k.x*.5 - .0165); c = mix(c, r, smoothstep(.0012,-.0012,tr)); float po = abs(max(abs(y+.45) - .034, x - .098 + max(0., y+.45)*.9)); c = mix(c, r*.42, smoothstep(.0032,.0018,po)); } }
          return c; }
        if(m==12){ float n = bruit(p.xy*12.+p.z*8.+4.)*.72 + bruit(p.zy*23.-p.x*7.)*.28; return mix(vec3(.94,.92,.88), vec3(.03,.026,.032), smoothstep(.53,.55,n)); }
        if(m==13){ float x = abs(p.x), w = bruit(p.xz*21.+3.), s = sin(p.y*66. + x*21. + bruit(vec2(p.x*19., p.y*8.+p.z*9.))*4.2); return mix(vec3(.96,.4,.055)*(.86+.24*w), vec3(.028,.018,.016), smoothstep(.12+.6*w, .24+.6*w, s)); }
        if(m==14){ float a = bruit(p.xy*14.+p.z*11.), b = bruit(p.yx*17.-p.z*13.+9.), k = bruit(p.xy*21.+p.zx*9.+21.); vec3 c = vec3(.36,.37,.17); c = mix(c, vec3(.13,.22,.075), smoothstep(.5,.53,a)); c = mix(c, vec3(.25,.145,.07), smoothstep(.58,.61,b)); return mix(c, vec3(.03,.034,.028), smoothstep(.69,.72,k)); }
        if(m==15){ float a = atan(p.x, .055-p.z), s = sin(a*9. + (bruit(vec2(p.y*34., a*3.))-.5)*4.4); return mix(vec3(.028,.17,.05), vec3(.3,.62,.16), smoothstep(.05,.5,s)*(.75+.25*bruit(p.xy*90.))); }
        if(m==16){ return mix(vec3(.02,.019,.03), vec3(.86,.83,.72), os(p, emi)); }
        if(m==17){ vec2 g = vec2(p.x*1.05+p.z*.85, p.y-p.z*.25)*19.; g += bruit(g*.9)*.9; float a = 9., b = 9., k = 0.; for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){ vec2 o = vec2(i,j), c = floor(g)+o, r = o + vec2(hash(c),hash(c+9.)) - fract(g); float l = dot(r,r); if(l < a){ b = a; a = l; k = hash(c+3.); } else b = min(b,l); }
          float e = sqrt(b)-sqrt(a), w = .75+.25*sin(uTime*1.4 + k*6.3 + p.y*9.), h = smoothstep(.3,.02,e)*w; emi = vec3(2.1,.36,.03)*h*h + vec3(1.2,1.,.35)*smoothstep(.075,.0,e)*w; return mix(vec3(.075,.05,.05), vec3(.028,.02,.024), k); }
        if(m==18){ vec2 g = vec2(p.x+p.z*.75, p.y+p.z*.15)*17., f = fract(g)-.5; float h = hash(floor(g)); if(h > .5) f.x = -f.x; float l = min(abs(abs(f.x-.5)+abs(f.y-.5)-.5), abs(abs(f.x+.5)+abs(f.y+.5)-.5))*.707, n = min(length(vec2(abs(f.x)-.5,f.y)), length(vec2(f.x,abs(f.y)-.5))), o = step(.62,fract(h*7.))*(smoothstep(.15,.12,n) - smoothstep(.09,.06,n)*.75), k = max(smoothstep(.055,.025,l)*step(.09,n + step(.38,1.-fract(h*7.))), o);
          float pulse = .5+.5*sin(uTime*3.2 - p.y*26. + h*2.); emi = teinteNeon(base)*(k*(.55+.85*pulse) + smoothstep(.26,.0,l)*.09); return mix(vec3(.02,.024,.036), vec3(.045,.052,.075), step(.5,h)); }
        if(m==19){ vec2 g = vec2(p.x + p.z*.8, p.y)*vec2(13.5,11.5); g.x += mod(floor(g.y),2.)*.5; vec2 f = fract(g) - .5; float x = abs(f.x), t = abs(x-.15)/.15, k = smoothstep(.31,.28,x)*smoothstep(-.3,-.26,f.y)*smoothstep(.03,-.03,f.y + .03 - .27*t)*smoothstep(.012,.03,abs(f.y+.15)); /* velours violet et petites couronnes d'or */
          vec3 c = mix(vec3(.13,.02,.32), vec3(.2,.045,.44), bruit(p.xy*24.+p.z*17.)); float h = hash(floor(vec2(p.x+p.z*.7, p.y-p.z*.4)*150.)); emi = vec3(1.,.62,.95)*step(.986,h)*pow(.5+.5*sin(uTime*2.8 + h*900.), 4.)*.75; return mix(c, vec3(1.,.6,.11), k); }
        if(m==20){ /* violet, avec des pixels lumineux qui montent */
          vec2 g = vec2(p.x + p.z*.8, p.y - p.z*.2)*46.; float col = floor(g.x), v = .5 + 1.2*hash(vec2(col, 5.)), y = g.y - uTime*v*2.2; vec2 c = vec2(col, floor(y)); vec2 f = abs(vec2(fract(g.x), fract(y)) - .5); float h = hash(c), n = hash(floor(g) + 11.), d = smoothstep(.46, .4, max(f.x, f.y)), t = smoothstep(-.56, .1, p.y), on = step(.8 + .13*t, h)*d;
          vec3 k = fract(h*37.) < .62 ? vec3(.62,.12,1.5) : fract(h*37.) < .86 ? vec3(.1,.75,1.35) : vec3(1.35,.2,.8); emi = k*on*(.55 + .45*sin(uTime*2.4 + h*60.)); return mix(vec3(.1,.004,.36), vec3(.17,.012,.56), .55*n + .45*bruit(p.xy*19. + p.z*13.)); }
        if(m==21){ /* combinaison orange : bandes réfléchissantes, fermeture, étiquette à code-barres */
          if(vPart < .5 || vPart > 1.5 || p.z > .215) return base; float x = abs(p.x), y = p.y; vec3 o = vec3(.95,.26,.025)*(.85+.25*bruit(p.xy*60.+p.z*40.)), g = vec3(.72,.75,.78), c = o; float t = dot(vec3(x, p.yz) - vec3(.158,-.205,.06), vec3(.72,-.62,-.31));
          if(x > .2){ float b = max(smoothstep(.022,.02,abs(t-.17)), smoothstep(.022,.02,abs(t-.36))); c = mix(c, g, b); c = mix(c, vec3(.03), smoothstep(.45,.455,t)); }
          else { float b = smoothstep(.02,.018,abs(y+.33)); c = mix(c, g, b); c = mix(c, vec3(.05), smoothstep(.0035,.002,x)*step(p.z,.03)); c = mix(c, vec3(.05), step(y,-.55)); if(p.z < .03){ vec2 q = vec2(-p.x-.07, y+.245); float e = max(abs(q.x)-.042, abs(q.y)-.028); c = mix(c, vec3(.95), step(e,0.)); float l = step(.45, hash(vec2(floor((q.x+.05)*190.), 3.)))*step(abs(q.x),.035)*step(abs(q.y+.004),.016); c = mix(c, vec3(.02), l); c = mix(c, vec3(.8,.03,.02), step(abs(q.x),.036)*step(abs(q.y-.02),.004)); } else { float e = max(x-.075, abs(y+.25)-.04); c = mix(c, vec3(.03), step(e,0.)); c = mix(c, vec3(.95,.8,.1), step(e,-.008)*step(.5, fract((p.x+y)*22.))); } }
          return c; }
        return base; }
      void main(){
        vec3 n = normalize(vN), v = normalize(cameraPosition - vW), p = vR, emi = vec3(0.), e2, e3; float ax = abs(p.x), skin = 0., d = 1., ang = 0.; float gl = 0.;
        vec3 alb; int part = int(vPart+.5); bool nuit = uMotif > 7.5 && uMotif < 8.5;
        float pile = bruit(vec2(p.x+p.z*.6,p.y-p.z*.5)*210.)*.5 + bruit(vec2(p.x-p.z,p.y)*90.)*.5;
        if(part==4 || part==5){ vec3 c = vec3(part==4?-.056:.056,.014,-.088); vec3 e = normalize(p-c); float lid = mix(.9,-.75,uLid) - e.x*e.x*.15; 
          bool feu = uMotif > 16.5 && uMotif < 18.5; vec3 iris = nuit ? vec3(1.,.12,.25) : !feu ? vec3(.045,.022,.016) : uMotif > 17.5 ? teinteNeon(uFur) : vec3(1.,.62,.1); nuit = nuit || feu; alb = iris; emi = nuit ? iris*1.6 : vec3(0.);
          float r = length(e.xy - vec2(part==4?.05:-.05,-.05)); if(!nuit) alb = mix(vec3(.004), vec3(.12,.055,.03), smoothstep(.45,.78,r));
          float hl = smoothstep(.2,.15,length(e.xy-vec2(-.24,.2))) + .6*smoothstep(.1,.06,length(e.xy-vec2(.26,-.24))); if(e.z<0.) emi += hl*vec3(.95)*(nuit?.3:.9)*uProbe;
          if(e.y > lid || e.y < -.86+uLid*.1){ alb = motif(p, uFur, e2)*.86; emi = e2; } else gl = .8;
        } else if(part==6){ alb = vec3(.05,.03,.035); gl = .5; }
        else {
          if(part==0){ d = smn(elli(vec2(ax,p.y)-vec2(.058,.022), vec2(.064,.066)), elli(vec2(ax,p.y)-vec2(0.,-.06), vec2(.118,.066)), .03); if(p.z > .045) d = .1; ang = atan(p.y+.02,p.x)*22.;
            float o = elli(vec2(ax-.2,p.y-.03), vec2(.036,.043)); if(p.z < .09 && o < .02) { d = min(d, o); if(o<.012) ang = atan(p.y-.03,ax-.2)*7.; } }
          else if(part==1){ d = p.z < .06 ? elli(vec2(p.x,p.y+.385), vec2(.112,.125)) : .1; ang = atan(p.y+.385,p.x)*18.; float s = p.z < -.13 ? elli(vec2(ax-.1,p.y+.515), vec2(.036,.036)) : .1; if(s < d){ d = s; ang = atan(p.y+.515,ax-.1)*6.; } }
          else { float sd = part==3 ? 1. : -1.; d = (p.x*sd + .006)*.9 + .0; if(p.z > .06) d = max(d, p.z-.06); ang = (p.z+p.y)*260.; }
          if(part==1 && (uMotif > 10.5 && uMotif < 11.5 || uMotif > 15.5 && uMotif < 16.5 || uMotif > 20.5)){ d = .1; } /* sous un sweat ou des os, on ne voit pas le ventre */ skin = 1. - smoothstep(-.0015,.0015,d);
          vec3 f = motif(p, uFur, e2); vec3 sk = peau(p, d, part, e3); if(nuit) sk = vec3(.1,.03,.16); alb = mix(f, sk, skin); emi = mix(e2, e3, skin);
          float pt = smoothstep(.0042,.0026,abs(d-.0075)); alb = mix(alb, mix(f*.45, sk, .15), pt*step(.35,fract(ang))*(part>1?.35:.8)); // points de couture
          alb *= .86 + .26*pile;
        }
        if(part==0){ float my = -.092 + 7.5*p.x*p.x; float ml = smoothstep(.007,.003,abs(p.y-my+.0))*step(ax,.062)*step(p.z,-.06)*(1. - uCri); alb = mix(alb, vec3(.12,.04,.04), ml*.85);
          if(uCri > .02 && p.z < -.03){ vec2 q = vec2(p.x, p.y + .101 + .012*uCri), rb = vec2(.022 + .016*uCri, .005 + .03*uCri); float o = elli(q, rb); vec3 g = mix(vec3(.05,.004,.006), vec3(.5,.12,.13), smoothstep(-.35,-.8,q.y/rb.y)*smoothstep(.9,.5,abs(q.x)/rb.x)); alb = mix(mix(alb, alb*.35, smoothstep(.007,.0,o)), g, smoothstep(.001,-.0015,o)); if(o < 0.) gl = .35; } } // bouche grande ouverte : il hurle
        if(uSang > .01 && part < 4){ float s = smoothstep(1.04-uSang, 1.17-uSang, bruit(p.xy*13.+p.z*9.)*.62+bruit(p.yz*33.-p.x*8.)*.38); alb = mix(alb, mix(vec3(.3,.007,.005), vec3(.07,.001,.0014), smoothstep(.3,1.,s)*uSang), s*.96); emi *= 1.-s; gl = max(gl, s*.75); } // éclaboussé de sang
        float velours = 1.; ${X.main || ''}
        float ao = mix(.42,1.,vAo); float fr = pow(1.-max(dot(n,v),0.),2.2); vec3 li = lumiere(n)*ao;
        vec3 col = alb*li + fr*(.16+.3*alb)*uSky*uProbe*ao*(part>3?.2:1.)*velours + emi; if(gl>0.){ vec3 h = normalize(v+uSunDir); col += gl*pow(max(dot(n,h),0.),80.)*uProbe; } ${X.fin || ''}
        if((uMotif > 8.5 && uMotif < 10.5 || uMotif > 18.5 && uMotif < 19.5) && skin < .5 && part<4){ vec3 h = normalize(v+uSunDir); col += vec3(1.,.8,.35)*pow(max(dot(n,h),0.),14.)*.7*uProbe*(uMotif > 9.5 ? smoothstep(.12,.5,alb.r) : 1.); }
        col = mix(col, vec3(1.), uFlash); float alpha = 1.;
        ${GLSL.end} }`,
  });
}
