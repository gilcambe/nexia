'use strict';
// Escolher um personal pelo app (23/12/2026): @usuário do coach, busca por nome e pedido com aceite.
const test = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('../../netlify/functions/body-coach-chat.js');
const { lojaVer } = require('../../netlify/functions/body-coach/negocio.js');

// banco de mentira em memória, com subcoleções e snapshot.ref
function fakeDb() {
  const dados = {};
  let n = 0;
  const col = (path) => {
    const lista = () => Object.entries(dados[path] || {}).map(([id, d]) => snap(path, id, d));
    return {
      doc: (id) => docRef(path, id),
      add: async (v) => { const id = `id${++n}`; (dados[path] ||= {})[id] = v; return { id }; },
      where: (campo, op, val) => {
        const filtro = () => lista().filter((d) => (op === 'array-contains' ? (d.data()[campo] || []).includes(val) : d.data()[campo] === val));
        const q = { limit: () => q, orderBy: () => q, get: async () => ({ docs: filtro(), empty: !filtro().length }) };
        return q;
      },
      orderBy: () => ({ limit: (k) => ({ get: async () => ({ docs: lista().slice(0, k) }) }) }),
      limit: () => ({ get: async () => ({ docs: lista() }) }),
    };
  };
  const docRef = (path, id) => ({
    id,
    get: async () => snap(path, id, (dados[path] || {})[id]),
    set: async (v, o) => { (dados[path] ||= {})[id] = o && o.merge ? { ...((dados[path] || {})[id] || {}), ...v } : v; },
    delete: async () => { delete (dados[path] || {})[id]; },
    collection: (sub) => col(`${path}/${id}/${sub}`),
  });
  const snap = (path, id, d) => ({ id, exists: !!d, data: () => d, ref: docRef(path, id) });
  return { collection: col, dados };
}



const ok = ([st, out]) => { assert.equal(st, 200, JSON.stringify(out)); return out; };
async function montar() {
  const db = fakeDb();
  db.dados.bc_diretorio = {
    lu: { papel: 'coach', nome: 'Luana Campelo', codigo: 'LUA123' }, lu2: { papel: 'coach', nome: 'Luana Campelo', codigo: 'LUA456' },
    rui: { papel: 'coach', nome: 'Rui', codigo: 'RUI222', buscavel: true, cidade: 'Recife' },
    ze: { papel: 'aluno', nome: 'Zé', coachUid: '' }, bia: { papel: 'aluno', nome: 'Bia', coachUid: 'rui' },
  };
  return db;
}
const vai = (db, uid, acao, mais = {}) => executar({ acao, ...mais }, uid, db, {});
const busca = async (db, texto) => ok(await vai(db, 'ze', 'personais_buscar', { texto })).personais.map((p) => p.codigo).sort();

test('@usuário nasce do nome, é único e pode mudar', async () => {
  const db = await montar();
  assert.equal(ok(await vai(db, 'lu', 'personal_situacao')).usuario, 'luanacampelo');
  assert.equal(ok(await vai(db, 'lu2', 'personal_situacao')).usuario, 'luanacampelo2');
  for (const u of ['abc', 'admin', 'luanacampelo', 'RUI222', 'cvabc123']) assert.equal((await vai(db, 'lu2', 'personal_usuario', { usuario: u }))[0], 400, u);
  assert.equal(ok(await vai(db, 'lu2', 'personal_usuario', { usuario: '@Lu Fit' })).usuario, 'lufit');
  assert.equal(db.dados.bc_usuarios.luanacampelo2, undefined);
  assert.equal((await vai(db, 'ze', 'personal_situacao'))[0], 403);
});

test('código e @usuário levam ao mesmo coach na loja e no convite', async () => {
  const db = await montar();
  ok(await vai(db, 'lu', 'personal_situacao'));
  for (const c of ['LUA123', 'lua123', 'luanacampelo', '@LuanaCampelo']) assert.equal(ok(await lojaVer({ codigo: c }, db)).coach.codigo, 'LUA123', c);
  assert.equal(ok(await vai(db, 'ze', 'vincular', { codigo: 'LUANACAMPELO' })).coach.uid, 'lu');
  assert.equal((await vai(db, 'ze', 'vincular', { codigo: 'naoexiste' }))[0], 404);
});

test('busca por nome, @usuário e cidade; só aparece quem quis', async () => {
  const db = await montar();
  assert.deepEqual(await busca(db, ''), ['RUI222']);
  assert.deepEqual(await busca(db, 'luana'), []);
  assert.equal((await vai(db, 'ze', 'personal_pedir', { codigo: 'LUA123' }))[0], 404);
  ok(await vai(db, 'lu', 'personal_aparecer', { sim: true }));
  for (const t of ['luana', 'Luana Campello', '@luanacampelo', 'CAMPELO']) assert.deepEqual(await busca(db, t), ['LUA123'], t);
  assert.deepEqual(await busca(db, 'recife'), ['RUI222']);
  assert.deepEqual(await busca(db, 'ninguem'), []);
});

test('pedido: só vira aluno quando o coach aceita', async () => {
  const db = await montar();
  ok(await vai(db, 'lu', 'personal_aparecer', { sim: true }));
  assert.equal(ok(await vai(db, 'ze', 'personal_pedir', { codigo: 'LUA123', texto: 'Emagrecer' })).pedido.nome, 'Luana Campelo');
  assert.equal(db.dados.bc_diretorio.ze.coachUid, '');
  assert.equal(ok(await vai(db, 'ze', 'meu_personal')).pedido.nome, 'Luana Campelo');
  assert.equal((await vai(db, 'ze', 'personal_pedir', { codigo: 'RUI222' }))[0], 409); // um pedido por vez
  assert.equal((await vai(db, 'bia', 'personal_pedir', { codigo: 'LUA123' }))[0], 409); // já tem personal
  assert.equal((await vai(db, 'rui', 'personal_responder', { aluno: 'ze', aceitar: true }))[0], 404); // pedido de outro coach
  assert.deepEqual(ok(await vai(db, 'lu', 'personal_situacao')).pedidos.map((p) => [p.nome, p.texto]), [['Zé', 'Emagrecer']]);
  assert.deepEqual(ok(await vai(db, 'lu', 'personal_responder', { aluno: 'ze', aceitar: true })).pedidos, []);
  assert.equal(db.dados.bc_diretorio.ze.coachUid, 'lu');
});

test('recusar não põe na equipe; cancelar libera outro pedido', async () => {
  const db = await montar();
  ok(await vai(db, 'ze', 'personal_pedir', { codigo: 'RUI222' }));
  ok(await vai(db, 'rui', 'personal_responder', { aluno: 'ze', aceitar: false }));
  assert.equal(db.dados.bc_diretorio.ze.coachUid, '');
  assert.equal((await vai(db, 'ze', 'personal_pedir', { codigo: 'RUI222' }))[0], 409);
  ok(await vai(db, 'lu', 'personal_aparecer', { sim: true }));
  ok(await vai(db, 'ze', 'personal_pedir', { codigo: 'LUA123' }));
  assert.equal(ok(await vai(db, 'ze', 'personal_cancelar')).pedido, null);
  assert.equal((await vai(db, 'lu', 'personal_responder', { aluno: 'ze', aceitar: true }))[0], 404);
});
