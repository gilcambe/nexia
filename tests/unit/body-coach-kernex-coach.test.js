'use strict';
// Programas prontos KERNEX por coach (23/12/2026): conteúdo, CREF, preço, loja e alunos de cada coach não se misturam;
// o produto fica na conta do dono e a plataforma divide o ganho.
const test = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('../../netlify/functions/body-coach-chat.js');
const { lojaVer } = require('../../netlify/functions/body-coach/negocio.js');
const { plataformaDoLink, parteDoCoach } = require('../../netlify/functions/body-coach/kernexVenda.js');
const venda = require('../../netlify/functions/body-coach-venda.js');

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


const DONO = { master: true, email: 'dono@x.com' };
const aviso = (db, k, ev, transacao, produto, email) => venda.handler({ httpMethod: 'POST', queryStringParameters: { k }, headers: {}, body: JSON.stringify({ event: ev, data: { product: { id: produto }, buyer: { email, name: 'Joana' }, purchase: { transaction: transacao } } }) }, { db });
const ok = ([st, out]) => { assert.equal(st, 200, JSON.stringify(out)); return out; };
const corpo = (ficha, responsavel, preco) => ({ acao: 'programa_salvar', kernex: true, tipo: 'programa', titulo: 'Iniciante em casa', descricao: 'x', preco, semanas: 8, ficha, responsavel, hotmart: '999' });

async function montar() {
  const db = fakeDb();
  db.dados.bc_diretorio = { dono: { papel: 'coach', nome: 'Dono', codigo: 'DONO11' }, ana: { papel: 'coach', nome: 'Ana', codigo: 'ANA111' }, rui: { papel: 'coach', nome: 'Rui', codigo: 'RUI222' } };
  db.dados.bc_modelos = { fa: { coachUid: 'ana', tipo: 'ficha', dados: { nome: 'A', obs: 'da Ana', dias: [{ nome: 'A', exercicios: [] }] } }, fr: { coachUid: 'rui', tipo: 'ficha', dados: { nome: 'R', obs: 'do Rui', dias: [{ nome: 'A', exercicios: [] }] } } };
  const a = ok(await executar(corpo('fa', 'Ana Lima CREF 111111-G/SP', 47), 'ana', db, {})).id;
  const r = ok(await executar(corpo('fr', 'Rui Reis CREF 222222-G/RJ', 80), 'rui', db, {})).id;
  const k = ok(await executar({ acao: 'vendas_config_ver' }, 'dono', db, DONO)).caminho.split('k=')[1];
  return { db, a, r, k };
}
const liga = (db, id, produto, mais = {}) => executar({ acao: 'kernex_config', id, comissao: 50, preco: 47, produto, linkVenda: `https://pay.hotmart.com/X${produto}`, ...mais }, 'dono', db, DONO);

test('link de venda: só https da Hotmart ou da Kiwify', () => {
  assert.equal(plataformaDoLink('https://pay.hotmart.com/A1'), 'hotmart');
  assert.equal(plataformaDoLink('https://pay.kiwify.com.br/a'), 'kiwify');
  for (const x of ['http://pay.hotmart.com/A', 'https://hotmart.com.golpe.com/A', 'https://falsahotmart.com/A', 'javascript:alert(1)', 'https://a@hotmart.com/x', '']) assert.equal(plataformaDoLink(x), '', x);
  assert.equal(parteDoCoach({ preco: 47 }), 23.5);
});

test('programa pronto exige CREF e o coach não escolhe código nem comissão', async () => {
  const { db, a } = await montar();
  assert.equal((await executar(corpo('fa', '', 47), 'ana', db, {}))[0], 400);
  assert.equal((await executar(corpo('fa', 'Ana sem numero', 47), 'ana', db, {}))[0], 400);
  assert.equal(db.dados.bc_programas[a].hotmart, '');
  assert.equal((await executar({ acao: 'kernex_config', id: a, comissao: 90, preco: 47 }, 'ana', db, {}))[0], 403);
  assert.equal((await executar({ acao: 'kernex_fila' }, 'ana', db, {}))[0], 403);
  assert.equal((await executar({ acao: 'compra_criar', programa: a }, 'joana', db, {}))[0], 409);
});

test('a loja de cada coach mostra só o dele e só depois de liberado', async () => {
  const { db, a, r } = await montar();
  assert.equal(ok(await lojaVer({ codigo: 'ANA111' }, db)).programas.length, 0);
  ok(await liga(db, a, '101'));
  const la = ok(await lojaVer({ codigo: 'ANA111' }, db)).programas;
  assert.deepEqual(la.map((p) => [p.id, p.link, p.responsavel]), [[a, 'https://pay.hotmart.com/X101', 'Ana Lima CREF 111111-G/SP']]);
  assert.equal(ok(await lojaVer({ codigo: 'RUI222' }, db)).programas.length, 0);
  // o mesmo produto não serve para dois coaches
  assert.equal((await liga(db, r, '101'))[0], 409);
  assert.equal((await liga(db, r, ''))[0], 400);
  assert.equal((await liga(db, r, '102', { linkVenda: 'https://golpe.com/x' }))[0], 400);
});

test('preço: o coach muda o dele; a loja só troca quando o dono atualiza na plataforma', async () => {
  const { db, a, r } = await montar();
  ok(await liga(db, a, '101'));
  ok(await executar({ ...corpo('fa', 'Ana Lima CREF 111111-G/SP', 59), id: a, kernex: false }, 'ana', db, {}));
  assert.equal(db.dados.bc_programas[a].kernex, true);
  assert.equal(db.dados.bc_programas[a].hotmart, '101');
  assert.equal(ok(await lojaVer({ codigo: 'ANA111' }, db)).programas[0].preco, 47);
  ok(await liga(db, a, '101', { preco: 59, comissao: 60 }));
  assert.equal(ok(await lojaVer({ codigo: 'ANA111' }, db)).programas[0].preco, 59);
  assert.equal(db.dados.bc_programas[r].preco, 80);
  assert.equal((await executar({ ...corpo('fr', 'Rui CREF 222222', 1), id: a }, 'rui', db, {}))[0], 404);
});

test('venda na conta do dono: aluno, ficha e ganho são do coach daquele programa', async () => {
  const { db, a, r, k } = await montar();
  ok(await liga(db, a, '101')); ok(await liga(db, r, '102', { preco: 80, comissao: 40 }));
  await aviso(db, k, 'PURCHASE_APPROVED', 'T1', '102', 'joana@x.com');
  await aviso(db, k, 'PURCHASE_APPROVED', 'T2', '101', 'bia@x.com');
  ok(await executar({ acao: 'vendas_resgatar' }, 'joana', db, { email: 'joana@x.com', emailVerificado: true }));
  ok(await executar({ acao: 'vendas_resgatar' }, 'bia', db, { email: 'bia@x.com', emailVerificado: true }));
  assert.equal(db.dados.bc_diretorio.joana.coachUid, 'rui');
  assert.equal(db.dados.bc_diretorio.bia.coachUid, 'ana');
  assert.equal(db.dados['bodycoach_users/joana/profile'].main.ficha_coach.obs, 'do Rui');
  assert.equal(db.dados['bodycoach_users/bia/profile'].main.ficha_coach.obs, 'da Ana');
  const fin = ok(await executar({ acao: 'financeiro_ver' }, 'rui', db, {}));
  assert.deepEqual(fin.vendas.map((v) => v.preco), [32]);
  // reembolso chega pela conta do dono e tira o acesso
  await aviso(db, k, 'PURCHASE_REFUNDED', 'T1', '102', 'joana@x.com');
  assert.equal(db.dados.bc_compras[db.dados.bc_vendas_externas.hotmart_T1.compra].status, 'reembolsado');
  // outro coach mandando aviso com o produto do Rui não gera venda para o Rui
  const kAna = ok(await executar({ acao: 'vendas_config_ver' }, 'ana', db, {})).caminho.split('k=')[1];
  await aviso(db, kAna, 'PURCHASE_APPROVED', 'T3', '102', 'z@x.com');
  assert.equal(db.dados.bc_vendas_externas.hotmart_T3.coachUid, 'ana');
  assert.equal(db.dados.bc_vendas_externas.hotmart_T3.status, 'sem_programa');
});

test('site do coach: aparece na página dele e para o aluno; endereço ruim é recusado', async () => {
  const { db } = await montar();
  for (const x of ['http://x.com', 'javascript:alert(1)', 'https://localhost', 'https://a:b@x.com']) assert.equal((await executar({ acao: 'marca_salvar', site: x }, 'ana', db, {}))[0], 400, x);
  assert.equal(ok(await executar({ acao: 'marca_salvar', site: 'ana.exemplo.com.br' }, 'ana', db, {})).site, 'https://ana.exemplo.com.br/');
  assert.equal(ok(await lojaVer({ codigo: 'ANA111' }, db)).coach.site, 'https://ana.exemplo.com.br/');
  db.dados.bc_diretorio.bia = { papel: 'aluno', coachUid: 'ana', nome: 'Bia' };
  const p = ok(await executar({ acao: 'meu_personal' }, 'bia', db, {})).personal;
  assert.equal(p.site, 'https://ana.exemplo.com.br/');
  assert.equal(p.programas, 0); // programa ainda não liberado não conta
  ok(await executar({ acao: 'marca_salvar', site: '' }, 'ana', db, {}));
  assert.equal(ok(await lojaVer({ codigo: 'ANA111' }, db)).coach.site, '');
});

test('mesmo programa nas duas plataformas: compra pela Kiwify também cai no coach certo', async () => {
  const { db, a, r, k } = await montar();
  // o dono também tem um programa próprio com o mesmo código: o do coach vence
  db.dados.bc_programas.meu = { coachUid: 'dono', titulo: 'Do dono', kiwify: 'kw-1', ativo: true };
  const fila = ok(await liga(db, a, '101', { produto2: 'kw-1' })).programas.find((p) => p.id === a);
  assert.deepEqual([fila.produto, fila.produto2], ['101', 'kw-1']);
  assert.equal((await liga(db, r, '102', { produto2: 'kw-1' }))[0], 409);
  const kiwify = (st, order) => venda.handler({ httpMethod: 'POST', queryStringParameters: { k }, headers: {}, body: JSON.stringify({ order_id: order, order_status: st, Product: { product_id: 'kw-1' }, Customer: { email: 'lia@x.com', full_name: 'Lia' } }) }, { db });
  await kiwify('paid', 'K1');
  assert.equal(db.dados.bc_vendas_externas.kiwify_K1.coachUid, 'ana');
  assert.equal(db.dados.bc_vendas_externas.kiwify_K1.programa, a);
  await kiwify('refunded', 'K1');
  assert.equal(db.dados.bc_vendas_externas.kiwify_K1.status, 'reembolsado');
  // salvar sem mandar o segundo código não apaga; mandar vazio apaga
  ok(await liga(db, a, '101')); assert.equal(db.dados.bc_programas[a].kiwify, 'kw-1');
  ok(await liga(db, a, '101', { produto2: '' })); assert.equal(db.dados.bc_programas[a].kiwify, '');
  assert.equal((await liga(db, a, '101', { linkVenda: '', produto2: 'kw-1' }))[0], 400);
});
