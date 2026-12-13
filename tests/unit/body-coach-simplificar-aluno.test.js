'use strict';
// Simplificação do aluno / quem treina sozinho (13/12/2026): menos coisas na tela, nada some do app.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = (p) => fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src', p), 'utf8');

test('Hoje: treino, 3 atalhos e UM aviso por vez; sem o carrossel extra', () => {
  const h = src('pages/home/page.tsx');
  assert.match(h, /data-testid="aviso-unico"/);
  assert.match(h, /\[&>\*:not\(:first-child\)\]:hidden/);
  const bloco = h.slice(h.indexOf('data-testid="aviso-unico"'));
  for (const c of ['<TermoAceite />', '<AvisoAnamnese />', '<CheckinSemana />', '<ChegouAcademia', '<HabitosHoje />', '<MeuPersonal />', '<AgenteDia />', '<AvisoFotos />']) assert.ok(bloco.includes(c), c);
  assert.doesNotMatch(h, /data-testid="superpoderes"/);
  assert.match(h, /data-testid="atalhos-hoje"/);
});

test('antes do treino: perguntas preenchidas viram 1 linha com "Mudar"', () => {
  const p = src('pages/workout/components/PreTreino.tsx');
  assert.match(p, /data-testid="pre-resumo"/);
  assert.match(p, /useState\(false\)/);
  assert.match(p, /\{ajustando \? \(<>/);
});

test('ferramentas: ciclo só para mulher; aluno acha o Feed dentro de Mensagens', () => {
  assert.match(src('pages/ferramentas/page.tsx'), /id !== 'ciclo' \|\| sexoDe/);
  assert.match(src('components/feature/AppShell.tsx'), /navItems\.slice\(5\)\.filter\(\(i\) => i\.to !== '\/feed'\)/);
});
