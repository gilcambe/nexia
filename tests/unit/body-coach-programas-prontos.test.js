'use strict';
// Programas prontos KERNEX (21/12/2026): os 3 programas viram modelo + programa na conta do coach,
// com o responsável técnico (nome e CREF) aparecendo na loja.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { executar } = require('../../netlify/functions/body-coach-chat.js');
const { lojaVer } = require('../../netlify/functions/body-coach/negocio.js');

const PRONTOS = JSON.parse(fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/lib/coach/programasProntos.json'), 'utf8'));
const BANCO = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/lib/exerciseDb.ts'), 'utf8');

function fakeDb() {
  const dados = {};
  let n = 0;
  const col = (p) => {
    const lista = () => Object.entries(dados[p] || {}).map(([id, d]) => ({ id, exists: true, data: () => d }));
    const q = (f) => ({ limit: () => q(f), orderBy: () => q(f), get: async () => ({ docs: lista().filter(f) }) });
    return {
      doc: (id) => ({ id, get: async () => ({ id, exists: !!(dados[p] || {})[id], data: () => (dados[p] || {})[id] }), set: async (v, o) => { (dados[p] ||= {})[id] = o && o.merge ? { ...((dados[p] || {})[id] || {}), ...v } : v; }, collection: (s) => col(`${p}/${id}/${s}`) }),
      add: async (v) => { const id = `id${++n}`; (dados[p] ||= {})[id] = v; return { id }; },
      where: (c, op, v) => q((d) => d.data()[c] === v),
      limit: () => q(() => true),
    };
  };
  return { collection: col, dados };
}

test('os 3 programas prontos têm 8 semanas, 2 treinos e textos dentro dos limites', () => {
  assert.equal(PRONTOS.length, 3);
  for (const p of PRONTOS) {
    assert.equal(p.semanas, 8);
    assert.ok(p.titulo.length <= 60, p.titulo);
    assert.ok(p.preco > 0);
    for (const k of ['publico', 'promessa', 'descricao', 'frequencia', 'progressao', 'cuidados']) assert.ok(p[k] && p[k].length > 20, `${p.chave}.${k}`);
    assert.equal(p.ficha.dias.length, 2);
    for (const d of p.ficha.dias) {
      assert.ok(d.exercicios.length >= 5 && d.exercicios.length <= 15);
      for (const x of d.exercicios) { assert.ok(x.reps.length <= 20, x.reps); assert.ok(x.series >= 1 && x.descanso >= 0); }
    }
  }
  // a maioria dos exercícios vem do banco do app (tem vídeo e troca)
  const nomes = PRONTOS.flatMap((p) => p.ficha.dias.flatMap((d) => d.exercicios.map((x) => x.nome)));
  const doBanco = nomes.filter((n) => BANCO.includes(`ex('${n}'`));
  assert.ok(doBanco.length / nomes.length > 0.7, `${doBanco.length}/${nomes.length}`);
});

test('coach copia o programa pronto, assina com CREF e a loja mostra o responsável', async () => {
  const db = fakeDb();
  db.dados.bc_diretorio = { coach1: { papel: 'coach', nome: 'Luana', codigo: 'LUA123' } };
  for (const p of PRONTOS) {
    const [st, m] = await executar({ acao: 'modelo_salvar', tipo: 'ficha', nome: p.ficha.nome, dados: p.ficha }, 'coach1', db, {});
    assert.equal(st, 200, JSON.stringify(m));
    const salvo = db.dados.bc_modelos[m.id];
    assert.equal(salvo.dados.dias.length, 2);
    assert.equal(salvo.dados.dias[0].exercicios.length, p.ficha.dias[0].exercicios.length);
    const [st2, out] = await executar({ acao: 'programa_salvar', titulo: p.titulo, descricao: p.descricao, preco: p.preco, semanas: p.semanas, ficha: m.id, responsavel: 'Luana Souza · CREF 000000-G/PE' }, 'coach1', db, {});
    assert.equal(st2, 200, JSON.stringify(out));
  }
  const [st, loja] = await lojaVer({ acao: 'loja_ver', codigo: 'LUA123' }, db); // loja pública, sem login
  assert.equal(st, 200, JSON.stringify(loja));
  assert.equal(loja.programas.length, 3);
  for (const p of loja.programas) assert.equal(p.responsavel, 'Luana Souza · CREF 000000-G/PE');
});
