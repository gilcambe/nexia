// Movimentos do avatar (25/12/2026): captados de pessoas reais, em public/avatar/{sexo}-{movimento}.mp4 (ver pintor.ts).
export type SexoAvatar = 'm' | 'f';
export type Movimento = 'caminhada' | 'corrida' | 'rua' | 'bike' | 'remo' | 'corda' | 'kettlebell' | 'boxe' | 'agachamento' | 'afundo' | 'flexao' | 'rosca' | 'desenvolvimento' | 'parado' | 'vitoria';
// real = quanto do lugar filmado aparece no fundo (para não sumir com o aparelho). met = gasto médio em ritmo moderado (Compêndio de Atividades Físicas); só os de cardio têm.
export const MOVIMENTOS: { id: Movimento; nome: string; so?: SexoAvatar; met?: number; real?: number }[] = [
  { id: 'corrida', nome: 'Corrida na esteira', met: 9 }, { id: 'caminhada', nome: 'Caminhada', met: 3.8 }, { id: 'rua', nome: 'Corrida na rua', met: 9 },
  { id: 'bike', nome: 'Bicicleta', met: 6.8 }, { id: 'remo', nome: 'Remo', so: 'm', met: 7, real: 0.8 }, { id: 'corda', nome: 'Pular corda', met: 11, real: 0.35 }, { id: 'boxe', nome: 'Boxe', so: 'f', met: 7.8 },
  { id: 'kettlebell', nome: 'Kettlebell', met: 9, real: 0.25 },
  { id: 'agachamento', nome: 'Agachamento', so: 'f' }, { id: 'afundo', nome: 'Afundo', so: 'f' }, { id: 'flexao', nome: 'Flexão', so: 'm' }, { id: 'rosca', nome: 'Rosca com halter', so: 'm', real: 0.4 },
  { id: 'desenvolvimento', nome: 'Desenvolvimento', so: 'm', real: 0.4 }, { id: 'parado', nome: 'Descanso' }, { id: 'vitoria', nome: 'Meta batida', real: 0.35 },
];
/** Nome do arquivo: o do sexo da pessoa; quando só existe um vídeo do exercício, usa esse. */
export function clipe(m: Movimento, sexo: SexoAvatar): string { return `${MOVIMENTOS.find((x) => x.id === m)?.so ?? sexo}-${m}`; }
export const CARDIOS = (sexo: SexoAvatar) => MOVIMENTOS.filter((m) => m.met && (!m.so || m.so === sexo));
