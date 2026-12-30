
const { lerExtrato, lerArquivoExtrato } = require('./apps/contabilidade/src/lib/conciliacao.js');
const assert = require('assert');

// Fixture de teste: planilha/csv simples
const csvSimples = `data,descricao,valor,contraparte
2023-10-01,Compra no mercado,50.00,Mercado X
2023-10-02,Pagamento fatura,1000.00,Banco Y`;

const testImportacao = async () => {
  console.log('Testando importação de CSV...');
  const movs = lerExtrato(csvSimples, 'csv');
  assert.strictEqual(movs.length, 2);
  assert.strictEqual(movs[0].valor, 50.00);
  assert.strictEqual(movs[0].contraparte, 'Mercado X');
  console.log('Sucesso: CSV parseado.');

  console.log('Testando lerArquivoExtrato com formato desconhecido...');
  const erro = await lerArquivoExtrato('conteudo', 'pdf-invalido');
  assert.ok(Array.isArray(erro));
  console.log('Sucesso: Tratamento de erro robusto.');
};

testImportacao().then(() => console.log('Todos os testes passaram!')).catch(err => {
  console.error(err);
  process.exit(1);
});
