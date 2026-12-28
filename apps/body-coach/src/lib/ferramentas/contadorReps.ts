// Contador de repetições pela câmera: ângulo de uma articulação (MediaPipe Pose) + máquina de estados com folga.
export interface P { x: number; y: number; z?: number; visibility?: number }

export interface ExercicioCamera {
  id: string; nome: string; dica: string;
  juntas: [number, number, number][]; // [a, vértice, c] para lado esquerdo e direito
  estendido: number; // ângulo acima do qual a posição é "em cima / esticado"
  flexionado: number; // ângulo abaixo do qual a repetição foi completa
  parcial: number; // passou daqui mas não chegou ao flexionado = amplitude curta
}

export const EXERCICIOS_CAMERA: ExercicioCamera[] = [
  { id: 'agachamento', nome: 'Agachamento', dica: 'Celular no chão, de lado para você, corpo inteiro na tela.', juntas: [[23, 25, 27], [24, 26, 28]], estendido: 160, flexionado: 100, parcial: 135 },
  { id: 'flexao', nome: 'Flexão de braço', dica: 'Celular no chão, de lado, a 2 metros.', juntas: [[11, 13, 15], [12, 14, 16]], estendido: 150, flexionado: 95, parcial: 125 },
  { id: 'rosca', nome: 'Rosca bíceps', dica: 'De lado para a câmera, braço inteiro visível.', juntas: [[11, 13, 15], [12, 14, 16]], estendido: 145, flexionado: 60, parcial: 100 },
  { id: 'desenvolvimento', nome: 'Desenvolvimento de ombro', dica: 'De frente para a câmera, braços visíveis.', juntas: [[11, 13, 15], [12, 14, 16]], estendido: 150, flexionado: 95, parcial: 125 },
  { id: 'afundo', nome: 'Afundo', dica: 'De lado para a câmera, corpo inteiro na tela.', juntas: [[23, 25, 27], [24, 26, 28]], estendido: 160, flexionado: 105, parcial: 135 },
];

export function angulo(a: P, b: P, c: P): number {
  const r = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let g = Math.abs((r * 180) / Math.PI);
  if (g > 180) g = 360 - g;
  return g;
}

/** O mesmo ângulo em 3D (pontos em metros do detector): não depende de o celular estar bem de lado. */
export function angulo3d(a: P, b: P, c: P): number {
  const u = [a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0)], v = [c.x - b.x, c.y - b.y, (c.z ?? 0) - (b.z ?? 0)];
  const cos = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v) || 1);
  return (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI;
}

// Escolhe o lado mais visível e devolve o ângulo (ou null se o corpo não aparece).
export function anguloDoExercicio(ex: ExercicioCamera, pts: P[], mundo?: P[]): number | null {
  let melhor: { vis: number; ang: number } | null = null;
  for (const [a, b, c] of ex.juntas) {
    const pa = pts[a], pb = pts[b], pc = pts[c];
    if (!pa || !pb || !pc) continue;
    const vis = Math.min(pa.visibility ?? 1, pb.visibility ?? 1, pc.visibility ?? 1);
    if (vis < 0.5) continue;
    if (!melhor || vis > melhor.vis) melhor = { vis, ang: mundo?.[a] && mundo[b] && mundo[c] ? angulo3d(mundo[a], mundo[b], mundo[c]) : angulo(pa, pb, pc) };
  }
  return melhor?.ang ?? null;
}

/** Em 3D a pessoa em pé pode medir menos que o esperado: o "em cima" vira o maior ângulo dela nos últimos 8 s. A profundidade pedida quase não muda. */
export class Regua {
  private vistos: [number, number][] = [];
  ajustar(ex: ExercicioCamera, ang: number, t: number): ExercicioCamera {
    this.vistos.push([t, ang]);
    while (this.vistos.length && t - this.vistos[0][0] > 8000) this.vistos.shift();
    const topo = Math.max(ex.estendido - 30, ...this.vistos.map(([, a]) => a));
    return { ...ex, estendido: Math.min(ex.estendido, topo - 10), flexionado: Math.min(ex.flexionado + 10, topo - 45), parcial: Math.min(ex.parcial, topo - 25) };
  }
}

export interface EstadoReps { reps: number; parciais: number; fase: 'cima' | 'descendo' | 'baixo'; menor: number; aviso: string }
export const estadoInicial = (): EstadoReps => ({ reps: 0, parciais: 0, fase: 'cima', menor: 180, aviso: '' });

// Uma repetição = sair de "esticado", passar do ângulo de "flexionado" e voltar a "esticado".
export function passo(e: EstadoReps, ang: number, ex: ExercicioCamera): EstadoReps {
  const n = { ...e, menor: Math.min(e.menor, ang) };
  if (e.fase === 'cima') {
    if (ang < ex.estendido - 10) return { ...n, fase: 'descendo', menor: ang, aviso: '' };
    return n;
  }
  if (ang <= ex.flexionado) n.fase = 'baixo';
  if (ang >= ex.estendido) {
    if (n.fase === 'baixo') return { ...n, reps: e.reps + 1, fase: 'cima', menor: 180, aviso: '' };
    if (n.menor <= ex.parcial) return { ...n, parciais: e.parciais + 1, fase: 'cima', menor: 180, aviso: 'Amplitude curta: desça mais!' };
    return { ...n, fase: 'cima', menor: 180 };
  }
  return n;
}
