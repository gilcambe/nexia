/**
 * Interpretador heurístico de documentos para KERNEX Contabilidade.
 * NOTA: Esta implementação usa heurísticas básicas. A substituição por
 * OCR + IA real é feita trocando a função 'interpretarTexto'.
 */

import { parseValor, dataISO } from '../../../../src/lib/formato.js';

/**
 * Sugere um lançamento a partir de texto extraído de documentos.
 */
export function interpretarTexto(texto) {
  const t = (texto || '').toLowerCase();
  
  // Heurística de Tipo (venda/nota = entrada, recibo/fornecedor = saída)
  let tipo = 'despesa';
  if (t.includes('nota fiscal') || t.includes('venda') || t.includes('fatura emitida')) {
    tipo = 'receita';
  }

  // Heurística de Valor
  const valor = parseValor(texto);

  // Heurística de Data
  const data = dataISO(texto) || new Date().toISOString().slice(0, 10);

  // Heurística de Categoria
  let categoria = 'geral';
  if (t.includes('fornecedor') || t.includes('compra')) categoria = 'fornecedor';
  if (t.includes('aluguel')) categoria = 'aluguel';
  if (t.includes('imposto')) categoria = 'impostos';
  if (t.includes('serviço')) categoria = 'serviços';

  return {
    tipo,
    valor: Math.round(valor * 100) / 100,
    data,
    categoria,
    descricao: t.slice(0, 50).trim(),
    confianca: 0.5 // Baixa confiança por ser heurística
  };
}

/**
 * Ponto único de entrada.
 * TODO: Integrar com OCR e IA real aqui futuramente.
 */
export async function lerDocumento(arquivoOuTexto) {
  // Se for arquivo (simulado), extrair texto e processar
  const texto = typeof arquivoOuTexto === 'string' ? arquivoOuTexto : '';
  return interpretarTexto(texto);
}
