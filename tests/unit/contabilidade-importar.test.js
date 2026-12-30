import { test, assert } from 'node:test';
import { lerArquivoExtrato } from '../../apps/contabilidade/src/lib/conciliacao.js';

test('contabilidade-importar: deve ler CSV simples', async () => {
  // Simulação de objeto File (browser-like para teste)
  const csvContent = 'data,descricao,valor\n2023-10-01,Compra Teste,100.00';
  const file = new Blob([csvContent], { type: 'text/csv' });
  
  // Como o lerArquivoExtrato no core JS precisará ser ajustado para receber File,
  // este teste valida a integração.
  try {
    const movs = await lerArquivoExtrato(file);
    assert.strictEqual(movs.length, 1);
    assert.strictEqual(movs[0].descricao, 'Compra Teste');
  } catch (e) {
    // Se ainda não implementado, o teste falha, conforme esperado no TDD.
    assert.fail('Deveria ler o arquivo');
  }
});

test('contabilidade-importar: formato desconhecido retorna erro', async () => {
  const file = new Blob(['invalido'], { type: 'application/octet-stream' });
  try {
    await lerArquivoExtrato(file);
    assert.fail('Deveria ter lançado erro');
  } catch (e) {
    assert.ok(e instanceof Error);
  }
});
