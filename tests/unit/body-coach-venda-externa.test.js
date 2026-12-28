'use strict';
// Venda pela Hotmart/Kiwify (21/12/2026): aviso da plataforma → venda guardada → comprador recebe no app.
const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizar } = require('../../netlify/functions/body-coach/vendasExternas.js');
const { executar } = require('../../netlify/functions/body-coach-chat.js');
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

const HOTMART = (ev, transacao, produto = '777', email = 'Joana@Gmail.com') => ({ id: 'x', event: ev, version: '2.0.0', data: { product: { id: Number(produto) || produto, name: 'Curso' }, buyer: { email, name: 'Joana Silva' }, purchase: { transaction: transacao, status: 'APPROVED' } } });
const KIWIFY = (status, pedido, produto = 'kw-1') => ({ order_id: pedido, order_status: status, webhook_event_type: status === 'paid' ? 'order_approved' : 'order_refunded', Product: { product_id: produto, product_name: 'Desafio' }, Customer: { email: 'Paulo@x.com', full_name: 'Paulo Lima' } });
const aviso = (db, k, corpo, headers = {}) => venda.handler({ httpMethod: 'POST', queryStringParameters: { k }, headers, body: JSON.stringify(corpo) }, { db });

async function montar() {
  const db = fakeDb();
  db.dados.bc_diretorio = { coach1: { papel: 'coach', nome: 'Coach Rui', codigo: 'RUI123' }, aluno9: { papel: 'aluno', nome: 'Aluno de outro', coachUid: 'outro' } };
  db.dados.bc_modelos = { f1: { coachUid: 'coach1', tipo: 'ficha', dados: { nome: 'ABC', dias: [{ nome: 'A', exercicios: [] }] } } };
  db.dados.bc_programas = {
    prog: { coachUid: 'coach1', tipo: 'programa', titulo: 'Verão 8 semanas', preco: 97, ficha: 'f1', dieta: null, ativo: true, hotmart: '777' },
    vid: { coachUid: 'coach1', tipo: 'video', titulo: 'Mobilidade', preco: 29, ativo: true, video: 'https://youtu.be/abc', kiwify: 'kw-1' },
  };
  const [st, cfg] = await executar({ acao: 'vendas_config_ver' }, 'coach1', db, {});
  assert.equal(st, 200);
  const k = cfg.caminho.split('k=')[1];
  return { db, k, cfg };
}

test('lê o aviso da Hotmart e da Kiwify no mesmo formato', () => {
  const h = normalizar(HOTMART('PURCHASE_APPROVED', 'HP1'), { 'X-HOTMART-HOTTOK': 'tok' });
  assert.deepEqual([h.plataforma, h.evento, h.transacao, h.produto, h.email, h.hottok], ['hotmart', 'aprovado', 'HP1', '777', 'joana@gmail.com', 'tok']);
  assert.equal(normalizar(HOTMART('PURCHASE_REFUNDED', 'HP1')).evento, 'reembolso');
  assert.equal(normalizar(HOTMART('PURCHASE_BILLET_PRINTED', 'HP1')).evento, 'outro');
  const k = normalizar(KIWIFY('paid', 'K1'));
  assert.deepEqual([k.plataforma, k.evento, k.transacao, k.produto, k.email], ['kiwify', 'aprovado', 'K1', 'kw-1', 'paulo@x.com']);
  assert.equal(normalizar(KIWIFY('refunded', 'K1')).evento, 'reembolso');
  assert.equal(normalizar({ qualquer: 1 }), null);
});

test('coach: gera o endereço de aviso uma vez só; aluno não vê', async () => {
  const { db, k, cfg } = await montar();
  assert.match(cfg.caminho, /^\/api\/body-coach-venda\?k=[a-f0-9]{32}$/);
  const [, de2] = await executar({ acao: 'vendas_config_ver' }, 'coach1', db, {});
  assert.equal(de2.caminho, cfg.caminho);
  assert.equal(db.dados.bc_vendas_chaves[k].coachUid, 'coach1');
  const [st] = await executar({ acao: 'vendas_config_ver' }, 'aluno9', db, {});
  assert.equal(st, 403);
});

test('aviso: chave errada e Hottok errado são recusados; evento sem efeito não desliga o aviso', async () => {
  const { db, k } = await montar();
  assert.equal((await aviso(db, 'chave-que-nao-existe-123456', HOTMART('PURCHASE_APPROVED', 'H1'))).statusCode, 401);
  await executar({ acao: 'vendas_config_salvar', hottok: 'segredo-hot' }, 'coach1', db, {});
  assert.equal((await aviso(db, k, HOTMART('PURCHASE_APPROVED', 'H1'), { 'x-hotmart-hottok': 'errado' })).statusCode, 401);
  const r = await aviso(db, k, HOTMART('PURCHASE_BILLET_PRINTED', 'H1'), { 'x-hotmart-hottok': 'segredo-hot' });
  assert.equal(r.statusCode, 200);
  assert.equal(JSON.parse(r.body).ignorado, true);
  assert.equal((await venda.handler({ httpMethod: 'POST', queryStringParameters: { k }, body: '{x' }, { db })).statusCode, 400);
  assert.equal((await venda.handler({ httpMethod: 'GET', queryStringParameters: { k } }, { db })).statusCode, 405);
});

test('Hotmart: compra aprovada entra na equipe e recebe a ficha só com e-mail confirmado', async () => {
  const { db, k } = await montar();
  assert.equal((await aviso(db, k, HOTMART('PURCHASE_APPROVED', 'H2'))).statusCode, 200);
  assert.equal(JSON.parse((await aviso(db, k, HOTMART('PURCHASE_APPROVED', 'H2'))).body).repetido, true);
  assert.equal(db.dados.bc_vendas_externas.hotmart_H2.status, 'aprovado');
  assert.equal(db.dados.bc_vendas_externas.hotmart_H2.programa, 'prog');

  // e-mail não confirmado: não entrega (ninguém pega a compra de outro)
  let [st, out] = await executar({ acao: 'vendas_resgatar' }, 'joana', db, { email: 'joana@gmail.com', emailVerificado: false });
  assert.equal(st, 200);
  assert.deepEqual(out, { liberadas: [], precisaConfirmar: true });
  // outro e-mail: nada
  [, out] = await executar({ acao: 'vendas_resgatar' }, 'joana', db, { email: 'outra@gmail.com', emailVerificado: true });
  assert.deepEqual(out.liberadas, []);
  // confirmado: entrega
  [st, out] = await executar({ acao: 'vendas_resgatar' }, 'joana', db, { email: 'joana@gmail.com', emailVerificado: true });
  assert.equal(st, 200);
  assert.deepEqual(out.liberadas, ['Verão 8 semanas']);
  assert.equal(db.dados.bc_diretorio.joana.coachUid, 'coach1');
  assert.equal(db.dados.bc_diretorio.joana.papel, 'aluno');
  assert.equal(db.dados['bodycoach_users/joana/profile'].main.ficha_coach.nome, 'Verão 8 semanas');
  const v = db.dados.bc_vendas_externas.hotmart_H2;
  assert.ok(v.compra);
  assert.equal(db.dados.bc_compras[v.compra].status, 'pago');
  assert.equal(db.dados.bc_compras[v.compra].origem, 'hotmart');
  assert.equal(db.dados.bc_programas.prog.vendas, 1);
  // não entrega 2 vezes
  [, out] = await executar({ acao: 'vendas_resgatar' }, 'joana', db, { email: 'joana@gmail.com', emailVerificado: true });
  assert.deepEqual(out.liberadas, []);
});

test('Kiwify: vídeo pago aparece em Minhas compras e some com o reembolso', async () => {
  const { db, k } = await montar();
  await aviso(db, k, KIWIFY('paid', 'K9'));
  const [, out] = await executar({ acao: 'vendas_resgatar' }, 'paulo', db, { email: 'paulo@x.com', emailVerificado: true });
  assert.deepEqual(out.liberadas, ['Mobilidade']);
  let [, minhas] = await executar({ acao: 'compras_minhas' }, 'paulo', db, { email: 'paulo@x.com' });
  assert.equal(minhas.compras[0].status, 'pago');
  assert.equal(minhas.compras[0].video, 'https://youtu.be/abc');
  await aviso(db, k, KIWIFY('refunded', 'K9'));
  assert.equal(db.dados.bc_vendas_externas.kiwify_K9.status, 'reembolsado');
  [, minhas] = await executar({ acao: 'compras_minhas' }, 'paulo', db, { email: 'paulo@x.com' });
  assert.equal(minhas.compras[0].status, 'reembolsado');
  assert.equal(minhas.compras[0].video, undefined);
});

test('produto sem programa ligado e comprador de outro coach ficam visíveis para o coach', async () => {
  const { db, k } = await montar();
  await aviso(db, k, HOTMART('PURCHASE_APPROVED', 'H5', '555'));
  assert.equal(db.dados.bc_vendas_externas.hotmart_H5.status, 'sem_programa');
  await aviso(db, k, HOTMART('PURCHASE_APPROVED', 'H6', '777', 'aluno9@x.com'));
  const [, out] = await executar({ acao: 'vendas_resgatar' }, 'aluno9', db, { email: 'aluno9@x.com', emailVerificado: true });
  assert.deepEqual(out.liberadas, []);
  assert.equal(db.dados.bc_vendas_externas.hotmart_H6.status, 'conflito');
  const [, cfg] = await executar({ acao: 'vendas_config_ver' }, 'coach1', db, {});
  assert.deepEqual(cfg.vendas.map((v) => v.status).sort(), ['conflito', 'sem_programa']);
});

test('programa guarda o código do produto na Hotmart e na Kiwify', async () => {
  const db = fakeDb();
  db.dados.bc_diretorio = { coach1: { papel: 'coach', nome: 'Coach Rui' } };
  db.dados.bc_modelos = { f1: { coachUid: 'coach1', tipo: 'ficha', dados: { nome: 'ABC', dias: [] } } };
  const [st, out] = await executar({ acao: 'programa_salvar', titulo: 'Plano 60+', preco: 49, ficha: 'f1', hotmart: ' 123 456 ', kiwify: 'kw/9' }, 'coach1', db, {});
  assert.equal(st, 200, JSON.stringify(out));
  const p = db.dados.bc_programas[out.id];
  assert.equal(p.hotmart, '123456');
  assert.equal(p.kiwify, 'kw9');
});
