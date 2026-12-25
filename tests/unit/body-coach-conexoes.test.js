'use strict';
// Conexões: agenda, planilha, IA (MCP) e Telegram (25/12/2026). Dados fictícios.
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../../netlify/functions/body-coach/conexoes.js');
const T = require('../../netlify/functions/body-coach/telegram.js');
const { handler } = require('../../netlify/functions/body-coach-conexao.js');

// Banco de mentira: coleções e subcoleções em memória.
function banco(inicial = {}) {
  const m = new Map(Object.entries(inicial));
  const doc = (c) => ({ id: c.split('/').pop(), get: async () => ({ exists: m.has(c), data: () => m.get(c) }), set: async (v, o) => { m.set(c, o && o.merge ? { ...m.get(c), ...v } : v); }, delete: async () => { m.delete(c); }, collection: (n) => col(`${c}/${n}`) });
  const col = (c, filtros = [], ordem = null, n = 999) => ({ doc: (id) => doc(`${c}/${id}`), where: (k, _o, v) => col(c, [...filtros, [k, v]], ordem, n), orderBy: (k, d) => col(c, filtros, [k, d], n), limit: (x) => col(c, filtros, ordem, x),
    get: async () => { let l = [...m.entries()].filter(([k, v]) => k.startsWith(`${c}/`) && !k.slice(c.length + 1).includes('/') && filtros.every(([f, x]) => v[f] === x)); if (ordem) l.sort((a, b) => String(b[1][ordem[0]]).localeCompare(String(a[1][ordem[0]]))); l = l.slice(0, n); return { docs: l.map(([k, v]) => ({ id: k.split('/').pop(), data: () => v })) }; } });
  return { m, collection: (c) => col(c) };
}
const limite = async () => ({ ok: true });
const treino = { title: 'Peito', done_at: '2026-12-20T21:00:00.000Z', duration_min: 50, sets: 12, volume_kg: 4200, melhores: { Supino: { weight: 60, reps: 8 } }, cardio: [{ tipo: 'esteira', minutos: 10 }] };

test('cada conexão tem chave própria, o banco não guarda a chave e apagar desliga', async () => {
  const db = banco({ 'bodycoach_users/u1/workouts/a': treino });
  const [, { token }] = await C.conexoes({ acao: 'conexao_criar', tipo: 'planilha' }, 'u1', db);
  assert.ok(![...db.m.keys()].some((k) => k.includes(token)));
  assert.equal(await C.donoDoToken(db, token, 'planilha'), 'u1'); assert.equal(await C.donoDoToken(db, token, 'ia'), null);
  const r = await handler({ httpMethod: 'GET', queryStringParameters: { planilha: token, tabela: 'treinos' } }, { db, limite });
  assert.equal(r.statusCode, 200); assert.match(r.body, /2026-12-20 18:00,Peito,50,12,4200,10/);
  await C.conexoes({ acao: 'conexao_apagar', tipo: 'planilha' }, 'u1', db);
  assert.equal((await handler({ httpMethod: 'GET', queryStringParameters: { planilha: token } }, { db, limite })).statusCode, 404);
});
test('planilha: nome com fórmula não vira fórmula', () => { assert.equal(C.csv([['=HYPERLINK("x")', 1.234, null]]), `"'=HYPERLINK(""x"")",1.23,\r\n`); });
test('agenda: treino toda semana nos dias certos, refeição todo dia e aula da pessoa', async () => {
  const hoje = C.diaBR(); const db = banco({ 'bc_push/u1': { prefs: { treino: { ativo: true, hora: '18:30', dias: [1, 3, 5] }, refeicao: { ativo: true, horas: ['12:00'], nomes: { '12:00': 'Almoço' } } } }, 'bc_diretorio/u1': { papel: 'aluno', coachUid: 'c1' }, 'bc_horarios/c1': { avulsos: [{ id: 'x', alunoUid: 'u1', data: hoje, hora: '09:00', duracao: 60, local: 'Praça' }, { id: 'y', alunoUid: 'u2', data: hoje, hora: '14:00', duracao: 60 }] } });
  const t = await C.agendaDe(db, 'u1');
  assert.match(t, /RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR/); assert.match(t, /T183000/); assert.match(t, /Almoço/); assert.match(t, /Aula · Praça/); assert.ok(!t.includes('T140000'));
  assert.ok(t.split('\r\n').every((l) => Buffer.byteLength(l) <= 75));
});
test('IA: responde ao protocolo, só leitura, e só com os dados da própria pessoa', async () => {
  const db = banco({ 'bodycoach_users/u1/workouts/a': treino, 'bodycoach_users/u2/workouts/b': { ...treino, title: 'De outra pessoa' } });
  const [, { token }] = await C.conexoes({ acao: 'conexao_criar', tipo: 'ia' }, 'u1', db);
  const pedir = async (m) => { const r = await handler({ httpMethod: 'POST', queryStringParameters: { ia: token }, body: JSON.stringify({ jsonrpc: '2.0', ...m }) }, { db, limite }); return { s: r.statusCode, b: r.body ? JSON.parse(r.body) : null }; };
  assert.equal((await pedir({ id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } })).b.result.protocolVersion, '2025-06-18');
  assert.equal((await pedir({ method: 'notifications/initialized' })).s, 202);
  const f = (await pedir({ id: 2, method: 'tools/list' })).b.result.tools; assert.ok(f.length >= 4 && f.every((x) => x.annotations.readOnlyHint));
  const r = (await pedir({ id: 3, method: 'tools/call', params: { name: 'meus_treinos', arguments: {} } })).b.result.content[0].text; assert.match(r, /Peito/); assert.doesNotMatch(r, /outra pessoa/);
  assert.equal((await pedir({ id: 4, method: 'tools/call', params: { name: 'apagar_tudo' } })).b.error.code, -32602);
});
test('Telegram: entende as frases e só anota de quem ligou a conta', async () => {
  assert.deepEqual(T.entender('supino reto 10 com 42,5'), { tipo: 'serie', nome: 'supino reto', reps: 10, kg: 42.5 });
  assert.deepEqual(T.entender('30 min de esteira'), { tipo: 'cardio', minutos: 30, nome: 'esteira' });
  assert.deepEqual(T.entender('peso 80,5'), { tipo: 'peso', kg: 80.5 }); assert.equal(T.entender('oi').tipo, 'nada');
  const db = banco(); const msg = (text) => ({ chat: { id: 7, type: 'private' }, text }); const agora = Date.parse('2026-12-25T15:00:00Z');
  assert.match(await T.receber(db, msg('supino 10 com 40'), agora), /Para começar/);
  const [, { token }] = await C.conexoes({ acao: 'conexao_criar', tipo: 'telegram' }, 'u1', db);
  assert.match(await T.receber(db, msg(`/start ${token}`), agora), /conta ligada/); await T.receber(db, msg('supino 10 com 40'), agora); await T.receber(db, msg('supino 8 com 50'), agora);
  const w = db.m.get('bodycoach_users/u1/workouts/telegram-2026-12-25'); assert.equal(w.sets, 2); assert.equal(w.volume_kg, 800); assert.deepEqual(w.melhores.supino, { weight: 50, reps: 8 });
  await T.receber(db, msg('parar'), agora); assert.match(await T.receber(db, msg('peso 80'), agora), /Para começar/);
  delete process.env.BODYCOACH_TELEGRAM_TOKEN; assert.equal((await handler({ httpMethod: 'POST', queryStringParameters: { telegram: '1' }, headers: {}, body: '{}' }, { db, limite })).statusCode, 403);
});
