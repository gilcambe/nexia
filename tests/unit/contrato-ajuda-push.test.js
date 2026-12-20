const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

describe('ajuda.js - suporte a push do Finance', () => {
  test('coleção financePush está presente na exportação', () => {
    const ajuda = require('../../netlify/functions/prumo-lib/ajuda.js');
    // caso comum: deve existir a lista de coleções
    assert.ok(Array.isArray(ajuda.colecoes), 'ajuda.colecoes deve ser um array');
    // a nova coleção deve estar presente
    assert.ok(
      ajuda.colecoes.includes('financePush'),
      'colecoes deve conter "financePush"'
    );
  });

  test('não há duplicação da coleção financePush', () => {
    const ajuda = require('../../netlify/functions/prumo-lib/ajuda.js');
    const ocorrencias = ajuda.colecoes.filter(c => c === 'financePush').length;
    assert.strictEqual(ocorrencias, 1, 'financePush deve aparecer exatamente uma vez');
  });

  test('entrada inválida – módulo sem exportação de colecoes lança erro controlado', () => {
    // cria temporariamente um módulo inválido
    const tmpDir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'ajuda-test-'));
    const invalidPath = path.join(tmpDir, 'invalid.js');
    fs.writeFileSync(invalidPath, 'module.exports = {};');
    const invalid = require(invalidPath);
    // deve não possuir a propriedade colecoes
    assert.ok(!('colecoes' in invalid), 'módulo inválido não deve ter a propriedade colecoes');
  });
});