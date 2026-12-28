const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("LEIAME.md da contabilidade deve conter a documentacao do modulo de obrigacoes", () => {
  const filePath = path.join(__dirname, "../../apps/contabilidade/LEIAME.md");
  assert.equal(fs.existsSync(filePath), true, "O arquivo LEIAME.md deve existir");

  const conteudo = fs.readFileSync(filePath, "utf8");
  assert.ok(conteudo.length >= 50, "O arquivo LEIAME.md nao deve estar vazio");
  assert.ok(conteudo.includes("KERNEX Contabilidade"), "O LEIAME.md deve conter o titulo do produto");
  assert.ok(conteudo.includes("Obrigações") || conteudo.includes("obrigacoes"), "O LEIAME.md deve mencionar obrigações");
  assert.ok(conteudo.includes("obrigacoes.js"), "O LEIAME.md deve mencionar o arquivo obrigacoes.js");
});
