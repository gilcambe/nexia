// Pega o nome livre de um exercício (bloco de treino pronto, estação de Hyrox) e devolve o visual
// para mostrar o EXERCÍCIO em si, e não só o cronômetro: o atleta real em vídeo quando há clipe do
// movimento, ou a foto de demonstração do banco próprio. Sem correspondência, devolve null.
import type { MovClipe } from '@/lib/avatar/clipeReal';
import { demoDoExercicio } from '@/lib/exerciseDb';

export type VisualEx = { tipo: 'video'; clipe: MovClipe } | { tipo: 'demo'; id: string } | null;

const semAcento = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Fotos de demonstração para nomes livres de HIIT/abdômen/força que não batem com o slug do banco.
const ALIAS_DEMO: [RegExp, string][] = [
  [/prancha lateral/, 'prancha-lateral'],
  [/prancha/, 'prancha'],
  [/abdominal|crunch|abdomino|\bsupra\b|\binfra\b|russian twist|\bv-?up\b|hollow|joelhos no peito|bicicleta no ar|obl[ií]qu|tor[cç][aã]o|pallof|\bcore\b|abdom/, 'abdominal-curto-no-solo'],
  [/eleva.* perna|perna.* ar|leg raise/, 'elevacao-de-pernas'],
  [/dead ?bug/, 'dead-bug'],
  [/superman|super-homem/, 'superman'],
  [/stiff|terra romeno|romanian/, 'stiff-com-halteres'],
  [/pelvic|ponte de gluteo|gluteo em ponte|elevacao de quadril/, 'elevacao-pelvica-no-solo'],
  [/remada/, 'remada-curvada-com-halteres'],
  [/\bdip\b|mergulho|nos apoios|triceps no banco|triceps na cadeira/, 'mergulho-no-banco'],
];

// Movimentos do atleta real em vídeo (clipe próprio) para nomes livres.
const CLIPE_POR_TEXTO: [RegExp, MovClipe][] = [
  [/polichinelo|jumping jack/, 'polichinelo'],
  [/burpee/, 'burpee'],
  [/\bboxe\b|soco|\bjab\b|cruzado|muay|sombra|shadow|esquiva|joelhada|cotovelada|\bluta\b|\bround\b/, 'boxe'],
  [/pular corda|\bcorda\b|jump rope/, 'corda'],
  [/\bbike\b|bicicleta ergom|ergom|pedalar|spinning|ciclismo/, 'bike'],
  [/\bremo\b|remador|ski ?erg|remar/, 'remo'],
  [/agachamento|agachar|squat|afundo|avan[cç]o|lunge|subida no banco|step ?up|sum[oô]|wall ball|\bsled\b|tren[oó]|empurrar|sentar e levantar|levantar da cadeira|senta e levanta|degrau|cadeirinha|wall sit/, 'agachamento'],
  [/flex[aã]o|flexoe|push ?up|apoio de frente|mountain climber|escalador/, 'flexao'],
  [/corrida|correr|\bcorre\b|sprint|\btiro\b|skipping|joelho alto|high knee|trote|trotar|esteira|treadmill|rodagem|escada|simulador/, 'corrida'],
  [/caminhada|marcha|caminhar|passada|\bandar\b|farmer|aquec|desaquec|volta a calma|volta à calma|\bcalma\b|soltura|recupere|recuper|inclina[cç][aã]o \d/, 'caminhada'],
  [/\brosca\b/, 'rosca'],
  [/desenvolvimento|eleva.* lateral|eleva.* frontal|\barnold\b|overhead press/, 'desenvolvimento'],
  [/supino|chest press|crucifixo|peito.* halter/, 'supino'],
];

/** Visual do exercício a partir do nome livre: vídeo do atleta, foto de demonstração, ou nada. */
export function visualExercicio(nome: string): VisualEx {
  const t = semAcento(nome);
  for (const [re, id] of ALIAS_DEMO) if (re.test(t) && demoDoExercicio(id)) return { tipo: 'demo', id };
  for (const [re, clipe] of CLIPE_POR_TEXTO) if (re.test(t)) return { tipo: 'video', clipe };
  const slug = t.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (slug && demoDoExercicio(slug)) return { tipo: 'demo', id: slug };
  return null;
}
