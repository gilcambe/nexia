const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

// Import the modified push module
const push = require('../../netlify/functions/body-coach/push.js');

// Helper to create a temporary fake VAPID subscription object
function fakeSubscription(id) {
  return {
    endpoint: `https://example.com/${id}`,
    keys: { p256dh: 'fakep256dh', auth: 'fakeauth' },
    userId: `user-${id}`,
    sentToday: 0,
    lastSent: null
  };
}

describe('push module contract tests', async () => {
  test('inscrição válida deve ser armazenada e retornada', async () => {
    const sub = fakeSubscription('1');
    const stored = await push.subscribe(sub);
    assert.deepEqual(stored, sub, 'A subscrição deve ser retornada exatamente como foi salva');
  });

  test('envio de notificação respeita limite de 5 por dia por usuário', async () => {
    const sub = fakeSubscription('limit-test');
    await push.subscribe(sub);
    // Envia 5 vezes – todas devem ser bem‑sucedidas
    for (let i = 0; i < 5; i++) {
      const result = await push.sendPush(sub.userId, { title: 'Teste', body: `msg ${i}` });
      assert.ok(result.success, `Envio ${i + 1} deve ser bem‑sucedido`);
    }
    // Sexta tentativa deve ser bloqueada pelo limite
    const blocked = await push.sendPush(sub.userId, { title: 'Bloqueado', body: 'excedeu' });
    assert.ok(!blocked.success && blocked.error === 'LIMIT_EXCEEDED', 'Deve bloquear após 5 envios no mesmo dia');
  });

  test('desinscrição remove a subscrição armazenada', async () => {
    const sub = fakeSubscription('remove-me');
    await push.subscribe(sub);
    const before = await push.getSubscription(sub.userId);
    assert.ok(before, 'A subscrição deve existir antes da remoção');
    await push.unsubscribe(sub.userId);
    const after = await push.getSubscription(sub.userId);
    assert.strictEqual(after, undefined, 'A subscrição deve ser removida após desinscrição');
  });
});