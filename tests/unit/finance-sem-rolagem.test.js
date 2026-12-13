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
