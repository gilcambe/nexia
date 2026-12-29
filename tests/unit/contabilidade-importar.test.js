const assert = require('node:assert');
const { describe, it } = require('node:test');
const { lerExtrato } = require('../../apps/contabilidade/src/lib/conciliacao.js');

describe('Contabilidade: Importar Extratos', () => {
  it('deve ler CSV simples corretamente', () => {
    const csv = '2023-10-01,Pagamento Cliente,150.00,Cliente A';
    const movs = lerExtrato(csv, 'csv');
    assert.strictEqual(movs.length, 1);
    assert.strictEqual(movs[0].contraparte, 'Cliente A');
    assert.strictEqual(movs[0].valor, 150.00);
  });

  it('deve retornar vazio para formato desconhecido', () => {
    const movs = lerExtrato('conteudo qualquer', 'desconhecido');
    assert.strictEqual(movs.length, 0);
  });
});
