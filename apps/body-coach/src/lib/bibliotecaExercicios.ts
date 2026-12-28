// Biblioteca ampla de exercícios para o coach montar a ficha (variações por grupo muscular).
// Fica separada do banco do treino automático (exerciseDb): o app continua montando o treino sozinho
// com os exercícios que têm demonstração; aqui o coach escolhe entre muito mais variações.
// Nomes escritos pela equipe (nomes de exercício são de uso comum, sem licença de terceiros).
import { EXERCICIOS, type Equip, type Grupo } from './exerciseDb';

export interface ExercicioBiblioteca { id: string; nome: string; grupo: Grupo; equip: Equip }

const idDe = (nome: string) => nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// grupo, equipamento e nomes separados por ";"
const LISTAS: [Grupo, Equip, string][] = [
  // PEITO
  ['peito', 'barra', 'Supino inclinado com barra; Supino declinado com barra; Supino pegada fechada; Supino guilhotina; Supino com pausa; Floor press com barra'],
  ['peito', 'halter', 'Supino declinado com halteres; Crucifixo reto com halteres; Crucifixo inclinado com halteres; Crucifixo declinado com halteres; Pullover com halter; Supino com halteres pegada neutra; Supino unilateral com halter; Floor press com halteres; Squeeze press com halteres'],
  ['peito', 'maquina', 'Peck deck; Supino inclinado na máquina; Supino declinado na máquina; Supino articulado; Supino sentado na máquina convergente; Chest press unilateral'],
  ['peito', 'cabo', 'Crossover polia alta; Crossover polia baixa; Crossover polia média; Crucifixo no cabo deitado no banco; Supino no cabo em pé; Crossover unilateral'],
  ['peito', 'smith', 'Supino reto no Smith; Supino inclinado no Smith; Supino declinado no Smith'],
  ['peito', 'corpo', 'Flexão inclinada (mãos no banco); Flexão declinada (pés no banco); Flexão com pegada aberta; Flexão diamante; Flexão com joelhos apoiados; Flexão explosiva; Paralelas para peito; Flexão archer'],
  // COSTAS
  ['costas', 'barra', 'Remada curvada supinada; Remada Pendlay; Remada cavalinho (T-bar); Levantamento terra romeno; Levantamento terra sumô; Rack pull; Good morning'],
  ['costas', 'halter', 'Remada curvada com halteres; Remada serrote; Remada no banco inclinado com halteres; Pullover com halter para costas; Remada renegada; Levantamento terra com halteres'],
  ['costas', 'maquina', 'Puxada na máquina articulada; Remada articulada; Remada baixa na máquina pegada neutra; Remada cavalinho na máquina; Graviton (barra fixa assistida); Hiperextensão lombar; Remada alta na máquina'],
  ['costas', 'cabo', 'Puxada atrás da nuca; Puxada supinada; Puxada triângulo; Puxada pegada aberta; Puxada unilateral no cabo; Remada baixa pegada aberta; Remada baixa triângulo; Remada unilateral no cabo; Pulldown com corda; Remada alta no cabo'],
  ['costas', 'corpo', 'Barra fixa supinada; Barra fixa pegada neutra; Barra fixa australiana (remada invertida); Superman; Extensão lombar no solo; Barra fixa negativa'],
  // OMBROS
  ['ombros', 'barra', 'Desenvolvimento militar com barra; Desenvolvimento por trás da nuca; Remada alta com barra; Elevação frontal com barra; Encolhimento com barra; Push press'],
  ['ombros', 'halter', 'Arnold press; Elevação frontal com halteres; Elevação frontal alternada; Elevação lateral sentado; Elevação lateral inclinada; Crucifixo inverso com halteres; Remada alta com halteres; Desenvolvimento unilateral com halter; Elevação em Y no banco inclinado; Rotação externa com halter'],
  ['ombros', 'maquina', 'Elevação lateral na máquina; Desenvolvimento articulado; Encolhimento na máquina'],
  ['ombros', 'cabo', 'Elevação frontal no cabo; Crucifixo inverso no cabo; Elevação lateral unilateral no cabo atrás do corpo; Remada alta no cabo para ombros; Rotação externa no cabo; Rotação interna no cabo; Elevação em Y no cabo'],
  ['ombros', 'smith', 'Desenvolvimento no Smith; Encolhimento no Smith'],
  ['ombros', 'corpo', 'Flexão pike; Parada de mãos na parede; Elevação lateral com elástico'],
  // BÍCEPS (inclui antebraço)
  ['biceps', 'barra', 'Rosca direta com barra W; Rosca Scott com barra; Rosca inversa com barra; Rosca 21; Rosca drag; Rosca de punho com barra; Rosca de punho inversa'],
  ['biceps', 'halter', 'Rosca concentrada; Rosca Scott unilateral com halter; Rosca inclinada com halteres; Rosca simultânea com halteres; Rosca martelo cruzada; Rosca Zottman; Rosca spider; Rosca de punho com halter'],
  ['biceps', 'maquina', 'Rosca Scott na máquina; Rosca bíceps na máquina'],
  ['biceps', 'cabo', 'Rosca na polia baixa com barra; Rosca martelo com corda; Rosca unilateral na polia; Rosca bayesiana no cabo; Rosca na polia alta (duplo bíceps)'],
  ['biceps', 'corpo', 'Barra fixa supinada para bíceps; Rosca com elástico; Hang (pendurado na barra) para antebraço'],
  // TRÍCEPS
  ['triceps', 'barra', 'Tríceps testa com barra W; Supino fechado para tríceps; Tríceps francês com barra'],
  ['triceps', 'halter', 'Tríceps testa com halteres; Tríceps coice com halter; Tríceps francês unilateral; Tríceps francês sentado com halter; Supino fechado com halteres'],
  ['triceps', 'maquina', 'Tríceps na máquina; Paralelas na máquina (mergulho assistido)'],
  ['triceps', 'cabo', 'Tríceps unilateral na polia; Tríceps francês na polia com corda; Tríceps coice na polia; Tríceps polia pegada inversa; Tríceps polia com barra V; Tríceps cruzado no cabo'],
  ['triceps', 'corpo', 'Paralelas para tríceps; Tríceps banco com pés elevados; Flexão fechada'],
  // QUADRÍCEPS
  ['quadriceps', 'barra', 'Agachamento frontal; Agachamento com pausa; Agachamento box; Afundo com barra; Passada com barra; Avanço com barra; Agachamento Zercher'],
  ['quadriceps', 'halter', 'Agachamento búlgaro com halteres; Passada com halteres; Avanço com halteres; Afundo reverso com halteres; Subida no banco (step-up); Agachamento com halteres; Agachamento sumô com halter; Agachamento cálice com pausa'],
  ['quadriceps', 'maquina', 'Leg press horizontal; Leg press unilateral; Agachamento hack invertido; Belt squat; Pendulum squat; Cadeira extensora unilateral; Agachamento na máquina'],
  ['quadriceps', 'smith', 'Agachamento búlgaro no Smith; Afundo no Smith; Agachamento frontal no Smith; Agachamento sissy no Smith'],
  ['quadriceps', 'cabo', 'Agachamento no cabo; Extensão de joelho no cabo'],
  ['quadriceps', 'corpo', 'Agachamento livre sem peso; Agachamento na parede (isometria); Agachamento sissy; Afundo sem peso; Agachamento com salto; Pistol squat; Agachamento búlgaro sem peso; Passada andando'],
  // POSTERIOR
  ['posterior', 'barra', 'Stiff com barra pegada sumô; Good morning com barra'],
  ['posterior', 'halter', 'Stiff unilateral com halter; Flexão de joelho com halter (deitado)'],
  ['posterior', 'maquina', 'Cadeira flexora unilateral; Mesa flexora unilateral; Flexora vertical; Glute ham raise; Banco romano (extensão de quadril)'],
  ['posterior', 'cabo', 'Flexão de joelho no cabo em pé; Stiff no cabo; Pull-through no cabo'],
  ['posterior', 'corpo', 'Nordic curl (flexão nórdica); Flexão de joelho com bola suíça; Ponte unilateral para posterior; Stiff unilateral sem peso'],
  // GLÚTEOS (inclui adutores e abdutores)
  ['gluteos', 'barra', 'Elevação pélvica com pausa; Ponte de glúteo com barra; Agachamento sumô com barra'],
  ['gluteos', 'halter', 'Elevação pélvica unilateral com halter; Stiff sumô com halter; Agachamento búlgaro para glúteo; Afundo cruzado (curtsy)'],
  ['gluteos', 'maquina', 'Elevação pélvica na máquina; Cadeira abdutora; Cadeira adutora; Glúteo na máquina (coice); Abdução de quadril inclinada na máquina; Glúteo no Smith (elevação pélvica)'],
  ['gluteos', 'cabo', 'Glúteo na polia (coice); Abdução de quadril no cabo; Adução de quadril no cabo; Sumô na polia; Extensão de quadril no cabo em pé'],
  ['gluteos', 'corpo', 'Glúteo 4 apoios; Glúteo 4 apoios com perna estendida; Abdução lateral deitada; Ostra (clamshell); Elevação pélvica unilateral; Frog pump; Caminhada lateral com elástico; Fire hydrant (abdução 4 apoios)'],
  // PANTURRILHA
  ['panturrilha', 'maquina', 'Panturrilha no hack; Panturrilha burrinho (donkey); Panturrilha unilateral na máquina'],
  ['panturrilha', 'halter', 'Panturrilha em pé com halter; Panturrilha unilateral com halter; Panturrilha sentado com halter'],
  ['panturrilha', 'smith', 'Panturrilha no Smith; Panturrilha sentado no Smith'],
  ['panturrilha', 'corpo', 'Panturrilha unilateral no degrau; Panturrilha com salto (pogo); Tibial anterior na parede; Pular corda'],
  ['panturrilha', 'barra', 'Panturrilha em pé com barra'],
  // ABDÔMEN E CORE
  ['abdomen', 'corpo', 'Abdominal supra; Abdominal infra; Abdominal oblíquo; Abdominal remador; Abdominal bicicleta; Abdominal canivete (V-up); Abdominal com pernas elevadas; Prancha lateral; Prancha com toque no ombro; Prancha dinâmica; Escalador (mountain climber); Hollow hold; Elevação de pernas na barra; Elevação de joelhos na barra; Abdominal declinado; Russian twist; Pernas alternadas (flutter kicks); Bird dog; Abdominal tesoura; Toque no calcanhar'],
  ['abdomen', 'cabo', 'Abdominal na polia ajoelhado; Pallof press; Lenhador no cabo (woodchopper); Rotação de tronco no cabo'],
  ['abdomen', 'maquina', 'Abdominal na máquina rotativa; Elevação de pernas na cadeira romana; Abdominal no banco declinado com carga'],
  ['abdomen', 'halter', 'Russian twist com halter; Flexão lateral com halter; Farmer walk (caminhada do fazendeiro); Abdominal com halter no peito'],
  ['abdomen', 'barra', 'Rollout com barra (roda abdominal); Landmine rotação'],
];

const conhecidos = new Set(EXERCICIOS.map((e) => e.id));

export const BIBLIOTECA_EXTRA: ExercicioBiblioteca[] = (() => {
  const vistos = new Set<string>();
  const out: ExercicioBiblioteca[] = [];
  for (const [grupo, equip, nomes] of LISTAS) {
    for (const nome of nomes.split(';').map((n) => n.trim()).filter(Boolean)) {
      const id = idDe(nome);
      if (conhecidos.has(id) || vistos.has(id)) continue;
      vistos.add(id);
      out.push({ id, nome, grupo, equip });
    }
  }
  return out;
})();

// Banco do app (com demonstração) primeiro, depois as variações.
export const BIBLIOTECA: ExercicioBiblioteca[] = [
  ...EXERCICIOS.map(({ id, nome, grupo, equip }) => ({ id, nome, grupo, equip })),
  ...BIBLIOTECA_EXTRA,
];

export const POR_ID_BIBLIOTECA: Record<string, ExercicioBiblioteca> = Object.fromEntries(BIBLIOTECA.map((e) => [e.id, e]));

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

// Palavras que o coach fala ou escreve de jeitos diferentes: tudo vira a mesma palavra antes de comparar.
const SINONIMOS: [RegExp, string][] = [
  [/\bhalteres?\b|\bhalter\b|\bdumbbells?\b/g, 'halter'],
  [/\bpolia\b|\bcabos?\b|\bcross\b|\bcrossover\b/g, 'cabo'],
  [/\bmaquinas?\b|\baparelho\b/g, 'maquina'],
  [/\bbarras?\b/g, 'barra'],
  [/\bsupinad[oa]\b/g, 'supinada'],
  [/\bpronad[oa]\b/g, 'pronada'],
  [/\bunilaterais?\b|\bum braco\b|\buma perna\b|\bum lado\b/g, 'unilateral'],
  [/\bpeitoral\b/g, 'peito'],
  [/\bglutea?\b|\bbumbum\b/g, 'gluteo'],
  [/\bperna\b/g, 'pernas'],
  [/\babdomen\b|\babdominais\b/g, 'abdominal'],
  [/\binclinad[oa]\b/g, 'inclinado'],
  [/\bdeclinad[oa]\b/g, 'declinado'],
  [/\bsentad[oa]\b/g, 'sentado'],
  [/\bem pe\b/g, 'pe'],
];
const VAZIAS = new Set(['de', 'da', 'do', 'das', 'dos', 'com', 'no', 'na', 'nos', 'nas', 'e', 'o', 'a', 'em', 'para', 'pra', 'um', 'uma', 'exercicio', 'fazer', 'quero', 'coloca', 'coloque', 'adiciona', 'adicionar', 'por', 'favor']);

export function palavras(texto: string): string[] {
  let t = ` ${norm(texto)} `;
  for (const [r, s] of SINONIMOS) t = t.replace(r, s);
  return t.split(' ').filter((p) => p && !VAZIAS.has(p));
}

// Busca do coach (falada ou escrita): acha o exercício mesmo com as palavras em outra ordem,
// no plural ou com sinônimos ("supino máquina inclinado", "puxada polia supinado").
// Ordena: todas as palavras batem > começa igual > mais palavras batem.
export function buscarExercicios(texto: string, grupo?: Grupo | '', max = 400): ExercicioBiblioteca[] {
  const q = palavras(texto);
  const base = BIBLIOTECA.filter((e) => !grupo || e.grupo === grupo);
  if (!q.length) return base.slice(0, max);
  const pontos = base.map((e) => {
    const n = palavras(e.nome);
    const nomeJunto = n.join(' ');
    const batem = q.filter((p) => n.some((w) => w.startsWith(p) || (p.length >= 5 && w.startsWith(p.slice(0, p.length - 1))))).length;
    const pts = (batem === q.length ? 100 : 0) + batem * 10 + (nomeJunto.startsWith(q.join(' ')) ? 5 : 0) - n.length * 0.1;
    return { e, pts, batem };
  });
  const minimo = q.length === 1 ? 1 : Math.ceil(q.length * 0.6);
  return pontos.filter((p) => p.batem >= minimo).sort((a, b) => b.pts - a.pts).slice(0, max).map((p) => p.e);
}

export const contarPorGrupo = (g: Grupo) => BIBLIOTECA.filter((e) => e.grupo === g).length;

// Pedido falado ou escrito pelo coach: separa o nome do exercício das séries, repetições e descanso.
// "supino inclinado na máquina 4 séries de 10, descanso 60" → busca "supino inclinado na máquina", 4 × 10, 60 s.
export interface Pedido { busca: string; series?: number; reps?: string; descanso?: number }
const NUM: Record<string, number> = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, doze: 12, quinze: 15, vinte: 20 };
export function lerPedido(texto: string): Pedido {
  let t = ` ${texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')} `;
  t = t.replace(/\b(um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|doze|quinze|vinte)\b/g, (p) => String(NUM[p]));
  const out: Pedido = { busca: '' };
  const tira = (r: RegExp, fn: (m: RegExpExecArray) => void) => { const m = r.exec(t); if (m) { fn(m); t = t.replace(m[0], ' '); } };
  tira(/\b(?:descanso|intervalo)\s*(?:de\s*)?(\d{1,3})\s*(min(?:uto)?s?|s(?:eg(?:undo)?s?)?)?\b/, (m) => { const n = Number(m[1]); out.descanso = /^min/.test(m[2] ?? '') ? n * 60 : n; });
  tira(/\b(\d{1,2})\s*(?:x|por)\s*(\d{1,2}(?:\s*(?:a|-)\s*\d{1,2})?)\b/, (m) => { out.series = Number(m[1]); out.reps = m[2].replace(/\s*(?:a|-)\s*/, '–'); });
  tira(/\b(\d{1,2})\s*series?\s*(?:de\s*)?(\d{1,2}(?:\s*(?:a|-)\s*\d{1,2})?)?\s*(?:repeticoes|reps|repeticao)?\b/, (m) => { out.series = Number(m[1]); if (m[2]) out.reps = m[2].replace(/\s*(?:a|-)\s*/, '–'); });
  tira(/\b(\d{1,2}(?:\s*(?:a|-)\s*\d{1,2})?)\s*(?:repeticoes|reps)\b/, (m) => { out.reps = m[1].replace(/\s*(?:a|-)\s*/, '–'); });
  if (out.series) out.series = Math.min(10, Math.max(1, out.series));
  if (out.descanso) out.descanso = Math.min(600, Math.max(10, out.descanso));
  out.busca = t.replace(/[,.;]+/g, ' ').replace(/\s+/g, ' ').trim();
  return out;
}
