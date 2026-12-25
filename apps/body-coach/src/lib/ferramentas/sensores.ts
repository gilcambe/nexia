// Sensores do celular (25/12/2026), tudo no aparelho: repetições pelo movimento do braço, batimentos pelo dedo na câmera
// e hora de parar a série (repetições ficando lentas).
/** Conta repetições em um sinal de movimento (gravidade em um eixo): sobe e desce com folga, sem contar tremida. */
export class ContadorMovimento {
  reps = 0; private suave: [number, number, number] | null = null; private min = [0, 0, 0]; private max = [0, 0, 0]; private lado = 0; private ultima = 0; private eixo = 0;
  private amplitude: number; private minimoMs: number;
  constructor(amplitude = 3.2, minimoMs = 700) { this.amplitude = amplitude; this.minimoMs = minimoMs; }
  leitura(x: number, y: number, z: number, t: number): boolean {
    const v = [x, y, z]; if (!this.suave) { this.suave = [x, y, z]; this.min = [...v]; this.max = [...v]; this.ultima = t; return false; }
    for (let i = 0; i < 3; i += 1) { const s = this.suave[i] + (v[i] - this.suave[i]) * 0.18; this.suave[i] = s; this.min[i] = Math.min(this.min[i] + 0.004, s); this.max[i] = Math.max(this.max[i] - 0.004, s); }
    const faixa = this.max.map((m, i) => m - this.min[i]); const melhor = faixa.indexOf(Math.max(...faixa));
    if (faixa[melhor] > faixa[this.eixo] * 1.35) { this.eixo = melhor; this.lado = 0; }
    const f = faixa[this.eixo]; if (f < this.amplitude) return false;
    const p = (this.suave[this.eixo] - this.min[this.eixo]) / f;
    if (this.lado === 0) { this.lado = p > 0.5 ? 1 : -1; return false; }
    if (this.lado === 1 && p < 0.28) { this.lado = -1; return this.meia(t); }
    if (this.lado === -1 && p > 0.72) { this.lado = 1; return this.meia(t); }
    return false;
  }
  private meias = 0;
  private meia(t: number): boolean { this.meias += 1; if (this.meias % 2 || t - this.ultima < this.minimoMs) return false; this.ultima = t; this.reps += 1; return true; }
}

/** Batimentos (bpm) pela cor do dedo na câmera. `amostras`: [tempo em ms, vermelho médio]. null = sinal ruim. */
export function bpmDoDedo(amostras: [number, number][]): { bpm: number; certeza: number } | null {
  if (amostras.length < 90) return null;
  const t0 = amostras[0][0]; const dur = (amostras[amostras.length - 1][0] - t0) / 1000; if (dur < 7) return null;
  const fs = 30; const n = Math.floor(dur * fs); const s = new Float64Array(n); let j = 0;
  for (let i = 0; i < n; i += 1) { const t = t0 + (i * 1000) / fs; while (j < amostras.length - 2 && amostras[j + 1][0] < t) j += 1; const [a, va] = amostras[j]; const [b, vb] = amostras[j + 1]; s[i] = b === a ? va : va + ((vb - va) * (t - a)) / (b - a); }
  const media = (i: number, r: number) => { let x = 0; let c = 0; for (let k = Math.max(0, i - r); k <= Math.min(n - 1, i + r); k += 1) { x += s[k]; c += 1; } return x / c; };
  const f = Array.from({ length: n }, (_, i) => media(i, 2) - media(i, 18)); const e = f.reduce((a, x) => a + x * x, 0) / n; if (e < 1e-4) return null;
  const ac = (lag: number) => { let x = 0; let na = 0; let nb = 0; for (let i = 0; i + lag < n; i += 1) { x += f[i] * f[i + lag]; na += f[i] ** 2; nb += f[i + lag] ** 2; } return x / Math.sqrt(na * nb || 1); };
  let m = { lag: 0, v: 0 }; const vs: number[] = []; const l0 = Math.floor((fs * 60) / 190); const l1 = Math.ceil((fs * 60) / 42);
  for (let l = l0; l <= l1; l += 1) { vs[l] = ac(l); if (vs[l] > m.v) m = { lag: l, v: vs[l] }; }
  // O dobro do período também combina: fica com o menor pico quase tão bom quanto o melhor.
  for (let l = l0 + 1; l < m.lag * 0.7; l += 1) if (vs[l] > m.v * 0.88 && vs[l] >= vs[l - 1] && vs[l] >= (vs[l + 1] ?? 0)) { m = { lag: l, v: vs[l] }; break; }
  if (m.v < 0.45 || !m.lag) return null;
  const a = vs[m.lag - 1] ?? m.v; const c = vs[m.lag + 1] ?? m.v; const d = a - 2 * m.v + c; const ajuste = d ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / d)) : 0;
  return { bpm: Math.round((60 * fs) / (m.lag + ajuste)), certeza: Math.round(m.v * 100) };
}

/** Quanto a velocidade caiu em relação à melhor das 3 primeiras repetições (0 a 1). Aproximado: usa o tempo de cada uma. */
export function quedaDeRitmo(tempos: number[]): number { if (tempos.length < 4) return 0; const melhor = Math.min(...tempos.slice(0, 3)); const agora = (tempos[tempos.length - 1] + tempos[tempos.length - 2]) / 2; return Math.max(0, 1 - melhor / agora); }
export const horaDeParar = (tempos: number[], limite = 0.35) => quedaDeRitmo(tempos) >= limite;
