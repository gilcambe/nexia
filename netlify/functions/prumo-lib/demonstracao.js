'use strict';
// Demonstração interna do KERNEX Finance (27/12/2026): uma pessoa fictícia para a KERNEX mostrar o sistema.
// Nada toca o banco real: os dados vivem na memória deste servidor e somem sozinhos. A chave fica no segredo PRUMO_DEMO.
const { timingSafeEqual } = require('node:crypto');
const UID = 'demonstracao';
const DESLIGADO = /^(pluggy_(token|item)|openfinance_(conectar|desc)|familia|suporte|ajuda_enviar|alertas_enviar_email|captura|mcp|leilao_importar|robos_checar)/;

/** Banco em memória com a mesma interface usada pelo Finance (coleção, documento, ler, gravar, apagar). */
function memoria() {
  const d = new Map();
  const col = (c) => ({
    path: c,
    doc: (id) => {
      const k = `${c}/${id}`;
      return {
        id, path: k, collection: (n) => col(`${k}/${n}`),
        get: async () => ({ id, exists: d.has(k), data: () => (d.has(k) ? structuredClone(d.get(k)) : undefined) }),
        set: async (v, o) => { d.set(k, structuredClone(o && o.merge ? { ...d.get(k), ...v } : v)); },
        update: async (v) => { d.set(k, structuredClone({ ...d.get(k), ...v })); },
        delete: async () => { d.delete(k); },
      };
    },
    get: async () => {
      const docs = [...d.entries()].filter(([k]) => k.startsWith(c + '/') && !k.slice(c.length + 1).includes('/')).map(([k, v]) => ({ id: k.slice(c.length + 1), exists: true, data: () => structuredClone(v) }));
      return { docs, size: docs.length, empty: !docs.length, forEach: (f) => docs.forEach(f) };
    },
  });
  return { collection: col };
}

const chaveCerta = (token, chave) => { const a = Buffer.from(String(token)), b = Buffer.from(String(chave || '')); return b.length >= 32 && a.length === b.length && timingSafeEqual(a, b); };
/** null = pedido normal; '' = chave errada; texto = chave certa. */
function pedido(event, env = process.env) {
  const h = event.headers || {}, m = /^Bearer demo\.([\w-]{20,100})$/.exec(String(h.authorization || h.Authorization || ''));
  return m ? (chaveCerta(m[1], env.PRUMO_DEMO) ? UID : '') : null;
}

const dois = (n) => String(n).padStart(2, '0');
function acoesDaPessoa(agora) {
  const hoje = agora.toISOString().slice(0, 10);
  const dia = (mesesAtras, n) => { const p = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() - mesesAtras, 1)); return `${p.getUTCFullYear()}-${dois(p.getUTCMonth() + 1)}-${dois(n)}`; };
  const L = (m, n, descricao, valor, categoria, tipo = 'despesa') => ({ data: dia(m, n), descricao, valor, categoria, tipo, instituicao: 'Banco Horizonte' });
  const lanc = [];
  for (const m of [3, 2, 1, 0]) {
    const v = 1 - m * 0.03; // um pouco menos gasto nos meses antigos
    lanc.push(L(m, 5, 'Salário Estúdio Aurora', 7400, 'renda', 'receita'), L(m, 6, 'Aluguel', 1850, 'moradia'), L(m, 8, 'Condomínio', 420, 'moradia'), L(m, 10, 'Energia elétrica', Math.round(188 * v), 'moradia'), L(m, 11, 'Internet fibra', 109.9, 'moradia'),
      L(m, 4, 'Mercado Bom Preço', Math.round(612 * v), 'alimentacao'), L(m, 14, 'Feira do bairro', Math.round(143 * v), 'alimentacao'), L(m, 18, 'Mercado Bom Preço', Math.round(487 * v), 'alimentacao'), L(m, 21, 'Restaurante Dona Lúcia', Math.round(126 * v), 'alimentacao'),
      L(m, 9, 'Combustível', Math.round(230 * v), 'transporte'), L(m, 23, 'Aplicativo de corrida', Math.round(64 * v), 'transporte'), L(m, 12, 'Farmácia Central', Math.round(89 * v), 'saude'), L(m, 7, 'Plano de saúde', 389, 'saude'),
      L(m, 15, 'Curso de inglês', 260, 'educacao'), L(m, 3, 'Streaming de filmes', 44.9, 'assinaturas'), L(m, 3, 'Música sem anúncio', 23.9, 'assinaturas'), L(m, 20, 'Cinema e pipoca', Math.round(92 * v), 'lazer'));
  }
  lanc.push(L(1, 24, 'Projeto extra de design', 1200, 'renda', 'receita'), L(2, 16, 'Tênis de corrida', 379.9, 'compras'));
  const prazo = `${agora.getUTCFullYear() + 2}-06`, futuro = (dias) => new Date(agora.getTime() + dias * 86400000).toISOString().slice(0, 10);
  return [
    { acao: 'conta_salvar', id: 'demo-corrente', nome: 'Conta do dia a dia', tipo: 'corrente', instituicao: 'Banco Horizonte', saldo: 3280.45 },
    { acao: 'conta_salvar', id: 'demo-reserva', nome: 'Reserva', tipo: 'poupanca', instituicao: 'Banco Horizonte', saldo: 9500 },

    { acao: 'orcamento_salvar', fixas: [{ nome: 'Aluguel', valor: 1850, dia: 6 }, { nome: 'Condomínio', valor: 420, dia: 8 }, { nome: 'Plano de saúde', valor: 389, dia: 7 }, { nome: 'Internet fibra', valor: 109.9, dia: 11 }, { nome: 'Curso de inglês', valor: 260, dia: 15 }] },
    ...[['alimentacao', 1400], ['transporte', 400], ['lazer', 300], ['compras', 500]].map(([categoria, limite]) => ({ acao: 'limite_salvar', categoria, limite })),
    { acao: 'cartao_salvar', id: 'demo-cartao', nome: 'Cartão Horizonte Ouro', limite: 8000, dia_fechamento: 25, dia_vencimento: 5, programa_pontos: 'Pontos Horizonte', pontos_por_real: 1, valor_milheiro: 20 },
    { acao: 'gasto_salvar', id: 'demo-g1', cartao_id: 'demo-cartao', descricao: 'Geladeira nova', valor: 3290, data: dia(1, 12), categoria: 'casa', parcelas: 10 },
    { acao: 'gasto_salvar', id: 'demo-g2', cartao_id: 'demo-cartao', descricao: 'Presente de aniversário', valor: 180, data: dia(0, 2), categoria: 'outros' },
    { acao: 'gasto_salvar', id: 'demo-g3', cartao_id: 'demo-cartao', descricao: 'Jantar em família', valor: 214.5, data: dia(0, 3), categoria: 'restaurante' },
    ...[['Tesouro Selic 2029', 'tesouro', 18400, 'Corretora Vento Sul'], ['CDB 110% do CDI', 'renda_fixa', 12750, 'Banco Horizonte'], ['Fundo de ações globais', 'fundos', 6320, 'Corretora Vento Sul'], ['Previdência PGBL', 'previdencia', 15100, 'Banco Horizonte'], ['Fundo imobiliário de galpões', 'fiis', 5480, 'Corretora Vento Sul']]
      .map(([nome, tipo, valor, banco], i) => ({ acao: 'carteira_salvar', id: 'demo-i' + i, nome, tipo, valor, banco, data_valor: hoje })),
    { acao: 'objetivo_salvar', id: 'demo-o1', nome: 'Entrada do apartamento', meta: 80000, prazo, aporte_mensal: 1200, perfil: 'moderado' },
    { acao: 'objetivo_salvar', id: 'demo-o2', nome: 'Viagem para Portugal', meta: 14000, prazo: `${agora.getUTCFullYear() + 1}-09`, aporte_mensal: 700, perfil: 'conservador' },
    { acao: 'divida_salvar', id: 'demo-d1', credor: 'Financeira do Carro', tipo: 'financiamento', saldo: 16800, juros_mes: 1.4, parcela: 890, dia_vencimento: 20 },
    { acao: 'pontos_salvar', id: 'demo-p1', programa: 'Pontos Horizonte', saldo: 23400, validade: futuro(25), valor_milheiro: 20 },
    { acao: 'doc_confirmar', lancamentos: lanc.filter((l) => l.data <= hoje) },
  ];
}

let pronto = null; // { dia, db }: uma pessoa nova por dia, montada uma vez só
/** Banco da demonstração, já com a pessoa montada pelas MESMAS ações do app (se uma regra recusar, avisa). */
function banco(agir, agora) {
  const dia = agora.toISOString().slice(0, 10);
  if (!pronto || pronto.dia !== dia) {
    const db = memoria();
    const montar = (async () => { for (const a of acoesDaPessoa(agora)) { const [st, r] = await agir(UID, a, { db }); if (st >= 400) throw new Error(`demonstração: ${a.acao}: ${r && r.error}`); } return db; })();
    pronto = { dia, db: montar }; montar.catch(() => { pronto = null; });
  }
  return pronto.db;
}
module.exports = { UID, DESLIGADO, memoria, pedido, acoesDaPessoa, banco, esquecer: () => { pronto = null; } };
