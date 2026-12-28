const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const appPath = path.join(__dirname, '../../src/App.tsx');
const content = fs.readFileSync(appPath, 'utf8');

test('rota /portal/:id está registrada em src/App.tsx', () => {
  // caso comum: deve conter a definição da rota
  assert.ok(/<Route\s+[^>]*path=["']\/portal\/:id["'][^>]*>/i.test(content), 'Rota com path "/portal/:id" não encontrada');

  // caso de borda: o componente renderizado deve ser Portal
  assert.ok(/element=\{\s*<Portal\s*\/\s*>\s*\}/i.test(content) || /<Portal\s*\/\s*>/i.test(content), 'Componente <Portal/> não encontrado na definição da rota');

  // entrada inválida: garantir que não há rota duplicada para "/portal/:id"
  const matches = content.match(/<Route[^>]*path=["']\/portal\/:id["'][^>]*>/gi) || [];
  assert.equal(matches.length, 1, 'A rota "/portal/:id" deve aparecer exatamente uma vez');
});
