'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('node:url');

const mod = () => import(pathToFileURL(path.join(__dirname, '..', '..', 'apps/contabilidade/src/lib/sugestao.js')).href);

test('sugerirCategoria reconhece palavras-chave comuns', async () => {
  const { sugerirCategoria } = await mod();
  assert.equal(sugerirCategoria('Tarifa bancária'), 'Tarifas bancárias');
  assert.equal(sugerirCategoria('Pagamento de salários'), 'Folha');
  assert.equal(sugerirCategoria('DARF DAS Simples'), 'Impostos');
  assert.equal(sugerirCategoria('Diesel no posto'), 'Combustível');
  assert.equal(sugerirCategoria('Recebimento cliente ABC'), 'Vendas');
});

test('sugerirCategoria devolve vazio quando não sabe', async () => {
  const { sugerirCategoria } = await mod();
  assert.equal(sugerirCategoria('xpto zzz'), '');
  assert.equal(sugerirCategoria(''), '');
});

test('o aprendido tem prioridade sobre as regras', async () => {
  const { sugerirCategoria } = await mod();
  const aprendidas = { acme: 'Fornecedor ACME' };
  assert.equal(sugerirCategoria('Compra acme ltda', aprendidas), 'Fornecedor ACME');
});

test('chaveAprendizado pega a primeira palavra significativa', async () => {
  const { chaveAprendizado } = await mod();
  assert.equal(chaveAprendizado('Tarifa bancária 12/26'), 'tarifa');
  assert.equal(chaveAprendizado('  '), '');
});
