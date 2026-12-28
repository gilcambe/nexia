const test = require('node:test');
const assert = require('node:assert/strict');
const { processarProventos } = require('../../prumo-lib/cotacoes.js');

test('deve gerar lançamento de provento com id único e idempotência', () => {
  const carteira = [{ ativo: 'XPML11', qtd: 100 }];
  const proventosYahoo = [{ ativo: 'XPML11', dataPagamento: '2026-12-30', valor: 0.80 }];
  
  // Execução 1
  const resultado1 = processarProventos(carteira, proventosYahoo);
  assert.equal(resultado1.length, 1);
  assert.equal(resultado1[0].valor, 80.00);
  assert.equal(resultado1[0].id, 'XPML11-2026-12-30');

  // Execução 2 (Idempotência)
  const resultado2 = processarProventos(carteira, proventosYahoo);
  assert.deepEqual(resultado1, resultado2);
});

test('deve ignorar ativos sem dado de provento', () => {
  const carteira = [{ ativo: 'VALE3', qtd: 10 }];
  const resultado = processarProventos(carteira, []);
  assert.equal(resultado.length, 0);
});

test('deve lançar erro se os dados de entrada forem inválidos', () => {
  assert.throws(() => processarProventos(null, []), /Inválido/);
});