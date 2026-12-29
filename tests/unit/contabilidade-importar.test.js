const { lerExtrato } = require('./conciliacao.js');

function testarImportacao() {
  console.log('Teste de importação simples...');
  const csv = '2023-10-01,Compra no Mercado,150.00,Mercadinho\n2023-10-02,Pix recebido,500.00,Cliente A';
  const movs = lerExtrato(csv, 'csv');
  if (movs.length !== 2) throw new Error('Falha na quantidade');
  console.log('Movimentações:', movs);
}

testarImportacao();
