// Núcleo do KERNEX Contabilidade: regras puras, sem tela nem banco — dá para testar no node.
// Isolamento entre empresas e as contas do livro-caixa moram aqui.

export const REGIMES = {
  simples: 'Simples Nacional',
  presumido: 'Lucro Presumido',
};

// Estimativa simples de imposto sobre o faturamento (entradas) do mês. É SÓ ESTIMATIVA:
// o cálculo oficial depende de anexo, folha e faixa — quem apura e assina é o contador.
export const ALIQUOTA_ESTIMADA = {
  simples: 0.06,
  presumido: 0.1133,
};

const round = (n) => Math.round((Number(n) || 0) * 100) / 100;
export const novoId = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export function novaEmpresa(d = {}) {
  return {
    id: d.id ?? novoId(),
    nome: (d.nome ?? '').trim(),
    cnpj: (d.cnpj ?? '').trim(),
    regime: d.regime === 'presumido' ? 'presumido' : 'simples',
    responsavel: (d.responsavel ?? '').trim(),
    criadaEm: d.criadaEm ?? Date.now(),
  };
}

export function novoLancamento(d = {}) {
  return {
    id: d.id ?? novoId(),
    empresaId: d.empresaId,
    tipo: d.tipo === 'saida' ? 'saida' : 'entrada',
    data: d.data, // 'AAAA-MM-DD'
    valor: round(d.valor),
    categoria: (d.categoria ?? '').trim(),
    descricao: (d.descricao ?? '').trim(),
    criadoEm: d.criadoEm ?? Date.now(),
  };
}

// ISOLAMENTO: só devolve os lançamentos da empresa pedida. Nunca mistura empresas.
export function lancamentosDaEmpresa(todos, empresaId) {
  return (todos || []).filter((l) => l && l.empresaId === empresaId);
}

const somar = (ls) => round(ls.reduce((s, l) => s + (Number(l.valor) || 0), 0));

// Relatório de um mês (0 = janeiro) de UMA empresa.
export function relatorioMes(todos, empresa, ano, mes) {
  const regime = empresa && empresa.regime === 'presumido' ? 'presumido' : 'simples';
  const ls = lancamentosDaEmpresa(todos, empresa && empresa.id).filter((l) => {
    if (!l.data) return false;
    const [a, m] = String(l.data).split('-').map(Number);
    return a === ano && m === mes + 1;
  });
  const entradas = somar(ls.filter((l) => l.tipo === 'entrada'));
  const saidas = somar(ls.filter((l) => l.tipo === 'saida'));
  const aliquota = ALIQUOTA_ESTIMADA[regime];
  return {
    entradas,
    saidas,
    resultado: round(entradas - saidas),
    aliquota,
    impostoEstimado: round(entradas * aliquota),
    quantidade: ls.length,
  };
}
