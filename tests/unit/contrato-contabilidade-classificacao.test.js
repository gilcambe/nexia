// tests/unit/contabilidade-classificacao.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

// Importar o módulo a ser testado (CommonJS)
const classificacao = require('../../apps/contabilidade/src/lib/classificacao.js');

// Helper para criar histórico e regras de exemplo
function criarHistorico() {
  // estrutura: { contraparte: { descricao: { conta, categoria } } }
  return {};
}

function criarRegras() {
  // estrutura: { palavraChave: contaReduzida }
  return {
    salário: { conta: '1.1.01', categoria: 'Folha de Pagamento' }
  };
}

test('sugerirConta usa regra de palavra‑chave para sugerir conta de folha', () => {
  const mov = { descricao: 'Pagamento de salário de janeiro' };
  const historico = criarHistorico();
  const regras = criarRegras();

  const sugestao = classificacao.sugerirConta(mov, historico, regras);

  assert.deepEqual(sugestao, {
    conta: '1.1.01',
    categoria: 'Folha de Pagamento',
    confianca: 1 // confiança total quando há regra
  });
});

test('aprender grava correção e sugestão subsequente usa histórico', () => {
  const historico = criarHistorico();
  const regras = criarRegras();

  // Primeiro movimento sem histórico nem regra específica -> baixa confiança
  const mov1 = { descricao: 'Transferência para ACME', contraparte: 'ACME' };
  const primeiraSugestao = classificacao.sugerirConta(mov1, historico, regras);
  assert.strictEqual(primeiraSugestao.confianca, 0);

  // Contador corrige a conta para "2.3.04" (exemplo) e categoria "Vendas"
  const correcao = {
    movimentacao: mov1,
    conta: '2.3.04',
    categoria: 'Vendas'
  };
  classificacao.aprender(historico, correcao);

  // Próxima movimentação da mesma contraparte deve usar histórico
  const mov2 = { descricao: 'Outra transferência', contraparte: 'ACME' };
  const segundaSugestao = classificacao.sugerirConta(mov2, historico, regras);

  assert.deepEqual(segundaSugestao, {
    conta: '2.3.04',
    categoria: 'Vendas',
    confianca: 0.9 // confiança alta por histórico, mas não total
  });
});

test('sugerirConta retorna baixa confiança quando não há regra nem histórico', () => {
  const mov = { descricao: 'Despesa genérica', contraparte: 'XYZ' };
  const historico = criarHistorico();
  const regras = criarRegras();

  const sugestao = classificacao.sugerirConta(mov, historico, regras);
  assert.strictEqual(sugestao.confianca, 0);
  assert.strictEqual(sugestao.conta, undefined);
  assert.strictEqual(sugestao.categoria, undefined);
});
