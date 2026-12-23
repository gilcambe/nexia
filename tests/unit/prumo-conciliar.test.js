'use strict';
// #4651: conciliação sozinha (notificação x banco x conta prevista), sem contar o mesmo movimento 2 vezes.
const test = require('node:test');
const assert = require('node:assert/strict');
const cc = require('../../netlify/functions/prumo-lib/conciliar.js');

function banco() {
  const dados = new Map();
  const col = (c) => ({ doc: (id) => ({ set: async (v) => { dados.set(`${c}/${id}`, v); }, delete: async () => { dados.delete(`${c}/${id}`); },
    get: async () => ({ exists: dados.has(`${c}/${id}`), data: () => dados.get(`${c}/${id}`) }) }) });
  const lista = (c) => [...dados.entries()].filter(([k]) => k.startsWith(c + '/')).map(([k, v]) => ({ ...v, id: k.slice(c.length + 1) }));
  return { dados, base: { collection: col }, lista };
}
const banc = (data, valor, tipo = 'despesa', descricao = 'PAG*LOJA X') => ({ data, descricao, estabelecimento: descricao, valor, tipo, categoria: 'outros', origem: 'openfinance', status: 'realizado' });

test('CC1: notificação de R$ 42,00 hoje + banco R$ 42,00 amanhã = 1 lançamento, com a categoria corrigida', async () => {
  const b = banco(); const col = b.base.collection('lancamentos');
  await col.doc('nt-1').set({ data: '2026-12-20', descricao: 'Compra Almoço', valor: 42, tipo: 'despesa', categoria: 'alimentacao', origem: 'notificacao', conferir: true });
  const lista = b.lista('lancamentos');
  const r = await cc.gravarConciliando(col, banc('2026-12-21', 42), 'pg-9', lista, '2026-12-21T10:00:00Z');
  assert.equal(r, 'conciliado');
  const todos = b.lista('lancamentos');
  assert.equal(todos.length, 1);
  assert.equal(todos[0].id, 'nt-1');
  assert.equal(todos[0].categoria, 'alimentacao');
  assert.equal(todos[0].banco_id, 'pg-9');
  assert.equal(todos[0].conferir, false);
  assert.equal(todos[0].data, '2026-12-21');
  assert.deepEqual(cc.idsConciliados(todos), ['pg-9']);
});

test('CC2: conta fixa prevista R$ 99,90 dia 10 + débito R$ 99,90 dia 11 = conta uma vez só', async () => {
  const b = banco(); const col = b.base.collection('lancamentos');
  await col.doc('fx-1').set({ data: '2026-12-10', descricao: 'Internet', valor: 99.9, tipo: 'despesa', categoria: 'moradia', origem: 'recorrencia' });
  const r = await cc.gravarConciliando(col, banc('2026-12-11', 99.9), 'pg-2', b.lista('lancamentos'), 'x');
  assert.equal(r, 'conciliado');
  const todos = b.lista('lancamentos');
  assert.equal(todos.length, 1);
  assert.equal(todos[0].status, 'realizado');
  assert.equal(todos.reduce((s, l) => s + l.valor, 0), 99.9);
});

test('CC3: dois gastos iguais do banco no mesmo dia, sem notificação, continuam sendo dois', async () => {
  const b = banco(); const col = b.base.collection('lancamentos'); const lista = [];
  assert.equal(await cc.gravarConciliando(col, banc('2026-12-20', 10), 'pg-a', lista, 'x'), 'novo');
  assert.equal(await cc.gravarConciliando(col, banc('2026-12-20', 10), 'pg-b', lista, 'x'), 'novo');
  assert.equal(b.lista('lancamentos').length, 2);
});

test('CC4: longe na data, valor diferente ou sentido diferente não junta', () => {
  const nt = { id: 'nt-1', data: '2026-12-01', valor: 42, tipo: 'despesa', origem: 'notificacao' };
  assert.equal(cc.acharPar(banc('2026-12-10', 42), [nt]), null);
  assert.equal(cc.acharPar(banc('2026-12-01', 42.01), [nt]), null);
  assert.equal(cc.acharPar(banc('2026-12-01', 42, 'receita'), [nt]), null);
  assert.equal(cc.acharPar(banc('2026-12-01', 42), [{ ...nt, origem: 'manual' }]), null, 'lançamento manual realizado não é alvo');
  assert.equal(cc.acharPar(banc('2026-12-01', 42), [{ ...nt, banco_id: 'pg-0' }]), null, 'já conciliado não junta de novo');
});

test('CC5: dois candidatos iguais = dúvida: grava o do banco para conferir, sem juntar', async () => {
  const b = banco(); const col = b.base.collection('lancamentos');
  await col.doc('nt-1').set({ data: '2026-12-19', valor: 5, tipo: 'despesa', origem: 'notificacao' });
  await col.doc('nt-2').set({ data: '2026-12-21', valor: 5, tipo: 'despesa', origem: 'notificacao' });
  const r = await cc.gravarConciliando(col, banc('2026-12-20', 5), 'pg-3', b.lista('lancamentos'), 'x');
  assert.equal(r, 'duvida');
  const pg = b.dados.get('lancamentos/pg-3');
  assert.equal(pg.conferir, true);
});

test('CC6: notificação que chega depois do banco não entra (bancoJaTem)', () => {
  const ex = [{ ...banc('2026-12-20', 42), id: 'pg-1' }];
  assert.equal(cc.bancoJaTem({ data: '2026-12-20', valor: 42, tipo: 'despesa' }, ex), true);
  assert.equal(cc.bancoJaTem({ data: '2026-12-20', valor: 43, tipo: 'despesa' }, ex), false);
});

test('CC7: Separar desfaz: volta a notificação como era e o banco vira lançamento próprio', async () => {
  const b = banco(); const col = b.base.collection('lancamentos');
  await col.doc('nt-1').set({ data: '2026-12-20', descricao: 'Compra', valor: 42, tipo: 'despesa', categoria: 'alimentacao', origem: 'notificacao', conferir: true });
  await cc.gravarConciliando(col, banc('2026-12-21', 42), 'pg-9', b.lista('lancamentos'), 'x');
  const [st, corpo] = await cc.agirConciliar('conciliado_desfazer', { id: 'nt-1' }, { base: b.base, agoraIso: 'y' });
  assert.equal(st, 200); assert.equal(corpo.banco_id, 'pg-9');
  const nt = b.dados.get('lancamentos/nt-1');
  assert.equal(nt.data, '2026-12-20'); assert.equal(nt.conferir, true); assert.equal(nt.banco_id, undefined);
  assert.equal(b.dados.get('lancamentos/pg-9').origem, 'openfinance');
  assert.equal(cc.acharPar(banc('2026-12-21', 42), b.lista('lancamentos')).alvo.id, 'nt-1', 'regra pura ainda acharia; quem impede regravar é o id pg-9 já existir');
});
