'use strict';
// 22/12/2026: coach com um aluno só ficava em "Abrindo a conversa…"; avisos secondary-900 ficavam ilegíveis no modo escuro.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ler = (p) => fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src', p), 'utf8');

test('com um contato só, a conversa abre sozinha também para o coach', () => {
  assert.match(ler('pages/chat/page.tsx'), /r\.papel === 'aluno' \|\| r\.contatos\.length === 1\)\) setAberto/);
});
test('texto secondary-900 clareia no modo escuro', () => {
  assert.match(ler('index.css'), /\.dark \.text-secondary-900[^{]*\{ color: oklch\(var\(--secondary-300\)\)/);
});
test('treino: dá para registrar sem carga e a barra encosta na borda sem o menu', () => {
  const s = ler('pages/workout/components/SetEntry.tsx');
  assert.match(s, /const canSubmit = repsUsadas !== ''/);
  assert.match(s, /Sem peso ×/);
  assert.match(ler('index.css'), /body\[data-treinando\] \[data-testid="barra-serie"\] \{ bottom: 0/);
});
test('fundos claros com transparência escurecem no modo escuro', () => {
  assert.match(ler('index.css'), /\.dark \[class\*=" bg-primary-100\/"\]/);
});
test('Hoje: com o treino do dia feito, o cartão mostra o próximo em vez de mandar treinar', () => {
  assert.match(ler('pages/home/components/TodayCard.tsx'), /Treino de hoje feito ✓ · Próximo treino/);
  assert.match(ler('pages/home/page.tsx'), /<ProximoPasso treinouHoje=/);
  assert.match(ler('pages/home/components/ProximoPasso.tsx'), /<TodayCard treinouHoje=/, 'o treino nunca some da tela');
});
