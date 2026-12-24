import type { Grupo } from './exerciseDb';
// Uma frase simples: para que serve este exercício. Pelo grupo muscular que ele trabalha.
const FRASES: Record<Grupo, string> = {
  peito: 'Fortalece o peito: empurrar portas, levantar do chão e deixar o tronco firme.', costas: 'Fortalece as costas: melhora a postura e protege a coluna no dia a dia.',
  ombros: 'Fortalece os ombros: erguer peso acima da cabeça com segurança.', biceps: 'Fortalece a frente do braço: carregar sacolas e puxar.', triceps: 'Fortalece a parte de trás do braço, que é a maior parte dele.',
  quadriceps: 'Fortalece a frente da coxa: subir escada, agachar e proteger o joelho.', posterior: 'Fortalece a parte de trás da coxa: equilibra o joelho e ajuda a correr.', gluteos: 'Fortalece o bumbum: dá força para levantar, subir e alivia a lombar.',
  panturrilha: 'Fortalece a panturrilha: ajuda a circulação e a corrida.', abdomen: 'Fortalece a barriga: firmeza em todos os outros exercícios.',
};
export const porQue = (g?: Grupo | string | null): string => (g && FRASES[g as Grupo]) || '';
