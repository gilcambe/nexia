'use strict';
// Garante que os vídeos do avatar real (public/avatar-real) realmente vão para o ar:
// a extensão precisa estar na allowlist que o build-worker-assets usa, senão o Worker
// devolve 404 e o personagem fica preto (bug de 29/12/2026: .mp4 não estava na lista).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { DEFAULT_EXTENSIONS } = require('../../lib/safe-path');

const PASTA = path.join(__dirname, '../../apps/body-coach/public/avatar-real');

test('todo vídeo do avatar real tem extensão que vai para o Worker', () => {
  const arqs = fs.readdirSync(PASTA);
  assert.ok(arqs.length > 0, 'pasta avatar-real vazia');
  for (const f of arqs) {
    assert.ok(DEFAULT_EXTENSIONS.has(path.extname(f).toLowerCase()), `${f} não iria para o ar (extensão fora da allowlist)`);
  }
});

test('os clipes parados (idle) dos dois sexos existem', () => {
  for (const f of ['nexia-m.mp4', 'kernex-f.mp4']) {
    assert.ok(fs.existsSync(path.join(PASTA, f)), `falta ${f}`);
  }
});
