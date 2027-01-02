'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('node:url');

const mod = () => import(pathToFileURL(path.join(__dirname, '..', '..', 'apps/contabilidade/src/lib/classificacao.js')).href);

test('sugerirConta reconhece palavras-chave comuns', async () => {
  const { sugerirConta } = await mod();
  assert.equal(sugerirConta('Tarifa bancária'), 'Tarifas bancárias');
  assert.equal(sugerirConta('Pagamento de salários'), 'Folha');
  assert.equal(sugerirConta('DARF DAS Simples'), 'Impostos');
  assert.equal(sugerirConta('Diesel no posto'), 'Combustível');
  assert.equal(sugerirConta('Recebimento cliente ABC'), 'Vendas');
});

test('sugerirConta devolve vazio quando não sabe', async () => {
  const { sugerirConta } = await mod();
  assert.equal(sugerirConta('xpto zzz'), '');
  assert.equal(sugerirConta(''), '');
});

test('o aprendido tem prioridade sobre as regras', async () => {
  const { sugerirConta } = await mod();
  const aprendidas = { acme: 'Fornecedor ACME' };
  assert.equal(sugerirConta('Compra acme ltda', aprendidas), 'Fornecedor ACME');
});

test('chaveAprendizado pega a primeira palavra significativa', async () => {
  const { chaveAprendizado } = await mod();
  assert.equal(chaveAprendizado('Tarifa bancária 12/26'), 'tarifa');
  assert.equal(chaveAprendizado('  '), '');
});
