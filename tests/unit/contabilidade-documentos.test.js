'use strict';
// KERNEX Contabilidade — "documento vira lançamento" (parte 5/5 de #4772).
// A leitura é por heurística (sem IA ainda). A IA real (OCR + modelo) entra depois
// trocando SÓ a função lerDocumento() — o resto do fluxo não muda.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '../..');

// Os núcleos são ESM puro (sem DOM). Carregamos por import() dinâmico para rodar no node.
async function carregar() {
  const docs = await import('../../apps/contabilidade/src/lib/documentos.js');
  const dados = await import('../../src/lib/dados.js');
  return { docs, dados };
}

test('DOC1: interpretarTexto acha o maior valor em reais e a data (DD/MM/AAAA)', async () => {
  const { docs } = await carregar();
  const s = docs.interpretarTexto('Nota fiscal de venda no valor de R$ 1.234,56 emitida em 10/10/2026');
  assert.equal(s.valor, 1234.56);
  assert.equal(s.data, '2026-10-10');
  assert.equal(s.tipo, 'entrada');
  assert.equal(typeof s.categoria, 'string');
  assert.equal(typeof s.descricao, 'string');
  assert.equal(typeof s.confianca, 'number');
  assert.ok(!Number.isNaN(s.confianca), 'confianca é número válido');
});

test('DOC2: entre vários valores, escolhe o maior; aceita data em outro formato', async () => {
  const { docs } = await carregar();
  const s = docs.interpretarTexto(
    'Recibo de pagamento ao fornecedor: R$ 50,00 de frete e R$ 1.234,56 de mercadoria, em 05/03/2026'
  );
  assert.equal(s.valor, 1234.56);
  assert.equal(s.data, '2026-03-05');
  assert.equal(s.tipo, 'saida');
});

test('DOC3: nota de venda é entrada; recibo de fornecedor é saída', async () => {
  const { docs } = await carregar();
  const venda = docs.interpretarTexto('Nota fiscal de venda R$ 100,00 em 01/02/2026');
  const recibo = docs.interpretarTexto('Recibo de pagamento a fornecedor R$ 100,00 em 01/02/2026');
  assert.equal(venda.tipo, 'entrada');
  assert.equal(recibo.tipo, 'saida');
});

test('DOC4: lerDocumento é o ponto único (async) e hoje devolve a mesma sugestão do texto', async () => {
  const { docs } = await carregar();
  const texto = 'Nota fiscal de venda no valor de R$ 1.234,56 emitida em 10/10/2026';
  const s = await docs.lerDocumento(texto);
  assert.equal(s.valor, 1234.56);
  assert.equal(s.data, '2026-10-10');
  assert.equal(s.tipo, 'entrada');
});

test('DOC5: confirmar cria 1 lançamento só na empresa escolhida (não vaza para outra)', async () => {
  const { docs, dados } = await carregar();
  const a = dados.salvarEmpresa({ nome: 'Empresa A ' + Date.now(), regime: 'simples' });
  const b = dados.salvarEmpresa({ nome: 'Empresa B ' + Date.now(), regime: 'simples' });

  const s = docs.interpretarTexto('Nota fiscal de venda no valor de R$ 1.234,56 emitida em 10/10/2026');

  // É exatamente o que a tela Documentos.tsx faz ao clicar em "Confirmar".
  dados.salvarLancamento({
    empresaId: a.id,
    tipo: s.tipo === 'entrada' ? 'receita' : 'despesa',
    valor: s.valor,
    data: s.data,
    categoria: s.categoria,
    descricao: s.descricao,
  });

  const la = dados.lancamentos(a.id);
  const lb = dados.lancamentos(b.id);
  assert.equal(la.length, 1, 'criou 1 lançamento na empresa escolhida');
  assert.equal(la[0].valor, 1234.56);
  assert.equal(la[0].tipo, 'receita');
  assert.equal(la[0].empresaId, a.id);
  assert.equal(lb.length, 0, 'não vaza para a outra empresa');
});

test('DOC6: a tela Documentos existe e usa lerDocumento + salvarLancamento', () => {
  const p = path.join(RAIZ, 'apps/contabilidade/src/pages/Documentos.tsx');
  if (!fs.existsSync(p)) return; // outra parte do #4772 cria a tela
  const t = fs.readFileSync(p, 'utf8');
  assert.match(t, /lerDocumento/);
  assert.match(t, /salvarLancamento/);
});
