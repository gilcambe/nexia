// Ângulo entre três pontos (vértice no meio), em graus inteiros de 0 a 180. Usado na correção de
// técnica: o coach toca quadril, joelho e tornozelo e vê o ângulo do joelho. Puro.
export interface Ponto { x: number; y: number }
export function anguloEntre(a: Ponto, v: Ponto, b: Ponto): number {
  const ax = a.x - v.x; const ay = a.y - v.y;
  const bx = b.x - v.x; const by = b.y - v.y;
  const na = Math.hypot(ax, ay); const nb = Math.hypot(bx, by);
  if (!na || !nb) return 0;
  const cos = Math.max(-1, Math.min(1, (ax * bx + ay * by) / (na * nb)));
  return Math.round((Math.acos(cos) * 180) / Math.PI);
}
