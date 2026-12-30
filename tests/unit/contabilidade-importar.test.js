import { lerArquivoExtrato } from './importar';
import assert from 'node:assert';

// Fixture: simples CSV
const csvFixture = `data,descricao,valor
2023-10-01,Compra no mercado,50.00
2023-10-02,Pagamento conta,120.50`;

async function testar() {
  // Teste CSV
  const resCsv = await lerArquivoExtrato({ nome: 'teste.csv', texto: csvFixture });
  assert.strictEqual(resCsv.ok, true);
  assert.strictEqual(resCsv.length, 2);
  assert.strictEqual(resCsv[0].descricao, 'Compra no mercado');
  assert.strictEqual(resCsv[0].valor, 50.00);

  // Teste formato inválido
  const resErro = await lerArquivoExtrato({ nome: 'foto.jpg', texto: '???' });
  assert.strictEqual(resErro.ok, false);
  assert.ok(resErro.erro.includes('Formato desconhecido'));

  console.log('Todos os testes passaram!');
}

testar().catch(err => {
  console.error(err);
  process.exit(1);
});
