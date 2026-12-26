'use strict';
// Dono 25/12/2026: "não tô conseguindo trocar de treino". Treino começado não tinha saída e sempre voltava.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ler = (p) => fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/pages/workout', p), 'utf8');

test('treino em andamento tem "Trocar treino", que limpa tudo e só pergunta se há algo anotado', () => {
  const p = ler('page.tsx');
  assert.match(p, /data-testid="trocar-treino"/);
  assert.match(p, /onTrocar=\{trocarTreino\}/);
  const f = p.slice(p.indexOf('const trocarTreino'), p.indexOf('const trocarTreino') + 260);
  for (const x of ['limparAndamento(user.id)', 'setRetomado(null)', 'setAndamento(null)', 'setTreino(null)', "setOrigem({ tipo: 'livre' })"]) assert.ok(f.includes(x), x);
  assert.match(p, /\(n \|\| cardioFeito\.length\) && !\(await confirmar\(/);
});

test('antes do treino: os treinos da ficha aparecem no topo e "Mudar treino" leva até as opções', () => {
  const p = ler('components/PreTreino.tsx');
  assert.ok(p.indexOf('data-testid="escolher-treino"') < p.indexOf('<form'));
  assert.match(p, /if \(mudando\) opcoes\.current\?\.scrollIntoView/);
});

test('Hoje: "Mudar treino" aparece mesmo com treino começado', () => {
  const h = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/pages/home/components/TodayCard.tsx'), 'utf8');
  assert.doesNotMatch(h, /opcoes\.length > 1 && !andamento/);
  assert.match(h, /limparAndamento\(user\.id\)/);
});

test('convite do coach: entra já na escolha do perfil e não se perde se a internet cair', () => {
  const src = (p) => fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src', p), 'utf8');
  assert.match(src('pages/onboarding/EscolherPapel.tsx'), /acao: 'vincular', codigo: c/);
  assert.match(src('pages/chat/page.tsx'), /if \(falhaPassageira\(erroConvite\)\) sessionStorage\.setItem\('bc_convite_depois'/);
  assert.match(src('components/feature/AppShell.tsx'), /!sessionStorage\.getItem\('bc_convite_depois'\)/);
  const re = new RegExp(/falhaPassageira = \(m: string\) => \/(.+?)\/i/.exec(src('lib/chat.ts'))[1], 'i');
  for (const m of ['Failed to fetch', 'Load failed', 'Demorou demais. Tente de novo.', 'Conversa indisponível agora. Tente de novo.']) assert.ok(re.test(m), m);
  assert.ok(!re.test('Não achei esse código. Confira com o seu coach.'));
});

test('limite de aparelhos não derruba o dono do app', () => {
  const a = fs.readFileSync(path.join(__dirname, '../../netlify/functions/body-coach/acesso.js'), 'utf8');
  assert.match(a, /ehDonoDoApp\(ctx\) \? \{ sair: false \} : await registrarAparelho/);
});
