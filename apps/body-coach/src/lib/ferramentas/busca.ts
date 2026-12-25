// Procurar qualquer função do app pelo nome, pela descrição ou por palavras do dia a dia (24/12/2026).
export interface Achavel { to: string; nome: string; desc: string; icone: string }

const limpo = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Palavras que as pessoas usam e que não estão no nome da ferramenta.
const OUTRAS: Record<string, string> = {
  '/ferramentas/trocar-app': 'mfit hevy strong tecnofit trainerize importar migrar mudar historico cargas csv print ficha',
  '/ferramentas/dor': 'dor lesao machucado joelho ombro coluna machuquei',
  '/ferramentas/nutricionistas': 'nutri dieta crn alimentacao',
  '/ferramentas/personais': 'coach professor treinador contratar',
  '/ferramentas/raio-x': 'calorias foto comida prato',
  '/ferramentas/tv': 'televisao canal filme assistir novela futebol',
  '/ferramentas/corrida': 'correr caminhada gps rua',
  '/ferramentas/lista-compras': 'mercado feira supermercado',
  '/nutrition?aba=cardapio': 'dieta nutri pdf importar plano cardapio rodizio',
  '/ferramentas/minha-semana': 'agenda aula remarcar desmarcar pausa viagem ferias doente evento casamento calendario',
  '/ferramentas/caneta': 'ozempic mounjaro wegovy semaglutida injecao',
  '/ferramentas/consulta': 'relatorio medico nutricionista pdf duvidas',
  '/ferramentas/avatar': 'boneco 3d esteira bicicleta eliptico escada remo corda cardio',
  '/ferramentas/entretenimento': 'netflix prime amazon disney globoplay youtube spotify deezer musica filme serie podcast',
  '/ferramentas/publicar': 'instagram facebook tiktok whatsapp story reels postar compartilhar rede social linkedin',
  '/ferramentas/conexoes': 'google agenda calendario planilha excel sheets claude chatgpt meta muse gemini ia telegram integracao conectar',
  '/ferramentas/voz': 'audio coach amigo motivacao falar',
  '/ferramentas/batimento': 'coracao bpm frequencia pulso',
  '/avisos': 'lembrete notificacao alarme aviso horario agua',
};

// Telas que não são ferramentas, mas que muita gente procura.
export const ATALHOS: Achavel[] = [
  { to: '/nutrition?aba=cardapio', nome: 'Minha dieta', desc: 'Importar por PDF, foto ou texto e ver a de hoje', icone: 'ri-restaurant-line' },
  { to: '/evolution?aba=avaliacoes', nome: 'Avaliação e balança', desc: 'Importar laudo da balança, dobras e medidas', icone: 'ri-body-scan-line' },
  { to: '/evolution?aba=fotos', nome: 'Fotos da evolução', desc: 'Frente, costas e lados, mês a mês', icone: 'ri-camera-line' },
  { to: '/avisos', nome: 'Lembretes', desc: 'Refeições, água, treino e aulas', icone: 'ri-alarm-line' },
];

export function procurar(itens: Achavel[], texto: string, max = 12): Achavel[] {
  const palavras = limpo(texto).split(/\s+/).filter((p) => p.length > 1);
  if (!palavras.length) return [];
  const nota = (i: Achavel) => {
    const nome = limpo(i.nome); const resto = limpo(`${i.desc} ${OUTRAS[i.to] ?? ''}`);
    let n = 0;
    for (const p of palavras) {
      const base = p.length > 4 ? p.replace(/s$/, '') : p;
      const k = nome.split(/\W+/).some((x) => x.startsWith(base)) ? 3 : resto.split(/\W+/).some((x) => x.startsWith(base)) ? 1 : 0;
      if (!k) return 0;
      n += k;
    }
    return n;
  };
  return itens.map((i) => ({ i, n: nota(i) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).slice(0, max).map((x) => x.i);
}

const CHAVE = 'bc_ferramentas_abertas';
const VEZES = 'bc_ferramentas_vezes';
/** Quantas vezes a pessoa abriu cada ferramenta (24/12/2026): as usadas sobem, as outras ficam em "Ver todas". */
export function vezesAbertas(): Record<string, number> { try { const o = JSON.parse(localStorage.getItem(VEZES) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } }
export function ordenarPorUso<T extends { to: string }>(lista: T[], vezes: Record<string, number>, minimo = 8): { primeiras: T[]; resto: T[] } {
  const l = lista.map((x, i) => ({ x, i, n: vezes[x.to] ?? 0 })).sort((a, b) => b.n - a.n || a.i - b.i);
  const corte = Math.max(minimo, l.filter((y) => y.n > 0).length);
  return { primeiras: l.slice(0, corte).map((y) => y.x), resto: l.slice(corte).map((y) => y.x) };
}
export const MAX_RECENTES = 4;
export function recentes(): string[] {
  try { const l = JSON.parse(localStorage.getItem(CHAVE) || '[]'); return Array.isArray(l) ? l.filter((x) => typeof x === 'string') : []; } catch { return []; }
}
export function abriu(to: string) {
  try { const v = vezesAbertas(); localStorage.setItem(VEZES, JSON.stringify({ ...v, [to]: (v[to] ?? 0) + 1 })); } catch { /* sem armazenamento */ }
  try { localStorage.setItem(CHAVE, JSON.stringify([to, ...recentes().filter((x) => x !== to)].slice(0, MAX_RECENTES))); } catch { /* sem armazenamento */ }
}
