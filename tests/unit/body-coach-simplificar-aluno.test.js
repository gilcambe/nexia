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
  const ini = h.indexOf('data-testid="aviso-unico"');
  const bloco = h.slice(ini, h.indexOf('</div>', ini));
  for (const c of ['<TermoAceite />', '<AvisoAnamnese />', '<CheckinSemana />', '<ChegouAcademia', '<AvisoFotos />']) assert.ok(bloco.includes(c), c);
  // Nenhuma função some: hábitos, meu personal e agente do dia ficam sempre visíveis, fora da caixa de avisos.
  const fora = h.slice(h.indexOf('</div>', ini));
  for (const c of ['<HabitosHoje />', '<MeuPersonal />', '<AgenteDia />']) { assert.ok(!bloco.includes(c), c + ' dentro'); assert.ok(fora.includes(c), c + ' fora'); }
  assert.doesNotMatch(h, /data-testid="superpoderes"/);
  assert.match(h, /data-testid="atalhos-hoje"/);
});

test('antes do treino: perguntas preenchidas viram 1 linha com "Mudar"', () => {
  const p = src('pages/workout/components/PreTreino.tsx');
  assert.match(p, /data-testid="pre-resumo"/);
  assert.match(p, /useState\(false\)/);
  assert.match(p, /\{ajustando \? \(<>/);
});

test('ferramentas: nenhuma some (ciclo para todos); aluno acha o Feed dentro de Mensagens', () => {
  const fe = src('pages/ferramentas/page.tsx');
  assert.doesNotMatch(fe, /serve\(/);
  assert.match(fe, /FERRAMENTAS\.filter\(\(f\) => \(GRUPOS_DA_ABA/);
  assert.match(src('lib/gruposTelas.ts'), /to: '\/feed'/);
  assert.match(src('components/feature/AppShell.tsx'), /navItems\.slice\(5\)\.filter\(\(i\) => i\.to !== '\/feed'\)/);
});

test('coach: nenhuma tela que saiu do menu ficou sem caminho', () => {
  const caminhos = src('components/feature/AppShell.tsx') + src('lib/gruposTelas.ts');
  for (const t of ['/coach/alunos', '/coach/agenda', '/coach/checkin', '/coach/termo', '/chat', '/coach/evolucao', '/coach/modelos', '/coach/anamnese', '/feed', '/coach/financeiro', '/ferramentas/mensalidade', '/coach/programas', '/coach/marca', '/coach/plano', '/coach/demonstracoes'])
    assert.ok(caminhos.includes(`'${t}'`), t);
});
