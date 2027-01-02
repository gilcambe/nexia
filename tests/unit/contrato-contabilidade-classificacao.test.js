const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const arquivoLib = path.join(__dirname, "../../apps/contabilidade/src/lib/classificacao.js");

test("sugerirConta sugere conta de folha para palavra-chave 'salário'", async () => {
  const { sugerirConta } = await import(pathToFileURL(arquivoLib).href);
  const regras = [{ palavra: "salário", conta: "2.1.01", categoria: "Folha de Pagamento" }];
  const res = sugerirConta({ descricao: "Pagamento de salário do mês" }, [], regras);
  assert.equal(res.conta, "2.1.01");
  assert.equal(res.categoria, "Folha de Pagamento");
  assert.ok(res.confianca > 0.5);
});

test("aprender grava correção de contraparte ACME e a próxima de ACME vem sugerida", async () => {
  const { sugerirConta, aprender } = await import(pathToFileURL(arquivoLib).href);
  let historico = [];
  historico = aprender(historico, {
    contraparte: "ACME",
    conta: "3.1.02",
    categoria: "Serviços de Terceiros"
  });
  const res = sugerirConta({ contraparte: "ACME", descricao: "NF 1234" }, historico, []);
  assert.equal(res.conta, "3.1.02");
  assert.equal(res.categoria, "Serviços de Terceiros");
  assert.ok(res.confianca > 0.5);
});

test("confiança é 0 quando não há regra nem histórico correspondente", async () => {
  const { sugerirConta } = await import(pathToFileURL(arquivoLib).href);
  const res = sugerirConta({ descricao: "Tarifa bancária avulsa" }, [], []);
  assert.equal(res.conta, null);
  assert.equal(res.categoria, null);
  assert.equal(res.confianca, 0);
});
