import { test, assert } from 'node:test';
import { interpretarTexto } from '../../apps/contabilidade/src/lib/documentos.js';

test('deve interpretar texto com valor e data', () => {
  const texto = 'Recibo de pagamento de fornecedor R$ 1.234,56 em 10/11/2026';
  const resultado = interpretarTexto(texto);
  
  assert.strictEqual(resultado.valor, 1234.56);
  assert.strictEqual(resultado.data, '2026-11-10');
  assert.strictEqual(resultado.tipo, 'despesa');
  assert.strictEqual(resultado.categoria, 'fornecedor');
});

test('deve identificar venda como entrada', () => {
  const texto = 'Nota fiscal de venda no valor de R$ 500,00';
  const resultado = interpretarTexto(texto);
  
  assert.strictEqual(resultado.tipo, 'receita');
  assert.strictEqual(resultado.categoria, 'vendas');
});
