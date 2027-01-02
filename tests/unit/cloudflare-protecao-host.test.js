'use strict';
// 27/12/2026: endereços *.kernex.com.br saem com https obrigatório e sem abrir dentro de site de estranhos; os outros endereços não mudam.
const test = require('node:test'); const assert = require('node:assert/strict'); const fs = require('node:fs'); const path = require('node:path');
const s = fs.readFileSync(path.join(__dirname, '../../cloudflare/app.js'), 'utf8').replace(/\r\n/g, '\n');
test('proteção só nos endereços KERNEX', () => {
  const casa = /const HOME_POR_HOST = \{[\s\S]*?\n\};/.exec(s)[0]; const f = /function protegerHost\([\s\S]*?\n\}/.exec(s)[0];
  const proteger = new Function(`const BODY_COACH_PREFIX='/body-coach';const CONTABILIDADE_PREFIX='/contabilidade';${casa}\n${f}\nreturn protegerHost;`)();
  const a = new Headers(); proteger(a, 'finance.kernex.com.br'); assert.match(a.get('strict-transport-security'), /max-age/); assert.match(a.get('content-security-policy'), /frame-ancestors 'self'/);
  const b = new Headers(); proteger(b, 'cliente.exemplo.test'); assert.equal([...b].length, 0);
  assert.match(s, /protegerHost\(headers, url\.hostname\)/);
});
