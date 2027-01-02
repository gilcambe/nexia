import { lerArquivoExtrato } from '../../src/lib/importar.js';
import assert from 'assert';

// Fixture: extrato CSV simples
const csvConteudo = `data,descricao,valor,contraparte
2023-10-01,Compra Loja,100.00,Loja Exemplo
2023-10-02,Pagamento,50.00,Serviço X`;

try {
  // Teste: Ler CSV
  const movs = await lerArquivoExtrato(csvConteudo);
  assert.strictEqual(movs.length, 2, 'Deve ler 2 movimentos do CSV');
  assert.strictEqual(movs[0].valor, 100, 'Valor deve ser 100');
  assert.strictEqual(movs[0].descricao, 'Compra Loja', 'Descrição deve ser Compra Loja');

  // Teste: Formato desconhecido
  const erro = await lerArquivoExtrato('conteudo sem formato identificavel');
  assert.strictEqual(erro.ok, false, 'Formato desconhecido deve retornar erro');
  
  console.log('Testes de contabilidade-importar passaram!');
} catch (e) {
  console.error('Teste falhou:', e);
  process.exit(1);
}
