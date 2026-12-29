const fs = require('fs');
const { lerArquivoExtrato, lerExtrato } = require('./apps/contabilidade/src/lib/conciliacao.js');

// Teste unitário para importação de extratos
async function testarImportacao() {
  console.log('--- Iniciando testes de importação ---');

  // Teste 1: Formato desconhecido
  const res1 = await lerArquivoExtrato(null);
  if (res1.erro) {
    console.log('✅ OK: Formato desconhecido tratado.');
  } else {
    throw new Error('Falha no teste: deveria retornar erro para arquivo nulo');
  }

  // Teste 2: CSV simples (simulando o comportamento de lerExtrato)
  const csvConteudo = 'data,descricao,valor\n2023-10-01,Pagamento,100.00';
  const res2 = await lerArquivoExtrato({ texto: csvConteudo, nome: 'teste.csv' });
  
  if (res2.length > 0 && res2[0].valor === 100) {
    console.log('✅ OK: CSV importado com sucesso.');
  } else {
    console.error('Falha no teste: CSV não importado corretamente', res2);
    throw new Error('Falha no teste: CSV');
  }

  console.log('--- Testes de importação finalizados com sucesso ---');
}

testarImportacao().catch(err => {
  console.error(err);
  process.exit(1);
});
