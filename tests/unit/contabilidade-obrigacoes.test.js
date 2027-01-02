import test from 'node:test';
import assert from 'node:assert';
import { obrigacoesDoMes } from '../../src/lib/contabilidade.js';

test('Simples Nacional gera DAS no dia 20 e demais obrigações', () => {
  const lista = obrigacoesDoMes('simples', 2026, 5);
  assert.ok(Array.isArray(lista));
  const das = lista.find((o) => o.nome === 'DAS');
  assert.ok(das, 'Deve conter o DAS');
  assert.equal(das.vencimento, '2026-05-20');
  
  for (const item of lista) {
    assert.match(item.vencimento, /^2026-05-\d{2}$/, 'Todas as datas devem cair no ano/mes pedido');
  }
});

test('Lucro Presumido gera obrigações específicas', () => {
  const lista = obrigacoesDoMes('presumido', 2026, 6);
  assert.ok(Array.isArray(lista));
  const pisCofins = lista.find((o) => o.nome === 'PIS/COFINS');
  assert.ok(pisCofins, 'Deve conter PIS/COFINS');
  assert.equal(pisCofins.vencimento, '2026-06-25');

  for (const item of lista) {
    assert.match(item.vencimento, /^2026-06-\d{2}$/, 'Todas as datas devem cair no ano/mes pedido');
  }
});

test('Regime inválido ou desconhecido cai em Simples Nacional', () => {
  const listaSimples = obrigacoesDoMes('simples', 2026, 4);
  const listaInvalido = obrigacoesDoMes('outro', 2026, 4);
  assert.deepEqual(listaInvalido, listaSimples);
});
