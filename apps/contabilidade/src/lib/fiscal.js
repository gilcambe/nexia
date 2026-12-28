// apps/contabilidade/src/lib/fiscal.js
// Motor de conciliação fiscal puro: compara lançamentos contábeis com notas fiscais importadas
// e devolve as diferenças [{ conta, valor, ondeEsta, causaProvavel }].

function normalizarNumero(n) {
  return n == null ? '' : String(n).trim();
}

/**
 * Compara os totais/lançamentos do contábil com a importação do fiscal.
 *
 * Regras gerais:
 * - Nota fiscal sem lançamento correspondente no contábil → diferença no 'fiscal'.
 * - Lançamento contábil sem nota fiscal correspondente → diferença no 'contabil'.
 * - Causa provável aponta nota e CFOP quando a regra indicar.
 */
function conferir(contabil = {}, fiscal = {}) {
  const lancamentos = Array.isArray(contabil.lancamentos) ? contabil.lancamentos : [];
  const notas = Array.isArray(fiscal.notas) ? fiscal.notas : [];
  const diffs = [];

  // Índice de lançamentos contábeis por documento/nota para busca rápida
  const lancPorDoc = new Map();
  for (const l of lancamentos) {
    if (!l) continue;
    const doc = normalizarNumero(l.notaFiscal || l.documento || l.numeroNota || l.chaveNfe || '');
    if (doc) {
      if (!lancPorDoc.has(doc)) lancPorDoc.set(doc, []);
      lancPorDoc.get(doc).push(l);
    }
  }

  // Notas fiscais que não têm lançamento contábil
  for (const nota of notas) {
    if (!nota) continue;
    const numero = normalizarNumero(nota.numero || nota.chave || nota.documento || '');
    const cfop = normalizarNumero(nota.cfop || '');
    const total = Number(nota.total || 0);
    const icms = Number(nota.icms || 0);

    const temLancamento = lancPorDoc.has(numero) && lancPorDoc.get(numero).length > 0;

    if (!temLancamento && numero) {
      const valor = icms || total;
      diffs.push({
        conta: numero || 'fiscal',
        valor,
        ondeEsta: 'fiscal',
        causaProvavel: `Nota fiscal ${numero} (CFOP ${cfop}) não encontrada no contábil.`,
      });
    }
  }

  // Lançamentos contábeis que não têm nota fiscal correspondente
  const notasDoc = new Set();
  for (const n of notas) {
    if (!n) continue;
    const doc = normalizarNumero(n.numero || n.chave || n.documento || '');
    if (doc) notasDoc.add(doc);
  }

  for (const l of lancamentos) {
    if (!l) continue;
    const doc = normalizarNumero(l.notaFiscal || l.documento || l.numeroNota || l.chaveNfe || '');
    if (doc && !notasDoc.has(doc)) {
      diffs.push({
        conta: l.conta || l.descricao || doc || 'contabil',
        valor: Number(l.valor || 0),
        ondeEsta: 'contabil',
        causaProvavel: `Lançamento contábil ${doc} sem nota fiscal correspondente.`,
      });
    }
  }

  return diffs;
}

module.exports = { conferir };
