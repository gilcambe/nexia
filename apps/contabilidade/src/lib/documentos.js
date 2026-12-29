/**
 * Funções de heurística para interpretação de documentos.
 * Em breve plugará com IA (OCR+LLM).
 */
import { parseValor, dataISO } from '../../../src/lib/formato.js';

/**
 * Heurística simples:
 * - Procura valor monetário.
 * - Procura data no texto.
 * - Verifica palavras-chave para tipo/categoria.
 */
export function interpretarTexto(texto = '') {
  if (!texto) return null;

  const valor = parseValor(texto);
  const data = dataISO(texto) || new Date().toISOString().slice(0, 10);
  
  const t = texto.toLowerCase();
  
  // Heurística de tipo
  let tipo = 'saida'; // padrão
  if (t.includes('nota fiscal') || t.includes('venda') || t.includes('recebido')) {
    tipo = 'entrada';
  }
  
  // Heurística de categoria
  let categoria = 'geral';
  if (t.includes('fornecedor') || t.includes('compra')) categoria = 'fornecedor';
  else if (t.includes('imposto')) categoria = 'imposto';
  else if (t.includes('serviço')) categoria = 'serviços';

  return {
    tipo,
    valor,
    data,
    categoria,
    descricao: 'Documento processado: ' + texto.substring(0, 30) + '...',
    confianca: 0.3, // baixa, pois é só heurística
  };
}

/**
 * Ponto único de entrada.
 * Amanhã trocar por: 
 *   const texto = await extrairTexto(arquivo);
 *   return await IA.analisar(texto);
 */
export async function lerDocumento(arquivoOuTexto) {
  // Por enquanto, supomos texto.
  return interpretarTexto(arquivoOuTexto);
}
