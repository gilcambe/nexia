'use strict';
// Regras da KERNEX Contabilidade (contabilidade_users/{uid}) no Emulator. Rodar: npm run test:rules
const test = require('node:test');
const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');

let env;
const PROJECT = process.env.GCLOUD_PROJECT || 'demo-nexia';

test.before(async () => {
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
  env = await initializeTestEnvironment({
    projectId: PROJECT,
    firestore: { rules: fs.readFileSync(path.join(__dirname, '..', '..', 'firestore.rules'), 'utf8'), host, port: Number(port) },
  });
});
test.after(async () => { if (env) await env.cleanup(); });
test.beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().doc('contabilidade_users/bob/estado/atual').set({ perfil: { nome: 'Bob', papel: 'contador' }, dados: { empresas: [] } });
  });
});

const as = (uid) => env.authenticatedContext(uid).firestore();
const estado = { perfil: { nome: 'Alice', papel: 'contador' }, dados: { empresas: [{ id: 'e1', nome: 'Padaria' }], lancamentos: [] }, em: '2027-01-02T00:00:00.000Z' };

test('CT1. a conta grava e lê o próprio escritório', async () => {
  const db = as('alice');
  await assertSucceeds(db.doc('contabilidade_users/alice/estado/atual').set(estado));
  await assertSucceeds(db.doc('contabilidade_users/alice/estado/atual').get());
  await assertSucceeds(db.doc('contabilidade_users/alice/estado/atual').set({ ...estado, em: '2027-01-03' }, { merge: true }));
});

test('CT2. ninguém lê nem grava os dados de outra conta', async () => {
  await assertFails(as('alice').doc('contabilidade_users/bob/estado/atual').get());
  await assertFails(as('alice').doc('contabilidade_users/bob/estado/atual').set(estado));
  await assertFails(env.unauthenticatedContext().firestore().doc('contabilidade_users/bob/estado/atual').get());
});

test('CT3. deslogado não grava nada', async () => {
  await assertFails(env.unauthenticatedContext().firestore().doc('contabilidade_users/alice/estado/atual').set(estado));
});
