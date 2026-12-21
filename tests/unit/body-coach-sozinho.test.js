'use strict';
// "Vou treinar sozinho" (21/12/2026): quem entrou por link de convite e escolhe treinar sozinho sai da equipe;
// o perfil comum (trocar nome) não tira ninguém da equipe.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { executar } = require('../../netlify/functions/body-coach-chat.js');

function fakeDb() {
  const dados = {};
  const col = (p) => ({
    doc: (id) => ({ id, get: async () => ({ id, exists: !!(dados[p] || {})[id], data: () => (dados[p] || {})[id] }), set: async (v, o) => { (dados[p] ||= {})[id] = o && o.merge ? { ...((dados[p] || {})[id] || {}), ...v } : v; } }),
    where: () => ({ limit: () => ({ get: async () => ({ docs: [] }) }) }),
  });
  return { collection: col, dados };
}

test('escolher treinar sozinho tira da equipe que o link de convite pôs', async () => {
  const db = fakeDb();
  db.dados.bc_diretorio = { dono: { papel: 'coach', nome: 'Dono', codigo: 'DONO12' }, ana: { papel: 'aluno', nome: 'Ana', coachUid: 'dono' } };
  const [st, out] = await executar({ acao: 'perfil', papel: 'aluno', nome: 'Ana', sozinho: true }, 'ana', db, {});
  assert.equal(st, 200);
  assert.equal(out.perfil.coachUid, '');
  assert.equal(db.dados.bc_diretorio.ana.coachUid, '');
});

test('salvar o perfil sem escolher sozinho mantém o coach', async () => {
  const db = fakeDb();
  db.dados.bc_diretorio = { dono: { papel: 'coach', nome: 'Dono', codigo: 'DONO12' }, bia: { papel: 'aluno', nome: 'Bia', coachUid: 'dono' } };
  const [st, out] = await executar({ acao: 'perfil', papel: 'aluno', nome: 'Bia Silva' }, 'bia', db, {});
  assert.equal(st, 200);
  assert.equal(out.perfil.coachUid, 'dono');
});

test('a tela de cadastro manda "sozinho" e apaga o convite guardado; o convite do dono não leva o código de personal', () => {
  const escolher = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/pages/onboarding/EscolherPapel.tsx'), 'utf8');
  assert.match(escolher, /sozinho: true/);
  assert.match(escolher, /removeItem\('bc_convite'\)/);
  const convidar = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/pages/home/components/ConvidarAmigo.tsx'), 'utf8');
  assert.match(convidar, /const codigoEquipe = dono \? '' : codigoCoach;/);
});
