'use strict';
// Dono 14/12/2026: repetições e descanso livres, abdômen e cardio na ficha, cardio por foto no treino, sessão Treinos e ícone novo.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ler = (p) => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');

test('descanso livre: entende 90, 2min, 1:30 e 1min30', async () => {
  const ts = require('typescript');
  const src = ler('apps/body-coach/src/pages/coach/components/FichaEditor.tsx');
  const ini = src.indexOf('export function lerDescanso');
  const fim = src.indexOf('export function CampoDescanso');
  const js = ts.transpileModule(src.slice(ini, fim), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-desc-'));
  fs.writeFileSync(path.join(dir, 'd.mjs'), js);
  const { lerDescanso } = await import(require('node:url').pathToFileURL(path.join(dir, 'd.mjs')).href);
  assert.equal(lerDescanso('90'), 90);
  assert.equal(lerDescanso('90s'), 90);
  assert.equal(lerDescanso('2min'), 120);
  assert.equal(lerDescanso('1:30'), 90);
  assert.equal(lerDescanso('1min 30s'), 90);
  assert.equal(lerDescanso('1,5 min'), 90);
  assert.equal(lerDescanso(''), null);
  assert.equal(lerDescanso('abc'), null);
});

test('ficha do coach: repetições até 20 letras, descanso livre, + Abdômen e + Cardio', () => {
  const ed = ler('apps/body-coach/src/pages/coach/components/FichaEditor.tsx');
  assert.match(ed, /maxLength=\{20\} placeholder="8–12" list="sugestoes-reps"/);
  assert.match(ed, /<CampoDescanso valor=\{x\.descanso\}/);
  assert.doesNotMatch(ed, /const DESCANSOS = /, 'descanso não fica mais preso a uma lista');
  assert.match(ed, /data-testid="ficha-add-abdomen"/);
  assert.match(ed, /data-testid="ficha-add-cardio"/);
  assert.match(ed, /grupo: 'cardio', series: 1, reps: '20 min', descanso: 0/);
  assert.match(ler('netlify/functions/body-coach-chat.js'), /reps: limpa\(x && x\.reps, 20\)/);
  assert.match(ler('apps/body-coach/src/lib/coach/importarFicha.ts'), /descanso: inteiro\(ee\.descanso, 0, 600, 60\)/);
});

test('cardio por foto sempre na parte do treino', () => {
  const pag = ler('apps/body-coach/src/pages/workout/page.tsx');
  assert.ok((pag.match(/data-testid="treino-cardio-foto"/g) || []).length >= 2);
  assert.match(pag, /<AtalhoCardio( onRepetir=\{[^\n]*\})? \/>\s*<PreTreino\b/);
  assert.match(pag, /<AtalhoCardio \/>\s*<PreTreinoCoach\b/);
});

test('ferramentas: sessão Treinos por categoria; loja destacada na tela inicial; ícone novo', () => {
  const f = ler('apps/body-coach/src/pages/ferramentas/page.tsx');
  assert.match(f, /\{ id: 'treinos', label: 'Treinos' \}/);
  assert.match(f, /useAba\(ABAS_FERRAMENTAS\.map\(\(a\) => a\.id\), 'treinos'\)/);
  assert.match(f, /data-testid="categorias-treinos"/);
  assert.match(ler('apps/body-coach/src/pages/home/page.tsx'), /data-testid="home-loja"[^>]*bg-gradient-to-r/);
  const icone = ler('apps/body-coach/public/icon.svg');
  assert.equal(icone, ler('apps/body-coach/public/favicon.svg'));
  // 21/12/2026: o dono trocou o ícone pelo atleta esculpido (mesma imagem da abertura).
  assert.match(icone, /data:image\/webp;base64,/, 'atleta esculpido');
  assert.match(ler('afiliados/fotos-loja.js'), /'lojaCatalogo2\.ts'/);
});
