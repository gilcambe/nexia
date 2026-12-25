// Contas do recorte da pessoa e da repetição do movimento. Puro (testado sem navegador).
export interface Caixa { x: number; y: number; w: number; h: number }
export interface Rosto { x: number; y: number; h: number } // centro e altura, de 0 a 1, dentro do quadro pintado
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
/** Só a maior pessoa: tira gente e manchas do fundo. Puro. */
export function maiorPedaco(m: Float32Array, w: number, h: number, corteMin = 0.35): Float32Array {
  const id = new Int32Array(w * h); const tam = [0]; const pilha: number[] = []; for (let i = 0; i < id.length; i += 1) { if (id[i] || m[i] < corteMin) continue; const k = tam.length; let n = 0; pilha.push(i); id[i] = k; while (pilha.length) { const q = pilha.pop()!; n += 1; const x = q % w; for (const v of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (v >= 0 && v < id.length && !id[v] && m[v] >= corteMin) { id[v] = k; pilha.push(v); } } tam.push(n); }
  let mx = 1; tam.forEach((n, i) => { if (n > tam[mx]) mx = i; }); return m.map((v, i) => (id[i] === mx ? v : 0));
}
/** Melhor pedaço para repetir sem tranco: o par de quadros mais parecido. Puro. */
export function melhorVolta(q: Float32Array[], min: number): { de: number; ate: number; dif: number } { let m = { de: 0, ate: q.length, dif: Infinity }; for (let a = 0; a < q.length - min; a += 1) for (let b = a + min; b < q.length; b += 1) { let s = 0; for (let k = 0; k < 2; k += 1) { const [x, y] = [q[a + k], q[b + k]]; if (!x || !y) { s = Infinity; break; } for (let i = 0; i < x.length; i += 1) s += (x[i] - y[i]) ** 2; } if (s < m.dif) m = { de: a, ate: b, dif: s }; } if (Number.isFinite(m.dif)) m.dif = Math.sqrt(m.dif / (2 * q[0].length)); return m; }
