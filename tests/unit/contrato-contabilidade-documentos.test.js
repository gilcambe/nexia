const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const appPath = path.join(__dirname, "../../src/App.tsx");
const docPath = path.join(__dirname, "../../apps/contabilidade/src/lib/documentos.js");

test("App.tsx declara rota e menu de Documentos", () => {
  const codigo = fs.readFileSync(appPath, "utf8");
  assert.ok(codigo.includes("/documentos"), "deve conter rota /documentos");
  assert.ok(codigo.includes("Documentos"), "deve conter item Documentos");
  assert.ok(!codigo.includes("ia-fake-placeholder"), "não deve conter marcador inexistente");
});

test("documentos.js exporta interpretarTexto e lerDocumento", async () => {
  const mod = await import(docPath);
  assert.equal(typeof mod.interpretarTexto, "function", "interpretarTexto deve ser função");
  assert.equal(typeof mod.lerDocumento, "function", "lerDocumento deve ser função");
  assert.equal(mod.lerDocumento.name, "lerDocumento", "lerDocumento deve se chamar lerDocumento");
});

test("interpretarTexto extrai maior valor e data de nota de venda (entrada)", async () => {
  const mod = await import(docPath);
  const texto = "NOTA FISCAL DE VENDA\nData: 15/03/2024\nValor total: R$ 1.234,56\nItens: consultoria";
  const sug = await mod.interpretarTexto(texto);
  assert.equal(sug.tipo, "entrada");
  assert.equal(sug.valor, 1234.56);
  assert.equal(sug.data, "2024-03-15");
  assert.ok(sug.descricao && typeof sug.descricao === "string");
  assert.ok(sug.confianca >= 0 && sug.confianca <= 1);
});

test("interpretarTexto classifica recibo de fornecedor como saída e pega maior valor", async () => {
  const mod = await import(docPath);
  const texto = "RECIBO DE PAGAMENTO\nFornecedor: Acme Ltda\nParcelas: R$ 100,00 e R$ 2.500,00\nData 2024-02-10";
  const sug = await mod.interpretarTexto(texto);
  assert.equal(sug.tipo, "saida");
  assert.equal(sug.valor, 2500.00);
  assert.equal(sug.data, "2024-02-10");
});

test("interpretarTexto com texto inválido (vazio) retorna sugestão vazia com confiança zero", async () => {
  const mod = await import(docPath);
  const sug = await mod.interpretarTexto("");
  assert.equal(sug.tipo, "saida");
  assert.equal(sug.valor, null);
  assert.equal(sug.data, null);
  assert.equal(sug.confianca, 0);
});

// lerDocumento delega para interpretarTexto (ponto único para futura IA)
test("lerDocumento recebe texto puro e retorna sugestão", async () => {
  const mod = await import(docPath);
  const sug = await mod.lerDocumento("Venda R$ 42,00 em 01/01/2024");
  assert.equal(sug.valor, 42);
  assert.equal(sug.data, "2024-01-01");
  assert.equal(sug.tipo, "entrada");
});