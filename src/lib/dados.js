/**
 * Camada de dados do KERNEX Contabilidade.
 * Salva no localStorage no navegador, com fallback em memória para Node.js / testes.
 */
import { novaEmpresa, novoLancamento, relatorioMes, normalizarTipo } from './contabilidade.js';

export { normalizarTipo };

const CHAVE_EMPRESAS = 'kx_contabil_empresas';
const CHAVE_LANCAMENTOS = 'kx_contabil_lancamentos';
const CHAVE_OBRIGACOES = 'kx_contabil_obrigacoes';

const memoria = new Map();
const storage = {
  getItem(k) {
    if (typeof localStorage !== 'undefined') {
      try {
        return localStorage.getItem(k);
      } catch {
        /* fallback */
      }
    }
    return memoria.get(k) || null;
  },
  setItem(k, v) {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(k, v);
      } catch {
        /* fallback */
      }
    }
    memoria.set(k, String(v));
  },
  removeItem(k) {
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem(k);
      } catch {
        /* fallback */
      }
    }
    memoria.delete(k);
  },
};

const ouvintes = new Set();

export function assinar(fn) {
  if (typeof fn !== 'function') return () => {};
  ouvintes.add(fn);
  return () => ouvintes.delete(fn);
}

function notificar() {
  for (const fn of ouvintes) {
    try {
      fn();
    } catch {
      /* silencia erros em listeners */
    }
  }
}

export function empresas() {
  const json = storage.getItem(CHAVE_EMPRESAS);
  if (!json) return [];
  try {
    const list = JSON.parse(json);
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function empresa(id) {
  if (!id) return null;
  return empresas().find((e) => e && e.id === id) || null;
}

export function salvarEmpresa(dados = {}) {
  const lista = empresas();
  const id = dados.id;
  const idx = id ? lista.findIndex((e) => e.id === id) : -1;
  const agora = new Date().toISOString();
  let emp;

  if (idx >= 0) {
    emp = { ...lista[idx], ...dados, atualizadoEm: agora };
    lista[idx] = emp;
  } else {
    emp = novaEmpresa(dados);
    lista.push(emp);
  }

  storage.setItem(CHAVE_EMPRESAS, JSON.stringify(lista));
  notificar();
  return emp;
}

export function apagarEmpresa(id) {
  if (!id) return false;
  const lista = empresas().filter((e) => e.id !== id);
  storage.setItem(CHAVE_EMPRESAS, JSON.stringify(lista));
  notificar();
  return true;
}

export function lancamentos(empresaId) {
  const json = storage.getItem(CHAVE_LANCAMENTOS);
  let lista = [];
  if (json) {
    try {
      const parsed = JSON.parse(json);
      if (Array.isArray(parsed)) lista = parsed;
    } catch {
      lista = [];
    }
  }
  if (!empresaId || empresaId === 'todas') return lista;
  return lista.filter((l) => l && l.empresaId === empresaId);
}

export function salvarLancamento(dados = {}) {
  const json = storage.getItem(CHAVE_LANCAMENTOS);
  let lista = [];
  if (json) {
    try {
      const parsed = JSON.parse(json);
      if (Array.isArray(parsed)) lista = parsed;
    } catch {
      lista = [];
    }
  }

  const id = dados.id;
  const idx = id ? lista.findIndex((l) => l.id === id) : -1;
  let lan;

  if (idx >= 0) {
    lan = { ...lista[idx], ...dados };
    lista[idx] = lan;
  } else {
    lan = novoLancamento(dados);
    lista.push(lan);
  }

  storage.setItem(CHAVE_LANCAMENTOS, JSON.stringify(lista));
  notificar();
  return lan;
}

/**
 * Converte a sugestão vinda da leitura de documento (tipo 'entrada'/'saida')
 * em um lançamento da empresa escolhida e salva.
 * Embrulha salvarLancamento — não duplica a gravação.
 * @param {string} empresaId - empresa dona do lançamento
 * @param {Object} sugestao - { tipo, valor, data, categoria, descricao, confianca }
 * @returns {Object|null} o lançamento criado, ou null se faltar empresa
 */
export function salvarLancamentoDeDocumento(empresaId, sugestao = {}) {
  if (!empresaId) return null;
  const s = sugestao || {};
  return salvarLancamento({
    empresaId,
    tipo: normalizarTipo(s.tipo),
    valor: Number(s.valor) || 0,
    data: s.data || undefined,
    categoria: s.categoria || 'geral',
    descricao: s.descricao || 'Documento fiscal',
    origem: 'documento',
    confianca: typeof s.confianca === 'number' ? s.confianca : undefined,
  });
}

export function apagarLancamento(id) {
  if (!id) return false;
  const lista = lancamentos().filter((l) => l.id !== id);
  storage.setItem(CHAVE_LANCAMENTOS, JSON.stringify(lista));
  notificar();
  return true;
}

export function relatorio(empresaId, ano, mes) {
  const emp = empresa(empresaId);
  const regime = emp ? emp.regime : 'simples';
  const lancs = lancamentos(empresaId);
  return relatorioMes(lancs, ano, mes, regime);
}

export function resumoPainel(ano, mes) {
  const agora = new Date();
  const a = Number(ano) || agora.getFullYear();
  const m = Number(mes) || agora.getMonth() + 1;
  const emps = empresas();
  const todosLancs = lancamentos();

  let totalReceitas = 0;
  let totalDespesas = 0;
  let impostoEstimadoTotal = 0;

  for (const emp of emps) {
    const rel = relatorio(emp.id, a, m);
    totalReceitas += rel.receitas;
    totalDespesas += rel.despesas;
    impostoEstimadoTotal += rel.impostoEstimado;
  }

  return {
    ano: a,
    mes: m,
    totalEmpresas: emps.length,
    totalReceitas: Math.round(totalReceitas * 100) / 100,
    totalDespesas: Math.round(totalDespesas * 100) / 100,
    saldo: Math.round((totalReceitas - totalDespesas) * 100) / 100,
    impostoEstimado: Math.round(impostoEstimadoTotal * 100) / 100,
    empresas: emps,
    totalLancamentos: todosLancs.length,
  };
}

export function obrigacoesStatus() {
  const json = storage.getItem(CHAVE_OBRIGACOES);
  if (!json) return {};
  try {
    const obj = JSON.parse(json);
    return obj && typeof obj === 'object' ? obj : {};
  } catch {
    return {};
  }
}

export function salvarStatusObrigacao(chave, dadosOuStatus) {
  if (!chave) return null;
  const atual = obrigacoesStatus();
  if (typeof dadosOuStatus === 'boolean') {
    atual[chave] = { ...(atual[chave] || {}), feito: dadosOuStatus };
  } else if (typeof dadosOuStatus === 'string') {
    atual[chave] = { ...(atual[chave] || {}), status: dadosOuStatus };
  } else if (dadosOuStatus && typeof dadosOuStatus === 'object') {
    atual[chave] = { ...(atual[chave] || {}), ...dadosOuStatus };
  }
  storage.setItem(CHAVE_OBRIGACOES, JSON.stringify(atual));
  notificar();
  return atual[chave];
}

export function marcarObrigacaoFeita(chave, feito = true) {
  return salvarStatusObrigacao(chave, {
    feito: Boolean(feito),
    feitoEm: feito ? new Date().toISOString() : null,
  });
}

export function marcarObrigacaoLembrar(chave, lembrar = true) {
  return salvarStatusObrigacao(chave, {
    lembrar: Boolean(lembrar),
    lembrarEm: lembrar ? new Date().toISOString() : null,
  });
}
