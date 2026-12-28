const test = require("node:test");
const assert = require("node:assert/strict");

let conferir;
try {
  ({ conferir } = require("../../apps/contabilidade/src/lib/fiscal.js"));
} catch (e) {
  throw new Error("O módulo fiscal.js não existe ou não exporta 'conferir'. " + e.message);
}

test("caso comum: diferença no fiscal é encontrada", (t) => {
  const cont = { lancamentos: [{ conta: 'c1', valor: 100, data: 'x', descricao: 'y' }] };
  const fis = { notas: [{ numero: 1, cfop: '5101', total: 100, icms: 10, data: 'x' }, { numero: 2, cfop: '5102', total: 50, icms: 5, data: 'x' }] };
  const res = conferir(cont, fis);
  assert.ok(Array.isArray(res), "Devolve um array");
  const dif = res.find(r => r.ondeEsta === 'fiscal');
  assert.ok(dif, "Existe a diferença no fiscal");
  assert.equal(dif.valor, 50);
  assert.match(dif.causaProvavel, /2/);
  assert.match(dif.causaProvavel, /5102/);
});

test("caso de borda: sem diferenças", (t) => {
  const cont = { lancamentos: [] };
  const fis = { notas: [] };
  const res = conferir(cont, fis);
  assert.equal(res.length, 0);
});

test("entrada inválida: contábil sem lancamentos", (t) => {
  const res = conferir({}, { notas: [{ numero: 1, cfop: '5101', total: 10, icms: 1, data: 'x' }] });
  assert.equal(res.length, 1);
  assert.equal(res[0].ondeEsta, 'fiscal');
  assert.equal(res[0].valor, 10);
});
