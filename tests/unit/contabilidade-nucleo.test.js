'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('node:url');

const mod = () => import(pathToFileURL(path.join(__dirname, '..', '..', 'apps/contabilidade/src/lib/contabilidade.js')).href);

test('CONTABILIDADE: isolamento — lançamentos de uma empresa nunca aparecem em outra', async () => {
  const { novaEmpresa, novoLancamento, lancamentosDaEmpresa } = await mod();
  const a = novaEmpresa({ nome: 'Empresa A' });
  const b = novaEmpresa({ nome: 'Empresa B' });
  const todos = [
    novoLancamento({ empresaId: a.id, tipo: 'entrada', data: '2026-12-01', valor: 100 }),
    novoLancamento({ empresaId: a.id, tipo: 'saida', data: '2026-12-02', valor: 30 }),
    novoLancamento({ empresaId: b.id, tipo: 'entrada', data: '2026-12-01', valor: 999 }),
  ];
  const daA = lancamentosDaEmpresa(todos, a.id);
  assert.strictEqual(daA.length, 2);
  assert.ok(daA.every((l) => l.empresaId === a.id));
  assert.ok(!daA.some((l) => l.valor === 999));
});

test('CONTABILIDADE: relatório do mês soma certo e separa entradas de saídas', async () => {
  const { novaEmpresa, novoLancamento, relatorioMes } = await mod();
  const e = novaEmpresa({ nome: 'Padaria', regime: 'simples' });
  const todos = [
    novoLancamento({ empresaId: e.id, tipo: 'entrada', data: '2026-12-03', valor: 8200 }),
    novoLancamento({ empresaId: e.id, tipo: 'entrada', data: '2026-12-12', valor: 4100 }),
    novoLancamento({ empresaId: e.id, tipo: 'saida', data: '2026-12-05', valor: 3200 }),
    novoLancamento({ empresaId: e.id, tipo: 'entrada', data: '2026-11-30', valor: 5000 }), // mês anterior, não conta
  ];
  const r = relatorioMes(todos, e, 2026, 11); // dezembro = mês 11
  assert.strictEqual(r.entradas, 12300);
  assert.strictEqual(r.saidas, 3200);
  assert.strictEqual(r.resultado, 9100);
  assert.strictEqual(r.quantidade, 3);
});

test('CONTABILIDADE: imposto estimado muda com o regime (Simples 6% x Presumido 11,33%)', async () => {
  const { novaEmpresa, novoLancamento, relatorioMes } = await mod();
  const base = (regime) => {
    const e = novaEmpresa({ nome: 'X', regime });
    const todos = [novoLancamento({ empresaId: e.id, tipo: 'entrada', data: '2026-12-01', valor: 10000 })];
    return relatorioMes(todos, e, 2026, 11);
  };
  assert.strictEqual(base('simples').impostoEstimado, 600);
  assert.strictEqual(base('presumido').impostoEstimado, 1133);
});

test('CONTABILIDADE: nova empresa normaliza regime inválido para Simples', async () => {
  const { novaEmpresa } = await mod();
  assert.strictEqual(novaEmpresa({ nome: 'Z', regime: 'inventado' }).regime, 'simples');
  assert.strictEqual(novaEmpresa({ nome: 'Z', regime: 'presumido' }).regime, 'presumido');
});
