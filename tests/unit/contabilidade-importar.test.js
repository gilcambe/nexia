const assert = require('node:assert');
const { lerExtrato } = require('../../apps/contabilidade/src/lib/conciliacao.js');

// Mock para testes unitários de importação de arquivo
// O motor real chamará lerExtrato após o parse no frontend ou no worker
// Testamos aqui se a lógica de detecção e processamento mantém a integridade

function testarImportacao() {
  console.log('Iniciando testes de importação...');

  // 1. Teste de CSV básico (já suportado pelo motor atual)
  const csvSimples = "2023-10-01,Compra no Mercado, -150.00,Mercado X\n2023-10-02,Recebimento, 500.00,Cliente Y";
  const movsCsv = lerExtrato(csvSimples, 'csv');
  assert.strictEqual(movsCsv.length, 2, 'Deveria ler 2 movimentos do CSV');
  assert.strictEqual(movsCsv[0].valor, 150.00);
  assert.strictEqual(movsCsv[0].tipo, 'saida');

  // 2. Teste de formato desconhecido / vazio
  const movsVazio = lerExtrato('', 'pdf'); // PDF ainda não implementado (deve retornar vazio ou erro claro)
  assert.ok(Array.isArray(movsVazio), 'Formato não suportado deve retornar array vazio');
  assert.strictEqual(movsVazio.length, 0);

  console.log('Testes de importação passaram com sucesso!');
}

try {
  testarImportacao();
  process.exit(0);
} catch (e) {
  console.error('Falha nos testes:', e);
  process.exit(1);
}
