/**
 * Testes para importação de arquivos de extrato.
 */
const assert = require('node:assert');
const { lerArquivoExtrato } = require('../apps/contabilidade/src/lib/conciliacao.js');

async function testarImportacao() {
  console.log('Testando importação...');

  // Fixture: CSV simples
  const csvSimples = '2023-10-01,Pagamento Aluguel,1500.00,Imobiliaria X\n2023-10-02,Receita Vendas,3000.00,Cliente Y';
  const movsCsv = await lerArquivoExtrato(csvSimples, 'csv');
  assert.strictEqual(movsCsv.length, 2);
  assert.strictEqual(movsCsv[0].descricao, 'Pagamento Aluguel');
  assert.strictEqual(movsCsv[0].valor, 1500.00);

  // Fixture: Formato desconhecido (deve devolver array vazio ou tratado, não quebrar)
  const movsErro = await lerArquivoExtrato('conteudo estranho', 'desconhecido');
  assert.ok(Array.isArray(movsErro));

  console.log('Testes de importação passaram!');
}

testarImportacao().catch((e) => {
  console.error('Teste falhou:', e);
  process.exit(1);
});
