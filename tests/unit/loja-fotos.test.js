'use strict';
// Fotos e link Shopee da Loja do Body Coach: robô (afiliados/fotos-loja.js) e Worker (loja_fotos).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { termosDoCatalogo, escolherTermos, rodar } = require('../../afiliados/fotos-loja');
const { limparFotos } = require('../../netlify/functions/body-coach/ofertas');

test('fotos: tira os termos de busca do catálogo', () => {
  const t = termosDoCatalogo([`{ busca: 'whey protein 900g', x }`, `['Vitamina C', 'vitamina c 1g', 'Imunidade']`, `['Garrafa', 'garrafa termica 1l']`]);
  assert.deepEqual(t.sort(), ['garrafa termica 1l', 'vitamina c 1g', 'whey protein 900g']);
});

test('fotos: primeiro os sem foto, depois os vencidos; recentes ficam', () => {
  const agora = Date.parse('2026-12-13T00:00:00Z');
  const itens = { velho: { em: '2026-12-01T00:00:00Z' }, novo: { em: '2026-12-12T00:00:00Z' } };
  assert.deepEqual(escolherTermos(['novo', 'velho', 'sem'], itens, agora), ['sem', 'velho']);
});

test('fotos: rodada grava foto e link de afiliado, sem segredo', async () => {
  const dados = fs.mkdtempSync(path.join(os.tmpdir(), 'fotos-'));
  const shopee = { buscar: async ({ palavra }) => [{ imagem: 'https://cf.shopee.com.br/file/x', link: 'https://s.shopee.com.br/abc', preco: 10, titulo: palavra }] };
  const r = await rodar({ dados, shopee, pausa: 0, log: () => {} });
  const j = JSON.parse(fs.readFileSync(path.join(dados, 'fotos-loja.json'), 'utf8'));
  assert.ok(r.termos > 250, 'catálogo inteiro');
  assert.ok(r.ok > 0 && r.ok <= 150, 'no máximo 150 por rodada');
  assert.equal(j.itens['whey protein concentrado 900g'].link, 'https://s.shopee.com.br/abc');
});

test('worker: loja_fotos só aceita foto e link da Shopee', () => {
  const { fotos } = limparFotos({ itens: {
    bom: { imagem: 'https://cf.shopee.com.br/file/a', link: 'https://s.shopee.com.br/x', preco: 5 },
    link_ruim: { imagem: 'https://cf.shopee.com.br/file/a', link: 'https://golpe.com/x' },
    foto_ruim: { imagem: 'http://x.com/a.jpg', link: 'https://s.shopee.com.br/x' },
  } });
  assert.deepEqual(Object.keys(fotos), ['bom']);
});

test('app: cartão mostra foto e botão Shopee quando o robô achou', () => {
  const loja = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/pages/ferramentas/Loja.tsx'), 'utf8');
  const chat = fs.readFileSync(path.join(__dirname, '../../netlify/functions/body-coach-chat.js'), 'utf8');
  assert.match(loja, /data-testid="loja-foto"/);
  assert.match(loja, /function BotaoShopee/);
  assert.match(chat, /acao === 'loja_fotos'/);
});

test('fotos: erro 10000 da Shopee (pedido rápido demais) tenta de novo', async () => {
  const dados = fs.mkdtempSync(path.join(os.tmpdir(), 'fotos-'));
  let n = 0;
  const shopee = { buscar: async () => { n++; if (n % 2) { const e = new Error('x'); e.codigo = 10000; throw e; } return [{ imagem: 'https://cf.shopee.com.br/file/x', link: 'https://s.shopee.com.br/a', preco: 1, titulo: 't' }]; } };
  const r = await rodar({ dados, shopee, pausa: 0, log: () => {} });
  assert.equal(r.falhas, 0);
  assert.equal(r.ok, 150);
});

test('fotos: para no prazo e guarda o que já achou', async () => {
  const dados = fs.mkdtempSync(path.join(os.tmpdir(), 'fotos-'));
  let t = 0;
  const shopee = { buscar: async () => [{ imagem: 'https://cf.shopee.com.br/file/x', link: 'https://s.shopee.com.br/a', preco: 1, titulo: 't' }] };
  const r = await rodar({ dados, shopee, pausa: 0, log: () => {}, prazo: 5, relogio: () => t++ });
  const j = JSON.parse(fs.readFileSync(path.join(dados, 'fotos-loja.json'), 'utf8'));
  assert.ok(r.ok >= 3 && r.ok <= 6, String(r.ok));
  assert.equal(Object.keys(j.itens).length, r.ok);
});
