'use strict';
// 25/12/2026: um "return" no meio dos useState do botão "+" quebrava a tela ("Algo não abriu direito") para coach, dono e aluno.
// Esta checagem lê o app inteiro: nenhum use* pode vir depois de um return antecipado, nem dentro de if/for, na função do componente.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const HOOK = /^use[A-Z]/;
const ehFuncao = (n) => ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n) || ts.isArrowFunction(n) || ts.isMethodDeclaration(n);
function procurar(no, achou) { // visita sem entrar em funções internas
  if (ehFuncao(no)) return;
  achou(no);
  ts.forEachChild(no, (f) => procurar(f, achou));
}
const nomeDaChamada = (n) => (ts.isCallExpression(n) ? (ts.isPropertyAccessExpression(n.expression) ? n.expression.name.text : n.expression.getText()) : '');
function problemas(codigo, nome) {
  const sf = ts.createSourceFile(nome, codigo, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const ruins = [];
  const olhar = (no) => {
    if (ehFuncao(no) && no.body && ts.isBlock(no.body)) {
      let saiu = false;
      for (const st of no.body.statements) {
        // `if (usePapel() === 'coach')` pode: a condição do if sempre roda.
        const naCondicao = (x) => ts.isIfStatement(st) && x.pos >= st.expression.pos && x.end <= st.expression.end;
        const desvio = ts.isIfStatement(st) || ts.isForStatement(st) || ts.isForOfStatement(st) || ts.isWhileStatement(st) || ts.isSwitchStatement(st);
        let volta = false;
        procurar(st, (x) => {
          if (HOOK.test(nomeDaChamada(x)) && (saiu || (desvio && !naCondicao(x)))) ruins.push(`${nome}:${sf.getLineAndCharacterOfPosition(x.getStart()).line + 1} ${nomeDaChamada(x)}`);
          if (ts.isReturnStatement(x)) volta = true;
        });
        if (volta) saiu = true;
      }
    }
    ts.forEachChild(no, olhar);
  };
  olhar(sf);
  return ruins;
}
function arquivos(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? arquivos(path.join(dir, d.name)) : /\.tsx?$/.test(d.name) ? [path.join(dir, d.name)] : []));
}

test('a checagem pega o erro que quebrou o app', () => {
  assert.equal(problemas('function A(){ const [a]=useState(1); if (a) return null; const [b]=useState(2); return b; }', 'a.tsx').length, 1);
  assert.equal(problemas('function A(){ const [a]=useState(1); useEffect(() => { if (a) return; go(); }); const [b]=useState(2); if (a) return null; return b; }', 'a.tsx').length, 0);
});

test('nenhuma tela do Body Coach tem use* depois de um return', () => {
  const raiz = path.join(__dirname, '../../apps/body-coach/src');
  assert.deepEqual(arquivos(raiz).flatMap((f) => problemas(fs.readFileSync(f, 'utf8'), path.relative(raiz, f))), []);
});
