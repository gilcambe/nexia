'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('node:url');

const mod = () => import(pathToFileURL(path.join(__dirname, '..', '..', 'apps/contabilidade/src/lib/obrigacoes.js')).href);

test('Simples Nacional inclui DAS no dia 20 e tudo no mês pedido', async () => {
  const { obrigacoesDoMes } = await mod();
  const lista = obrigacoesDoMes('simples', 2026, 5);
  assert.ok(Array.isArray(lista) && lista.length > 0);
  const das = lista.find((o) => o.nome === 'DAS');
  assert.ok(das, 'deve conter o DAS');
  assert.equal(das.vencimento, '2026-05-20');
  for (const o of lista) assert.match(o.vencimento, /^2026-05-\d{2}$/);
});

test('Lucro Presumido inclui PIS/COFINS no dia 25', async () => {
  const { obrigacoesDoMes } = await mod();
  const lista = obrigacoesDoMes('presumido', 2026, 6);
  const pc = lista.find((o) => o.nome === 'PIS/COFINS');
  assert.ok(pc, 'deve conter PIS/COFINS');
  assert.equal(pc.vencimento, '2026-06-25');
  for (const o of lista) assert.match(o.vencimento, /^2026-06-\d{2}$/);
});

test('Regime desconhecido cai no Simples', async () => {
  const { obrigacoesDoMes } = await mod();
  assert.deepEqual(obrigacoesDoMes('outro', 2026, 4), obrigacoesDoMes('simples', 2026, 4));
});

test('chaveObrigacao é única por empresa/mês/nome', async () => {
  const { chaveObrigacao } = await mod();
  assert.equal(chaveObrigacao('e1', 2026, 3, 'DAS'), 'e1|2026-03|DAS');
  assert.notEqual(chaveObrigacao('e1', 2026, 3, 'DAS'), chaveObrigacao('e2', 2026, 3, 'DAS'));
});
