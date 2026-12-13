// Loja do Body Coach (dono 13/12/2026): destaque da época, mais vendidos e kits prontos por objetivo.
// Tudo é link de busca com o código de afiliado (linkAmazon / linkMercadoLivre); nenhum preço inventado.

export type ItemKit = [nome: string, busca: string];
export interface Kit { id: string; emoji: string; titulo: string; desc: string; itens: ItemKit[] }
export interface Destaque { id: string; emoji: string; titulo: string; sub: string; itens: ItemKit[]; ate?: Date }

// N-ésimo dia da semana do mês (ex.: 2º domingo de maio). semana: 0 = domingo.
function enesimo(ano: number, mes: number, semana: number, n: number): Date {
  const d = new Date(ano, mes - 1, 1);
  d.setDate(1 + ((semana - d.getDay() + 7) % 7) + (n - 1) * 7);
  return d;
}
// Data real de cada campanha: Natal 25/12, Dia das Mães (2º domingo de maio), Dia dos Pais (2º domingo de agosto),
// Black Friday (sexta depois da 4ª quinta de novembro).
export function dataDaCampanha(id: string, ano: number): Date | undefined {
  if (id === 'natal') return new Date(ano, 11, 25);
  if (id === 'maes') return enesimo(ano, 5, 0, 2);
  if (id === 'pais') return enesimo(ano, 8, 0, 2);
  if (id === 'black-friday') { const q = enesimo(ano, 11, 4, 4); return new Date(ano, 10, q.getDate() + 1); }
  return undefined;
}
// Dias inteiros de hoje até a data (0 = é hoje; negativo = já passou).
export function diasAte(alvo: Date, hoje = new Date()): number {
  const a = Date.UTC(alvo.getFullYear(), alvo.getMonth(), alvo.getDate());
  const h = Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  return Math.round((a - h) / 86400000);
}

// Kits montados por objetivo: o aluno vê tudo o que precisa de uma vez.
export const KITS: Kit[] = [
  { id: 'iniciante', emoji: '🚀', titulo: 'Kit primeiro mês de academia', desc: 'O básico para começar com o pé direito.', itens: [
    ['Garrafa térmica 1 L', 'garrafa termica 1 litro academia'], ['Luva de musculação', 'luva musculação'], ['Toalha de microfibra', 'toalha microfibra esportiva'], ['Bolsa de treino', 'bolsa academia mochila esportiva'], ['Fone Bluetooth esportivo', 'fone bluetooth esportivo a prova dagua'],
  ] },
  { id: 'hipertrofia', emoji: '💪', titulo: 'Kit ganhar massa', desc: 'Proteína, creatina e o que ajuda a carga subir.', itens: [
    ['Whey protein', 'whey protein concentrado 900g'], ['Creatina monohidratada', 'creatina monohidratada 300g'], ['Coqueteleira', 'coqueteleira 700ml'], ['Strap', 'strap musculação'], ['Pasta de amendoim', 'pasta de amendoim integral 1kg'],
  ] },
  { id: 'emagrecer', emoji: '🔥', titulo: 'Kit emagrecer', desc: 'Controle da dieta e cardio em casa.', itens: [
    ['Balança de bioimpedância', 'balança bioimpedancia bluetooth'], ['Balança de cozinha', 'balança de cozinha digital'], ['Corda de pular', 'corda de pular rolamento'], ['Kit marmitas de vidro', 'kit marmita vidro tampa'], ['Squeeze 2 L', 'garrafa squeeze 2 litros'],
  ] },
  { id: 'casa', emoji: '🏠', titulo: 'Kit academia em casa', desc: 'Treino completo sem sair de casa.', itens: [
    ['Halteres ajustáveis', 'halter ajustavel par'], ['Kit elásticos', 'kit elastico extensor 11 peças'], ['Tapete de treino', 'tapete yoga 6mm'], ['Kettlebell', 'kettlebell 8kg 12kg'], ['Barra de porta', 'barra fixa porta multifuncional'],
  ] },
  { id: 'corrida', emoji: '🏃', titulo: 'Kit corrida', desc: 'Do primeiro 5 km à meia maratona.', itens: [
    ['Tênis de corrida', 'tenis corrida amortecimento'], ['Relógio com GPS', 'relogio gps corrida frequencia cardiaca'], ['Cinta cardíaca', 'cinta cardiaca bluetooth'], ['Gel de carboidrato', 'gel de carboidrato corrida'], ['Pochete de corrida', 'pochete cinto corrida celular'],
  ] },
  { id: 'recuperacao', emoji: '😴', titulo: 'Kit recuperação e sono', desc: 'Menos dor muscular e sono melhor.', itens: [
    ['Rolo de liberação', 'rolo liberação miofascial'], ['Pistola de massagem', 'pistola massagem muscular'], ['Magnésio', 'magnesio dimalato'], ['Máscara de dormir', 'mascara de dormir 3d'], ['Bolsa de gelo', 'bolsa de gelo gel reutilizavel'],
  ] },
  { id: 'saude', emoji: '❤️', titulo: 'Kit saúde em dia', desc: 'Medir em casa e levar os números ao app.', itens: [
    ['Medidor de pressão', 'medidor de pressao arterial digital braço'], ['Oxímetro', 'oximetro de dedo'], ['Fita métrica corporal', 'fita metrica corporal trava'], ['Vitamina D3', 'vitamina d3 2000ui'], ['Ômega 3', 'omega 3 epa dha'],
  ] },
  { id: 'cozinha', emoji: '🥗', titulo: 'Kit cozinha fit', desc: 'Dieta da semana pronta e gostosa.', itens: [
    ['Air fryer', 'air fryer'], ['Grill elétrico', 'grill eletrico antiaderente'], ['Potes herméticos', 'potes hermeticos kit marmita'], ['Liquidificador portátil', 'liquidificador portatil shake'], ['Kit de temperos', 'kit temperos naturais sem sodio'],
  ] },
];

// Os mais procurados: aparecem primeiro, com selo.
export const MAIS_VENDIDOS: ItemKit[] = [
  ['Creatina', 'creatina monohidratada 300g'], ['Whey protein', 'whey protein concentrado 900g'], ['Garrafa térmica', 'garrafa termica 1 litro academia'],
  ['Balança de bioimpedância', 'balança bioimpedancia bluetooth'], ['Smartwatch', 'smartwatch esportivo gps'], ['Tênis de corrida', 'tenis corrida amortecimento'],
];

const PRESENTES: ItemKit[] = [
  ['Smartwatch', 'smartwatch esportivo gps'], ['Fone esportivo', 'fone bluetooth esportivo a prova dagua'], ['Pistola de massagem', 'pistola massagem muscular'], ['Garrafa térmica', 'garrafa termica 1 litro academia'],
  ['Kit elásticos', 'kit elastico extensor 11 peças'], ['Bolsa de treino', 'bolsa academia mochila esportiva'], ['Tênis de corrida', 'tenis corrida amortecimento'], ['Balança de bioimpedância', 'balança bioimpedancia bluetooth'],
];

// O destaque muda com a época do ano (datas que mais vendem no Brasil).
export function destaqueDaEpoca(d = new Date()): Destaque {
  const x = escolher(d);
  const ate = dataDaCampanha(x.id, d.getFullYear());
  return ate && diasAte(ate, d) >= 0 ? { ...x, ate } : x;
}
function escolher(d: Date): Destaque {
  const m = d.getMonth() + 1;
  const dia = d.getDate();
  if (m === 12 && dia <= 25) return { id: 'natal', emoji: '🎄', titulo: 'Presentes de Natal fitness', sub: 'Ideias para quem treina — e para você também.', itens: PRESENTES };
  if ((m === 12 && dia > 25) || m === 1) return { id: 'ano-novo', emoji: '🎯', titulo: 'Metas de ano novo', sub: 'Comece o ano com o que faz a diferença no treino.', itens: KITS[0].itens.concat(KITS[2].itens.slice(0, 3)) };
  if (m === 2 || m === 3) return { id: 'verao', emoji: '☀️', titulo: 'Projeto verão', sub: 'Cardio, dieta e hidratação no calor.', itens: KITS[2].itens.concat([['Isotônico / eletrólitos', 'eletrolitos em po corrida']]) };
  if (m === 5) return { id: 'maes', emoji: '💐', titulo: 'Dia das Mães fitness', sub: 'Presentes para a mãe que se cuida.', itens: [['Legging de treino', 'legging academia cintura alta'], ['Top esportivo', 'top esportivo sustentacao'], ['Tapete de yoga', 'tapete yoga 6mm'], ...PRESENTES.slice(0, 4)] };
  if (m === 8) return { id: 'pais', emoji: '👔', titulo: 'Dia dos Pais fitness', sub: 'Presentes para o pai que treina.', itens: PRESENTES };
  if (m === 11) return { id: 'black-friday', emoji: '🏷️', titulo: 'Black Friday fitness', sub: 'O mês dos maiores descontos do ano.', itens: MAIS_VENDIDOS.concat(PRESENTES.slice(0, 4)) };
  if (m === 6 || m === 7) return { id: 'inverno', emoji: '🧥', titulo: 'Treino no inverno', sub: 'Não pare no frio: roupa certa e imunidade.', itens: [['Jaqueta corta-vento', 'jaqueta corta vento corrida'], ['Vitamina C', 'vitamina c 1g efervescente'], ['Vitamina D3', 'vitamina d3 2000ui'], ['Calça de moletom', 'calca moletom treino'], ['Kit elásticos', 'kit elastico extensor 11 peças']] };
  return { id: 'mais-vendidos', emoji: '🔥', titulo: 'Mais vendidos', sub: 'O que os alunos mais compram.', itens: MAIS_VENDIDOS };
}
