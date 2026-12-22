'use strict';
// O coach tira um aluno da equipe (22/12/2026): só o coach principal, sem apagar nada do aluno, e a vaga do plano fica livre.
const test = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('../../netlify/functions/body-coach-chat.js');

function fakeDb(dados) {
  const col = (p) => ({
    doc: (id) => ({ id, get: async () => ({ id, exists: !!(dados[p] || {})[id], data: () => (dados[p] || {})[id] }), set: async (v, o) => { (dados[p] ||= {})[id] = o && o.merge ? { ...((dados[p] || {})[id] || {}), ...v } : v; } }),
    where: () => ({ limit: () => ({ get: async () => ({ docs: [] }) }) }),
  });
  return { collection: col };
}
const base = () => ({
  bc_diretorio: {
    dono: { papel: 'coach', nome: 'Dono', codigo: 'DONO12' }, rival: { papel: 'coach', nome: 'Rival', codigo: 'RIVA12' },
    ana: { papel: 'aluno', nome: 'Ana', coachUid: 'dono', ultimoTreino: 5 }, nutri: { papel: 'coach', nome: 'Nutri', codigo: 'NUTR12' },
    bia: { papel: 'aluno', nome: 'Bia', coachUid: 'dono', parceiroUid: 'nutri', parceiroParte: 'dieta' },
  },
  bc_acesso: { dono: { isento: true, cobertos: ['ana', 'bia'] }, rival: { isento: true }, nutri: { isento: true }, ana: { gratisAte: Date.now() + 9e8 } },
});

test('o coach tira o aluno: sai da equipe, a conta fica e a vaga libera', async () => {
  const d = base();
  const [st] = await executar({ acao: 'aluno_tirar', aluno: 'ana' }, 'dono', fakeDb(d), {});
  assert.equal(st, 200);
  assert.equal(d.bc_diretorio.ana.coachUid, '');
  assert.equal(d.bc_diretorio.ana.exCoachUid, 'dono');
  assert.equal(d.bc_diretorio.ana.ultimoTreino, 5);
  assert.deepEqual(d.bc_acesso.dono.cobertos, ['bia']);
  assert.equal(d.bc_diretorio.bia.coachUid, 'dono');
});

test('outro coach, o parceiro e o próprio aluno não tiram', async () => {
  for (const [quem, aluno] of [['rival', 'ana'], ['nutri', 'bia'], ['ana', 'ana']]) {
    const d = base();
    const [st] = await executar({ acao: 'aluno_tirar', aluno }, quem, fakeDb(d), {});
    assert.equal(st, 403, quem);
    assert.equal(d.bc_diretorio[aluno].coachUid, 'dono');
  }
});
