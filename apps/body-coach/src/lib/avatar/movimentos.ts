// Movimentos do atleta 3D (26/12/2026). `clipe` = movimento gravado (public/avatar3d/mov-*.glb); sem clipe, é calculado em poses.ts.
// `corpo` = gravação feita no próprio esqueleto do atleta, uma para cada sexo (public/avatar3d/corpo-m-*.json): não passa por adaptação nenhuma.
export type SexoAvatar = 'm' | 'f';
// Trocou o corpo ou a foto? Mude o nome do arquivo: o celular e a rede guardam o antigo pelo nome.
// olhos = pálpebra fechada (recorte da pintura) e onde ela fica: x, y, largura e altura de 0 a 1. O Gil não tem: os olhos ficam na sombra do boné.
export const CORPOS: Record<SexoAvatar, { corpo: string; foto: string; olhos?: string; onde?: [number, number, number, number] }> = { m: { corpo: 'm4.glb', foto: 'foto-m5.webp' }, f: { corpo: 'f4.glb', foto: 'foto-f5.webp', olhos: 'olhos-f4.png', onde: [0.0019531, 0.4931641, 0.675293, 0.3598633] } };
export type Aparelho = 'esteira' | 'bike' | 'eliptico' | 'remo' | 'corda' | 'halter' | 'kettlebell';
export type Movimento = 'corrida' | 'caminhada' | 'rua' | 'bike' | 'remo' | 'corda' | 'eliptico' | 'polichinelo' | 'burpee' | 'boxe' | 'kettlebell' | 'agachamento' | 'afundo' | 'flexao' | 'rosca' | 'desenvolvimento' | 'danca' | 'parado' | 'cansado' | 'vitoria';
// ciclo = segundos de uma repetição (só dos calculados). met = gasto médio em ritmo moderado (Compêndio de Atividades Físicas); só os de cardio têm.
export interface InfoMovimento { id: Movimento; nome: string; clipe?: string; corpo?: string; ciclo?: number; aparelho?: Aparelho; met?: number; baixo?: boolean; lado?: number }
export const MOVIMENTOS: InfoMovimento[] = [
  { id: 'corrida', nome: 'Corrida na esteira', corpo: 'corrida', aparelho: 'esteira', met: 9, lado: 0.95 }, { id: 'caminhada', nome: 'Caminhada', corpo: 'caminhada', aparelho: 'esteira', met: 3.8, lado: 0.95 }, { id: 'rua', nome: 'Corrida na rua', corpo: 'rua', met: 9, lado: 0.7 },
  { id: 'bike', nome: 'Bicicleta', ciclo: 0.8, aparelho: 'bike', met: 6.8, lado: 1.15 }, { id: 'remo', nome: 'Remo', ciclo: 2.3, aparelho: 'remo', met: 7, lado: 1.2 }, { id: 'corda', nome: 'Pular corda', ciclo: 0.5, aparelho: 'corda', met: 11, lado: 0.35 }, { id: 'eliptico', nome: 'Elíptico', ciclo: 1.1, aparelho: 'eliptico', met: 5, lado: 1.0 },
  { id: 'polichinelo', nome: 'Polichinelo', clipe: 'polichinelo', met: 7.7, lado: 0.3 }, { id: 'burpee', nome: 'Burpee', clipe: 'burpee', met: 8, lado: 1.0 }, { id: 'boxe', nome: 'Boxe', clipe: 'boxe', met: 7.8, lado: 0.5 }, { id: 'kettlebell', nome: 'Kettlebell', ciclo: 1.7, aparelho: 'kettlebell', met: 9, lado: 1.0 }, { id: 'danca', nome: 'Dança', corpo: 'danca', met: 6, lado: 0.3 },
  { id: 'agachamento', nome: 'Agachamento', ciclo: 2.8, aparelho: 'kettlebell', lado: 0.8 }, { id: 'afundo', nome: 'Afundo', ciclo: 2.8, aparelho: 'halter', lado: 1.0 }, { id: 'flexao', nome: 'Flexão', clipe: 'flexao', baixo: true, lado: 1.0 }, { id: 'rosca', nome: 'Rosca com halter', ciclo: 2.6, aparelho: 'halter', lado: 0.5 }, { id: 'desenvolvimento', nome: 'Desenvolvimento', ciclo: 2.8, aparelho: 'halter', lado: 0.4 },
  { id: 'parado', nome: 'Parado', corpo: 'parado', lado: 0.35 }, { id: 'cansado', nome: 'Descanso', corpo: 'cansado', lado: 0.5 }, { id: 'vitoria', nome: 'Meta batida', corpo: 'vitoria', lado: 0.3 },
];
export const infoDe = (m: Movimento) => MOVIMENTOS.find((x) => x.id === m)!;
export const CARDIOS = MOVIMENTOS.filter((m) => m.met);
export const FORCA = MOVIMENTOS.filter((m) => ['agachamento', 'afundo', 'flexao', 'rosca', 'desenvolvimento'].includes(m.id));
