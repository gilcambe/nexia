import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const base = 'apps/body-coach/';

test('abertura esculpindo: quadros e logos existem', () => {
  for (const s of ['m', 'f']) {
    for (let i = 1; i <= 5; i++) assert.ok(existsSync(`${base}public/abertura/${s}${i}.webp`), `${s}${i}`);
    assert.ok(existsSync(`${base}public/logo-${s}.webp`), `logo-${s}`);
  }
});

test('abertura esculpindo: main chama e respeita reduzir movimento', () => {
  const main = readFileSync(`${base}src/main.tsx`, 'utf8');
  assert.match(main, /mostrarEsculpir\(/);
  const esc = readFileSync(`${base}src/esculpir.ts`, 'utf8');
  assert.match(esc, /prefers-reduced-motion/);
  assert.match(esc, /data-logo-alvo/);
});

test('cadastro pergunta Homem/Mulher e guarda para a abertura', () => {
  const auth = readFileSync(`${base}src/pages/auth/page.tsx`, 'utf8');
  assert.match(auth, /data-testid="sexo-cadastro"/);
  assert.match(auth, /Escolha Homem ou Mulher/);
  const lib = readFileSync(`${base}src/lib/sexoCadastro.ts`, 'utf8');
  assert.match(lib, /bc_sexo'/);
  assert.match(readFileSync(`${base}src/pages/onboarding/page.tsx`, 'utf8'), /sexoDoCadastro\(\)/);
});
