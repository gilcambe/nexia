'use strict';
// 26/12/2026: relatório de evolução impresso pelo navegador guarda o texto picado ("P", "e", "so") e o app não lia nada.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const ts = require('typescript');
const SRC = path.join(__dirname, '../../apps/body-coach/src');

async function importar() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-picado-'));
  for (const f of ['campos', 'calculos', 'importar']) {
    const out = ts.transpileModule(fs.readFileSync(path.join(SRC, 'lib/avaliacao', f + '.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
    fs.writeFileSync(path.join(dir, f + '.mjs'), out.replace(/from '\.\/(\w+)\.ts'/g, "from './$1.mjs'"));
  }
  return import(pathToFileURL(path.join(dir, 'importar.mjs')).href);
}

// Pica cada palavra em pedaços de até 2 letras, com 5 pontos por letra, como o PDF real faz.
const picar = (texto, x0, y) => {
  const out = []; let x = x0;
  for (const palavra of texto.split(' ')) { for (const s of palavra.match(/[A-Za-zÀ-ú]{1,2}|[^A-Za-zÀ-ú]+/g)) { out.push({ str: s, x, y, w: s.length * 5 }); x += s.length * 5; } x += 3; }
  return out;
};
const LINHAS = [
  ['Parâmetro', '10/01/2026', '03/03/2026', '12/09/2026'],
  ['Peso atual (Kg)', '80.4', '79.4 ↓ (-1)', '78.7 ↓ (-0.7)'],
  ['Percentual de Gordura (%)', '12.8', '-', '9.7 ↓ (-3.1)'],
  ['Dobra Tricipital (mm)', '7', '-', '6 ↓ (-1)'],
  ['Circunferência da Cintura (cm)', '84', '-', '78 ↓ (-6)'],
];
const itens = LINHAS.flatMap(([r, ...v], l) => [...picar(r, 60, 100 + l * 20), ...v.flatMap((t, c) => picar(t, 260 + c * 90, 100 + l * 20))]);

test('laudo com texto picado: junta as palavras e lê todas as datas', async () => {
  const m = await importar();
  const r = m.lerItens([{ itens, largura: 595 }]);
  assert.deepEqual(r.avaliacoes.map((a) => a.data), ['2026-01-10', '2026-03-03', '2026-09-12']);
  assert.deepEqual(r.avaliacoes.map((a) => a.valores.peso), [80.4, 79.4, 78.7]);
  assert.equal(r.avaliacoes[2].valores.cintura, 78);
  assert.equal(r.avaliacoes[1].valores.cintura, undefined, 'traço é vazio, não puxa o número da outra data');
});

test('laudo só de dobras não troca a gordura medida pela balança na mesma data', async () => {
  const m = await importar();
  const evo = m.lerItens([{ itens, largura: 595 }]).avaliacoes;
  assert.equal(evo[2].valores.gordura_pct, undefined);
  assert.equal(evo[2].valores.gordura_pct_laudo, 9.7);
  const junto = m.unirPorData([...evo, { data: '2026-09-12', valores: { gordura_pct: 20.1 } }]);
  assert.equal(junto[2].valores.gordura_pct, 20.1);
});

test('Minha semana conta os treinos da conta, não só os deste celular', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-semana-'));
  fs.writeFileSync(path.join(dir, 's.mjs'), ts.transpileModule(fs.readFileSync(path.join(SRC, 'lib/semanaTreinos.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText);
  const m = await import(pathToFileURL(path.join(dir, 's.mjs')).href);
  const g = {}; const antes = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k) => g[k] ?? null, setItem: (k, v) => { g[k] = v; } }, configurable: true, writable: true });
  try {
    const qua = new Date(2026, 11, 23, 12);
    assert.equal(m.juntarDiasTreino('u', [qua]), true);
    assert.equal(m.juntarDiasTreino('u', [qua]), false, 'nada novo: não redesenha');
    assert.deepEqual(m.semanaAtual('u', new Date(2026, 11, 26, 12)).filter((d) => d.feito).map((d) => d.num), [23]);
  } finally { Object.defineProperty(globalThis, 'localStorage', { value: antes, configurable: true, writable: true }); }
});

test('PDF normal continua como está', async () => {
  const m = await importar();
  const normais = Array.from({ length: 40 }, (_, i) => ({ str: 'Massa muscular', x: 10, y: i * 12, w: 60 }));
  assert.equal(m.remontarPalavras(normais), normais);
});

test('Hoje em blocos com nome e sem botão solto no fim', () => {
  const h = fs.readFileSync(path.join(SRC, 'pages/home/page.tsx'), 'utf8');
  const ordem = ['<ProximoPasso', 'titulo="Meu dia"', 'titulo="Minha semana"', 'titulo="Personal"', 'titulo="Explorar"'].map((t) => h.indexOf(t));
  assert.ok(ordem.every((p, i) => p > 0 && (i === 0 || p > ordem[i - 1])), String(ordem));
  assert.match(h, /<Explorar \/>/);
  assert.doesNotMatch(h, /ir-ferramentas/);
});
