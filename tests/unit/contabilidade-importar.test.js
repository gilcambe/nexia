const { lerArquivoExtrato } = require('./conciliacao.js');
const assert = require('assert');

async function testarImportacao() {
  console.log('Iniciando testes de importação...');

  // Fixture: CSV simples simulado
  const csvSimples = `data,descricao,valor,contraparte
2023-10-01,Pagamento Aluguel,-1500.00,Imobiliaria X
2023-10-05,Receita Venda,3000.00,Cliente Y`;

  const resultado = await lerArquivoExtrato(csvSimples);
  
  assert.strictEqual(resultado.length, 2, 'Deve ler 2 movimentos do CSV');
  assert.strictEqual(resultado[0].descricao, 'Pagamento Aluguel');
  assert.strictEqual(resultado[0].valor, 1500);
  assert.strictEqual(resultado[0].tipo, 'saida');

  console.log('Teste de CSV passou!');

  // Fixture: formato desconhecido
  const resultadoErro = await lerArquivoExtrato('conteudo qualquer que não é CSV nem OFX');
  assert.strictEqual(resultadoErro.length, 0, 'Resultado deve ser vazio para formato desconhecido');
  assert.strictEqual(resultadoErro.status, 'erro', 'Status deve ser erro');
  
  console.log('Teste de erro passou!');
  console.log('Todos os testes de importação passaram com sucesso.');
}

testarImportacao().catch(err => {
  console.error('Falha nos testes:', err);
  process.exit(1);
});
