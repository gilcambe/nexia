// Movimentos do avatar (25/12/2026): cada um é um vídeo curto de uma pessoa real, em public/avatar/{sexo}-{movimento}.mp4.
export type SexoAvatar = 'm' | 'f';
export type Movimento = 'caminhada' | 'corrida' | 'rua' | 'bike' | 'remo' | 'corda' | 'kettlebell' | 'naval' | 'boxe' | 'agachamento' | 'afundo' | 'flexao' | 'rosca' | 'desenvolvimento' | 'parado' | 'vitoria';
// met = gasto médio em ritmo moderado (Compêndio de Atividades Físicas); só os de cardio têm.
export const MOVIMENTOS: { id: Movimento; nome: string; so?: SexoAvatar; met?: number }[] = [
  { id: 'corrida', nome: 'Corrida na esteira', met: 9 }, { id: 'caminhada', nome: 'Caminhada', met: 3.8 }, { id: 'rua', nome: 'Corrida na rua', met: 9 },
  { id: 'bike', nome: 'Bicicleta', met: 6.8 }, { id: 'remo', nome: 'Remo', met: 7 }, { id: 'corda', nome: 'Pular corda', met: 11 }, { id: 'boxe', nome: 'Boxe', met: 7.8 },
  { id: 'kettlebell', nome: 'Kettlebell', met: 9 }, { id: 'naval', nome: 'Corda naval', so: 'm', met: 8 },
  { id: 'agachamento', nome: 'Agachamento', so: 'f' }, { id: 'afundo', nome: 'Afundo', so: 'f' }, { id: 'flexao', nome: 'Flexão', so: 'm' }, { id: 'rosca', nome: 'Rosca com halter', so: 'm' },
  { id: 'desenvolvimento', nome: 'Desenvolvimento' }, { id: 'parado', nome: 'Descanso' }, { id: 'vitoria', nome: 'Meta batida' },
];
/** Nome do arquivo: o do sexo da pessoa; quando só existe um vídeo do exercício, usa esse. */
export function clipe(m: Movimento, sexo: SexoAvatar): string { return `${MOVIMENTOS.find((x) => x.id === m)?.so ?? sexo}-${m}`; }
export const CARDIOS = (sexo: SexoAvatar) => MOVIMENTOS.filter((m) => m.met && (!m.so || m.so === sexo));
