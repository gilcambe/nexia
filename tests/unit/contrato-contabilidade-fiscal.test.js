// tests/unit/contabilidade-fiscal.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const { conferir } = require('../../apps/contabilidade/src/lib/fiscal.js');

test('deve detectar diferença de R$ 2,18 apontando nota e CFOP', () => {
  const contabil = { lancamentos: [] };
  const fiscal = {
    notas: [
      {
        numero: '12345',
        cfop: '5405',
        total: 150.00,
        icms: 2.18,
        data: '2023-05-10'
      }
    ]
  };

  const diffs = conferir(contabil, fiscal);

  // caso comum: deve encontrar exatamente uma diferença
  assert.equal(diffs.length, 1, 'Deve haver uma diferença detectada');

  const diff = diffs[0];
  // valor da diferença
  assert.equal(diff.valor, 2.18, 'Valor da diferença deve ser 2.18');
  // onde está a diferença
  assert.equal(diff.ondeEsta, 'fiscal', "ondeEsta deve ser 'fiscal'");
  // causa provável deve conter nota e CFOP
  assert.ok(diff.causaProvavel.includes('12345'), 'Causa provável deve conter o número da nota');
  assert.ok(diff.causaProvavel.includes('5405'), 'Causa provável deve conter o CFOP');
});
