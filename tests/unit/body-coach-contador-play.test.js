import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const ler = (p) => readFileSync(`apps/body-coach/src/${p}`, 'utf8');

test('contador da Play: guarda o sinal ao abrir e conta em qualquer tela', () => {
  const main = ler('main.tsx');
  assert.ok(main.indexOf('\nabertoPelaPlay()') > 0 && main.indexOf('\nabertoPelaPlay()') < main.indexOf('createRoot(document'));
  const shell = ler('components/feature/AppShell.tsx');
  assert.match(shell, /registrarDiaPlay\(\)/);
  assert.match(shell, /visibilitychange', contar/);
});

test('contador da Play: só marca o dia no celular depois que o servidor confirmou', () => {
  const t = ler('lib/testador.ts');
  assert.ok(t.indexOf("acao: 'acesso_testador_dia'") < t.indexOf('gravar(CHAVE_DIAS_PLAY'));
});
