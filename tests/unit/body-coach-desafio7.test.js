'use strict';
// Desafio de 7 dias (14/12/2026): grátis, 1 tarefa por dia, cartão para os Stories.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');
const SRC = path.join(__dirname, '../../apps/body-coach/src');

async function carregar() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-d7-'));
  const tr = (f) => ts.transpileModule(fs.readFileSync(path.join(SRC, f), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.split("from './desafio30'").join("from './desafio30.mjs'");
  fs.writeFileSync(path.join(dir, 'desafio30.mjs'), tr('lib/ferramentas/desafio30.ts'));
  fs.writeFileSync(path.join(dir, 'desafio7.mjs'), tr('lib/ferramentas/desafio7.ts'));
  return import(require('node:url').pathToFileURL(path.join(dir, 'desafio7.mjs')).href);
}

test('cada desafio tem 7 tarefas; marcar hoje conta uma vez; termina no dia 8 ou com 7 feitos', async () => {
  const m = await carregar();
  assert.ok(m.DESAFIOS_7.length >= 4);
  for (const d of m.DESAFIOS_7) assert.equal(d.tarefas.length, 7, d.id);
  let p = { id: 'abdomen', inicio: '2026-12-01', feitos: [] };
  p = m.marcarHoje7(p, '2026-12-03');
  p = m.marcarHoje7(p, '2026-12-03');
  assert.deepEqual(p.feitos, [3]);
  assert.deepEqual(m.marcarHoje7(p, '2026-12-09').feitos, [3], 'fora dos 7 dias não marca');
  assert.equal(m.terminou7(p, '2026-12-07'), false);
  assert.equal(m.terminou7(p, '2026-12-08'), true);
});

test('aparece em Ferramentas > Treinos e tem botão de postar', () => {
  const f = fs.readFileSync(path.join(SRC, 'pages/ferramentas/page.tsx'), 'utf8');
  assert.match(f, /id: 'desafio7'/);
  assert.match(fs.readFileSync(path.join(SRC, 'lib/ferramentas/topicos.ts'), 'utf8'), /id: 'treino'[^\n]*'desafio7'/);
  assert.match(fs.readFileSync(path.join(SRC, 'pages/ferramentas/Desafio7.tsx'), 'utf8'), /data-testid="desafio7-postar"/);
});
