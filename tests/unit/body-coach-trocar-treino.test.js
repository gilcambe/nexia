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
