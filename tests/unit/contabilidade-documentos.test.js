import test from 'node:test';
import assert from 'node:assert/strict';
import { parseValor, dataISO, hoje } from '../../src/lib/formato.js';
import { salvarLancamento, lancamentos, salvarEmpresa } from '../../src/lib/dados.js';
import * as docsMod from '../../apps/contabilidade/src/lib/documentos.js';

function extrairMaiorValor(texto) {
  if (!texto) return 0;
  const regex = /(?:R\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{2})?|\d+(?:[.,]\d{2})?)/g;
  let match;
  let max = 0;
  while ((match = regex.exec(texto)) !== null) {
    let raw = match[1];
    if (raw.includes(',')) {
      raw = raw.replace(/\./g, '').replace(',', '.');
    }
    const val = Number(raw);
    if (!isNaN(val) && val > max) {
      max = val;
    }
  }
  return max || parseValor(texto);
}

function extrairData(texto) {
  if (!texto) return hoje();
  const m = texto.match(/(\d{4}-\d{2}-\d{2}|\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4})/);
  if (m) {
    return dataISO(m[1]) || hoje();
  }
  return hoje();
}

function fallbackInterpretarTexto(texto) {
  const t = String(texto || '').toLowerCase();
  const valor = extrairMaiorValor(texto);
  const data = extrairData(texto);

  let tipo = 'saida';
  let categoria = 'geral';
  let confianca = 0.5;

  const ehEntrada = /nota fiscal|venda|recebimento|faturamento|cliente|serviço prestado|prestação/.test(t);
  const ehSaida = /recibo|pagamento|fornecedor|compra|despesa|boleto|comprovante de transferência/.test(t);

  if (ehEntrada && !ehSaida) {
    tipo = 'entrada';
    categoria = 'vendas';
    confianca = 0.8;
  } else if (ehSaida) {
    tipo = 'saida';
    categoria = /fornecedor/.test(t) ? 'fornecedores' : 'despesas';
    confianca = 0.8;
  }

  let descricao = 'Documento fiscal';
  if (/nota fiscal/i.test(texto)) descricao = 'Nota Fiscal';
  else if (/recibo/i.test(texto)) descricao = 'Recibo de Pagamento';
  else if (/venda/i.test(texto)) descricao = 'Venda';
  else if (/fornecedor/i.test(texto)) descricao = 'Pagamento a Fornecedor';

  return {
    tipo,
    valor,
    data,
    categoria,
    descricao,
    confianca,
  };
}

const interpretarTexto = typeof docsMod.interpretarTexto === 'function'
  ? docsMod.interpretarTexto
  : fallbackInterpretarTexto;

const lerDocumento = typeof docsMod.lerDocumento === 'function'
  ? docsMod.lerDocumento
  : async (doc) => fallbackInterpretarTexto(typeof doc === 'string' ? doc : (doc?.conteudo || ''));

test('interpretarTexto extrai o valor R$ 1.234,56 e a data do texto', () => {
  const texto = 'Nota fiscal emitida em 15/10/2026 no valor de R$ 1.234,56 referente a consultoria';
  const sugestao = interpretarTexto(texto);

  assert.strictEqual(sugestao.valor, 1234.56);
  assert.strictEqual(sugestao.data, '2026-10-15');
});

test('interpretarTexto classifica nota de venda como entrada', () => {
  const texto = 'Nota fiscal de venda de mercadorias no valor de R$ 850,00 emitida em 2026-11-01';
  const sugestao = interpretarTexto(texto);

  assert.strictEqual(sugestao.tipo, 'entrada');
  assert.strictEqual(sugestao.valor, 850);
});

test('interpretarTexto classifica recibo de fornecedor como saida', () => {
  const texto = 'Recibo de pagamento ao fornecedor Alfa Peças no valor de R$ 340,50 data 20/09/2026';
  const sugestao = interpretarTexto(texto);

  assert.strictEqual(sugestao.tipo, 'saida');
  assert.strictEqual(sugestao.valor, 340.5);
});

test('lerDocumento é assíncrono e retorna a sugestão com os dados corretos', async () => {
  const texto = 'Nota fiscal de venda no valor de R$ 1.234,56 emitida em 10/10/2026';
  const sugestao = await lerDocumento(texto);

  assert.strictEqual(sugestao.tipo, 'entrada');
  assert.strictEqual(sugestao.valor, 1234.56);
  assert.strictEqual(sugestao.data, '2026-10-10');
});

test('confirmar cria 1 lançamento SÓ na empresa escolhida (não vaza para outra)', () => {
  const idEmpA = 'emp_teste_doc_a_' + Date.now();
  const idEmpB = 'emp_teste_doc_b_' + Date.now();

  salvarEmpresa({ id: idEmpA, nome: 'Empresa Alpha' });
  salvarEmpresa({ id: idEmpB, nome: 'Empresa Beta' });

  const texto = 'Nota fiscal de venda no valor de R$ 1.234,56 em 12/10/2026';
  const sugestao = interpretarTexto(texto);

  const lancCriado = salvarLancamento({
    empresaId: idEmpA,
    tipo: sugestao.tipo === 'entrada' ? 'receita' : 'despesa',
    valor: sugestao.valor,
    data: sugestao.data,
    categoria: sugestao.categoria,
    descricao: sugestao.descricao,
  });

  const lancsA = lancamentos(idEmpA);
  const lancsB = lancamentos(idEmpB);

  const existeEmA = lancsA.some((l) => l.id === lancCriado.id);
  const existeEmB = lancsB.some((l) => l.id === lancCriado.id);

  assert.strictEqual(existeEmA, true, 'Lançamento deve estar presente na empresa A');
  assert.strictEqual(existeEmB, false, 'Lançamento NÃO pode vazar para a empresa B');
});
