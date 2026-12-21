'use strict';
// Dono 18/12/2026 (#4648): coach copia a ficha/dieta de um aluno para outro e adapta, sem criar do zero.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const ler = (p) => fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src', p), 'utf8');

test('#4648: "Copiar para outro aluno" na ficha e na dieta do aluno', () => {
  const plano = ler('pages/coach/AlunoPlano.tsx');
  assert.match(plano, /<CopiarParaAluno tipo="ficha" dados=\{f\} uidAtual=\{uid\} \/>/);
  assert.match(plano, /<CopiarParaAluno tipo="dieta" dados=\{d\} uidAtual=\{uid\} \/>/);
  // a cópia chega pelo estado da navegação, abre no editor (não salva sozinha) e o estado é limpo
  assert.match(plano, /usarModelo\(copia\.tipo, copia\.dados\)/);
  assert.match(plano, /replace: true, state: null/);
});

test('#4648: a cópia é independente e não lista o próprio aluno', () => {
  const u = ler('pages/coach/components/ModeloUtil.tsx');
  assert.match(u, /JSON\.parse\(JSON\.stringify\(dados\)\)/, 'cópia funda: mudar B não muda A');
  assert.match(u, /a\.uid !== uidAtual/);
  // salvar como modelo, usar modelo, renomear e apagar já existiam e continuam
  assert.match(u, /export function SalvarComoModelo/);
  assert.match(u, /export function UsarModelo/);
  assert.match(ler('pages/coach/Modelos.tsx'), /apagarModelo/);
});
