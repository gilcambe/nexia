'use strict';
// Loja e dinheiro (14/12/2026): preço real da Shopee, aviso de preço que caiu (mesmo produto) e Premium no fim do treino.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ler = (p) => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');
const { novoItem } = require('../../afiliados/fotos-loja.js');
const { limparFotos } = require('../../netlify/functions/body-coach/ofertas.js');

const p = (titulo, preco, desconto) => ({ titulo, preco, desconto, imagem: 'https://cf.shopee.com.br/file/x', link: 'https://s.shopee.com.br/a' });

test('preço caiu só conta no mesmo produto', () => {
  const v1 = novoItem(undefined, p('Whey X 900g', 100), 0);
  assert.equal(v1.precoAntes, null);
  const v2 = novoItem(v1, p('Whey X 900g', 80), 0);
  assert.equal(v2.precoAntes, 100);
  const v3 = novoItem(v2, p('Whey X 900g', 80), 0);
  assert.equal(v3.precoAntes, 100, 'mesmo preço guarda a queda anterior');
  const outro = novoItem(v3, p('Whey Y 1kg', 50), 0);
  assert.equal(outro.precoAntes, null, 'produto diferente não vira "caiu"');
  assert.equal(novoItem(undefined, p('A', 10, 25), 0).desconto, 25);
  assert.equal(novoItem(undefined, p('A', 10, 150), 0).desconto, null);
});

test('worker só repassa preço que caiu de verdade e desconto válido', () => {
  const base = { imagem: 'https://cf.shopee.com.br/file/a', link: 'https://s.shopee.com.br/x' };
  const { fotos } = limparFotos({ itens: { a: { ...base, preco: 80, precoAntes: 100, desconto: 10 }, b: { ...base, preco: 120, precoAntes: 100 } } });
  assert.equal(fotos.a.precoAntes, 100);
  assert.equal(fotos.a.desconto, 10);
  assert.equal(fotos.b.precoAntes, undefined, 'subiu: não mostra');
});

test('app: preço no cartão, aviso nos salvos e Premium no fim do treino (só plano grátis, 1x por dia)', () => {
  const loja = ler('apps/body-coach/src/pages/ferramentas/Loja.tsx');
  assert.match(loja, /<PrecoShopee f=\{foto\} \/>/);
  assert.match(loja, /data-testid="loja-aviso-caiu"/);
  const prem = ler('apps/body-coach/src/pages/workout/components/PremiumFimTreino.tsx');
  assert.match(prem, /a\.situacao === 'basico' && a\.papel !== 'aluno'/);
  assert.match(prem, /localStorage\.getItem\(CHAVE\) === hoje/);
  assert.match(ler('apps/body-coach/src/pages/workout/page.tsx'), /<PremiumFimTreino \/>/);
});
