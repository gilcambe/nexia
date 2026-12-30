import test from 'node:test';
import assert from 'node:assert';
import { lerArquivoExtrato } from '../../src/lib/importar.js';

test('contabilidade-importar: deve processar CSV simples', async () => {
  const csvContent = '2023-10-01,Compra teste,100.00,Fornecedor A';
  const file = new File([csvContent], 'extrato.csv', { type: 'text/csv' });
  
  const resultado = await lerArquivoExtrato(file);
  assert.ok(Array.isArray(resultado), 'Deve devolver array de movimentações');
  assert.strictEqual(resultado.length, 1);
  assert.strictEqual(resultado[0].descricao, 'Compra teste');
  assert.strictEqual(resultado[0].valor, 100.00);
});

test('contabilidade-importar: formato desconhecido devolve erro', async () => {
  const file = new File(['conteúdo estranho'], 'invalido.txt', { type: 'text/plain' });
  
  const resultado = await lerArquivoExtrato(file);
  assert.ok(resultado && typeof resultado === 'object' && resultado.erro, 'Deve devolver um erro');
});
