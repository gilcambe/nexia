'use strict';
// Fase 1 (22/12/2026): erros achados no teste "como pessoa" (coach, aluno com personal, aluno sozinho).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const ler = (p) => fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src', p), 'utf8');

test('nome: nunca o e-mail cru ("Aluno.Teste")', async () => {
  const ts = require('typescript');
  const js = ts.transpileModule(ler('lib/nome.ts'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const m = { exports: {} };
  new Function('module', 'exports', js)(m, m.exports);
  const { nomeDoEmail, primeiroNome } = m.exports;
  assert.strictEqual(nomeDoEmail('aluno.teste@x.com'), 'Aluno');
  assert.strictEqual(nomeDoEmail('joao_silva82@x.com'), 'Joao');
  assert.strictEqual(primeiroNome({ full_name: 'Ana Souza' }, { email: 'a@b.c' }), 'Ana');
  assert.strictEqual(primeiroNome(null, { email: 'x@b.c', user_metadata: { full_name: 'Beto Lima' } }), 'Beto');
  assert.strictEqual(primeiroNome(null, { email: '123@b.c' }), 'Atleta');
  for (const f of ['pages/home/page.tsx', 'components/feature/CoachContext.tsx', 'components/feature/CoachPanel.tsx']) {
    assert.doesNotMatch(ler(f), /email\?\.split\('@'\)\[0\]/, f);
  }
});

test('Hoje: sem questionário não mostra meta inventada e o botão leva ao questionário', () => {
  const h = ler('pages/home/page.tsx');
  assert.match(h, /const semPlano = !loading && !profile\?\.onboarding/);
  assert.match(h, /semPlano \? 'sem meta ainda'/);
  const t = ler('pages/home/components/TodayCard.tsx');
  assert.match(t, /navigate\(semTreino \? '\/onboarding' : '\/workout'\)/);
  assert.match(t, /'Montar meu treino \(1 min\)'/);
});

test('IA não se apresenta como o coach; tour não abre por cima do treino', () => {
  const c = ler('components/feature/CoachContext.tsx');
  assert.doesNotMatch(c, /Sou seu coach/);
  assert.match(ler('components/feature/AppShell.tsx'), /Coach IA/);
  assert.match(ler('components/feature/TourGuiado.tsx'), /papel !== 'coach' && pathname !== '\/'/);
});

test('coach: "tudo em dia" só sem aluno sem ficha; água e Ferramentas', () => {
  const h = ler('pages/coach/components/HojeCoach.tsx');
  assert.match(h, /!alertasCheckin\.length && !semFicha\.length/);
  assert.match(ler('pages/coach/MeusAlunos.tsx'), /semFicha=\{alunos\.filter\(\(a\) => !a\.temFicha\)\}/);
  assert.doesNotMatch(ler('pages/nutrition/components/WaterTracker.tsx'), /toFixed/);
  const f = ler('pages/ferramentas/page.tsx');
  const nomes = [...f.matchAll(/nome: '([^']+)'/g)].map((x) => x[1]);
  assert.ok(!nomes.includes('Hyrox'), 'a ferramenta Hyrox não repete o nome da categoria de treinos');
  assert.match(ler('lib/ferramentas/topicos.ts'), /nome: 'Alimentação'[\s\S]*nome: 'Saúde'/);
  assert.doesNotMatch(f, /label: 'Academia'/);
});

test('aluno com personal: aba "Personal" no rodapé e IA no topo', () => {
  const a = ler('components/feature/AppShell.tsx');
  assert.match(a, /useTemPersonal\(user\?\.id, papel !== 'coach'\)/);
  assert.match(a, /data-testid="aba-personal"/);
  assert.match(a, /papelShell !== 'coach' && <BotaoIA \/>/);
  assert.match(ler('lib/temPersonal.ts'), /sessionStorage/, 'uma chamada por sessão');
});
