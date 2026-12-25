// Rendu 3D de l'avatar, en WebGL2, sans bibliothèque : un seul personnage, une seule lumière principale,
// donc quelques centaines de lignes suffisent là où Three.js pèserait environ 700 Ko.
// Un seul contexte graphique pour toute l'app (iOS en limite le nombre) : chaque vue est recopiée dans son canvas.
import { makeRig, solve, skinMatrices, sub, dot, cross, norm, len, add } from './rig.js';
import { HAIRS, SKINS, COLORS } from '../art/avatar.js';
import { propMeshes, propDraws } from './props.js';

const HERE = new URL('./data/', import.meta.url);
const cache = new Map();
const once = (key, fn) => { if (!cache.has(key)) { const p = fn(); cache.set(key, p); p.catch(() => cache.delete(key)); } return cache.get(key); };

const load = (name) => once(name, async () => {
  const r = await fetch(new URL(name + '.bin', HERE)); if (!r.ok) throw new Error(name); const buf = await r.arrayBuffer();
  const n = new DataView(buf).getUint32(4, true); const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n)));
  const T = { i16: Int16Array, u16: Uint16Array, u8: Uint8Array, f32: Float32Array }; const o = { ...head };
  o.get = (k) => { const a = head.arrays[k]; return a && new T[a[0]](buf, 8 + n + a[1], a[2]); };
  return o;
});
const picture = (name) => once('img:' + name, async () => {
  const img = new Image(); img.src = new URL(name + '.webp', HERE).href; await img.decode(); return img;
});

// ---------- Contexte ----------
let gl = null; let cv = null; let lost = false; let P = {}; let shadow = null; let texs = new Map(); let propVao = null;
const SH = 1536;

export function supported() {
  if (gl) return !lost; if (gl === false) return false;
  try {
    cv = document.createElement('canvas'); cv.width = cv.height = 16;
    gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power', preserveDrawingBuffer: false });
    if (!gl || gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS) < 220) { gl = false; return false; }
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
    cv.addEventListener('webglcontextrestored', () => { lost = false; P = {}; shadow = null; texs = new Map(); propVao = null; built.clear(); });
  } catch { gl = false; return false; }
  return true;
}

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 pos; layout(location=1) in vec3 nor; layout(location=2) in vec2 uv;
layout(location=3) in uvec4 bi; layout(location=4) in vec4 bw; layout(location=5) in vec4 ex; layout(location=6) in vec3 rest;
uniform vec4 B[159]; uniform mat4 VP, LVP, M; uniform float skinned;
out vec3 vP, vN, vR; out vec2 vU; out vec4 vX; out vec4 vL;
void main(){
  vec3 p; vec3 n;
  if (skinned > .5) {
    vec4 q = vec4(pos,1.); p = vec3(0.); n = vec3(0.);
    for (int k=0;k<4;k++){ int i = int(bi[k])*3; float w = bw[k]; if (w<=0.) continue;
      p += w*vec3(dot(B[i],q),dot(B[i+1],q),dot(B[i+2],q)); n += w*vec3(dot(B[i].xyz,nor),dot(B[i+1].xyz,nor),dot(B[i+2].xyz,nor)); }
  } else { p = (M*vec4(pos,1.)).xyz; n = mat3(M)*nor; }
  vP=p; vN=n; vU=uv; vX=ex; vR=rest; vL = LVP*vec4(p,1.); gl_Position = VP*vec4(p,1.);
}`;
const FSH = `#version 300 es
precision highp float; in vec4 vX; in vec2 vU; uniform int kind; uniform sampler2D tex; void main(){ if (kind==4 && texture(tex,vU).a<.5) discard; if ((kind==5||kind==6) && vX.x<0.) discard; }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP, vN, vR; in vec2 vU; in vec4 vX; in vec4 vL; out vec4 o;
uniform int kind; uniform sampler2D tex; uniform sampler2DShadow sh; uniform vec3 eye, L, col, col2, glow, legY, legZ, legX; uniform float dark, rough, alpha, xray;
// kind : 0 objet · 1 peau · 2 œil · 3 sourcils et cils · 4 cheveux · 5 haut · 6 bas · 7 chaussure · 8 sol
float shade(){ vec3 q = vL.xyz/vL.w*.5+.5; if (q.z>1.) return 1.; float s=0.; float b=.0016; vec2 px=vec2(1./${SH}.);
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s+=texture(sh,vec3(q.xy+vec2(i,j)*px*1.6,q.z-b)); return s/9.; }
float ggx(float nh,float r){ float a=r*r; float d=nh*nh*(a*a-1.)+1.; return a*a/(3.1416*d*d); }
float hash(vec3 p){ return fract(sin(dot(floor(p),vec3(12.98,78.2,37.7)))*43758.5); }
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
void main(){
  if (kind==8) { float d = length(vP.xz-eye.xz*0.-L.xz*0.); float fade = 1.-smoothstep(.55,1.55,length(vX.xy)); float s=(1.-shade())*.34; float c=vX.z; o=vec4(0.,0.,0.,max(s,c)*fade*alpha); return; }
  vec3 N=normalize(vN); vec3 V=normalize(eye-vP); if(kind==0 ? dot(N,V)<0. : !gl_FrontFacing) N=-N; float cav=vX.y; float m=vX.z;
  vec3 base=lin(col); float r=rough; float spec=.04; float wrap=0.; vec3 sss=vec3(0.); float a=1.; float cloth=0.;
  if (kind==1) { if (vX.x>.012) discard; vec3 t=lin(texture(tex,vU).rgb); base*=mix(vec3(dot(t,vec3(.6,.3,.1))),t,.72)/vec3(.80,.56,.45); base=mix(base,lin(col2)*.75+base*.12,smoothstep(.0,1.,vX.w)*.86); r=.48; spec=.034; wrap=.32; sss=vec3(.36,.1,.05); }
  else if (kind==2) { vec4 t=texture(tex,vU); if(t.a<.5) discard; base=lin(t.rgb)*1.15; r=.12; spec=.05; }
  else if (kind==3) { a=texture(tex,vU).a; if(a<.08) discard; base=lin(col)*.55; r=.8; }
  else if (kind==4) { vec4 t=texture(tex,vU); a=smoothstep(.22,.62,t.a); if(a<.05) discard; float g=dot(t.rgb,vec3(.33)); base=lin(col)*(.42+1.5*g); r=.42; spec=.05; }
  else if (kind==5 || kind==6) {
    float c=vX.x; if(c<0.) discard; cloth=1.; r=.86; spec=.028; 
    float stitch = smoothstep(.0012,.0,abs(c-.017))*.35 + smoothstep(.0009,.0,abs(c-.0205))*.25; float edge=smoothstep(.0,.004,c);
    if (kind==5) { base = mix(base, lin(col2), vX.w); vec2 q=(vR.xy-vec2(.06,glow.y))/vec2(.0145,.0125); // petit soleil sur la poitrine
      if (vR.z>0. && c>.03) { float d=length(q); float w=.0; if(d<1. && q.y>-.28+.12*sin(q.x*3.)) base=lin(vec3(.98,.95,.9)); if(abs(q.y+.62-.06*sin(q.x*2.5))<.1 && abs(q.x)<.8) base=lin(vec3(.98,.95,.9)); } }
    else { // bande latérale, calculée le long de l'axe hanche, genou, cheville
      float t1=clamp((legY.x-vR.y)/(legY.x-legY.y),0.,1.), t2=clamp((legY.y-vR.y)/(legY.y-legY.z),0.,1.); float az=mix(mix(legZ.x,legZ.y,t1),legZ.z,t2); float ax=mix(mix(legX.x,legX.y,t1),legX.z,t2);
      float w=.0085; base=mix(base,lin(col2),(1.-smoothstep(w,w+.0022,abs(vR.z-az)))*step(ax,abs(vR.x))); }
    base*=mix(.72,1.,edge)*(1.-stitch); vec3 f=vR*900.; base*=.965+.07*hash(vec3(f.x+f.z,f.y*.6,0.)); if(!gl_FrontFacing) base*=.45;
  } else if (kind==7) { vec3 t=texture(tex,vU).rgb; float g=dot(t,vec3(.3,.59,.11)); base=lin(mix(vec3(g),col,smoothstep(.45,.2,g)*.0)); base=mix(base,lin(col)*(.25+g),smoothstep(.02,.16,t.g-max(t.r,t.b))); r=.6; }
  if (m>.01) { float pulse=glow.x; vec3 hot=vec3(1.,.37,.04); float k=smoothstep(.12,.7,m)*(.72+.22*pulse); base=mix(base,hot*(.9+.4*dot(base,vec3(.33))),k*xray); }
  float nl=dot(N,L); float s=shade(); float dif=max(0.,(nl+wrap)/(1.+wrap)); float lit=max(nl,0.)*s;
  float occ=clamp(1.-cav,.35,1.15);
  vec3 sun=mix(vec3(2.95,2.76,2.5),vec3(2.7,2.45,2.3),dark); vec3 sky=mix(vec3(.5,.54,.63),vec3(.34,.36,.48),dark); vec3 gnd=mix(vec3(.4,.32,.27),vec3(.26,.18,.17),dark);
  vec3 amb=mix(gnd,sky,N.y*.5+.5)*occ*mix(.72,.8,dark); vec3 H=normalize(L+V); float nv=max(dot(N,V),.03); float nh=max(dot(N,H),0.);
  vec3 c=base*amb + base*sun*dif*mix(s,1.,.0)/3.1416*occ*1.05; c+=base*sss*sun*(1.-smoothstep(0.,.5,abs(nl+.02)))*mix(.25,1.,s)*.34;
  float F=spec+(1.-spec)*pow(1.-max(dot(V,H),0.),5.); float G=1./(4.*mix(nv,1.,r)*mix(max(nl,.05),1.,r)); c+=sun*ggx(nh,r)*F*G*lit*.8;
  if(kind==4){ vec3 T=normalize(cross(N,vec3(0,0,1))+vec3(0,.001,0)); float th=dot(normalize(vec3(0,1,0)-N*N.y),H); c+=lin(col)*pow(sqrt(max(0.,1.-th*th)),38.)*lit*1.3*a+vec3(.02)*pow(sqrt(max(0.,1.-th*th)),90.)*lit*1.8*a*a; }
  // Lumière de contour, plus marquée en mode sombre : le personnage se détache du fond
  vec3 L2=normalize(vec3(-L.x*1.1,.45,-L.z)); float rim=pow(1.-nv,3.2)*smoothstep(-.1,.75,dot(N,L2)+.35); c+=mix(vec3(1.,.86,.72),vec3(1.05,.66,.5),dark)*rim*mix(.34,.62,dark)*mix(.7,1.2,cloth);
  float fill=max(dot(N,normalize(vec3(-L.x,.25,L.z))),0.); c+=base*vec3(.5,.55,.68)*fill*.26*occ;
  if(kind==2){ float g=pow(max(dot(reflect(-V,N),normalize(L+vec3(0,.15,.1))),0.),260.); c+=vec3(1.6)*g; }
  c=c*(1.02+.0*alpha); { float l0=max(dot(c,vec3(.2126,.7152,.0722)),1e-4); float l1=(l0*(2.51*l0+.03))/(l0*(2.43*l0+.59)+.14); vec3 pc=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=mix(pc,min(c*l1/l0,vec3(1.)),.62); } c=pow(clamp(c,0.,1.),vec3(1./2.2)); a*=alpha; o=vec4(c*a,a);
}`;

function program(vs, fs) {
  const p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}
function init() {
  if (P.main) return;
  P = { main: program(VS, FS), depth: program(VS, FSH) };
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SH, SH);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  shadow = { t, f };
}
async function texture(name) {
  if (texs.has(name)) return texs.get(name);
  const img = await picture(name); if (texs.has(name)) return texs.get(name);
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  texs.set(name, t); return t;
}

// ---------- Géométrie ----------
// Normales lissées par sommet d'origine (les coutures de texture ne se voient pas)
function normals(pos, idx, o, n) {
  const N = new Float32Array(n * 3);
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3];
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const j of [idx[i], idx[i + 1], idx[i + 2]]) { const k = o[j] * 3; N[k] += nx; N[k + 1] += ny; N[k + 2] += nz; }
  }
  for (let i = 0; i < n * 3; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
  return N;
}
function neighbours(idx, o, n) {
  const s = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [o[idx[i]], o[idx[i + 1]], o[idx[i + 2]]]; s[a].add(b).add(c); s[b].add(a).add(c); s[c].add(a).add(b); }
  return s.map((x) => [...x]);
}
function smooth(p, nb, times, mask) {
  let a = p.slice(); for (let t = 0; t < times; t++) { const b = a.slice(); for (let i = 0; i < nb.length; i++) { if (mask && !mask[i]) continue; const l = nb[i]; if (!l.length) continue; for (let k = 0; k < 3; k++) { let s = 0; for (const j of l) s += a[j * 3 + k]; b[i * 3 + k] = a[i * 3 + k] * 0.4 + (s / l.length) * 0.6; } } a = b; }
  return a;
}
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Zones musculaires sur le corps au repos : utilisées pour colorer les muscles sollicités, sur la peau comme sur le tissu
function muscleField(id, rig, q, n, armW, sex) {
  const J = rig.J; const side = q[0] >= 0 ? 'l' : 'r'; const [x, y, z] = [Math.abs(q[0]), q[1], q[2]]; const j = (nm) => { const v = J(nm + '_l'); return [Math.abs(v[0]), v[1], v[2]]; };
  const S = j('upperarm'), E = j('lowerarm'), W = j('hand'), H = j('thigh'), K = j('calf'), A = j('foot'); const pel = J('pelvis'), nk = J('neck_01'), sp = J('spine_02'); const p = [x, y, z];
  const along = (a, b) => { const d = sub(b, a); return dot(sub(p, a), d) / dot(d, d); }; const seg = (t, a, b, f = 0.12) => sm(a - f, a + f, t) * (1 - sm(b - f, b + f, t));
  const tu = along(S, E), tf = along(E, W), tt = along(H, K), tc = along(K, A); const arm = armW; const tor = 1 - arm; const leg = y < H[1] + 0.03 ? 1 : 0;
  const axis = norm(sub(E, S)); const fwd = norm([0, 0.0, 1].map((v, i) => v - axis[i] * axis[2])); const front = dot(n, fwd); const nx = q[0] >= 0 ? n[0] : -n[0]; const nz = n[2]; const cy = (y - pel[1]) / (nk[1] - pel[1]);
  const box = (a, b, f = 0.03) => sm(a - f, a + f, y) * (1 - sm(b - f, b + f, y));
  const top = nk[1]; const shY = S[1];
  switch (id) {
    case 'biceps': return arm * seg(tu, 0.3, 0.92) * sm(-0.05, 0.5, front);
    case 'triceps': return arm * seg(tu, 0.22, 0.95) * sm(-0.1, 0.45, -front);
    case 'avantbras': return arm * seg(tf, 0.02, 0.8, 0.08);
    case 'deltoides': return arm * (1 - sm(0.3, 0.52, tu)) * sm(-0.3, 0.05, tu + 0.2) * sm(-0.65, 0, front + 0.35);
    case 'deltArr': return (arm * (1 - sm(0.3, 0.5, tu)) + 0.4 * tor * sm(S[0] - 0.05, S[0], x) * box(shY - 0.08, shY + 0.04)) * sm(0.1, 0.55, -nz);
    case 'pecs': return tor * sm(0.0, 0.35, nz) * box(shY - (sex === 'f' ? 0.17 : 0.155), shY - 0.012) * (1 - sm(S[0] - 0.015, S[0] + 0.02, x)) * sm(0, 0.02, x);
    case 'dorsaux': return tor * box(pel[1] + 0.19, shY - 0.05, 0.05) * sm(0.02, 0.45, -nz + 0.35 * nx) * sm(0.02, 0.06, x);
    case 'trapezes': return tor * (sm(0.05, 0.4, -nz) * box(shY - 0.16, top + 0.03, 0.03) * (1 - sm(0.045, 0.1, x - Math.max(0, (y - shY + 0.16)) * 0.35)) + 0.9 * box(shY + 0.0, top + 0.05, 0.02) * sm(0.02, 0.05, x) * (1 - sm(0.09, 0.13, x)) * sm(-0.2, 0.2, n[1]));
    case 'lombaires': return tor * sm(0.2, 0.6, -nz) * box(pel[1] + 0.03, pel[1] + 0.2) * (1 - sm(0.055, 0.09, x));
    case 'abdos': return tor * sm(0.3, 0.65, nz) * box(pel[1] - 0.045, shY - 0.19, 0.025) * (1 - sm(0.065, 0.095, x));
    case 'obliques': return tor * box(pel[1] + 0.02, shY - 0.2) * sm(0.055, 0.1, x) * sm(-0.35, 0.1, nz + 0.2);
    case 'fessiers': return (1 - arm) * sm(0.05, 0.5, -nz + 0.15 * nx) * box(H[1] - 0.135, pel[1] + 0.055, 0.03);
    case 'moyen': return (1 - arm) * box(H[1] - 0.03, pel[1] + 0.075) * sm(0.25, 0.7, nx - 0.25 * nz);
    case 'quadris': return (1 - arm) * leg * seg(tt, 0.12, 0.96, 0.07) * sm(-0.05, 0.4, nz + 0.25 * nx);
    case 'ischios': return (1 - arm) * leg * seg(tt, 0.22, 0.98, 0.07) * sm(0.05, 0.5, -nz);
    case 'adducteurs': return (1 - arm) * leg * seg(tt, 0.05, 0.68, 0.08) * sm(0.2, 0.65, -nx);
    case 'mollets': return (1 - arm) * leg * seg(tc, 0.04, 0.62, 0.08) * sm(-0.1, 0.4, -nz);
    case 'tibial': return (1 - arm) * leg * seg(tc, 0.06, 0.75, 0.08) * sm(0.2, 0.6, nz);
    case 'flechisseurs': return (1 - arm) * sm(0.2, 0.6, nz) * box(H[1] - 0.04, pel[1] + 0.05) * sm(0.03, 0.06, x) * (1 - sm(0.12, 0.16, x));
    case 'nuque': return tor * box(top - 0.02, top + 0.09, 0.02) * sm(-0.2, 0.3, -nz);
    default: return 0;
  }
}

// Vêtements : la peau elle-même, lissée puis écartée du corps. ex.x = distance au bord (négatif = pas de tissu)
const OUTFIT = {
  tee: { top: { drape: 0.8, hem: -0.05, sleeve: 0.52, neck: 0.082, scoop: 0.02, loose: 0.011, sm: 7 }, bottom: { waist: 0.035, leg: 1.93, loose: 0.0025, sm: 1 } },
  tank: { top: { drape: 0.25, hem: 0.0, sleeve: -1, neck: 0.108, scoop: 0.05, loose: 0.0035, sm: 2 }, bottom: { waist: 0.045, leg: 0.46, loose: 0.006, sm: 3, flare: 0.018 } },
  long: { top: { drape: 0.75, hem: -0.05, sleeve: 1.86, neck: 0.078, scoop: 0.012, loose: 0.013, sm: 8 }, bottom: { waist: 0.035, leg: 1.93, loose: 0.014, sm: 7, cuff: 1 } },
  sport: { top: { drape: 0.8, hem: -0.05, sleeve: 0.52, neck: 0.082, scoop: 0.02, loose: 0.011, sm: 7 }, bottom: { waist: 0.035, leg: 0.52, loose: 0.013, sm: 6, flare: 0.024 } },
};
const built = new Map();

function vao(o) {
  const v = gl.createVertexArray(); gl.bindVertexArray(v); const bufs = [];
  const at = (i, data, size, type, norm_, int) => { const b = gl.createBuffer(); bufs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, i === 5 ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.enableVertexAttribArray(i); if (int) gl.vertexAttribIPointer(i, size, type, 8, 0); else gl.vertexAttribPointer(i, size, type, norm_, int === 0 ? 8 : 0, int === 0 ? 4 : 0); return b; };
  at(0, o.pos, 3, gl.FLOAT); at(1, o.nor, 3, gl.FLOAT); at(2, o.uv, 2, o.uv instanceof Uint16Array ? gl.UNSIGNED_SHORT : gl.FLOAT, true);
  if (o.skin) { at(3, o.skin, 4, gl.UNSIGNED_BYTE, false, true); at(4, o.skin, 4, gl.UNSIGNED_BYTE, true, 0); }
  const ex = at(5, o.ex, 4, gl.FLOAT); at(6, o.rest || o.pos, 3, gl.FLOAT);
  const ib = gl.createBuffer(); bufs.push(ib); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, o.idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
  return { v, n: o.idx.length, ex, exData: o.ex, type: o.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, bufs, kind: o.kind, vis: o.vis };
}
export { vao as makeVao };

function build(D, H, look) {
  const sex = look.body; const rig = makeRig(D.bones, D.joints[sex]); const arr = (f, k) => f.get(k); const metres = (f, name) => Float32Array.from(arr(f, `${name}.pos.${sex}`), (v) => v / 10000);
  const pos = metres(D, 'body'); const idx = arr(D, 'body.idx'); const o = arr(D, 'body.o'); const skin = arr(D, 'body.skin'); const nv = o.length; const n = Math.max(...o) + 1;
  const wp = new Float32Array(n * 3); const wb = new Float32Array(n); const wh = new Float32Array(n); const headBone = D.bones.findIndex(([b]) => b === 'head'); const firstOf = new Int32Array(n); const armBones = new Set(D.bones.map(([b], i) => (/^(upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)/.test(b) ? i : -1)));
  for (let i = 0; i < nv; i++) { const k = o[i]; for (let c = 0; c < 3; c++) wp[k * 3 + c] = pos[i * 3 + c]; let w = 0; for (let b = 0; b < 4; b++) if (armBones.has(skin[i * 8 + b])) w += skin[i * 8 + 4 + b]; for (let b = 0; b < 4; b++) if (skin[i * 8 + b] === headBone) wh[k] = skin[i * 8 + 4 + b] / 255; wb[k] = w / 255; firstOf[k] = i; }
  const nb = neighbours(idx, o, n);
  // Relief : on accentue légèrement les volumes musculaires, comme un sculpteur, puis on note les creux
  const soft = smooth(wp, nb, 10); const headY = rig.J('neck_01')[1] + 0.03; const N0 = normals(pos, idx, o, n); const amp = sex === 'f' ? 0.5 : 0.62; const body = wp.slice();
  for (let i = 0; i < n; i++) { const x = Math.abs(wp[i * 3]); const y = wp[i * 3 + 1]; const hand = wb[i] > 0.5 && Math.hypot(...sub([x, y, wp[i * 3 + 2]], rig.J('hand_l'))) < 0.2 ? 0 : 1; const chest = sex === 'f' && Math.abs(y - (rig.J('upperarm_l')[1] - 0.1)) < 0.08 && wp[i * 3 + 2] > 0 ? 0.15 : 1; const k = (1 - sm(headY - 0.03, headY + 0.02, y)) * hand * chest * sm(0.1, 0.2, y) * amp; for (let c = 0; c < 3; c++) body[i * 3 + c] += k * (wp[i * 3 + c] - soft[i * 3 + c]); }
  const bodyR = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) for (let c = 0; c < 3; c++) bodyR[i * 3 + c] = body[o[i] * 3 + c];
  const Nw = normals(bodyR, idx, o, n); const cav = new Float32Array(n); const s2 = smooth(body, nb, 4);
  for (let i = 0; i < n; i++) cav[i] = Math.max(-0.12, Math.min(0.5, ((s2[i * 3] - body[i * 3]) * Nw[i * 3] + (s2[i * 3 + 1] - body[i * 3 + 1]) * Nw[i * 3 + 1] + (s2[i * 3 + 2] - body[i * 3 + 2]) * Nw[i * 3 + 2]) * 95));
  const expand = (a, s) => { const r = new Float32Array(nv * s); for (let i = 0; i < nv; i++) for (let c = 0; c < s; c++) r[i * s + c] = a[o[i] * s + c]; return r; };

  // ---- Couverture de chaque vêtement
  const J = rig.J; const S = J('upperarm_l'), E = J('lowerarm_l'), W = J('hand_l'), Hh = J('thigh_l'), K = J('calf_l'), A = J('foot_l'), pel = J('pelvis')[1], nk = J('neck_01'); const fit = OUTFIT[look.outfit];
  const along = (p, a, b) => { const d = sub(b, a); return dot(sub(p, a), d) / len(d); }; const la = len(sub(E, S)), lf = len(sub(W, E)), lt = Hh[1] - K[1], lc = K[1] - A[1];
  const cover = { top: new Float32Array(n), bottom: new Float32Array(n) };
  for (let i = 0; i < n; i++) {
    const p = [Math.abs(body[i * 3]), body[i * 3 + 1], body[i * 3 + 2]]; const arm = wb[i]; const T = fit.top; const Bt = fit.bottom;
    const tu = along(p, S, E); const tf = along(p, E, W); const t = tf > 0 && tu > la * 0.8 ? la + tf : tu; const slLen = T.sleeve <= 1 ? T.sleeve * la : la + (T.sleeve - 1) * lf;
    const neck = Math.hypot(p[0], (p[1] - nk[1] - 0.012) * (p[2] > nk[2] ? 0.8 : 1.5), (p[2] - nk[2] - 0.012) * 0.9) - T.neck - (p[2] > nk[2] + 0.02 ? T.scoop : 0) ;
    let ct = Math.min(neck, p[1] > nk[1] + 0.045 ? -0.05 : 1); if (T.sleeve < 0) ct = Math.min(ct, S[0] - 0.034 + 0.075 * sm(0.05, 0.17, S[1] - p[1]) - p[0]); else if (arm > 0.02) ct = Math.min(ct, slLen - t); if (arm < 0.6) ct = Math.min(ct, p[1] - (pel + T.hem)); 
    if (wh[i] > 0.2) ct = -0.06; cover.top[i] = ct;
    const y = p[1]; const legEnd = Bt.leg <= 1 ? Hh[1] - Bt.leg * lt : K[1] - (Bt.leg - 1) * lc; let cb = Math.min(pel + Bt.waist + (p[2] < 0 ? 0.012 : 0) - y, y - legEnd); if (arm > 0.3) cb = -0.05; cover.bottom[i] = cb;
  }
  const outer = new Float32Array(n).fill(-1); const parts = {}; const covMask = (c) => { const m = new Uint8Array(n); for (let i = 0; i < n; i++) m[i] = c[i] > -0.075 ? 1 : 0; return m; };
  const clothe = (name) => {
    const g = fit[name]; const c = cover[name]; const mask = covMask(c); const sp = smooth(body, nb, g.sm * 3, mask); const q = body.slice();
    for (let i = 0; i < n; i++) if (mask[i]) {
      const nr = [Nw[i * 3], Nw[i * 3 + 1], Nw[i * 3 + 2]]; const d = dot(sub([sp[i * 3], sp[i * 3 + 1], sp[i * 3 + 2]], [body[i * 3], body[i * 3 + 1], body[i * 3 + 2]]), nr);
      const y = body[i * 3 + 1]; const legT = (Hh[1] - y) / (Hh[1] - (fit.bottom.leg <= 1 ? Hh[1] - fit.bottom.leg * lt : A[1]));
      let k = g.loose + Math.max(0, d) * (g.sm > 2 ? 1 : 0.3); if (name === 'bottom') { if (g.flare && legT > 0) k += g.flare * sm(0, 1, legT) * (Math.abs(body[i * 3]) > Math.abs(Hh[0]) ? 1 : 0.45); if (g.cuff) k = legT > 0.02 ? k + 0.013 * sm(0.45, 0.8, legT) * (1 - sm(0.9, 0.99, legT)) : k; k *= sm(-0.002, 0.03, pel + g.waist - y) * 0.7 + 0.3; }
      if (name === 'top') { k += (g.sm > 4 ? 0.008 : 0) * sm(0.02, 0.2, J('upperarm_l')[1] - 0.18 - y) * (wb[i] < 0.3 ? 1 : 0); if (cover.bottom[i] > 0) k += 0.004; if (wb[i] > 0.25) k *= 0.6; k *= 0.25 + 0.75 * sm(0.0, 0.05, c[i] + (wh[i] > 0 ? -0.05 : 0) + (body[i * 3 + 1] < nk[1] - 0.09 ? 1 : 0)); }
      for (let a = 0; a < 3; a++) q[i * 3 + a] += nr[a] * k;
    }
    if (g.drape) { // le tissu tombe droit depuis la poitrine et le dos au lieu de coller à la taille
      const A2 = 48; const y0 = pel + g.hem - 0.09; const y1 = J('upperarm_l')[1] - 0.05; const rows = 36; const cz = rig.J('spine_01')[2]; const pts = Array.from({ length: rows + 1 }, () => []);
      const row = (y) => ((y1 - y) / (y1 - y0)) * rows; for (let i = 0; i < n; i++) if (wb[i] < 0.35) { const v = Math.round(row(q[i * 3 + 1])); for (const w of [v - 1, v, v + 1]) if (w >= 0 && w <= rows) pts[w].push([q[i * 3], q[i * 3 + 2] - cz]); }
      const env = pts.map((l) => { const h = []; for (let a = 0; a < A2; a++) { const c = Math.cos((a / A2) * 6.28319), s = Math.sin((a / A2) * 6.28319); let m = 0; for (const [x, z] of l) m = Math.max(m, x * c + z * s); h.push(m); } return h.map((_, a) => { let r = 9; for (let b = -10; b <= 10; b++) r = Math.min(r, h[(a + b + A2) % A2] / Math.cos((b / A2) * 6.28319)); return r; }); });
      for (let w = 1; w <= rows; w++) for (let a = 0; a < A2; a++) env[w][a] = Math.max(env[w][a], env[w - 1][a] - ((y1 - y0) / rows) * (0.34 - 0.24 * g.drape));
      for (let i = 0; i < n; i++) if (mask[i] && wb[i] < 0.35) { const v = row(q[i * 3 + 1]); if (v < 0) continue; const x = q[i * 3], z = q[i * 3 + 2] - cz; const R0 = Math.hypot(x, z) || 1e-3; const a = ((Math.atan2(z, x) / 6.28319) * A2 + A2) % A2; const a0 = Math.floor(a) % A2, fa = a - Math.floor(a); const v0 = Math.min(rows, Math.floor(v)), v1 = Math.min(rows, v0 + 1), fv = v - v0; const e = (u) => env[u][a0] * (1 - fa) + env[u][(a0 + 1) % A2] * fa; const R1 = e(v0) * (1 - fv) + e(v1) * fv; const kk = 1 + (Math.max(R1, R0) / R0 - 1) * sm(0, 5, v) * g.drape * (1 - wb[i] * 2.8); q[i * 3] = x * kk; q[i * 3 + 2] = cz + z * kk; }
    }
    const fin = g.sm > 2 ? smooth(q, nb, 2, mask) : q; for (let i = 0; i < n; i++) if (mask[i]) { const nr = [Nw[i * 3], Nw[i * 3 + 1], Nw[i * 3 + 2]]; const d = dot(sub([fin[i * 3], fin[i * 3 + 1], fin[i * 3 + 2]], [body[i * 3], body[i * 3 + 1], body[i * 3 + 2]]), nr); if (d < g.loose * 0.8) for (let a = 0; a < 3; a++) fin[i * 3 + a] += nr[a] * (g.loose * 0.8 - d); }
    const pp = expand(fin, 3); const NN = normals(pp, idx, o, n); const id2 = []; for (let i = 0; i < idx.length; i += 3) if (mask[o[idx[i]]] && mask[o[idx[i + 1]]] && mask[o[idx[i + 2]]]) id2.push(idx[i], idx[i + 1], idx[i + 2]);
    const ex = new Float32Array(nv * 4); const cx = smoothScalar(c, nb, 1);
    for (let i = 0; i < nv; i++) {
      const k = o[i]; ex[i * 4] = cx[k]; ex[i * 4 + 1] = cav[k] * 0.55; let two = 0; const x = Math.abs(body[k * 3]); const nx = Nw[k * 3] * Math.sign(body[k * 3]);
      if (name === 'bottom') { const yy = body[k * 3 + 1]; const zz = yy > K[1] ? Hh[2] + (K[2] - Hh[2]) * ((Hh[1] - yy) / lt) : K[2] + (A[2] - K[2]) * ((K[1] - yy) / lc); two = nx > 0.1 ? 0.5 + (0.011 - Math.abs(body[k * 3 + 2] - zz + 0.004)) * 30 : 0; }
      ex[i * 4 + 3] = two; outer[k] = Math.max(outer[k], c[k]);
    }
    parts[name] = vao({ pos: pp, nor: expand(NN, 3), uv: arr(D, 'body.uv'), skin, ex, rest: bodyR, idx: Uint16Array.from(id2), kind: name === 'top' ? 5 : 6 });
  };
  clothe('bottom'); clothe('top');
  const ex = new Float32Array(nv * 4); for (let i = 0; i < nv; i++) { ex[i * 4] = outer[o[i]]; ex[i * 4 + 1] = cav[o[i]]; const q = o[i] * 3; const h = rig.J('head'); if (wh[o[i]] > 0.5) ex[i * 4 + 3] = sm(-0.004, 0.012, Math.min(body[q + 1] - (h[1] + 0.022), (body[q + 1] - (h[1] + 0.128)) * 0.8 + (h[2] + 0.068 - body[q + 2]) * 1.1)) * (Math.abs(body[q]) > 0.062 && body[q + 1] < h[1] + 0.085 ? 0 : 1); }
  parts.body = vao({ pos: bodyR, nor: expand(Nw, 3), uv: arr(D, 'body.uv'), skin, ex, idx, kind: 1 });
  const simple = (F, name, kind) => { const p = metres(F, name); if (name === 'hair' && look.cut === 'boucles') { const h = add(J('head'), [0, 0.1, -0.01], 1); for (let i = 0; i < p.length; i += 3) { const up = Math.max(0, Math.min(1, (p[i + 1] - h[1] + 0.09) / 0.12)); const k = 1 + 0.15 * up; p[i] = h[0] + (p[i] - h[0]) * k; p[i + 1] = h[1] + (p[i + 1] - h[1]) * k; p[i + 2] = h[2] + (p[i + 2] - h[2]) * (p[i + 2] > h[2] ? 1 + 0.1 * up : k); } } const oo = arr(F, name + '.o'); const m = Math.max(...oo) + 1; const ii = arr(F, name + '.idx'); const Nn = normals(p, ii, oo, m); const nn = new Float32Array(p.length); for (let i = 0; i < oo.length; i++) for (let c = 0; c < 3; c++) nn[i * 3 + c] = Nn[oo[i] * 3 + c]; return vao({ pos: p, nor: nn, uv: arr(F, name + '.uv'), skin: arr(F, name + '.skin'), ex: new Float32Array(oo.length * 4), idx: ii, kind }); };
  parts.eye = simple(D, 'eye', 2); parts.shoe = simple(D, 'shoe', 7); parts.brow = simple(D, 'brow', 3); parts.lash = simple(D, 'lash', 3); if (H) parts.hair = simple(H, 'hair', 4);
  if (look.cut === 'chignon') parts.bun = blobs(rig, headBone, [[0, 0.158, -0.066, 0.05]]);
  if (look.cut === 'tresse') parts.bun = blobs(rig, headBone, BRAID);
  // Données gardées pour colorer les muscles à la demande
  const field = (list) => { const f = new Float32Array(n); if (list && list.length) for (let i = 0; i < n; i++) { const p = [body[i * 3], body[i * 3 + 1], body[i * 3 + 2]]; const nn = [Nw[i * 3], Nw[i * 3 + 1], Nw[i * 3 + 2]]; for (const [m, w] of list) f[i] = Math.max(f[i], w * muscleField(m, rig, p, nn, wb[i], sex)); } return smoothScalar(f, nb, 2); };
  return { rig, parts, sex, field, o, nv, marked: '', logoY: J('upperarm_l')[1] - 0.075, leg: [1, 2, 0].map((i) => ['thigh_l', 'calf_l', 'foot_l'].map((b) => J(b)[i])) };
}
// Chignon (une boule torsadée au sommet) ou tresse (maillons qui passent devant l'épaule)
const BRAID = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [0.03 + 0.085 * Math.sin(t * 1.9), 0.05 - 0.27 * t, -0.085 + 0.16 * Math.max(0, t - 0.15) ** 0.9, 0.027 - 0.011 * t * t, i % 2 ? 0.5 : -0.5]; });
function blobs(rig, head, list) {
  const P0 = []; const N0 = []; const U = []; const I = []; const a = 22; const b = 12;
  for (const [x, y0, z0, r, tilt = 0] of list) { const c = add(rig.J('head'), [x, y0, z0], 1); const base = P0.length / 3; const ct = Math.cos(tilt), st = Math.sin(tilt); const long = list.length > 1 ? 1.25 : 0.86;
    for (let i = 0; i <= b; i++) for (let j = 0; j <= a; j++) { const t = (i / b) * Math.PI; const f = (j / a) * 2 * Math.PI; const w = 1 + 0.045 * Math.sin(f * 5 + t * 5); const d = [Math.sin(t) * Math.cos(f) * w, Math.cos(t) * long, Math.sin(t) * Math.sin(f) * w]; const X = d[0] * ct - d[1] * st; const Y = d[0] * st + d[1] * ct;
      P0.push(c[0] + X * r, c[1] + Y * r, c[2] + d[2] * r); N0.push(X, Y, d[2]); U.push(0.1 + ((j / a) * 3 % 1) * 0.3, 0.58 + (i / b) * 0.16); if (i < b && j < a) { const k = base + i * (a + 1) + j; I.push(k, k + 1, k + a + 1, k + 1, k + a + 2, k + a + 1); } } }
  const n = P0.length / 3; const sk = new Uint8Array(n * 8); for (let i = 0; i < n; i++) { sk[i * 8] = head; sk[i * 8 + 4] = 255; } const cl = new Float32Array(n * 4); for (let i = 0; i < n; i++) cl[i * 4 + 1] = 0.1;
  return vao({ pos: new Float32Array(P0), nor: new Float32Array(N0), uv: new Float32Array(U), skin: sk, ex: cl, idx: new Uint16Array(I), kind: 4 });
}
function smoothScalar(a, nb, times) { let x = a; for (let t = 0; t < times; t++) { const y = x.slice(); for (let i = 0; i < nb.length; i++) if (nb[i].length) { let s = 0; for (const j of nb[i]) s += x[j]; y[i] = x[i] * 0.4 + (s / nb[i].length) * 0.6; } x = y; } return x; }

function mark(av, list) {
  const key = JSON.stringify(list || []); if (av.marked === key) return; av.marked = key; const f = av.field(list);
  for (const p of ['body', 'top', 'bottom']) { const m = av.parts[p]; for (let i = 0; i < av.nv; i++) m.exData[i * 4 + 2] = f[av.o[i]]; gl.bindBuffer(gl.ARRAY_BUFFER, m.ex); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.exData); }
}

export const HAIRFILE = { chignon: 'court2', queue: 'queue', carre: 'carre', long: 'long', tresse: 'court2', boucles: 'boucles', court: 'court2', rase: null };
export async function prepare(look) {
  if (!supported()) throw new Error('3D indisponible');
  init(); const cut = HAIRFILE[look.cut]; const key = [look.body, look.outfit, look.cut].join();
  const [D, H, tSkin, tEye, tBrow, tLash, tShoe, tHair] = await Promise.all([load('corps'), cut ? load('cheveux-' + cut) : null, texture('peau-' + look.body), texture('oeil'), texture('sourcil'), texture('cils'), texture('chaussure'), cut ? texture('cheveux-' + cut) : null]);
  if (!built.has(key)) { for (const [k, b] of built) if (built.size > 2) { for (const p of Object.values(b.parts)) { p.bufs.forEach((x) => gl.deleteBuffer(x)); gl.deleteVertexArray(p.v); } built.delete(k); } built.set(key, build(D, H, look)); }
  return { ...look, key, tex: { body: tSkin, eye: tEye, brow: tBrow, lash: tLash, shoe: tShoe, hair: tHair } };
}

// ---------- Dessin ----------
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
function persp(f, asp, n, r) { const t = 1 / Math.tan((f * Math.PI) / 360); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, (2 * r * n) / (n - r), 0]; }
function look(eye, at, up = [0, 1, 0]) { const z = norm(sub(eye, at)); const x = norm(cross(up, z)); const y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]; }
function mul4(a, b) { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
const ortho = (r, n, f) => [1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, 2 / (n - f), 0, 0, 0, (f + n) / (n - f), 1];
const mats = new Float32Array(53 * 12); const ONE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

// scene : { avatar (prepare), pose, props, muscles, cam: { yaw, pitch, dist, at, fov }, dark, pulse, floor }
export function render(scene, w, h) {
  if (lost || !gl) return null; const av = built.get(scene.avatar.key); if (!av) return null; const lk = scene.avatar;
  if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
  mark(av, scene.muscles); const sol = solve(av.rig, scene.pose); skinMatrices(av.rig, sol, mats);
  if (!propVao) propVao = Object.fromEntries(Object.entries(propMeshes()).map(([k, m]) => [k, vao({ ...m, skin: new Uint8Array((m.pos.length / 3) * 8) })]));
  const things = propDraws(scene.props || [], sol, av.rig); const c = scene.cam; const k = av.rig.k; const at = c.at.map((v) => v * k);
  const y = (c.yaw * Math.PI) / 180; const p = (c.pitch * Math.PI) / 180; const D = c.dist * k; const eye = [at[0] + Math.sin(y) * Math.cos(p) * D, at[1] + Math.sin(p) * D, at[2] + Math.cos(y) * Math.cos(p) * D];
  const VP = mul4(persp(c.fov || 26, w / h, 0.3, 14), look(eye, at));
  const ly = y - 0.75; const L = norm([Math.sin(ly) * 0.72, 1.05, Math.cos(ly) * 0.72]); const ctr = [at[0], 0.55 * k, at[2]]; const LVP = mul4(ortho(1.45 * k, 0.5, 7), look(add(ctr, L, 3.4), ctr));
  const colors = COLORS[lk.color]; const skinC = hex(SKINS[lk.skin][1]).map((v, i) => v * [1.0, 1.0, 1.06][i]); const hairC = hex(HAIRS[lk.hair][1]); const topC = hex(colors[1]); const botC = hex(colors[2]);
  const set = (prog, name, v) => { const u = prog.u[name]; if (u === undefined) return; if (typeof v === 'number') gl.uniform1f(u, v); else if (v.length === 3) gl.uniform3fv(u, v); else gl.uniformMatrix4fv(u, false, v); };
  const pass = (prog, main) => {
    gl.useProgram(prog.p); set(prog, 'VP', main ? VP : LVP); set(prog, 'LVP', LVP); set(prog, 'M', ONE); gl.uniform4fv(prog.u.B, mats);
    if (main) { set(prog, 'eye', eye); set(prog, 'L', L); set(prog, 'dark', scene.dark ? 1 : 0); set(prog, 'glow', [scene.pulse ?? 0.5, av.logoY, 0]); set(prog, 'legY', av.leg[0]); set(prog, 'legZ', av.leg[1]); set(prog, 'legX', av.leg[2]); set(prog, 'alpha', 1); set(prog, 'xray', 1); gl.uniform1i(prog.u.sh, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shadow.t); gl.activeTexture(gl.TEXTURE0); }
    gl.uniform1i(prog.u.tex, 0);
    const draw = (m, kind, col, col2, tex, rough = 0.6, M) => { gl.uniform1i(prog.u.kind, kind); if (main) { set(prog, 'col', col); set(prog, 'col2', col2 || col); set(prog, 'rough', rough); } set(prog, 'M', M || ONE); set(prog, 'skinned', M ? 0 : 1); gl.bindTexture(gl.TEXTURE_2D, tex || null); gl.bindVertexArray(m.v); gl.drawElements(gl.TRIANGLES, m.n, m.type, 0); };
    gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    for (const t of things) if (!t.clear) draw(propVao[t.mesh], 0, t.col, null, null, t.rough, t.M);
    draw(av.parts.body, 1, skinC, hairC, lk.tex.body); draw(av.parts.bottom, 6, botC, topC); draw(av.parts.top, 5, topC, botC); draw(av.parts.shoe, 7, topC, null, lk.tex.shoe);
    if (main) draw(av.parts.eye, 2, [1, 1, 1], null, lk.tex.eye);
    if (main) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
    if (av.parts.hair && lk.tex.hair) draw(av.parts.hair, 4, hairC, null, lk.tex.hair); if (av.parts.bun) draw(av.parts.bun, 4, hairC, null, lk.tex.hair);
    if (main) {
      gl.depthMask(false); draw(av.parts.brow, 3, hairC, null, lk.tex.brow); draw(av.parts.lash, 3, [0.09, 0.06, 0.06], null, lk.tex.lash);
      for (const t of things) if (t.clear) { set(prog, 'alpha', t.clear); draw(propVao[t.mesh], 0, t.col, null, null, t.rough, t.M); }
      if (scene.floor !== false) { set(prog, 'alpha', scene.dark ? 1.35 : 0.95); draw(propVao.floor, 8, [0, 0, 0], null, null, 1, [1.7 * k, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1.7 * k, 0, at[0], 0.0006, at[2], 1]); }
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
  };
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadow.f); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); pass(P.depth, false); gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, cv.height - h, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, cv.height - h, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); pass(P.main, true); gl.disable(gl.SCISSOR_TEST); gl.bindVertexArray(null);
  return { canvas: cv, sol, VP, k, rig: av.rig };
}
// Recopie dans un canvas de la page
export function paint(target, scene) {
  const w = target.width; const h = target.height; const r = render(scene, w, h); if (!r) return null; const g = target.getContext('2d'); g.clearRect(0, 0, w, h); g.drawImage(r.canvas, 0, 0, w, h, 0, 0, w, h); return r;
}
export const project = (r, p, w, h) => { const [x, y, z] = p; const m = r.VP; const q = [0, 1, 3].map((i) => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]); return [((q[0] / q[2]) * 0.5 + 0.5) * w, (0.5 - (q[1] / q[2]) * 0.5) * h]; };
