'use strict';
// Coach monta o treino com séries livres (1 a 20): o campo não volta para 1 ao apagar nem trava em 10.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ler = (p) => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');

test('séries livres no editor do coach, no servidor e na importação', () => {
  const ed = ler('apps/body-coach/src/pages/coach/components/FichaEditor.tsx');
  assert.match(ed, /const MAX_SERIES = 20;/);
  assert.match(ed, /<CampoSeries valor=\{x\.series\}/);
  assert.doesNotMatch(ed, /Math\.min\(10, Math\.max\(1, Number\(e\.target\.value\) \|\| 1\)\)/, 'campo antigo voltava para 1 ao apagar');
  assert.match(ler('netlify/functions/body-coach-chat.js'), /series: numEntre\(x && x\.series, 1, 20, 3\)/);
  assert.match(ler('apps/body-coach/src/lib/coach/importarFicha.ts'), /series: inteiro\(ee\.series, 1, 20, 3\)/);
});
