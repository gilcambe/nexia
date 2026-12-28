'use strict';
// #4651/#4654 (revisão do PC4, 27/12/2026): prova pela ação de verdade (P.agir), não só pela função solta.
// No PR 4694 a conciliação passava no teste da função, mas pluggy_sincronizar entregava a ela a página do banco
// no lugar dos lançamentos já gravados: nada era conciliado. Dados fictícios.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../../netlify/functions/prumo.js');
const pv = require('../../netlify/functions/prumo-lib/proventos-auto.js');
const cc = require('../../netlify/functions/prumo-lib/conciliar.js');

function banco() {
  const d = new Map();
  const col = (c) => ({
    doc: (id) => ({ collection: (n) => col(`${c}/${id}/${n}`), set: async (v) => { d.set(`${c}/${id}`, v); }, get: async () => { const v = d.get(`${c}/${id}`); return { exists: !!v, id, data: () => v }; }, delete: async () => { d.delete(`${c}/${id}`); } }),
    get: async () => ({ docs: [...d.entries()].filter(([k]) => k.startsWith(c + '/') && !k.slice(c.length + 1).includes('/')).map(([k, v]) => ({ id: k.slice(c.length + 1), data: () => v })) }),
  });
  return { d, collection: col };
}
const resp = (j) => ({ ok: true, status: 200, json: async () => j });
const buscar = (movs) => async (url) => {
  if (url.endsWith('/auth')) return resp({ apiKey: 'k' });
  if (url.includes('/accounts?itemId=')) return resp({ results: [{ id: 'c1', type: 'BANK', subtype: 'CHECKING_ACCOUNT', name: 'Conta X', balance: 100 }] });
  if (url.includes('accountId=c1')) return resp({ results: movs, next: null });
  return { ok: false, status: 404, json: async () => ({}) };
};
const mov = (id, dia, valor) => ({ id, date: `2026-11-${dia}T10:00:00Z`, description: 'PAG*LOJA X', amount: -valor, type: 'DEBIT', category: 'Shopping' });

async function sincronizar(movs, gravados) {
  const b = banco(); P.deps.db = () => b; P.deps.agora = () => new Date('2026-11-20T12:00:00Z');
  P.deps.env = { PLUGGY_CLIENT_ID: 'id', PLUGGY_CLIENT_SECRET: 'sec' }; P.deps.fetch = buscar(movs);
  try {
    await P.agir('u', { acao: 'pluggy_item_salvar', itemId: 'it1' });
    const raiz = [...b.d.keys()].find((k) => k.includes('/config/')).split('/config/')[0];
    for (const [id, l] of Object.entries(gravados)) b.d.set(`${raiz}/lancamentos/${id}`, l);
    const r1 = await P.agir('u', { acao: 'pluggy_sincronizar' }); const r2 = await P.agir('u', { acao: 'pluggy_sincronizar' });
    const lanc = Object.fromEntries([...b.d.entries()].filter(([k]) => k.startsWith(raiz + '/lancamentos/')).map(([k, v]) => [k.split('/').pop(), v]));
    return { r1: r1[1], r2: r2[1], lanc };
  } finally { delete P.deps.env; delete P.deps.fetch; }
}

test('sincronizar junta o banco com a notificação já gravada, e a 2ª vez não regrava', async () => {
  const nt = { data: '2026-11-17', descricao: 'Compra almoço', valor: 42, tipo: 'despesa', categoria: 'alimentacao', origem: 'notificacao', conferir: true };
  const { r1, r2, lanc } = await sincronizar([mov('t1', '18', 42)], { 'nt-1': nt });
  assert.deepEqual(Object.keys(lanc), ['nt-1'], 'um gasto só');
  assert.equal(lanc['nt-1'].banco_id, 'pg-t1'); assert.equal(lanc['nt-1'].categoria, 'alimentacao');
  assert.deepEqual([r1.novos, r1.conciliados, r2.novos, r2.conciliados], [0, 1, 0, 0]);
});

test('uma notificação e dois débitos iguais = dois gastos, nunca um', async () => {
  const nt = { data: '2026-11-18', descricao: 'Café', valor: 5, tipo: 'despesa', categoria: 'alimentacao', origem: 'notificacao', conferir: true };
  const { r1, lanc } = await sincronizar([mov('t1', '18', 5), mov('t2', '18', 5)], { 'nt-1': nt });
  assert.equal(Object.keys(lanc).length, 2); assert.deepEqual([r1.conciliados, r1.novos], [1, 1]);
});

test('débito já juntado com uma notificação não engole a notificação de outra compra igual', () => {
  const junto = { id: 'nt-1', data: '2026-11-18', valor: 5, tipo: 'despesa', origem: 'notificacao', banco_id: 'pg-1', conciliado_tipo: 'notificacao' };
  assert.equal(cc.bancoJaTem({ data: '2026-11-19', valor: 5, tipo: 'despesa' }, [junto]), false);
});

test('provento que a pessoa já lançou à mão, ou apagou, não entra de novo sozinho', async () => {
  const novo = (dividendos) => {
    const b = banco(); for (const { id, ...x } of dividendos) b.d.set('dividendos/' + id, x);
    const c = { agoraIso: '2026-12-20T12:00:00Z', base: b, listarCarteira: async () => [{ ticker: 'ABCD11', quantidade: 100 }], listar: async (col) => (await col.get()).docs.map((x) => ({ ...x.data(), id: x.id })) };
    return { b, roda: async () => { await pv.rodarProventos(c, async () => ({ lista: [{ data: '2026-12-01', valor: 0.8 }] })); return [...b.d.keys()].filter((k) => k.startsWith('dividendos/auto-')).map((k) => k.slice(11)); } };
  };
  const roda = (dividendos) => novo(dividendos).roda();
  assert.deepEqual(await roda([]), ['auto-ABCD11-2026-12-01']);
  assert.deepEqual(await roda([{ id: 'm1', ativo: 'abcd11', data: '2026-12-15', valor: 80, recebido: true }]), [], 'já lançado à mão');
  assert.deepEqual(await roda([{ id: 'm1', ativo: 'ABCD11', data: '2026-10-15', valor: 80 }]), ['auto-ABCD11-2026-12-01'], 'o de outro mês não atrapalha');
  const { b, roda: denovo } = novo([]); await denovo(); b.d.delete('dividendos/auto-ABCD11-2026-12-01');
  assert.deepEqual(await denovo(), [], 'apagado pela pessoa não volta');
});

test('provento: cancelado sai, corrigido muda, fonte vazia não apaga, centavos certos e ativo vendido não entra', async () => {
  const b = banco(); let carteira = [{ ticker: 'ABCD11', quantidade: 33 }, { ticker: 'ABCD11', quantidade: 0.5 }];
  const c = { agoraIso: '2026-12-05T12:00:00Z', base: b, listarCarteira: async () => carteira, listar: async (col) => (await col.get()).docs.map((x) => ({ ...x.data(), id: x.id })) };
  const roda = (lista) => pv.rodarProventos(c, async () => ({ lista })); const k = 'dividendos/auto-ABCD11-2026-12-01'; const velho = { data: '2026-06-01', valor: 1 };
  await roda([velho, { data: '2026-12-01', valor: 0.123 }]);
  assert.equal(b.d.get(k).valor, 4.12, '33,5 cotas x 0,123 = 4,1205');
  await roda([]); assert.ok(b.d.has(k), 'fonte vazia não apaga');
  await roda([velho, { data: '2026-12-01', valor: 0.2 }]); assert.equal(b.d.get(k).valor, 6.7); assert.equal(b.d.get(k).recebido, false);
  assert.equal((await roda([velho])).cancelados, 1); assert.equal(b.d.has(k), false, 'cancelado saiu');
  await roda([velho, { data: '2026-12-01', valor: 0.2 }]); assert.ok(b.d.has(k), 'voltou na fonte, volta aqui');
  b.d.delete(k); b.d.delete('config/proventos_auto'); carteira = [{ ticker: 'ABCD11', quantidade: 0 }];
  await roda([{ data: '2026-12-01', valor: 0.2 }]); assert.equal(b.d.has(k), false, 'vendido: não entra');
});
