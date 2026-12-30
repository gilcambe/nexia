'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..', '..');
const ler = (p) => fs.readFileSync(path.join(raiz, p), 'utf8');

const { limpo } = require('../../netlify/functions/body-coach/parceiros.js');

test('backend: parceiro válido é aceito e os campos são limpos', () => {
  const p = limpo({
    nome: 'PASSU', descricao: 'Fisioterapia da pisada', logo: 'parceiros/passu.jpg',
    instagram: 'https://www.instagram.com/passubr', whatsapp: 'https://wa.me/5511913588241',
    cupom: { desconto: 'R$ 100 de desconto', regra: 'Fale que veio pelo Body Coach' },
  });
  assert.ok(p, 'devia aceitar');
  assert.strictEqual(p.id, 'passu');
  assert.strictEqual(p.instagram, 'https://www.instagram.com/passubr');
  assert.strictEqual(p.cupom.desconto, 'R$ 100 de desconto');
  assert.strictEqual(p.ativo, true);
});

test('backend: parceiro sem logo/descrição é recusado', () => {
  assert.strictEqual(limpo({ nome: 'X' }), null);
  assert.strictEqual(limpo({ nome: 'X', descricao: 'y' }), null);
});

test('backend: só aceita links https (bloqueia http e javascript:)', () => {
  const p = limpo({ nome: 'X', descricao: 'y', logo: 'x.png', instagram: 'http://evil.com', whatsapp: 'javascript:alert(1)' });
  assert.strictEqual(p.instagram, undefined);
  assert.strictEqual(p.whatsapp, undefined);
});

test('seed do app tem a PASSU completa (links https e cupom)', () => {
  const src = ler('apps/body-coach/src/lib/parcerias/parceiros.ts');
  assert.match(src, /id:\s*'passu'/);
  assert.match(src, /instagram:\s*'https:\/\/www\.instagram\.com\/passubr'/);
  assert.match(src, /whatsapp:\s*'https:\/\/wa\.me\/5511913588241'/);
  assert.match(src, /R\$ 100 de desconto/);
  assert.ok(fs.existsSync(path.join(raiz, 'apps/body-coach/public/parceiros/passu.jpg')), 'logo da PASSU precisa existir');
});

test('a ferramenta Parcerias está registrada e a página existe', () => {
  const page = ler('apps/body-coach/src/pages/ferramentas/page.tsx');
  assert.match(page, /id:\s*'parcerias'/);
  assert.match(page, /import\('\.\/Parcerias'\)/);
  assert.ok(fs.existsSync(path.join(raiz, 'apps/body-coach/src/pages/ferramentas/Parcerias.tsx')));
});

test('o pop-up de parceiro está montado no app', () => {
  const shell = ler('apps/body-coach/src/components/feature/AppShell.tsx');
  assert.match(shell, /import PopupParceiro from '\.\/PopupParceiro'/);
  assert.match(shell, /<PopupParceiro \/>/);
});

test('o pop-up aparece para todos (denylist), sem lista restrita de telas', () => {
  const src = ler('apps/body-coach/src/components/feature/PopupParceiro.tsx');
  // Não pode mais existir uma lista que limite a poucas telas; só a denylist das telas atarefadas.
  assert.ok(!/COM_POPUP/.test(src), 'não deve haver allowlist COM_POPUP (parceria é para todos)');
  assert.match(src, /SEM_POPUP/);
});

test('há um acesso em destaque de Parcerias na tela de Ferramentas', () => {
  const page = ler('apps/body-coach/src/pages/ferramentas/page.tsx');
  assert.match(page, /data-testid="destaque-parcerias"/);
  assert.match(page, /to="\/ferramentas\/parcerias"/);
});

test('o servidor encaminha as ações de parcerias', () => {
  const chat = ler('netlify/functions/body-coach-chat.js');
  assert.match(chat, /acao\.startsWith\('parcerias_'\)/);
});

test('backend guarda a mensagem do WhatsApp do parceiro', () => {
  const p = limpo({ nome: 'X', descricao: 'y', logo: 'x.png', whatsapp: 'https://wa.me/55', msgWhatsapp: 'Vim pelo app Body Coach' });
  assert.strictEqual(p.msgWhatsapp, 'Vim pelo app Body Coach');
});

test('o link do WhatsApp já vem com a mensagem "Vim pelo app Body Coach"', () => {
  const src = ler('apps/body-coach/src/lib/parcerias/parceiros.ts');
  assert.match(src, /export function linkWhatsapp/);
  assert.match(src, /Vim pelo app Body Coach/);
  assert.match(src, /encodeURIComponent/);
  // o botão do WhatsApp ocupa a linha toda (centralizado) na tela e no pop-up
  assert.match(ler('apps/body-coach/src/pages/ferramentas/Parcerias.tsx'), /linkWhatsapp\(p\)[^]*?w-full/);
  assert.match(ler('apps/body-coach/src/components/feature/PopupParceiro.tsx'), /linkWhatsapp\(p\)[^]*?w-full/);
});
