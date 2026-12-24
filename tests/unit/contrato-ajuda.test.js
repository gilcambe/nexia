const { test } = require("node:test");
const assert = require("node:assert/strict");

const ajuda = require("../../netlify/functions/prumo-lib/ajuda.js");

const PESSOA = "pessoa_123";

function lerColecao(chave) {
  const modulo = ajuda[chave] || ajuda.COLECOES[chave];
  return modulo;
}

test("COLECOES contem a nova colecao de e-mails de fatura do financeiro", () => {
  assert.ok(ajuda, "modulo ajuda deve exportar algo");
  assert.ok(ajuda.COLECOES, "ajuda.COLECOES deve existir");
  assert.strictEqual(typeof ajuda.COLECOES, "object");
  const nomes = Object.values(ajuda.COLECOES).filter((v) => typeof v === "string");
  assert.ok(nomes.some((n) => /fatura|email|receb/.test(n)), "COLECOES deve ter uma colecao para e-mails de fatura, encontrou: " + JSON.stringify(nomes));
});

test("gera codigo, hash e endereco de fatura para uma pessoa", () => {
  assert.strictEqual(typeof ajuda.gerarCodigoEnderecoFatura, "function", "deve exportar gerarCodigoEnderecoFatura");
  assert.strictEqual(typeof ajuda.gerarHashCodigoFatura, "function", "deve exportar gerarHashCodigoFatura");
  assert.strictEqual(typeof ajuda.validarCodigoFatura, "function", "deve exportar validarCodigoFatura");
  assert.strictEqual(typeof ajuda.gerarEnderecoFatura, "function", "deve exportar gerarEnderecoFatura");

  const codigo = ajuda.gerarCodigoEnderecoFatura(PESSOA);
  assert.ok(codigo && typeof codigo === "string", "codigo deve ser string nao vazia");
  assert.strictEqual(codigo.length, 32, "codigo deve ter 32 caracteres");

  const hash = ajuda.gerarHashCodigoFatura(codigo);
  assert.ok(hash && typeof hash === "string", "hash deve ser string nao vazia");
  assert.strictEqual(hash.length, 64, "hash sha256 deve ter 64 caracteres hex");
  assert.notStrictEqual(hash, codigo, "hash deve ser diferente do codigo bruto");

  const endereco = ajuda.gerarEnderecoFatura(codigo);
  assert.strictEqual(endereco, "fatura+" + codigo + "@kernex.com.br", "endereco deve seguir o padro fatura+codigo@kernex.com.br");

  assert.strictEqual(ajuda.validarCodigoFatura(codigo, hash), true, "codigo valido deve bater com o hash");
  assert.strictEqual(ajuda.validarCodigoFatura("codigo_errado_1234567890123", hash), false, "codigo invalido nao deve bater");
});

test("hash invalido e entrada invalida sao rejeitadas", () => {
  const hashValido = ajuda.gerarHashCodigoFatura(ajuda.gerarCodigoEnderecoFatura(PESSOA));

  assert.strictEqual(ajuda.validarCodigoFatura("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "nao-eh-hash-valido"), false, "hash com tamanho invalido deve retornar false");
  assert.strictEqual(ajuda.validarCodigoFatura("aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", ""), false, "hash vazio deve retornar false");

  assert.throws(() => ajuda.gerarHashCodigoFatura(123), TypeError, "gerarHashCodigoFatura deve lancar TypeError para entrada nao-string");
  assert.throws(() => ajuda.gerarCodigoEnderecoFatura(null), TypeError, "gerarCodigoEnderecoFatura deve lancar TypeError para uid nulo");
  assert.throws(() => ajuda.gerarEnderecoFatura("curto"), RangeError, "gerarEnderecoFatura deve lancar RangeError para codigo com tamanho invalido");
});