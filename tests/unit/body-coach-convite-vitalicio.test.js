'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('../../netlify/functions/body-coach-chat.js');
const { acessoDe } = require('../../netlify/functions/body-coach/acesso.js');

function fakeDb() {
  const dados = {};
  const lista = (p) => Object.entries(dados[p] || {}).map(([id, d]) => ({ id, data: () => d }));
  const col = (p) => ({
    doc: (id) => ({
      get: async () => ({ id, exists: !!(dados[p] || {})[id], data: () => (dados[p] || {})[id] }),
      set: async (v, o) => { (dados[p] ||= {})[id] = o && o.merge ? { ...((dados[p] || {})[id] || {}), ...v } : v; },
    }),
    add: async (v) => { const id = `p${Math.random()}`; (dados[p] ||= {})[id] = v; return { id }; },
    where: (c, op, val) => ({ limit: () => ({ get: async () => ({ docs: lista(p).filter((d) => d.data()[c] === val) }) }) }),
    orderBy: () => ({ limit: (k) => ({ get: async () => ({ docs: lista(p).slice(0, k) }) }) }),
  });
  return { collection: col, dados };
}

test('convite vitalício: o dono cria convite vitalício e o usuário ganha acesso sem prazo', async () => {
  const db = fakeDb();

  // Permissão: só o dono cria
  assert.equal((await executar({ acao: 'cupom_convite', tipo: 'vitalicio' }, 'qualquer', db, {}))[0], 403);

  // Criar convite vitalício
  const [stCriar, rCriar] = await executar({ acao: 'cupom_convite', tipo: 'vitalicio' }, 'dono', db, { master: true });
  assert.equal(stCriar, 200);
  assert.match(rCriar.cupom.codigo, /^CV[A-Z0-9]{6}$/);
  assert.equal(rCriar.cupom.vitalicio, true);

  // Consultar convite
  const [stVer, rVer] = await executar({ acao: 'cupom_ver', codigo: rCriar.cupom.codigo }, 'amigo', db, {});
  assert.equal(stVer, 200);
  assert.equal(rVer.vitalicio, true);

  // Usar convite vitalício
  const [stUsar, rUsar] = await executar({ acao: 'cupom_usar', codigo: rCriar.cupom.codigo }, 'amigo', db, { email: 'amigo@teste.com' });
  assert.equal(stUsar, 200);
  assert.equal(rUsar.ok, true);
  assert.equal(rUsar.vitalicio, true);

  // Situação da conta fica como isento
  const ac = await acessoDe(db, 'amigo', { email: 'amigo@teste.com' });
  assert.equal(ac.situacao, 'isento');
  assert.equal(ac.dias, null);

  // Cupom tem uso único: segundo amigo não pode reutilizar
  const [stSegundo] = await executar({ acao: 'cupom_usar', codigo: rCriar.cupom.codigo }, 'outro', db, { email: 'outro@teste.com' });
  assert.equal(stSegundo, 404);
});

test('presente vitalício: o dono presenteia vitalício existente ou pendente por e-mail', async () => {
  const db = fakeDb();

  // Permissão: não admin não pode presentear
  assert.equal((await executar({ acao: 'dono_presente', email: 'novo@teste.com', vitalicio: true }, 'qualquer', db, {}))[0], 403);

  // Presente vitalício para usuário que ainda não tem conta
  const [stPendente, rPendente] = await executar({ acao: 'dono_presente', email: 'novo@teste.com', vitalicio: true }, 'dono', db, { master: true });
  assert.equal(stPendente, 200);
  assert.equal(rPendente.pendente, true);
  assert.equal(rPendente.vitalicio, true);

  // Usuário entra pela primeira vez e já é isento vitalício
  const acNovo = await acessoDe(db, 'u_novo', { email: 'novo@teste.com' });
  assert.equal(acNovo.situacao, 'isento');
  assert.equal(acNovo.dias, null);

  // Presente vitalício para conta existente
  db.dados.bc_acesso = { u_existente: { email: 'existente@teste.com', inicio: Date.now() } };
  const [stExistente, rExistente] = await executar({ acao: 'dono_presente', email: 'existente@teste.com', vitalicio: true }, 'dono', db, { master: true });
  assert.equal(stExistente, 200);
  assert.equal(rExistente.vitalicio, true);

  const acExistente = await acessoDe(db, 'u_existente', { email: 'existente@teste.com' });
  assert.equal(acExistente.situacao, 'isento');
});

test('presente pendente com dias: dono presenteia por e-mail e aplica no primeiro login', async () => {
  const db = fakeDb();
  const agora = Date.now();
  const DIA = 86400000;

  // Presente com dias para quem ainda não entrou
  const [st, res] = await executar({ acao: 'dono_presente', email: 'futuro_dias@teste.com', dias: 30 }, 'dono', db, { master: true });
  assert.equal(st, 200);
  assert.equal(res.pendente, true);
  assert.equal(res.dias, 30);

  // Usuário entra pela primeira vez e recebe o plano pago
  const ac = await acessoDe(db, 'u_futuro_dias', { email: 'futuro_dias@teste.com' }, agora);
  assert.equal(ac.situacao, 'pago');
  assert.ok(ac.pagoAte >= agora + 29 * DIA);
});

test('isenção por e-mail: o dono isenta conta existente ou pendente via chat', async () => {
  const db = fakeDb();

  // Permissão: não admin não pode
  assert.equal((await executar({ acao: 'dono_isentar_email', email: 'aluno@teste.com', isento: true }, 'qualquer', db, {}))[0], 403);

  // Usuário pendente (ainda não logou)
  const [stPendente, rPendente] = await executar({ acao: 'dono_isentar_email', email: 'aluno@teste.com', isento: true }, 'dono', db, { master: true });
  assert.equal(stPendente, 200);
  assert.equal(rPendente.pendente, true);

  // Primeiro login do usuário pendente já é isento
  const acNovo = await acessoDe(db, 'u_novo', { email: 'aluno@teste.com' });
  assert.equal(acNovo.situacao, 'isento');
  assert.equal(acNovo.dias, null);

  // Usuário existente
  db.dados.bc_acesso = { u_ativo: { email: 'ativo@teste.com', inicio: Date.now() } };
  const [stExistente] = await executar({ acao: 'dono_isentar_email', email: 'ativo@teste.com', isento: true }, 'dono', db, { master: true });
  assert.equal(stExistente, 200);

  const acAtivo = await acessoDe(db, 'u_ativo', { email: 'ativo@teste.com' });
  assert.equal(acAtivo.situacao, 'isento');
});

test('cadastro: pedidos ao mesmo tempo não apagam o convite vitalício nem os dias grátis', async () => {
  for (const [corpo, confere] of [[{ tipo: 'vitalicio' }, (a) => assert.equal(a.situacao, 'isento')], [{ tipo: 'dias', valor: 30 }, (a) => assert.ok(a.dias > 30, String(a.dias))]]) {
    const db = fakeDb(); const col = db.collection;
    // Banco com demora e "criar só se não existe", como o de verdade.
    const espera = (ms) => new Promise((r) => setTimeout(r, ms)); let vez = 0;
    db.collection = (p) => ({ ...col(p), doc: (id) => { const d = col(p).doc(id); return p !== 'bc_acesso' ? d : { ...d, get: async () => { const r = await d.get(); const v = r.data(); await espera(1); return { ...r, data: () => v }; }, set: async (v, o) => { if (!o?.merge) await espera(80 - (vez += 25)); return d.set(v, o); }, create: async (v) => { if ((await d.get()).data()) throw new Error('já existe'); return d.set(v); } }; } });
    const [, { cupom }] = await executar({ acao: 'cupom_convite', ...corpo }, 'dono', db, { master: true });
    const ctx = { email: 'novo@teste.com' };
    await Promise.all([acessoDe(db, 'novo', ctx), executar({ acao: 'cupom_usar', codigo: cupom.codigo }, 'novo', db, ctx), acessoDe(db, 'novo', ctx)]);
    confere(await acessoDe(db, 'novo', ctx));
  }
});
