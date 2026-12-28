// Coach por voz durante o treino: fala o exercício, a carga sugerida, conta o descanso e incentiva.
// Usa a voz do próprio celular (grátis, funciona sem internet). O aluno liga e desliga.

const CHAVE = 'bc_voz_coach';

export function vozLigada(): boolean {
  try { return localStorage.getItem(CHAVE) === '1'; } catch { return false; }
}
export function definirVoz(ligada: boolean) {
  try { localStorage.setItem(CHAVE, ligada ? '1' : '0'); } catch { /* sem armazenamento */ }
}
export const vozDisponivel = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

// Estilo do coach por voz (14/12/2026): o aluno escolhe como quer ser incentivado.
export type EstiloVoz = 'calmo' | 'motivador' | 'sargento';
export const ESTILOS_VOZ: { id: EstiloVoz; nome: string; desc: string; rate: number; pitch: number; exemplo: string }[] = [
  { id: 'calmo', nome: 'Calmo', desc: 'Voz tranquila, incentivo leve', rate: 0.95, pitch: 0.95, exemplo: 'Muito bem. Respire fundo e recupere com calma.' },
  { id: 'motivador', nome: 'Motivador', desc: 'Animado e positivo (padrão)', rate: 1.05, pitch: 1.05, exemplo: 'Boa! Mandou bem, série no bolso!' },
  { id: 'sargento', nome: 'Sargento', desc: 'Firme e direto, sem moleza', rate: 1.15, pitch: 0.85, exemplo: 'Isso! Sem moleza. Recupera e volta mais forte!' },
];
const CHAVE_ESTILO = 'bc_voz_estilo';
export function estiloVoz(): EstiloVoz {
  try { const e = localStorage.getItem(CHAVE_ESTILO); return e === 'calmo' || e === 'sargento' ? e : 'motivador'; } catch { return 'motivador'; }
}
export function definirEstiloVoz(e: EstiloVoz) {
  try { localStorage.setItem(CHAVE_ESTILO, e); } catch { /* sem armazenamento */ }
}

export function falar(texto: string, forcar = false) {
  if ((!forcar && !vozLigada()) || !vozDisponivel()) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = 'pt-BR';
    const est = ESTILOS_VOZ.find((x) => x.id === estiloVoz()) ?? ESTILOS_VOZ[1];
    u.rate = est.rate;
    u.pitch = est.pitch;
    const voz = window.speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith('pt'));
    if (voz) u.voice = voz;
    window.speechSynthesis.speak(u);
  } catch { /* sem voz */ }
}

const kg = (n: number) => `${String(n).replace('.', ',')} quilos`;

export function fraseExercicio(nome: string, series: number, reps: string, sugestao?: { weight: number; reps: number } | null): string {
  const base = `Agora: ${nome}. ${series} séries de ${reps.replace(/\s*[-–]\s*/, ' a ')} repetições.`;
  return sugestao ? `${base} Sugestão de carga: ${kg(sugestao.weight)}.` : base;
}

const INCENTIVOS_POR_ESTILO: Record<EstiloVoz, string[]> = {
  motivador: ['Boa! Mandou bem.', 'Isso aí, série no bolso.', 'Excelente execução.', 'Forte! Respira e recupera.', 'Mais uma vencida.', 'Show! Foco na próxima.'],
  calmo: ['Muito bem.', 'Boa série. Respire com calma.', 'Execução tranquila e firme.', 'Isso. Recupere devagar.', 'Mais uma feita, sem pressa.', 'Ótimo. Foco na respiração.'],
  sargento: ['Isso! Sem moleza!', 'Feito! Agora recupera e volta mais forte!', 'É assim que se treina!', 'Não amolece agora!', 'Mais uma! Quem treina sério colhe!', 'Bora! Cabeça na próxima!'],
};

export function fraseSerie(n: number, total: number, carga: number, reps: number, recorde: boolean, descansoSeg: number): string {
  const lista = INCENTIVOS_POR_ESTILO[estiloVoz()];
  const inc = recorde ? 'Recorde pessoal! Parabéns!' : lista[(n + reps) % lista.length];
  const resta = total - n;
  const proxima = resta > 0 ? `Falta${resta > 1 ? 'm' : ''} ${resta} ${resta > 1 ? 'séries' : 'série'}.` : 'Última série feita deste exercício.';
  return `${inc} ${kg(carga)} vezes ${reps}. ${proxima} Descanso de ${descansoSeg} segundos.`;
}

export function fraseDescanso(seg: number): string | null {
  if (seg === 10) return 'Dez segundos. Prepare-se.';
  if (seg === 3) return 'Três, dois, um.';
  return null;
}
export const FRASE_FIM_DESCANSO = 'Bora! Próxima série.';
export const fraseFim = (min: number, kcal: number) => `Treino concluído! ${min} minutos e cerca de ${kcal} calorias. Você é constância pura.`;
