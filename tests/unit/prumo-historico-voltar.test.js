const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

test('PRUMO-VOLTAR: toda tela que não é Início tem botão voltar visível e usa histórico', () => {
  const appJs = fs.readFileSync(path.join(__dirname, '../../prumo/app.js'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(__dirname, '../../prumo/index.html'), 'utf8');

  // Verifica se o botão #voltar está definido no HTML com a seta
  assert.match(indexHtml, /id="voltar"[^>]*aria-label="Voltar"/, 'Botão #voltar deve existir com aria-label');

  // O botão voltar não é escondido nas principais exceto no início
  assert.match(appJs, /bv\.hidden\s*=\s*\(nome\s*===\s*'inicio'\)/, 'Botão voltar só deve ficar hidden quando tela for início');

  // Ao voltar, chama history.back()
  assert.match(appJs, /window\.history\.back\(\)/, 'Ao clicar no botão voltar deve chamar history.back');

  // Marca histórico com hash
  assert.match(appJs, /history\.pushState\(\{ aba: nome \},\s*'',\s*destinoHash\)/, 'Deve gravar estado com hash no histórico');

  // Fecha modais no popstate antes de fechar o app
  assert.match(appJs, /fecharModaisAbertos\(\)/, 'Deve fechar modais no popstate');

  // Lê hash inicial ao carregar
  assert.match(appJs, /const hashInicial\s*=\s*\(location\.hash \|\| ''\)\.replace\(\/\^#\/,\s*''\)/, 'Deve restaurar tela pelo hash ao recarregar');
});
