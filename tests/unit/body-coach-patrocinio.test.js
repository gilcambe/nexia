'use strict';
// Patrocínio na Loja (14/12/2026): só o dono liga, só link https, vence sozinho e aparece marcado como "Patrocinado".
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { configAcesso, acoesAcesso } = require('../../netlify/functions/body-coach/acesso.js');

function bancoFalso(inicial = {}) {
  const docs = { 'bc_config/acesso': { ...inicial } };
  return {
    docs,
    collection: (c) => ({ doc: (d) => ({
      get: async () => ({ data: () => docs[`${c}/${d}`] }),
      set: async (v) => { docs[`${c}/${d}`] = { ...(docs[`${c}/${d}`] || {}), ...v }; },
    }) }),
  };
}

test('configAcesso só devolve patrocínio completo e com link https', async () => {
  const ok = await configAcesso(bancoFalso({ patrocinio: { marca: 'X', link: 'https://x.com/a', ate: 9e12, texto: 't' } }));
  assert.equal(ok.patrocinio.marca, 'X');
  const ruim = await configAcesso(bancoFalso({ patrocinio: { marca: 'X', link: 'http://x.com', ate: 9e12 } }));
  assert.equal(ruim.patrocinio, null);
});

test('patrocinio_salvar: só admin; valida; desliga', async () => {
  const db = bancoFalso();
  const [st] = await acoesAcesso({ acao: 'patrocinio_salvar', marca: 'X', link: 'https://x.com', ate: 9e12 }, 'u1', db, { master: false, email: 'a@b.c' });
  assert.equal(st, 403);
  const [st2] = await acoesAcesso({ acao: 'patrocinio_salvar', marca: 'X', link: 'javascript:alert(1)', ate: 9e12 }, 'u1', db, { master: true });
  assert.equal(st2, 400);
  const [st3, r3] = await acoesAcesso({ acao: 'patrocinio_salvar', marca: 'X', link: 'https://x.com/oferta', ate: 9e12 }, 'u1', db, { master: true });
  assert.equal(st3, 200);
  assert.equal(r3.patrocinio.link, 'https://x.com/oferta');
  await acoesAcesso({ acao: 'patrocinio_salvar', desligar: true }, 'u1', db, { master: true });
  assert.equal(db.docs['bc_config/acesso'].patrocinio, null);
});

test('loja mostra "Patrocinado" com rel sponsored; rota do chat leva ao acesso.js', () => {
  const loja = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/pages/ferramentas/Loja.tsx'), 'utf8');
  assert.match(loja, /Patrocinado · \{p\.marca\}/);
  assert.match(loja, /rel="noopener noreferrer sponsored" data-testid="loja-patrocinado"/);
  assert.match(fs.readFileSync(path.join(__dirname, '../../netlify/functions/body-coach-chat.js'), 'utf8'), /acao === 'patrocinio_salvar'\)\) return acoesAcesso/);
});
