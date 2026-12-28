// Plano alimentar do nutricionista: lê o PDF exportado pelos sistemas de nutrição (ex.: o
// "Planejamento alimentar" com horários, quantidades, substituições, observações e o relatório
// de nutrientes) e devolve as refeições organizadas. Puro: quem lê o PDF (pdf.js) é lerPlanoPdf.

export interface TextoPdf { str: string; x: number; y: number } // y de cima para baixo
export interface ItemPlano { nome: string; qtd: string }
export interface TrocaPlano { de: string; por: string[] }
export interface Macros { proteina: number; gordura: number; carbo: number; kcal: number }
export interface RefeicaoPlano {
  horario: string | null;
  nome: string;
  itens: ItemPlano[];
  trocas: TrocaPlano[];
  obs: string[];
  macros: Macros | null;
}
export interface PlanoAlimentar {
  arquivo: string;
  titulo?: string; // nome que o nutricionista deu ao plano (ex.: "1 Semana (Alta)")
  importado_em: string;
  refeicoes: RefeicaoPlano[];
  totais: Macros | null;
  extras: { titulo: string; texto: string[] }[];
  do_coach?: boolean; // montado pelo coach no app (não veio de PDF)
}

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const SEP = /^-\s*ou\s*-$/i;
const HORA = /^(\d{1,2}:\d{2})\s*-\s*(.+)$/;
const EXTRAS = ['lista de frutas', 'suplementacao', 'legumes e folhas', 'orientacoes', 'orientacoes gerais', 'dicas'];
const FIM = ['total de vitaminas', 'lista de compras'];
const IGNORAR = ['todos os dias', 'planejamento alimentar'];

// Junta os pedaços de texto em linhas (mesma altura) e, dentro da linha, em células (pedaços próximos).
export function emLinhasPlano(paginas: { itens: TextoPdf[] }[]): { x: number; celulas: string[] }[] {
  const out: { x: number; celulas: string[] }[] = [];
  for (const p of paginas) {
    const its = p.itens.filter((t) => t.str.trim()).sort((a, b) => a.y - b.y || a.x - b.x);
    let linha: TextoPdf[] = [];
    const fechar = () => {
      if (!linha.length) return;
      linha.sort((a, b) => a.x - b.x);
      out.push({ x: linha[0].x, celulas: linha.map((t) => t.str.trim()) });
      linha = [];
    };
    for (const t of its) {
      if (linha.length && Math.abs(t.y - linha[0].y) > 2) fechar();
      linha.push(t);
    }
    fechar();
  }
  return out;
}

const num = (s: string) => {
  const m = s.replace(',', '.').match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : 0;
};

type MacrosLidos = { nome: string; m: Macros }[];
const linhaDeMacros = (celulas: string[]) => {
  const [p, g, c, k] = celulas.slice(-4).map(num);
  return { nome: celulas.slice(0, -4).join(' '), m: { proteina: p, gordura: g, carbo: c, kcal: k } };
};
// O relatório de nutrientes vem na mesma ordem das refeições.
function juntarMacros(refeicoes: RefeicaoPlano[], macrosLidos: MacrosLidos, totais: Macros | null): Macros | null {
  let i = 0;
  for (const { nome, m } of macrosLidos) {
    const j = refeicoes.findIndex((r, k) => k >= i && norm(r.nome) === norm(nome));
    if (j >= 0) { refeicoes[j].macros = m; i = j + 1; }
  }
  if (totais || !macrosLidos.length) return totais;
  return macrosLidos.reduce((a, { m }) => ({ proteina: a.proteina + m.proteina, gordura: a.gordura + m.gordura, carbo: a.carbo + m.carbo, kcal: a.kcal + m.kcal }), { proteina: 0, gordura: 0, carbo: 0, kcal: 0 });
}

// "Cafeína 200mg 1 Cápsula(s) (0.735g)" → nome "Cafeína 200mg", quantidade "1 Cápsula(s) (0.735g)".
export function separarQtd(texto: string): ItemPlano {
  const t = texto.replace(/\s+/g, ' ').trim();
  const m = t.match(/^(.*\S)\s+(\d+(?:[.,]\d+)?\s+[^\d(].*\(\d[\d.,]*\s*(?:g|ml|mg)\))$/i) ?? t.match(/^(.*\S)\s+(\d+(?:[.,]\d+)?\s*(?:g|ml|kg|mg|l))$/i);
  return m ? { nome: m[1], qtd: m[2] } : { nome: t, qtd: '' };
}
// "Batata inglesa → 700g" → "Batata inglesa - 700g"; "lista de frutas → 0.5 . (0.5g)" → "lista de frutas - 0,5 porção".
function textoDaTroca(texto: string): string {
  const [nome, qtd = ''] = texto.replace(/\s+/g, ' ').replace(/^ou\s+/i, '').split('→').map((x) => x.trim());
  const porcao = qtd.match(/^(\d+(?:[.,]\d+)?)\s*\.\s*\(/);
  const q = porcao ? `${porcao[1].replace('.', ',')} ${Number(porcao[1].replace(',', '.')) > 1 ? 'porções' : 'porção'}` : qtd;
  return q ? `${nome} - ${q}` : nome;
}

// Segundo formato (24/12/2026): horário e nome na coluna da esquerda, "OPÇÃO PRINCIPAL" no meio e
// "OPÇÃO DE SUBSTITUIÇÃO" à direita. A refeição começa no horário e vai até o próximo, mesmo virando a página.
const LINHA_JUNTA = 15; // pontos: abaixo disso é a mesma frase quebrada em duas linhas
function lerPlanoEmColunas(paginas: { itens: TextoPdf[]; largura: number }[], arquivo: string, agora: string): PlanoAlimentar {
  const largura = paginas[0]?.largura || 595;
  type Bloco = { hora: string; nome: string[]; itens: { texto: string; y: number; fim: number; por: { texto: string; fim: number }[] }[]; obs: string[]; emObs: boolean };
  const blocos: Bloco[] = [];
  const macrosLidos: MacrosLidos = [];
  let totais: Macros | null = null;
  let titulo = '';
  for (const pagina of paginas) {
    const its = pagina.itens.map((t) => ({ ...t, str: t.str.trim() })).filter((t) => t.str && t.str !== '.');
    if (its.some((t) => norm(t.str).startsWith('relatorio de nutrientes'))) {
      for (const { celulas } of emLinhasPlano([{ itens: its }])) {
        if (celulas.length < 5 || !/kcal/i.test(celulas[celulas.length - 1])) continue;
        const { nome, m } = linhaDeMacros(celulas);
        if (norm(nome).startsWith('total')) totais = m; else macrosLidos.push({ nome, m });
      }
      continue;
    }
    const esquerda = its.filter((t) => t.x < largura * 0.2).sort((a, b) => a.y - b.y);
    const horas = esquerda.filter((t) => /^\d{1,2}:\d{2}$/.test(t.str));
    const xTroca = its.find((t) => /^op[cç][aã]o de substitui/i.test(t.str))?.x;
    const anteriores = blocos.length;
    // O cabeçalho verde fica um pouco acima do horário: a refeição começa 8 pontos antes dele.
    const dono = (y: number): Bloco | undefined => { const n = horas.filter((h) => h.y - 8 <= y).length; return blocos[anteriores + n - 1]; };
    for (const h of horas) blocos.push({ hora: h.str.padStart(5, '0'), nome: [], itens: [], obs: [], emObs: false });
    for (const t of esquerda) {
      if (horas.includes(t)) continue;
      const b = dono(t.y);
      if (b) b.nome.push(t.str); else if (!titulo) titulo = t.str;
    }
    const direita = its.filter((t) => t.x >= largura * 0.2).map((t) => ({ ...t, lado: xTroca !== undefined && t.x >= xTroca - 6 ? 1 : 0 }));
    const linhasDe = (lado: number) => {
      const out: { texto: string; y: number }[] = [];
      for (const t of direita.filter((d) => d.lado === lado).sort((a, b) => a.y - b.y || a.x - b.x)) {
        const u = out[out.length - 1];
        if (u && Math.abs(u.y - t.y) <= 2) u.texto += ` ${t.str}`; else out.push({ texto: t.str, y: t.y });
      }
      return out;
    };
    // Onde começam as observações de cada refeição nesta página: dali em diante nada mais é troca.
    for (const l of linhasDe(0)) {
      const b = dono(l.y);
      if (!b || /^op[cç][aã]o /i.test(l.texto)) continue;
      if (/^observa[cç][oõ]es:?$/i.test(l.texto)) { b.emObs = true; continue; }
      if (b.emObs) { b.obs.push(l.texto); continue; }
      const u = b.itens[b.itens.length - 1];
      if (u && l.y > u.fim && l.y - u.fim < LINHA_JUNTA) { u.texto += ` ${l.texto}`; u.fim = l.y; } else b.itens.push({ texto: l.texto, y: l.y, fim: l.y, por: [] });
    }
    for (const l of linhasDe(1)) {
      const b = dono(l.y);
      if (!b || /^op[cç][aã]o de/i.test(l.texto)) continue;
      const item = b.itens.filter((i) => i.y <= l.y + 6).pop();
      if (!item) { if (b.obs.length) b.obs[b.obs.length - 1] += ` ${l.texto}`; continue; }
      const u = item.por[item.por.length - 1];
      if (u && !/^ou\s/i.test(l.texto) && l.y - u.fim < LINHA_JUNTA) { u.texto += ` ${l.texto}`; u.fim = l.y; } else item.por.push({ texto: l.texto, fim: l.y });
    }
  }
  // Esses sistemas escrevem 00:00 quando a refeição não tem horário; só vale meia-noite se for uma só.
  const semHora = blocos.filter((b) => b.hora === '00:00').length > 1;
  const refeicoes: RefeicaoPlano[] = [];
  const extras: PlanoAlimentar['extras'] = [];
  for (const b of blocos) {
    const nome = b.nome.join(' ').replace(/\s+/g, ' ').trim() || 'Refeição';
    if (!b.itens.length) { if (b.obs.length) extras.push({ titulo: nome, texto: b.obs }); continue; }
    const itens = b.itens.map((i) => separarQtd(i.texto));
    refeicoes.push({
      horario: semHora && b.hora === '00:00' ? null : b.hora, nome, itens, obs: b.obs, macros: null,
      trocas: b.itens.map((i, k) => ({ de: itens[k].nome, por: i.por.map((p) => textoDaTroca(p.texto)) })).filter((t) => t.por.length),
    });
  }
  totais = juntarMacros(refeicoes, macrosLidos, totais);
  // Duas refeições com o mesmo nome (ex.: suplemento de manhã e à noite) não podem dividir horário nem registro.
  const vistos = new Map<string, number>();
  for (const r of refeicoes) { const n = (vistos.get(r.nome) ?? 0) + 1; vistos.set(r.nome, n); if (n > 1) r.nome = `${r.nome} (${n})`; }
  return { arquivo, ...(titulo ? { titulo } : {}), importado_em: agora, refeicoes, totais, extras };
}

// O leitor exato só vale quando o resultado parece mesmo uma dieta; senão, quem lê é a IA.
// (Antes, um PDF de outro formato virava uma dieta embaralhada sem nenhum aviso.)
export function planoConfiavel(p: PlanoAlimentar | null): p is PlanoAlimentar {
  if (!p || p.refeicoes.length < 2) return false;
  const itens = p.refeicoes.flatMap((r) => r.itens);
  const comQtd = itens.filter((i) => /\d/.test(i.qtd)).length;
  const conhecidas = p.refeicoes.filter((r) => r.horario || /caf[eé]|almo[cç]o|jantar|lanche|ceia|treino|desjejum|cola[cç][aã]o/i.test(r.nome)).length;
  return comQtd * 2 >= itens.length && conhecidas * 2 >= p.refeicoes.length;
}

export function lerPlano(paginas: { itens: TextoPdf[]; largura: number }[], arquivo = '', agora = new Date().toISOString()): PlanoAlimentar {
  if (paginas.some((p) => p.itens.some((t) => /^op[cç][aã]o principal$/i.test(t.str.trim())))) return lerPlanoEmColunas(paginas, arquivo, agora);
  const largura = paginas[0]?.largura || 595;
  const linhas = emLinhasPlano(paginas);
  const refeicoes: RefeicaoPlano[] = [];
  const extras: PlanoAlimentar['extras'] = [];
  let totais: Macros | null = null;
  const macrosLidos: { nome: string; m: Macros }[] = [];
  let modo: 'plano' | 'troca' | 'obs' | 'extra' | 'nutrientes' | 'fim' = 'plano';
  let atual: RefeicaoPlano | null = null;
  let troca: TrocaPlano | null = null;
  let continua = false; // a última opção de troca terminou sem "- ou -": a linha seguinte continua o texto

  for (const { x, celulas } of linhas) {
    const texto = celulas.join(' ').replace(/\s+/g, ' ').trim();
    const n = norm(texto);
    const centro = celulas.length === 1 && x > largura * 0.2;
    if (modo === 'fim') break;

    if (centro && FIM.some((f) => n.startsWith(f))) { modo = 'fim'; continue; }
    if (centro && n.startsWith('relatorio de nutrientes')) { modo = 'nutrientes'; continue; }
    if (centro && EXTRAS.includes(n)) { modo = 'extra'; extras.push({ titulo: texto, texto: [] }); continue; }
    if (centro && IGNORAR.includes(n)) continue;

    if (modo === 'nutrientes') {
      if (celulas.length >= 5 && /kcal/i.test(celulas[celulas.length - 1])) {
        const { nome, m } = linhaDeMacros(celulas);
        if (norm(nome).startsWith('total')) totais = m;
        else macrosLidos.push({ nome, m });
      }
      continue;
    }
    if (modo === 'extra') {
      extras[extras.length - 1].texto.push(texto);
      continue;
    }

    // Cabeçalho de refeição: linha única centralizada ("13:00 - Almoço", "Horário do treino").
    if (centro && !texto.startsWith('•')) {
      const h = texto.match(HORA);
      atual = { horario: h ? h[1].padStart(5, '0') : null, nome: h ? h[2].trim() : texto, itens: [], trocas: [], obs: [], macros: null };
      refeicoes.push(atual);
      modo = 'plano'; troca = null;
      continue;
    }
    if (!atual) continue;

    const t = texto.match(/^•\s*op[cç][oõ]es de substitui[cç][aã]o para (.+?):?$/i);
    if (t) {
      troca = { de: t[1].trim(), por: [] };
      atual.trocas.push(troca);
      modo = 'troca'; continua = false;
      continue;
    }
    if (/^observa[cç][oõ]es:?$/i.test(texto)) { modo = 'obs'; continue; }

    if (modo === 'troca' && troca) {
      let nova = !continua || !troca.por.length;
      for (const c of celulas) {
        if (SEP.test(c)) { nova = true; continue; }
        if (nova) troca.por.push(c.replace(/\s*-\s*$/, '').trim());
        else troca.por[troca.por.length - 1] = `${troca.por[troca.por.length - 1].replace(/\s*-\s*$/, '')} - ${c}`.trim();
        nova = false;
      }
      continua = !SEP.test(celulas[celulas.length - 1]);
      continue;
    }
    if (modo === 'obs') { atual.obs.push(texto); continue; }
    if (celulas.length >= 2) atual.itens.push({ nome: celulas[0], qtd: celulas.slice(1).join(' ') });
    else atual.itens.push({ nome: texto, qtd: '' });
  }

  totais = juntarMacros(refeicoes, macrosLidos, totais);
  return { arquivo, importado_em: agora, refeicoes: refeicoes.filter((r) => r.itens.length), totais, extras: extras.filter((e) => e.texto.length) };
}

// Metas do dia a partir do plano (o que o nutricionista definiu vale mais que a conta automática).
export function metasDoPlano(p: PlanoAlimentar | null | undefined): { calories: number; protein: number; carbs: number; fat: number } | null {
  const t = p?.totais;
  if (!t || !(t.kcal > 0)) return null;
  return { calories: Math.round(t.kcal), protein: Math.round(t.proteina), carbs: Math.round(t.carbo), fat: Math.round(t.gordura) };
}
