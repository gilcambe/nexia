'use strict';
// Antes e depois: emendas da montagem, corpo dentro do pedaço e recorte na mesma escala (25/12/2026). Dados fictícios.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const esbuild = require('esbuild');

const SRC = path.join(__dirname, '../../apps/body-coach/src');
async function carregar(arquivo) {
  const saida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bc-')), 'm.mjs');
  await esbuild.build({ entryPoints: [path.join(SRC, 'lib', arquivo)], bundle: true, format: 'esm', outfile: saida, logLevel: 'silent', alias: { '@': SRC }, external: ['@mediapipe/tasks-vision'] });
  return import(pathToFileURL(saida).href);
}
const corpo = ({ cx = 0.5, ombro = 0.25, quadril = 0.5, joelho = 0.75, nariz = 0.12 } = {}) => {
  const p = Array.from({ length: 33 }, () => ({ x: cx, y: 0.9, visibility: 1 }));
  const q = (i, x, y) => { p[i] = { x, y, visibility: 1 }; };
  q(0, cx, nariz); q(11, cx + 0.1, ombro); q(12, cx - 0.1, ombro); q(23, cx + 0.06, quadril); q(24, cx - 0.06, quadril); q(25, cx + 0.06, joelho); q(26, cx - 0.06, joelho);
  return p;
};

test('acha a emenda em pé e a deitada de uma montagem colada 2x2', async () => {
  const { melhorEmenda } = await carregar('separarFotos.ts');
  const width = 100; const height = 200; const data = new Uint8ClampedArray(width * height * 4).fill(255);
  const cor = (x, y) => (y < 90 ? (x < 48 ? 40 : 110) : (x < 48 ? 180 : 250));
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) { const c = cor(x, y); data.set([c, c, c, 255], (y * width + x) * 4); }
  const tudo = { x: 0, y: 0, w: width, h: height }; const px = { data, width, height };
  const emPe = melhorEmenda(px, tudo, 'x'); const deitada = melhorEmenda(px, tudo, 'y');
  assert.ok(Math.abs(emPe.em - 48) <= 1); assert.equal(emPe.forca, 1);
  assert.ok(Math.abs(deitada.em - 90) <= 1); assert.equal(deitada.forca, 1);
  const lisa = { data: new Uint8ClampedArray(width * height * 4).fill(120), width, height };
  assert.equal(melhorEmenda(lisa, tudo, 'x').forca, 0);
});

test('só vale como foto o pedaço em que o corpo cabe', async () => {
  const { corpoInteiro, meioCorpo } = await carregar('avaliacao/separarMontagem.ts');
  assert.equal(corpoInteiro(corpo()), true);
  assert.equal(corpoInteiro(corpo({ cx: 1.0 })), false); // metade do corpo do outro lado do corte
  assert.equal(corpoInteiro(corpo({ ombro: 0.6, quadril: 1.1, joelho: 1.5 })), false);
  assert.equal(meioCorpo(corpo({ ombro: 0.6, quadril: 1.1, joelho: 1.5 })), true);
});

test('antes e depois: mesmo pedaço do corpo, na mesma escala, sem sair da foto', async () => {
  const { janelas } = await carregar('avaliacao/alinharFotos.ts');
  const perto = { largura: 600, altura: 1000, pontos: corpo({ ombro: 0.25, quadril: 0.55 }) };
  const longe = { largura: 900, altura: 1200, pontos: corpo({ cx: 0.4, ombro: 0.35, quadril: 0.5 }) };
  const [a, b] = janelas(perto, longe);
  const ta = 300; const tb = 180; // tronco de cada foto, em pixels
  assert.ok(Math.abs(a.w / ta - b.w / tb) < 1e-9); assert.ok(Math.abs(a.h / ta - b.h / tb) < 1e-9);
  assert.ok(Math.abs((250 - a.y) / ta - (420 - b.y) / tb) < 1e-9); // os ombros ficam na mesma altura
  for (const [j, m] of [[a, perto], [b, longe]]) { assert.ok(j.x >= -1e-6 && j.y >= -1e-6 && j.x + j.w <= m.largura + 1e-6 && j.y + j.h <= m.altura + 1e-6); }
  assert.equal(janelas(perto, { ...longe, pontos: null }), null);
});
