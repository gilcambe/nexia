'use strict';
// Vitrine do Finance e LGPD: planos iguais aos do servidor, páginas legais ligadas e "apagar" cobrindo toda coleção da pessoa.
const test = require('node:test'); const assert = require('node:assert/strict'); const fs = require('node:fs'); const path = require('node:path');
const raiz = path.join(__dirname, '..', '..'); const ler = (f) => fs.readFileSync(path.join(raiz, f), 'utf8'); const ajuda = ler('netlify/functions/prumo-lib/ajuda.js');
test('FV1. a página de planos diz os mesmos limites do servidor', () => { const { PLANOS } = require('../../netlify/functions/prumo-lib/ajuda'); const l = ler('prumo/landing.html'); assert.match(l, new RegExp(PLANOS.gratis + ' leituras')); assert.match(l, new RegExp(PLANOS.pro + ' leituras')); });
test('FV2. termos e privacidade existem e estão na entrada e na vitrine', () => { for (const f of ['prumo/termos.html', 'prumo/politica.html']) { assert.ok(ler(f).includes('contato@kernex.com.br')); assert.doesNotMatch(ler(f), /nexia|prumo_/i); for (const p of ['prumo/index.html', 'prumo/landing.html']) assert.ok(ler(p).includes('/' + f), p + ' liga ' + f); } });
test('FV3. apagar meus dados cobre toda coleção gravada na conta da pessoa', () => {
  const lista = new Set([.../const COLECOES = \[([\s\S]*?)\];/.exec(ajuda)[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1])); const usadas = new Set(); const pasta = 'netlify/functions/prumo-lib';
  for (const f of ['netlify/functions/prumo.js', ...fs.readdirSync(path.join(raiz, pasta)).filter((x) => x.endsWith('.js')).map((x) => pasta + '/' + x)]) for (const m of ler(f).matchAll(/\bbase\.collection\('([a-z_]+)'\)/g)) usadas.add(m[1]);
  assert.ok(usadas.size > 10); assert.deepEqual([...usadas].filter((x) => !lista.has(x)), []);
});
test('FV4. o preço do Pro é o mesmo na vitrine e nos termos', () => { for (const f of ['prumo/landing.html', 'prumo/termos.html']) { assert.match(ler(f), /R\$ 14,90/); assert.match(ler(f), /R\$ 149 por ano/); } });
