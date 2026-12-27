'use strict';
// #4654: proventos da carteira entram sozinhos em 'dividendos', como estimativa, sem duplicar.
const test = require('node:test');
const assert = require('node:assert/strict');
const p = require('../../netlify/functions/prumo-lib/proventos-auto.js');

const carteira = [{ id: 'a', ticker: 'ABCD11', quantidade: 100 }, { id: 'b', ticker: 'CDB X' }, { id: 'c', ticker: 'WXYZ3', quantidade: 0 }];
const provs = { ABCD11: { lista: [{ data: '2026-12-01', valor: 0.8 }, { data: '2026-06-01', valor: 0.9 }] } };

test('PV1: FII fictício 100 cotas x R$ 0,80 = R$ 80,00 na data certa, marcado estimativa', () => {
  const n = p.proventosNovos(carteira, provs, '2026-12-20');
  assert.equal(n.length, 1, 'só o recente; o de junho é de antes da janela');
  assert.equal(n[0].id, 'auto-ABCD11-2026-12-01');
  assert.equal(n[0].valor, 80);
  assert.equal(n[0].data, '2026-12-01');
  assert.equal(n[0].tipo, 'rendimento');
  assert.equal(n[0].estimativa, true);
  assert.equal(n[0].recebido, true, '19 dias depois da data com conta como recebido (estimativa)');
});

test('PV2: rodar 2 vezes = 1 provento só; ativo sem dado não inventa', async () => {
  const dados = new Map();
  const col = (nome) => ({ doc: (id) => ({ set: async (v) => { dados.set(`${nome}/${id}`, v); } }) });
  const c = { agoraIso: '2026-12-10T12:00:00Z', base: { collection: col }, listarCarteira: async () => carteira,
    listar: async () => [...dados.entries()].map(([k, v]) => ({ ...v, id: k.split('/')[1] })) };
  const buscar = async (tk) => (tk === 'ABCD11' ? provs.ABCD11 : null);
  const r1 = await p.rodarProventos(c, buscar);
  const r2 = await p.rodarProventos(c, buscar);
  assert.equal(r1.novos, 1); assert.equal(r2.novos, 0);
  assert.equal([...dados.keys()].filter((k) => k.startsWith('dividendos/')).length, 1);
  assert.equal(dados.get('dividendos/auto-ABCD11-2026-12-01').recebido, false, '9 dias depois: ainda a receber');
  c.agoraIso = '2026-12-20T12:00:00Z';
  await p.rodarProventos(c, buscar);
  assert.equal(dados.get('dividendos/auto-ABCD11-2026-12-01').recebido, true, 'passou o prazo: vira recebido sozinho');
});

test('PV3: carteira sem ticker de bolsa não chama a internet', async () => {
  let chamou = false;
  const r = await p.rodarProventos({ agoraIso: '2026-12-20T00:00:00Z', listarCarteira: async () => [{ ticker: 'CDB' }] }, async () => { chamou = true; });
  assert.equal(r.novos, 0); assert.equal(chamou, false);
});

test('PV-total: o estimado nunca entra em "recebido no ano"', () => {
  const { visao } = require('../../netlify/functions/prumo-lib/investimentos.js');
  const v = visao([], [
    { id: 'a', ativo: 'AAAA11', data: '2026-03-10', valor: 10.1, recebido: true },
    { id: 'b', ativo: 'BBBB11', data: '2026-03-11', valor: 5.25, recebido: true, origem: 'automatico', estimativa: true },
  ], '2026-12-27T12:00:00Z');
  assert.equal(v.proventos_recebidos_ano, 10.1);
  assert.equal(v.proventos_estimados_ano, 5.25);
});
