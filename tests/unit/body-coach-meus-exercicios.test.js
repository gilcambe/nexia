'use strict';
// Coach cria exercício que não existe no app, manda vídeo ou foto, e o aluno dele vê (13/12/2026).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { executar } = require('../../netlify/functions/body-coach-chat.js');

function banco() {
  const dados = new Map();
  const ref = (k) => ({
    get: async () => ({ exists: dados.has(k), data: () => dados.get(k) }),
    set: async (v) => { dados.set(k, v); },
    delete: async () => { dados.delete(k); },
    collection: (c) => ({ doc: (d) => ref(`${k}/${c}/${d}`) }),
  });
  return { dados, collection: (c) => ({ doc: (d) => ref(`${c}/${d}`) }) };
}

test('coach cria, edita e apaga exercício próprio; o aluno dele vê a lista', async () => {
  const db = banco();
  db.dados.set('bc_diretorio/coach1', { papel: 'coach' });
  db.dados.set('bc_diretorio/aluno1', { papel: 'aluno', coachUid: 'coach1' });
  db.dados.set('bc_diretorio/outro', { papel: 'aluno', coachUid: 'coach2' });
  let r = await executar({ acao: 'meus_ex_salvar', nome: 'Supino inclinado pronado', grupo: 'peito', dica: 'Pegada pronada.' }, 'coach1', db);
  assert.equal(r[0], 200, JSON.stringify(r));
  assert.equal(r[1].item.id, 'livre-supino-inclinado-pronado');
  r = await executar({ acao: 'meus_ex_salvar', nome: 'Supino inclinado pronado', grupo: 'peito' }, 'coach1', db);
  assert.equal(r[0], 409, 'nome repetido');
  r = await executar({ acao: 'meus_ex_salvar', id: 'livre-supino-inclinado-pronado', nome: 'Supino inclinado pronado (banco 30°)', grupo: 'peito', dica: 'Banco a 30°.' }, 'coach1', db);
  assert.equal(r[1].item.id, 'livre-supino-inclinado-pronado', 'editar mantém o id');
  r = await executar({ acao: 'meus_ex_listar' }, 'aluno1', db);
  assert.deepEqual(r[1].itens.map((e) => [e.nome, e.dica]), [['Supino inclinado pronado (banco 30°)', 'Banco a 30°.']]);
  assert.deepEqual((await executar({ acao: 'meus_ex_listar' }, 'outro', db))[1].itens, [], 'aluno de outro coach não vê');
  assert.equal((await executar({ acao: 'meus_ex_salvar', nome: 'Xyz abc', grupo: 'peito' }, 'aluno1', db))[0], 403);

  // Foto vira a demonstração e o aluno recebe.
  const foto = `data:image/jpeg;base64,${Buffer.from('foto').toString('base64')}`;
  r = await executar({ acao: 'demo_salvar', exercicio: 'livre-supino-inclinado-pronado', video: foto }, 'coach1', db);
  assert.equal(r[0], 200, JSON.stringify(r));
  r = await executar({ acao: 'demo_ver', exercicio: 'livre-supino-inclinado-pronado' }, 'aluno1', db);
  assert.equal(r[1].video, foto);
  assert.equal((await executar({ acao: 'demo_salvar', exercicio: 'x', video: 'data:image/svg+xml;base64,PHN2Zz4=' }, 'coach1', db))[0], 400, 'svg não');

  r = await executar({ acao: 'meus_ex_apagar', id: 'livre-supino-inclinado-pronado' }, 'coach1', db);
  assert.equal(r[0], 200);
  assert.deepEqual((await executar({ acao: 'meus_ex_listar' }, 'aluno1', db))[1].itens, []);
  assert.equal(db.dados.has('bc_demos/coach1__livre-supino-inclinado-pronado'), false, 'apaga a foto junto');
});

test('telas: criar exercício, foto, aparece na ficha e a dica chega ao aluno', () => {
  const ler = (p) => fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src', p), 'utf8');
  const painel = ler('pages/coach/components/MeusExerciciosPainel.tsx');
  for (const t of ['meus-criar', 'meus-salvar', 'meus-foto-entrada', 'meus-editar', 'meus-apagar']) assert.match(painel, new RegExp(`data-testid="${t}"`));
  assert.match(ler('pages/coach/Demonstracoes.tsx'), /<MeusExerciciosPainel/);
  const ficha = ler('pages/coach/components/FichaEditor.tsx');
  assert.match(ficha, /data-testid="escolher-meu"/);
  assert.match(ficha, /salvarMeu\(/);
  const tela = ler('components/feature/VideoDoCoach.tsx');
  assert.match(tela, /data-testid="demo-coach-foto"/);
  assert.match(tela, /data-testid="demo-dica"/);
  assert.match(tela, /accept="video\/\*,image\/\*"/);
});
