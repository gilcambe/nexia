const { test } = require('node:test');
const assert = require('node:assert/strict');
const schemas = require('../../nexia-ai/vault/schemas.js');

test('schema de execução contém a definição correta do campo modo_plano', () => {
  const execSchema = schemas.execucaoSchema || (schemas.schemas && schemas.schemas.execucao);
  assert.ok(execSchema, 'Schema de execução deve estar exportado');
  assert.equal(execSchema.modo_plano.type, 'boolean');
  assert.equal(execSchema.modo_plano.optional, true);
});

test('valida registro de execução aceitando modo_plano true, false e rejeitando tipo inválido', () => {
  const validar = schemas.validarExecucao;
  assert.equal(typeof validar, 'function', 'Função validarExecucao deve existir');

  // Caso comum: modo_plano true
  const resTrue = validar({ status: 'concluido', modo_plano: true });
  assert.equal(resTrue.valido, true);

  // Caso de borda: modo_plano false
  const resFalse = validar({ status: 'concluido', modo_plano: false });
  assert.equal(resFalse.valido, true);

  // Entrada inválida: modo_plano não booleano
  const resInvalido = validar({ status: 'concluido', modo_plano: 'sim' });
  assert.equal(resInvalido.valido, false);
});
