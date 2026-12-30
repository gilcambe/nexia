// tests/unit/contabilidade-importar.test.js
const assert = require('node:assert');
const { lerExtrato } = require('../../apps/contabilidade/src/lib/conciliacao');

// Teste simples para verificar se o motor aceita CSV
const csvFixture = `data,descricao,valor,contraparte
2023-10-01,Teste de pagamento,-100.00,Fornecedor A
2023-10-02,Teste de recebimento,200.00,Cliente B`;

const resultados = lerExtrato(csvFixture, 'csv');

assert.strictEqual(resultados.length, 2, 'Deve ler 2 movimentações');
assert.strictEqual(resultados[0].valor, 100.00);
assert.strictEqual(resultados[1].valor, 200.00);

console.log('Teste de importação passou!');
