import { parseValor, dataISO } from '../../../src/lib/formato.js';

/**
 * Interpreta um texto de documento fiscal/recibo e devolve uma sugestão de lançamento.
 * Por ora heurística: achar o maior valor em reais (regex), uma data (vários formatos),
 * palavras-chave para categoria/tipo (ex.: 'nota fiscal'/'venda' = entrada; 'recibo'/'pagamento'/'fornecedor' = saída).
 * Deixar um ponto único (`lerDocumento`) que hoje chama interpretarTexto e amanhã chamará a IA (OCR+IA).
 */
export function interpretarTexto(texto) {
  if (!texto) return null;

  // Encontra o maior valor monetário no texto
  const valor = parseValor(texto);

  // Encontra a primeira data no texto
  const dataMatch = texto.match(/(\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}|\d{4}[\/\-.]\d{1,2}[\/\-.]\d{1,2})/);
  const data = dataMatch ? dataISO(dataMatch[0]) : new Date().toISOString().slice(0, 10);

  // Determina o tipo (entrada/saída) com base em palavras-chave
  let tipo = 'saida';
  const textoLower = texto.toLowerCase();
  if (textoLower.includes('nota fiscal') || textoLower.includes('venda')) {
    tipo = 'entrada';
  } else if (textoLower.includes('recibo') || textoLower.includes('pagamento') || textoLower.includes('fornecedor')) {
    tipo = 'saida';
  }

  // Determina a categoria com base em palavras-chave
  let categoria = 'geral';
  if (textoLower.includes('salário') || textoLower.includes('folha')) {
    categoria = 'folha';
  } else if (textoLower.includes('aluguel') || textoLower.includes('imóvel')) {
    categoria = 'imóvel';
  } else if (textoLower.includes('fornecedor') || textoLower.includes('compra')) {
    categoria = 'fornecedor';
  }

  // Extrai a primeira linha como descrição
  const descricao = texto.split('\n')[0].trim();

  // Calcula a confiança (simplificado para esta versão)
  const confianca = Math.min(1, (valor > 0 ? 0.5 : 0) + (data ? 0.3 : 0) + (descricao.length > 10 ? 0.2 : 0));

  return {
    tipo,
    valor,
    data,
    categoria,
    descricao,
    confianca,
  };
}

/**
 * Ponto único para ler documentos. Hoje chama interpretarTexto, amanhã chamará a IA (OCR+IA).
 * @param {string|File} arquivoOuTexto - Texto ou arquivo a ser processado
 * @returns {Promise<Object>} Sugestão de lançamento
 */
export async function lerDocumento(arquivoOuTexto) {
  // Por ora, só interpreta texto
  const texto = typeof arquivoOuTexto === 'string' ? arquivoOuTexto : arquivoOuTexto.name;
  return interpretarTexto(texto);
}
