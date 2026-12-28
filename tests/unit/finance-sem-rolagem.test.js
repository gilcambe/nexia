// Finance: telas principais sem barra de rolagem no celular (dono 13/12/2026).
// Os cartões viram páginas com abas no topo; nenhum cartão some (só muda de página). No PC fica tudo junto.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const app = fs.readFileSync(path.join(__dirname, '../../prumo/app.js'), 'utf8');

test('paginador: só nas telas principais, só no celular, chamado depois de desenhar', () => {
  assert.match(app, /const PAGINADAS = \['inicio', 'mes', 'patrimonio', 'beneficios', 'perfil'\];/);
  assert.match(app, /matchMedia\('\(min-width: 900px\)'\)\.matches\) return;/);
  assert.match(app, /setTimeout\(\(\) => \{ if \(vez === abrindo\) paginar\(alvo, nome\); \}, 900\);/);
});

test('paginador: nada some (esconde só por página, com aba para cada página)', () => {
  assert.match(app, /\[data-pag-atual\] > \[data-pag\]:not\(\.kpag-on\)\{display:none!important\}/);
  assert.match(app, /paginas\.forEach\(\(pg, n\) => \{\s*pg\.forEach\(\(c\) => \{ c\.dataset\.pag = String\(n\); \}\);/);
  assert.match(app, /b\.onclick = \(\) => mostrar\(n\);/);
  assert.match(app, /if \(raiz\.scrollHeight <= .*\) return; \/\/ já cabe/);
});

test('paginador: roda de verdade num DOM simples e cada cartão fica em uma página', () => {
  const corpo = app.slice(app.indexOf('  const PAGINADAS'), app.indexOf('  if (window.MB) window.MB.paginar = paginar;'));
  const mkEl = (tag, cls, h, texto) => {
    const el = { tagName: tag, className: cls, offsetHeight: h, innerText: texto, textContent: texto, dataset: {}, children: [], classList: { set: new Set(), toggle(c, on) { if (on) this.set.add(c); else this.set.delete(c); } },
      matches: (sel) => sel.split(',').some((s) => { s = s.trim(); return s === tag.toLowerCase() || (s.startsWith('.') && cls.split(' ').includes(s.slice(1))); }),
      setAttribute() {}, appendChild(c) { this.children.push(c); }, querySelectorAll() { return this.children; } };
    return el;
  };
  const raiz = mkEl('DIV', 'kh', 2000, '');
  const cards = [mkEl('DIV', 'topo', 40, 'Dezembro'), mkEl('SECTION', 'card', 500, '🧾\nFatura'), mkEl('SECTION', 'card', 300, 'Salário'), mkEl('SECTION', 'card', 300, 'Próximos'), mkEl('P', 'sub', 30, 'nota')];
  raiz.children = cards.slice();
  raiz.scrollHeight = 2000;
  raiz.getBoundingClientRect = () => ({ top: 60 });
  raiz.insertBefore = (nav, antes) => { raiz.children.splice(raiz.children.indexOf(antes), 0, nav); };
  const alvo = { querySelector: () => raiz };
  const doc = { getElementById: () => ({ offsetHeight: 70 }), createElement: (t) => mkEl(t.toUpperCase(), '', 0, ''), head: { appendChild() {} } };
  const fn = new Function('window', 'document', 'sessionStorage', '$', `${corpo}; return paginar;`);
  const paginar = fn({ innerHeight: 812, matchMedia: () => ({ matches: false }), scrollTo() {} }, doc, { getItem: () => null, setItem() {} }, () => ({ offsetHeight: 70 }));
  paginar(alvo, 'mes');
  assert.equal(raiz.dataset.paginas, '3');
  for (const c of cards.slice(1)) assert.ok(c.dataset.pag !== undefined, 'todo cartão tem página');
  assert.equal(cards[0].dataset.pag, undefined, 'cabeçalho fica fixo');
  assert.equal(cards[4].dataset.pag, cards[3].dataset.pag, 'nota de rodapé fica com o cartão anterior');
  const nav = raiz.children.find((c) => c.className.includes('kpag'));
  assert.deepEqual(nav.children.map((b) => b.textContent), ['Fatura', 'Salário', 'Próximos']);
});

test('cartão maior que a tela mostra o começo e um botão "Ver tudo" que abre e fecha', () => {
  const corpo = app.slice(app.indexOf('  const PAGINADAS'), app.indexOf('  if (window.MB) window.MB.paginar = paginar;'));
  const mkEl = (tag, cls, h, texto) => ({ tagName: tag, className: cls, offsetHeight: h, innerText: texto, textContent: texto, dataset: {}, children: [], style: {},
    classList: { set: new Set(), add(c) { this.set.add(c); }, toggle(c, on) { const v = on === undefined ? !this.set.has(c) : on; if (v) this.set.add(c); else this.set.delete(c); return v; } },
    matches: (sel) => sel.split(',').some((s) => { s = s.trim(); return s === tag.toLowerCase() || (s.startsWith('.') && cls.split(' ').includes(s.slice(1))); }),
    setAttribute() {}, appendChild(c) { this.children.push(c); }, querySelectorAll() { return this.children; } });
  const raiz = mkEl('DIV', 'kh', 3000, '');
  const grande = mkEl('SECTION', 'card', 1500, 'Fatura');
  const cards = [mkEl('DIV', 'topo', 40, 'Mês'), grande, mkEl('SECTION', 'card', 300, 'Salário')];
  raiz.children = cards.slice();
  for (const c of cards) c.after = (n) => { raiz.children.splice(raiz.children.indexOf(c) + 1, 0, n); };
  raiz.scrollHeight = 3000;
  raiz.getBoundingClientRect = () => ({ top: 60 });
  raiz.insertBefore = (nav, antes) => { raiz.children.splice(raiz.children.indexOf(antes), 0, nav); };
  const doc = { getElementById: () => ({ offsetHeight: 70 }), createElement: (t) => mkEl(t.toUpperCase(), '', 0, ''), head: { appendChild() {} } };
  const paginar = new Function('window', 'document', 'sessionStorage', '$', `${corpo}; return paginar;`)(
    { innerHeight: 812, matchMedia: () => ({ matches: false }), scrollTo() {} }, doc, { getItem: () => null, setItem() {} }, () => ({ offsetHeight: 70 }));
  paginar({ querySelector: () => raiz }, 'mes');
  assert.ok(grande.classList.set.has('kpag-alto'), 'cartão grande fica curto');
  assert.ok(parseInt(grande.style.maxHeight, 10) < 812, 'cabe na tela');
  const botao = raiz.children[raiz.children.indexOf(grande) + 1];
  assert.equal(botao.textContent, 'Ver tudo ▾');
  assert.equal(botao.dataset.pag, grande.dataset.pag, 'botão fica na mesma página do cartão');
  botao.onclick();
  assert.ok(!grande.classList.set.has('kpag-alto')); assert.equal(grande.style.maxHeight, ''); assert.equal(botao.textContent, 'Ver menos ▴');
  botao.onclick();
  assert.ok(grande.classList.set.has('kpag-alto'));
});

test('celular: listas de atalhos em 2 colunas (ícone e nome), descrição só no PC', () => {
  const hubs = fs.readFileSync(path.join(__dirname, '../../prumo/hubs.js'), 'utf8');
  assert.match(hubs, /@media\(max-width:899px\)\{\.kh-lista\{grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/);
  assert.match(hubs, /\.kh-it span,\.kh-it::after\{display:none\}/);
  assert.match(hubs, /data-ir="\$\{esc\(x\[0\]\)\}" title="\$\{esc\(x\[3\]\)\}"/);
});
