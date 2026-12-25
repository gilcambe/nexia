// A pessoa vira personagem (25/12/2026), tudo dentro do celular: recorta com o MediaPipe, pinta em estilo de jogo e guarda pronto para o pintor.
// Cada quadro sai com a pintura em cima (640x720) e a máscara embaixo (640x240), o mesmo formato dos movimentos do app.
const WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
const MODELO = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite';
type Mascara = { width: number; height: number; getAsFloat32Array: () => Float32Array }; type Recortador = { segment: (i: TexImageSource) => { confidenceMasks?: Mascara[]; close: () => void } };
let carga: Promise<Recortador> | null = null;
function recortador(): Promise<Recortador> {
  carga ??= (async () => { const { FilesetResolver, ImageSegmenter } = await import('@mediapipe/tasks-vision'); const f = await FilesetResolver.forVisionTasks(WASM); const c = (delegate: 'GPU' | 'CPU') => ImageSegmenter.createFromOptions(f, { baseOptions: { modelAssetPath: MODELO, delegate }, runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false }); return (await c('GPU').catch(() => c('CPU'))) as unknown as Recortador; })().catch((e) => { carga = null; throw e; });
  return carga;
}
export interface Caixa { x: number; y: number; w: number; h: number }
export interface Rosto { x: number; y: number; h: number } // centro e altura, de 0 a 1, dentro do quadro pintado
const L = 256; const A = 288;
/** Pessoa e rosto na máscara; null quando ninguém aparece direito. Puro. */
export function medirPessoa(pessoa: Float32Array, rosto: Float32Array, w: number, h: number): { pessoa: Caixa; rosto: Caixa | null; parte: number } | null {
  const cx = (m: Float32Array, min: number): { c: Caixa; n: number } | null => { const col = new Uint32Array(w); const lin = new Uint32Array(h); let n = 0; for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (m[y * w + x] > 0.5) { col[x] += 1; lin[y] += 1; n += 1; } if (n < w * h * min) return null; const lim = (a: Uint32Array, t: number): [number, number] => { let i = 0; let j = a.length - 1; while (i < j && a[i] < t) i += 1; while (j > i && a[j] < t) j -= 1; return [i, j + 1]; }; const [x0, x1] = lim(col, h * 0.012); const [y0, y1] = lim(lin, w * 0.012); return { c: { x: x0 / w, y: y0 / h, w: (x1 - x0) / w, h: (y1 - y0) / h }, n }; };
  const p = cx(pessoa, 0.03); if (!p) return null; const r = cx(rosto, 0.0008); return { pessoa: p.c, rosto: r?.c ?? null, parte: p.n / (w * h) };
}
/** Corte 8:9 em volta da pessoa. Na foto, da cabeça ao quadril; no vídeo, o corpo todo. Puro. */
export function corte(p: Caixa, r: Caixa | null, iw: number, ih: number, corpoTodo: boolean): Caixa {
  const topo = p.y * ih; let h = (p.h * ih) * 1.1; if (!corpoTodo && r) h = Math.min(h, r.h * ih * 5.2); h = Math.max(h, corpoTodo ? (p.w * iw * 1.12 * 9) / 8 : 40); const w = (h * 8) / 9; const y = Math.max(0, Math.min(topo - h * 0.09, ih - h)); const meio = (!corpoTodo && r ? (r.x + r.w / 2) * 0.5 + (p.x + p.w / 2) * 0.5 : p.x + p.w / 2) * iw;
  return { x: meio - w / 2, y: h > ih ? ih - h : y, w, h };
}
const V = '#version 300 es\nin vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0,1);}'; const CAB = '#version 300 es\nprecision highp float;in vec2 u;out vec4 o;const vec2 px=vec2(1./640.,1./720.);\n';
const TINTA = `${CAB}uniform sampler2D t,m;void main(){float R=mix(4.5,1.8,smoothstep(.2,.7,texture(m,u).g));vec3 mm[8];vec3 s2[8];float ww[8];for(int i=0;i<8;i++){mm[i]=vec3(0);s2[i]=vec3(0);ww[i]=0.;}
for(int y=-4;y<=4;y++)for(int x=-4;x<=4;x++){vec2 d=vec2(x,y)/4.;float r=length(d);if(r>1.01)continue;vec3 k=texture(t,u+d*R*px).rgb;float a=atan(d.y,d.x)/6.28318+.5;for(int i=0;i<8;i++){float da=abs(fract(a-float(i)/8.+.5)-.5);float w=r<.01?.125:max(0.,1.-da*6.)*exp(-r*r*1.5);mm[i]+=k*w;s2[i]+=k*k*w;ww[i]+=w;}}
vec3 r=vec3(0);float tw=0.;for(int i=0;i<8;i++){vec3 a=mm[i]/ww[i];vec3 v=abs(s2[i]/ww[i]-a*a);float w=max(1e-9,1./(1.+pow(255.*sqrt(v.r+v.g+v.b)*.35,6.)));r+=a*w;tw+=w;}o=vec4(r/tw,1);}`;
const JUNTA = `${CAB}uniform sampler2D t,m;uniform float g;float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
float bl(vec2 q,float s){float a=0.,w=0.;for(int y=-3;y<=3;y++)for(int x=-3;x<=3;x++){vec2 d=vec2(x,y);float k=exp(-dot(d,d)/(2.*s*s));a+=lu(texture(t,q+d*px).rgb)*k;w+=k;}return a/w;}
void main(){float Y=1.-u.y;if(Y<.75){vec2 q=vec2(u.x,1.-Y/.75);vec3 c=pow(texture(t,q).rgb,vec3(g));float f=texture(m,q).g;float d=bl(q,.9)-.98*bl(q,2.2);c*=1.-smoothstep(-.004,-.03,d-.004)*mix(.85,.7,f);o=vec4(c,1);}else{vec2 q=vec2(clamp((fract(u.x*3.)-.02)/.96,0.,1.),1.-clamp(((Y-.75)*4.-.02)/.96,0.,1.));o=vec4(vec3(texture(m,q).r),1);}}`;
function estudio() {
  const cv = document.createElement('canvas'); cv.width = 640; cv.height = 960; const g = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false }); if (!g) throw new Error('sem-3d');
  const prog = (s: string) => { const p = g.createProgram()!; for (const [t, x] of [[g.VERTEX_SHADER, V], [g.FRAGMENT_SHADER, s]] as [number, string][]) { const h = g.createShader(t)!; g.shaderSource(h, x); g.compileShader(h); g.attachShader(p, h); } g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error('sem-3d'); return p; };
  const [pt, pj] = [prog(TINTA), prog(JUNTA)]; g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const tex = () => { const t = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, t); for (const [a, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, v); return t; };
  const alvo = () => { const t = tex(); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 640, 720, 0, g.RGBA, g.UNSIGNED_BYTE, null); const f = g.createFramebuffer()!; g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return { t, f }; };
  const [foto, masc, a, b] = [tex(), tex(), alvo(), alvo()];
  const passa = (p: WebGLProgram, f: WebGLFramebuffer | null, h: number, t: WebGLTexture, gama?: number) => { g.useProgram(p); g.bindFramebuffer(g.FRAMEBUFFER, f); g.viewport(0, 0, 640, h); [t, masc].forEach((x, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, x); g.uniform1i(g.getUniformLocation(p, i ? 'm' : 't'), i); }); if (gama) g.uniform1f(g.getUniformLocation(p, 'g'), gama); g.drawArrays(g.TRIANGLES, 0, 3); };
  return { cv, pinta: (img: HTMLCanvasElement, m: Uint8Array, gama: number) => { g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, masc); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, L, A, 0, g.RGBA, g.UNSIGNED_BYTE, m); g.bindTexture(g.TEXTURE_2D, foto); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img); passa(pt, a.f, 720, foto); passa(pt, b.f, 720, a.t); passa(pj, null, 960, b.t, gama); }, fechar: () => g.getExtension('WEBGL_lose_context')?.loseContext() };
}
const tela = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function mascaras(r: Recortador, c: HTMLCanvasElement): { p: Float32Array; f: Float32Array; pele: Float32Array; w: number; h: number } { const s = r.segment(c); const m = s.confidenceMasks!; const [w, h] = [m[0].width, m[0].height]; const x = m.map((k) => k.getAsFloat32Array().slice()); s.close(); const p = new Float32Array(w * h); for (let i = 0; i < p.length; i += 1) p[i] = 1 - x[0][i]; return { p, f: x[3], pele: x[2], w, h }; }
/** Só a maior pessoa: tira gente e manchas do fundo. Puro. */
export function maiorPedaco(m: Float32Array, w: number, h: number, corteMin = 0.35): Float32Array {
  const id = new Int32Array(w * h); const tam = [0]; const pilha: number[] = []; for (let i = 0; i < id.length; i += 1) { if (id[i] || m[i] < corteMin) continue; const k = tam.length; let n = 0; pilha.push(i); id[i] = k; while (pilha.length) { const q = pilha.pop()!; n += 1; const x = q % w; for (const v of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (v >= 0 && v < id.length && !id[v] && m[v] >= corteMin) { id[v] = k; pilha.push(v); } } tam.push(n); }
  let mx = 1; tam.forEach((n, i) => { if (n > tam[mx]) mx = i; }); return m.map((v, i) => (id[i] === mx ? v : 0));
}
function preparar(r: Recortador, fonte: CanvasImageSource, cx: Caixa, ant: Float32Array | null) {
  const c = tela(640, 720); const x = c.getContext('2d', { willReadFrequently: true })!; x.fillStyle = '#777'; x.fillRect(0, 0, 640, 720); const k = 640 / cx.w; x.setTransform(k, 0, 0, k, -cx.x * k, -cx.y * k); x.drawImage(fonte, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0);
  const s = tela(L, A); s.getContext('2d')!.drawImage(c, 0, 0, L, A); const m = mascaras(r, s); let p = maiorPedaco(m.p, m.w, m.h); const mudou = p; if (ant) p = p.map((v, i) => v * 0.72 + ant[i] * 0.28); const d = new Uint8Array(L * A * 4); for (let i = 0; i < L * A; i += 1) { d[i * 4] = Math.min(1, p[i]) * 255; d[i * 4 + 1] = m.f[i] * 255; d[i * 4 + 3] = 255; }
  return { c, x, d, p: mudou, m };
}
/** Clareia ou escurece para a pele ficar sempre bem iluminada. */
function gama(x: CanvasRenderingContext2D, m: { f: Float32Array; pele: Float32Array }): number { const d = x.getImageData(0, 0, 640, 720).data; const l: number[] = []; for (let y = 0; y < A; y += 3) for (let z = 0; z < L; z += 3) { const i = y * L + z; if (m.f[i] < 0.6 && m.pele[i] < 0.6) continue; const q = (Math.floor(y * 2.5) * 640 + Math.floor(z * 2.5)) * 4; l.push((d[q] * 0.3 + d[q + 1] * 0.59 + d[q + 2] * 0.11) / 255); } if (l.length < 20) return 1; l.sort((a, b) => a - b); const med = Math.min(0.9, Math.max(0.08, l[l.length >> 1])); return Math.min(1.35, Math.max(0.6, Math.log(Math.min(0.62, Math.max(0.36, med * 1.1))) / Math.log(med))); }
const blob = (c: HTMLCanvasElement, q: number) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('imagem'))), 'image/jpeg', q));
const NINGUEM = 'Não achei a pessoa. Use uma foto com luz boa, só você, da cintura para cima.';
export async function fotoParaPersonagem(arq: Blob): Promise<{ img: string; rosto: Rosto | null }> {
  const u = URL.createObjectURL(arq); const est = estudio(); try {
    const [r, im] = await Promise.all([recortador(), new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Não consegui abrir essa foto.')); i.src = u; })]);
    const k = Math.min(1, 1400 / Math.max(im.width, im.height)); const c = tela(Math.round(im.width * k), Math.round(im.height * k)); c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height); const s = tela(L, A); s.getContext('2d')!.drawImage(c, 0, 0, L, A); const m = mascaras(r, s); const p = medirPessoa(maiorPedaco(m.p, m.w, m.h), m.f, m.w, m.h); if (!p) throw new Error(NINGUEM);
    const q = preparar(r, c, corte(p.pessoa, p.rosto, c.width, c.height, false), null); est.pinta(q.c, q.d, gama(q.x, q.m)); const ro = medirPessoa(q.p, q.m.f, L, A)?.rosto ?? null;
    let img = ''; for (const z of [0.86, 0.75, 0.6, 0.45]) { img = est.cv.toDataURL('image/jpeg', z); if (img.length < 230_000) break; } return { img, rosto: ro ? { x: ro.x + ro.w / 2, y: ro.y + ro.h / 2, h: ro.h } : null };
  } finally { URL.revokeObjectURL(u); est.fechar(); }
}
/** Melhor pedaço para repetir sem tranco: o par de quadros mais parecido. Puro. */
export function melhorVolta(q: Float32Array[], min: number): { de: number; ate: number; dif: number } { let m = { de: 0, ate: q.length, dif: Infinity }; for (let a = 0; a < q.length - min; a += 1) for (let b = a + min; b < q.length; b += 1) { let s = 0; for (let k = 0; k < 2; k += 1) { const [x, y] = [q[a + k], q[b + k]]; if (!x || !y) { s = Infinity; break; } for (let i = 0; i < x.length; i += 1) s += (x[i] - y[i]) ** 2; } if (s < m.dif) m = { de: a, ate: b, dif: s }; } if (Number.isFinite(m.dif)) m.dif = Math.sqrt(m.dif / (2 * q[0].length)); return m; }
export interface Clipe { fps: number; quadros: Blob[]; vaiVolta: boolean }
export const FPS_CLIPE = 14;
export async function videoParaPersonagem(arq: Blob, aviso: (parte: number) => void): Promise<Clipe> {
  const u = URL.createObjectURL(arq); const est = estudio(); const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = u;
  try {
    const [r] = await Promise.all([recortador(), new Promise<void>((ok, no) => { v.onloadeddata = () => ok(); v.onerror = () => no(new Error('Não consegui abrir esse vídeo.')); })]);
    let dur = v.duration; if (!Number.isFinite(dur)) { v.currentTime = 1e7; await new Promise<void>((ok) => { v.onseeked = () => ok(); setTimeout(ok, 1500); }); dur = Number.isFinite(v.duration) ? v.duration : v.currentTime; } if (!(dur > 0.8)) throw new Error('O vídeo ficou curto. Grave uns 4 segundos.');
    const ini = dur > 6 ? Math.min(1, dur * 0.1) : 0; const n = Math.floor(Math.min(4.2, dur - ini - 0.05) * FPS_CLIPE); const ir = (t: number) => new Promise<void>((ok) => { const f = () => { clearTimeout(id); ok(); }; const id = setTimeout(f, 1200); v.onseeked = f; v.currentTime = t; });
    const [iw, ih] = [v.videoWidth, v.videoHeight]; const s = tela(L, A); const sx = s.getContext('2d')!; const un: Caixa[] = []; for (const z of [0.05, 0.3, 0.55, 0.8]) { await ir(ini + (n / FPS_CLIPE) * z); sx.drawImage(v, 0, 0, L, A); const m = mascaras(r, s); const p = medirPessoa(maiorPedaco(m.p, m.w, m.h), m.f, m.w, m.h); if (p) un.push(p.pessoa); } if (un.length < 2) throw new Error('Não achei a pessoa no vídeo. Deixe o corpo inteiro na tela, com luz boa.');
    const x0 = Math.min(...un.map((c) => c.x)); const y0 = Math.min(...un.map((c) => c.y)); const cx = corte({ x: x0, y: y0, w: Math.max(...un.map((c) => c.x + c.w)) - x0, h: Math.max(...un.map((c) => c.y + c.h)) - y0 }, null, iw, ih, true);
    const quadros: Blob[] = []; const mini: Float32Array[] = []; let ant: Float32Array | null = null; let g = 0;
    for (let i = 0; i < n; i += 1) { await ir(ini + i / FPS_CLIPE); const q = preparar(r, v, cx, ant); ant = q.p; if (!g) g = gama(q.x, q.m); est.pinta(q.c, q.d, g); quadros.push(await blob(est.cv, 0.72)); const f = new Float32Array(32 * 36); for (let y = 0; y < 36; y += 1) for (let x = 0; x < 32; x += 1) f[y * 32 + x] = q.p[y * 8 * L + x * 8]; mini.push(f); aviso((i + 1) / n); }
    const b = melhorVolta(mini, Math.min(n - 3, Math.round(FPS_CLIPE * 1.2))); const bom = b.dif < 0.16; return { fps: FPS_CLIPE, quadros: bom ? quadros.slice(b.de, b.ate) : quadros, vaiVolta: !bom };
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(u); est.fechar(); }
}
