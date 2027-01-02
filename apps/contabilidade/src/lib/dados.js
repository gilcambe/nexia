// Armazenamento da demo: fica no próprio aparelho (localStorage) com DADOS DE TESTE.
// Tudo é editável e apagável (regra do dono). Depois o Cortex troca por Firebase sem mudar as telas.
import { novaEmpresa, novoLancamento, lancamentosDaEmpresa, relatorioMes } from './contabilidade.js';

const K_EMP = 'kc_empresas', K_LAN = 'kc_lancamentos', K_SEED = 'kc_semeado_v1';
const K_OBR = 'kc_obrig_feitas', K_APR = 'kc_classif_aprendidas';
const temLS = typeof localStorage !== 'undefined';

const ler = (k, def) => {
  if (!temLS) return def;
  try { return JSON.parse(localStorage.getItem(k)) ?? def; } catch { return def; }
};
const grava = (k, v) => { if (temLS) localStorage.setItem(k, JSON.stringify(v)); emitir(); };

const ouvintes = new Set();
export const assinar = (fn) => { ouvintes.add(fn); return () => { ouvintes.delete(fn); }; };
const emitir = () => ouvintes.forEach((fn) => { try { fn(); } catch { /* segue */ } });

function semear() {
  if (!temLS || localStorage.getItem(K_SEED)) return;
  const emp = [
    novaEmpresa({ nome: 'Padaria Pão Nosso ME', cnpj: '12.345.678/0001-90', regime: 'simples', responsavel: 'Ana Souza' }),
    novaEmpresa({ nome: 'TransLog Transportes Ltda', cnpj: '98.765.432/0001-10', regime: 'presumido', responsavel: 'Carlos Lima' }),
    novaEmpresa({ nome: 'Studio Bela Estética', cnpj: '11.222.333/0001-44', regime: 'simples', responsavel: 'Marina Dias' }),
  ];
  const mes = new Date().toISOString().slice(0, 7);
  const L = (empresaId, tipo, dia, valor, categoria, descricao) =>
    novoLancamento({ empresaId, tipo, data: `${mes}-${String(dia).padStart(2, '0')}`, valor, categoria, descricao });
  const lan = [
    L(emp[0].id, 'entrada', 3, 8200, 'Vendas', 'Vendas no balcão'),
    L(emp[0].id, 'entrada', 12, 4100, 'Vendas', 'Encomendas'),
    L(emp[0].id, 'saida', 5, 3200, 'Fornecedores', 'Farinha e insumos'),
    L(emp[0].id, 'saida', 8, 2600, 'Folha', 'Salários'),
    L(emp[1].id, 'entrada', 4, 41000, 'Serviços', 'Fretes do mês'),
    L(emp[1].id, 'saida', 6, 15800, 'Combustível', 'Diesel'),
    L(emp[1].id, 'saida', 15, 9200, 'Manutenção', 'Revisão da frota'),
    L(emp[2].id, 'entrada', 7, 12600, 'Serviços', 'Atendimentos'),
    L(emp[2].id, 'saida', 9, 2100, 'Produtos', 'Cosméticos'),
  ];
  if (temLS) {
    localStorage.setItem(K_EMP, JSON.stringify(emp));
    localStorage.setItem(K_LAN, JSON.stringify(lan));
    localStorage.setItem(K_SEED, '1');
  }
}
semear();

export const empresas = () => ler(K_EMP, []);
export const empresa = (id) => empresas().find((e) => e.id === id) || null;

export function salvarEmpresa(dados) {
  const lista = empresas();
  if (dados.id && lista.some((e) => e.id === dados.id)) {
    const nova = lista.map((e) => (e.id === dados.id ? { ...e, ...novaEmpresa({ ...e, ...dados }) } : e));
    grava(K_EMP, nova);
    return dados.id;
  }
  const e = novaEmpresa(dados);
  grava(K_EMP, [...lista, e]);
  return e.id;
}

export function apagarEmpresa(id) {
  grava(K_EMP, empresas().filter((e) => e.id !== id));
  grava(K_LAN, todosLancamentos().filter((l) => l.empresaId !== id)); // leva junto os lançamentos
}

const todosLancamentos = () => ler(K_LAN, []);
export const lancamentos = (empresaId) => lancamentosDaEmpresa(todosLancamentos(), empresaId)
  .sort((a, b) => String(b.data).localeCompare(String(a.data)));

export function salvarLancamento(dados) {
  const todos = todosLancamentos();
  if (dados.id && todos.some((l) => l.id === dados.id)) {
    grava(K_LAN, todos.map((l) => (l.id === dados.id ? { ...l, ...novoLancamento({ ...l, ...dados }) } : l)));
    return dados.id;
  }
  const l = novoLancamento(dados);
  grava(K_LAN, [...todos, l]);
  return l.id;
}

export function apagarLancamento(id) {
  grava(K_LAN, todosLancamentos().filter((l) => l.id !== id));
}

export const relatorio = (empresaId, ano, mes) => relatorioMes(todosLancamentos(), empresa(empresaId), ano, mes);

// --- Obrigações: marcar como feito (por chave de obrigacoes.js) ---
export const obrigacoesFeitas = () => ler(K_OBR, {});
export const obrigacaoFeita = (chave) => Boolean(obrigacoesFeitas()[chave]);
export function marcarObrigacao(chave, feita) {
  const m = obrigacoesFeitas();
  if (feita) m[chave] = true; else delete m[chave];
  grava(K_OBR, m);
}

// --- Classificação: o que o contador já corrigiu (palavraChave -> conta) ---
export const classificacoesAprendidas = () => ler(K_APR, {});
export function aprenderClassificacao(chave, conta) {
  if (!chave || !conta) return;
  const m = classificacoesAprendidas();
  m[chave] = conta;
  grava(K_APR, m);
}

// --- Cópia de segurança: exportar e restaurar tudo ---
export function exportarTudo() {
  return {
    app: 'kernex-contabilidade', versao: 1, em: new Date().toISOString(),
    empresas: empresas(),
    lancamentos: todosLancamentos(),
    obrigacoesFeitas: obrigacoesFeitas(),
    aprendidas: classificacoesAprendidas(),
  };
}
export function importarTudo(obj) {
  if (!obj || typeof obj !== 'object' || !Array.isArray(obj.empresas)) {
    throw new Error('Arquivo de cópia inválido.');
  }
  if (!temLS) return;
  localStorage.setItem(K_EMP, JSON.stringify(obj.empresas));
  localStorage.setItem(K_LAN, JSON.stringify(Array.isArray(obj.lancamentos) ? obj.lancamentos : []));
  localStorage.setItem(K_OBR, JSON.stringify(obj.obrigacoesFeitas || {}));
  localStorage.setItem(K_APR, JSON.stringify(obj.aprendidas || {}));
  localStorage.setItem(K_SEED, '1');
  emitir();
}

// Para o painel: empresas com uma pendência simulada (documentos a revisar) — demo.
export const resumoPainel = () => {
  const es = empresas();
  const ano = new Date().getFullYear(), mes = new Date().getMonth();
  return es.map((e) => ({ empresa: e, rel: relatorio(e.id, ano, mes) }));
};
