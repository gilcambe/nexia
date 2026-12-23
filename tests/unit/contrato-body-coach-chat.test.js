const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

// Importar o handler da função Netlify (arquivo a ser modificado)
const handler = require('../../netlify/functions/body-coach-chat');

// Mock simples de dependência de banco
function criarDbMock() {
  const usuarios = new Map(); // email -> { uid }
  const isencoes = [];
  const pendingGifts = [];
  return {
    buscarUsuarioPorEmail(email) {
      return usuarios.get(email) || null;
    },
    criarUsuario(email) {
      const uid = `uid-${email}`;
      const user = { uid, email };
      usuarios.set(email, user);
      return user;
    },
    inserirIsencao(uid, data) {
      isencoes.push({ uid, ...data });
      return true;
    },
    inserirPendingGift(email, gift) {
      pendingGifts.push({ email, gift });
      return true;
    },
    // exposicao para verificação nos testes
    _state: { usuarios, isencoes, pendingGifts }
  };
}

describe('dono_isentar_email action', async () => {
  test('caso comum: usuário existente recebe isenção imediata', async () => {
    const db = criarDbMock();
    const user = db.criarUsuario('exemplo@dominio.com');
    const req = {
      method: 'POST',
      body: JSON.stringify({ action: 'dono_isentar_email', email: user.email, motivo: 'promo' }),
      headers: { 'content-type': 'application/json' }
    };
    const res = {
      statusCode: 200,
      headers: {},
      body: ''
    };
    // injetar dependência fake no handler
    const p = { deps: { db } };
    await handler(p, req, res);
    assert.equal(res.statusCode, 200);
    const payload = JSON.parse(res.body);
    assert.equal(payload.ok, true);
    // isenção gravada
    assert.equal(db._state.isencoes.length, 1);
    assert.equal(db._state.isencoes[0].uid, user.uid);
  });

  test('bordo: usuário não existe cria pending gift', async () => {
    const db = criarDbMock();
    const req = {
      method: 'POST',
      body: JSON.stringify({ action: 'dono_isentar_email', email: 'naoexiste@dominio.com', motivo: 'promo' }),
      headers: { 'content-type': 'application/json' }
    };
    const res = { statusCode: 200, headers: {}, body: '' };
    const p = { deps: { db } };
    await handler(p, req, res);
    assert.equal(res.statusCode, 200);
    const payload = JSON.parse(res.body);
    assert.equal(payload.ok, true);
    // nenhum usuário, mas pending gift registrado
    assert.equal(db._state.isencoes.length, 0);
    assert.equal(db._state.pendingGifts.length, 1);
    assert.equal(db._state.pendingGifts[0].email, 'naoexiste@dominio.com');
  });

  test('entrada inválida: email ausente deve falhar', async () => {
    const db = criarDbMock();
    const req = {
      method: 'POST',
      body: JSON.stringify({ action: 'dono_isentar_email', motivo: 'promo' }), // sem email
      headers: { 'content-type': 'application/json' }
    };
    const res = { statusCode: 200, headers: {}, body: '' };
    const p = { deps: { db } };
    await handler(p, req, res);
    assert.equal(res.statusCode, 400);
    const payload = JSON.parse(res.body);
    assert.equal(payload.ok, false);
    assert.match(payload.error, /email/i);
  });
});
