'use strict';
// Divulgação automática (24/12/2026): vitrine sem misturar coaches, lembrete sem repetir, texto sem promessa.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { executar } = require('../../netlify/functions/body-coach-chat.js');
const { vitrine, lembrarDivulgar } = require('../../netlify/functions/body-coach/divulgarProgramas.js');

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



const prog = (coachUid, titulo, mais = {}) => ({ coachUid, titulo, kernex: true, ativo: true, preco: 47, precoVenda: 47, linkVenda: 'https://pay.hotmart.com/A', semanas: 8, responsavel: 'X CREF 1111', ...mais });
function banco() {
  const db = fakeDb();
  db.dados.bc_diretorio = { ana: { papel: 'coach', nome: 'Ana', codigo: 'ANA111', usuario: 'anafit', email: 'ana@x.com' }, rui: { papel: 'coach', nome: 'Rui', codigo: 'RUI222' } };
  db.dados.bc_programas = { a: prog('ana', 'Da Ana', { precoVenda: 55 }), r: prog('rui', 'Do Rui'), semLink: prog('ana', 'Sem link', { linkVenda: null }), apagado: prog('ana', 'Apagado', { apagado: true }), pausado: prog('ana', 'Pausado', { ativo: false }), comum: prog('ana', 'Comum', { kernex: false }) };
  return db;
}
const DIA = 86400000;
const QUARTA_11 = Date.parse('2026-12-23T14:00:00Z');
const ver = async (db, eu, t) => (await vitrine({ acao: 'programas_vitrine' }, 'x', db, eu, t))[1].programas;

test('vitrine: sem coach vê todos os que estão à venda; com coach, só os do coach dele; coach não vê', async () => {
  const db = banco();
  const todos = await ver(db, {}, QUARTA_11);
  assert.deepEqual(todos.map((p) => p.titulo).sort(), ['Da Ana', 'Do Rui']);
  const ana = todos.find((p) => p.titulo === 'Da Ana');
  assert.deepEqual([ana.preco, ana.codigo], [55, 'anafit']);
  assert.ok(!/coachUid|@x\.com|vendas/.test(JSON.stringify(todos)));
  assert.deepEqual((await ver(db, { coachUid: 'rui' }, QUARTA_11)).map((p) => p.titulo), ['Do Rui']);
  assert.deepEqual(await ver(db, { papel: 'coach' }, QUARTA_11), []);
  assert.notEqual((await ver(db, {}, QUARTA_11))[0].id, (await ver(db, {}, QUARTA_11 + DIA))[0].id);
  assert.equal((await executar({ acao: 'programas_vitrine' }, 'novo', banco(), {}))[0], 200);
});

test('lembrete: seg, qua e sex às 11:00, coach e dono, uma vez por dia', async () => {
  const db = banco();
  db.dados.bc_config = { kernex: { donoUid: 'dono' } };
  const subs = [{ endpoint: 'invalido' }];
  db.dados.bc_push = { ana: { subs }, dono: { subs }, aluno: { subs } };
  const marcados = () => Object.entries(db.dados.bc_push).filter(([, d]) => d.lembrouDivulgar).map(([k, d]) => k + d.lembrouDivulgar);
  await lembrarDivulgar(db, QUARTA_11, '10:55');
  await lembrarDivulgar(db, QUARTA_11 - DIA, '11:00');
  assert.deepEqual(marcados(), []);
  await lembrarDivulgar(db, QUARTA_11, '11:00');
  assert.deepEqual(marcados(), ['ana2026-12-23', 'dono2026-12-23']);
  assert.equal(await lembrarDivulgar(db, QUARTA_11, '11:00'), 0);
  assert.match(readFileSync(join(__dirname, '../../netlify/functions/body-coach/lembretes.js'), 'utf8'), /lembrarDivulgar\(db, t, s\)/);
});

test('arte e texto: muda por dia, tem preço, responsável e link, e não promete resultado', () => {
  const src = readFileSync(join(__dirname, '../../apps/body-coach/src/lib/coach/divulgar.ts'), 'utf8');
  const corpo = src.slice(src.indexOf('export const ABERTURAS'), src.indexOf('export async function desenharDivulgar')).replace(/export /g, '');
  const js = require('typescript').transpileModule(corpo, { compilerOptions: { target: 'ES2022' } }).outputText;
  const { ABERTURAS, itemDoDia, textoDoPost } = new Function('reais', js + ';return { ABERTURAS, itemDoDia, textoDoPost };')((v) => 'R$ ' + v);
  const d = new Date(2026, 11, 24);
  assert.equal(itemDoDia([], d), null);
  assert.notEqual(itemDoDia([1, 2, 3], d), itemDoDia([1, 2, 3], new Date(2026, 11, 25)));
  assert.notEqual(itemDoDia([1, 2, 3], d), itemDoDia([1, 2, 3], d, 1));
  const t = textoDoPost({ titulo: 'Iniciante', preco: 47, semanas: 8, responsavel: 'Ana CREF 1', link: 'https://l' }, d);
  for (const x of ['Iniciante', 'R$ 47', 'Ana CREF 1', 'https://l']) assert.ok(t.includes(x), x);
  for (const a of ABERTURAS) assert.ok(!/garant|emagre[cç]a|perca|kg|cura|resultado|em \d+ dias/i.test(a), a);
  assert.match(readFileSync(join(__dirname, '../../apps/body-coach/src/components/feature/VitrineProgramas.tsx'), 'utf8'), /abertoPelaPlay\(\)/);
});
