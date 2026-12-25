// Pinta o vídeo do movimento na hora (25/12/2026). O vídeo traz a luz e o traço em cima (640x720) e, embaixo, três máscaras: pessoa, pele e cabelo.
// Assim o mesmo arquivo serve para qualquer pele, roupa, cabelo e cenário.
import type { Pele } from '@/lib/avaliacao/avatar';
export interface Tinta { pele: Pele; roupa: string; cabelo: string; real: number; parado?: boolean }
const PELE: Record<Pele, [number[], number[], number[], number[]]> = {
  clara: [[0.36, 0.12, 0.16], [0.78, 0.40, 0.30], [0.98, 0.69, 0.50], [1, 0.90, 0.74]], media: [[0.26, 0.08, 0.13], [0.64, 0.28, 0.17], [0.92, 0.56, 0.34], [1, 0.82, 0.60]],
  morena: [[0.18, 0.06, 0.11], [0.45, 0.19, 0.13], [0.72, 0.39, 0.23], [0.95, 0.68, 0.45]], negra: [[0.10, 0.04, 0.08], [0.28, 0.12, 0.10], [0.49, 0.25, 0.16], [0.80, 0.51, 0.33]],
};
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const V = '#version 300 es\nin vec2 p;out vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}';
const F = `#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D t,cena;uniform vec3 s0,s1,s2,s3,r,c;uniform float real,tempo,anda;
float luz(vec2 q){return texture(t,vec2(q.x,q.y*.75)).r;}
float masc(float k,vec2 q){return texture(t,vec2((k+.02+clamp(q.x,0.,1.)*.96)/3.,.75+.25*(.02+clamp(q.y,0.,1.)*.96))).r;}
vec3 rampa(float x,vec3 a,vec3 b,vec3 d,vec3 e){return x<.40?mix(a,b,smoothstep(.20,.34,x)):x<.62?mix(b,d,smoothstep(.42,.54,x)):mix(d,e,smoothstep(.70,.84,x));}
void main(){float l=luz(u);vec2 px=vec2(1./640.,1./720.);float m=masc(0.,u);float P=smoothstep(.40,.62,m);float sk=masc(1.,u),h=masc(2.,u),ro=max(0.,m-sk-h);
sk=smoothstep(.25,.75,sk/(m+.001));h=smoothstep(.25,.75,h/(m+.001));ro=max(0.,1.-sk-h);
vec3 pes=rampa(l,s0,s1,s2,s3)*sk+rampa(l,c*.25,c*.7,c*1.25,c*1.7+.12)*h+rampa(l,r*.22,r*.62,r*1.02,mix(r,vec3(1.),.55))*ro;pes/=sk+h+ro+.001;
pes*=mix(vec3(1.06,.98,.96),vec3(.92,.90,1.06),u.y);
float gE=m-masc(0.,u-vec2(10.,3.)*px),gD=m-masc(0.,u+vec2(10.,-3.)*px);pes+=vec3(1.,.55,.20)*smoothstep(.08,.5,gE)*.55+vec3(.95,.20,.75)*smoothstep(.08,.5,gD)*.45;
vec2 z=(u-.5)/1.10+.5+vec2(sin(tempo*.12)*.035,cos(tempo*.09)*.02);if(anda<.5)z=u;vec3 ce=texture(cena,z).rgb;
vec3 g=rampa(l,vec3(.05,.02,.14),mix(vec3(.45,.12,.42),vec3(.16,.07,.36),u.y),mix(vec3(.98,.42,.36),vec3(.72,.18,.52),u.y),vec3(1.,.85,.62));
vec3 f=mix(ce,mix(g,ce*(.35+1.1*l),.45),real);
vec3 k=mix(f,pes,P);float b=smoothstep(.30,.42,m)*(1.-smoothstep(.56,.68,m));float ink=max(b*.92,smoothstep(.16,.06,l)*P*.85);k=mix(k,vec3(.06,.02,.09),ink);
k*=1.-.35*pow(length((u-.5)*vec2(1.,.9)),2.)*1.6;o=vec4(k,1);}`;
export interface Pintor { cor: (t: Tinta) => void; cena: (i: TexImageSource) => void; quadro: (v: HTMLVideoElement) => void; fechar: () => void }
export function criarPintor(cv: HTMLCanvasElement): Pintor | null {
  const g = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false }); if (!g) return null; cv.width = 640; cv.height = 720;
  const p = g.createProgram()!; for (const [tp, s] of [[g.VERTEX_SHADER, V], [g.FRAGMENT_SHADER, F]] as [number, string][]) { const h = g.createShader(tp)!; g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); } g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return null; g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const tex = (n: number, nome: string) => { g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, g.createTexture()); for (const [a, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, v); g.uniform1i(g.getUniformLocation(p, nome), n); };
  tex(0, 't'); tex(1, 'cena'); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([90, 30, 90, 255])); const u = (n: string) => g.getUniformLocation(p, n); const t0 = performance.now(); g.viewport(0, 0, 640, 720);
  const por = (n: number, s: TexImageSource) => { g.activeTexture(g.TEXTURE0 + n); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, s); };
  return {
    cor: (x) => { PELE[x.pele].forEach((c, i) => g.uniform3fv(u(`s${i}`), c)); g.uniform3fv(u('r'), rgb(x.roupa)); g.uniform3fv(u('c'), rgb(x.cabelo)); g.uniform1f(u('real'), x.real); g.uniform1f(u('anda'), x.parado ? 0 : 1); },
    cena: (i) => por(1, i),
    quadro: (v) => { if (v.readyState < 2) return; por(0, v); g.uniform1f(u('tempo'), (performance.now() - t0) / 1000); g.drawArrays(g.TRIANGLES, 0, 3); },
    fechar: () => { g.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
