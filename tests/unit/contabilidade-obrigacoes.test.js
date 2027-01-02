import test from 'node:test';
import assert from 'node:assert';
import { obrigacoesDoMes } from '../apps/contabilidade/src/lib/obrigacoes.js';

test('Simples gera DAS no dia 20', () => {
  const obs = obrigacoesDoMes('simples', 2026, 11);
  const das = obs.find(o => o.nome === 'DAS');
  assert.ok(das, 'DAS deveria existir');
  assert.strictEqual(das.vencimento, '2026-11-20');
});

test('Presumido gera obrigações específicas', () => {
  const obs = obrigacoesDoMes('presumido', 2026, 5);
  assert.ok(obs.find(o => o.nome === 'PIS/COFINS'), 'PIS/COFINS deveria existir');
  assert.ok(obs.every(o => o.vencimento.startsWith('2026-05')), 'Todas datas devem ser do mês pedido');
});

test('Regime inválido cai em Simples', () => {
  const obs = obrigacoesDoMes('desconhecido', 2026, 2);
  const das = obs.find(o => o.nome === 'DAS');
  assert.ok(das, 'Regime inválido deve gerar DAS (Simples)');
});
