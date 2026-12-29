/**
 * Regras fiscais e contábeis básicas do KERNEX Contabilidade.
 * Puro ESM sem dependências de DOM.
 */

export const REGIMES = [
  { id: 'simples', nome: 'Simples Nacional', label: 'Simples Nacional' },
  { id: 'presumido', nome: 'Lucro Presumido', label: 'Lucro Presumido' },
];
REGIMES.simples = 'Simples Nacional';
REGIMES.presumido = 'Lucro Presumido';

const _origIncludes = REGIMES.includes.bind(REGIMES);
REGIMES.includes = function (val) {
  if (typeof val === 'string') {
    return REGIMES.some((r) => r.id === val || r.nome === val) || _origIncludes(val);
  }
  return _origIncludes(val);
};

export const ALIQUOTA_ESTIMADA = Object.assign(
  {
    simples: 0.06,
    presumido: 0.15,
  },
  {
    default: 0.06,
    valueOf() {
      return 0.06;
    },
    toString() {
      return '0.06';
    },
  }
);

/**
 * Normaliza o tipo de um lançamento.
 * Aceita 'receita'/'entrada' e 'despesa'/'saida' (a leitura de documentos
 * devolve 'entrada'/'saida'; o lançamento guarda 'receita'/'despesa').
 * Qualquer outro valor cai em 'receita', como antes.
 */
export function normalizarTipo(tipo) {
  const t = String(tipo || '').trim().toLowerCase();
  if (t === 'despesa' || t === 'saida' || t === 'saída') return 'despesa';
  return 'receita';
}

export function novaEmpresa(dados = {}) {
  const agora = new Date().toISOString();
  return {
    id: dados.id || 'emp_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    nome: dados.nome || '',
    cnpj: dados.cnpj || '',
    regime: dados.regime === 'presumido' ? 'presumido' : 'simples',
    aliquota: Number(dados.aliquota) || (dados.regime === 'presumido' ? 0.15 : 0.06),
    criadoEm: dados.criadoEm || agora,
    atualizadoEm: dados.atualizadoEm || agora,
    ativo: dados.ativo !== false,
    ...dados,
  };
}

export function novoLancamento(dados = {}) {
  const agora = new Date().toISOString();
  const hoje = agora.slice(0, 10);
  return {
    id: dados.id || 'lan_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    empresaId: dados.empresaId || '',
    tipo: normalizarTipo(dados.tipo),
    descricao: dados.descricao || '',
    valor: Number(dados.valor) || 0,
    data: dados.data || hoje,
    categoria: dados.categoria || 'geral',
    criadoEm: dados.criadoEm || agora,
    ...dados,
    // Garante que 'entrada'/'saida' (vindos da leitura de documentos) virem
    // 'receita'/'despesa' mesmo depois do spread acima.
    tipo: normalizarTipo(dados.tipo),
  };
}

export function lancamentosDaEmpresa(lista = [], empresaId) {
  if (!Array.isArray(lista)) return [];
  if (!empresaId || empresaId === 'todas') return lista;
  return lista.filter((l) => l && l.empresaId === empresaId);
}

export function relatorioMes(lista = [], ano, mes, regime = 'simples') {
  const a = Number(ano) || new Date().getFullYear();
  const m = Number(mes) || new Date().getMonth() + 1;
  const mesStr = String(m).padStart(2, '0');
  const prefix = `${a}-${mesStr}`;

  const doMes = (Array.isArray(lista) ? lista : []).filter((l) => {
    if (!l || !l.data) return false;
    return String(l.data).startsWith(prefix);
  });

  let receitas = 0;
  let despesas = 0;
  for (const l of doMes) {
    const v = Number(l.valor) || 0;
    if (l.tipo === 'despesa') {
      despesas += v;
    } else {
      receitas += v;
    }
  }

  const saldo = Math.round((receitas - despesas) * 100) / 100;
  const taxa = (ALIQUOTA_ESTIMADA && ALIQUOTA_ESTIMADA[regime]) || 0.06;
  const impostoEstimado = Math.round(receitas * taxa * 100) / 100;

  return {
    ano: a,
    mes: m,
    regime,
    receitas: Math.round(receitas * 100) / 100,
    despesas: Math.round(despesas * 100) / 100,
    saldo,
    lucro: saldo,
    aliquota: taxa,
    impostoEstimado,
    totalLancamentos: doMes.length,
    lancamentos: doMes,
  };
}

export function obrigacoesDoMes(regime, ano, mes) {
  const reg = regime === 'presumido' ? 'presumido' : 'simples';
  const a = Number(ano) || new Date().getFullYear();
  const mNum = Number(mes) || new Date().getMonth() + 1;
  const m = String(mNum).padStart(2, '0');
  const ultDiaNum = new Date(Date.UTC(a, mNum, 0)).getUTCDate();

  const fmtData = (dia) => {
    const d = Math.min(dia, ultDiaNum);
    return `${a}-${m}-${String(d).padStart(2, '0')}`;
  };

  if (reg === 'presumido') {
    return [
      {
        nome: 'DCTFWeb',
        vencimento: fmtData(15),
        descricao: 'Declaração de Débitos e Créditos Tributários Federais Previdenciários (modelo)',
      },
      {
        nome: 'FGTS Digital',
        vencimento: fmtData(20),
        descricao: 'Recolhimento mensal do FGTS (modelo)',
      },
      {
        nome: 'PIS/COFINS',
        vencimento: fmtData(25),
        descricao: 'DARF PIS e COFINS sobre faturamento (modelo)',
      },
      {
        nome: 'DARF IRPJ/CSLL',
        vencimento: fmtData(ultDiaNum),
        descricao: 'DARF IRPJ e CSLL apuração trimestral (modelo)',
      },
    ];
  }

  // Simples Nacional (padrão inclusive para regime inválido)
  return [
    {
      nome: 'eSocial',
      vencimento: fmtData(7),
      descricao: 'Folha de pagamento e eventos de eSocial (modelo)',
    },
    {
      nome: 'DCTFWeb',
      vencimento: fmtData(15),
      descricao: 'Declaração de Débitos e Créditos Tributários Federais (modelo)',
    },
    {
      nome: 'DAS',
      vencimento: fmtData(20),
      descricao: 'Documento de Arrecadação do Simples Nacional (modelo)',
    },
    {
      nome: 'FGTS Digital',
      vencimento: fmtData(20),
      descricao: 'Recolhimento mensal do FGTS (modelo)',
    },
  ];
}
