// Clipe de vídeo real do atleta por sexo e movimento (public/avatar-real/<base>-<id>.mp4).
// Movimento sem clipe próprio cai no parado (idle <base>). Masculino (nexia-m) tem 'cansado'; feminino (kernex-f) ainda não.
import type { Movimento } from './movimentos';

export type MovClipe = Movimento | 'supino';

export const CLIPES_M = new Set<string>(['corrida', 'caminhada', 'polichinelo', 'burpee', 'boxe', 'bike', 'corda', 'remo', 'agachamento', 'flexao', 'rosca', 'desenvolvimento', 'supino', 'vitoria', 'cansado']);
export const CLIPES_F = new Set<string>(['corrida', 'caminhada', 'polichinelo', 'burpee', 'boxe', 'bike', 'corda', 'remo', 'agachamento', 'flexao', 'rosca', 'desenvolvimento', 'supino', 'vitoria']);

/** Nome do arquivo (sem pasta nem extensão) do clipe certo para o sexo e o movimento. */
export function arquivoClipe(sexo: 'm' | 'f', mov: MovClipe): string {
  const base = sexo === 'f' ? 'kernex-f' : 'nexia-m';
  const clipes = sexo === 'f' ? CLIPES_F : CLIPES_M;
  return mov !== 'parado' && clipes.has(mov) ? `${base}-${mov}` : base;
}
