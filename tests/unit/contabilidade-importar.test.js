const { lerArquivoExtrato } = require('./importar');
const assert = require('assert');

// Fixture: simples CSV
const csvSimples = `data,descricao,valor,contraparte
2023-10-01,Compra de material,100.00,Fornecedor A
2023-10-02,Pagamento fatura,-250.50,Energia Eletrica`;

async function testarImportacao() {
  console.log('Testando importação de CSV...');
  // Nota: lerArquivoExtrato chama lerExtrato internamente
  const movs = lerArquivoExtrato({ name: 'teste.csv', content: csvSimples });
  assert.strictEqual(movs.length, 2);
  assert.strictEqual(movs[0].valor, 100.00);
  assert.strictEqual(movs[1].tipo, 'saida');
  console.log('CSV ok.');

  console.log('Testando formato desconhecido...');
  try {
    const res = lerArquivoExtrato({ name: 'teste.xyz', content: 'qualquer' });
    assert.strictEqual(res, 'precisa de conferência');
    console.log('Formato desconhecido ok.');
  } catch (e) {
    console.error('Falha no formato desconhecido:', e);
    process.exit(1);
  }
}

testarImportacao().then(() => console.log('Testes OK.'));
