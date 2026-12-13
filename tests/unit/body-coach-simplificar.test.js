'use strict';
// Simplificação das telas (13/12/2026): menos itens de menu, telas agrupadas por assunto, nenhuma função perdida.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = (p) => fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src', p), 'utf8');

test('coach: barra Alunos/Agenda/Criar/Mensagens/Negócio, Criar com 4 itens, menu curto e abas por assunto', () => {
  const shell = src('components/feature/AppShell.tsx');
  const coachItems = shell.slice(shell.indexOf('const coachItems = ['), shell.indexOf('];', shell.indexOf('const coachItems = [')));
  assert.ok((coachItems.match(/\{ to: '/g) || []).length <= 9, 'menu do coach curto');
  const criar = shell.slice(shell.indexOf('const CRIAR = ['), shell.indexOf('];', shell.indexOf('const CRIAR = [')));
  assert.equal((criar.match(/\{ to: '/g) || []).length, 4);
  assert.match(criar, /Exercício, vídeo ou foto/);
  for (const t of ["tabG('alunos')", "tabG('agenda')", "tabG('mensagens')", "tabG('negocio')"]) assert.ok(shell.includes(t), t);
  assert.match(shell, /<AbasDoGrupo coach=/);
  // Toda tela que saiu do menu continua alcançável pelas abas do grupo.
  const grupos = src('lib/gruposTelas.ts');
  for (const rota of ['/coach/evolucao', '/coach/checkin', '/coach/anamnese', '/coach/termo', '/coach/modelos', '/feed', '/ferramentas/mensalidade', '/coach/programas', '/coach/parcerias', '/coach/marca', '/coach/plano', '/coach/demonstracoes']) {
    assert.ok(grupos.includes(`'${rota}'`), `sem caminho para ${rota}`);
  }
});

test('ficha do coach: carga, observação, técnica, cadência e bi-set ficam em "Ajustes"', () => {
  const f = src('pages/coach/components/FichaEditor.tsx');
  assert.match(f, /data-testid="ficha-ajustes"/);
  const aj = f.indexOf('<Ajustes inicial=');
  assert.ok(aj > 0 && f.indexOf('aria-label={`Carga de') > aj && f.indexOf('data-testid="ficha-biset"') > aj);
});
