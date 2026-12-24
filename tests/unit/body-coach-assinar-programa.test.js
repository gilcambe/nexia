'use strict';
// 23/12/2026: a coach não achava onde pôr nome e CREF. Fica no topo do formulário, com o erro ao lado do botão.
const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const tela = readFileSync(join(__dirname, '../../apps/body-coach/src/pages/coach/Programas.tsx'), 'utf8');

test('programa pronto: assinatura e erro vêm antes dos outros campos', () => {
  const form = tela.slice(tela.indexOf('data-testid="programa-form"'));
  const quadro = form.indexOf('data-testid="assinar-kernex"');
  assert.ok(quadro > 0 && quadro < form.indexOf('>Nome<input'));
  const dentro = form.slice(quadro, form.indexOf('O que vender'));
  assert.match(dentro, /\{assinatura\}\s*\{avisoErro\}/);
  assert.match(dentro, /Assinar e salvar/);
  assert.match(tela, /scrollIntoView/);
});
