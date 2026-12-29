import { parseValor, dataISO } from '../../../src/lib/formato.js';

/**
 * Heurística de leitura de documentos.
 * No futuro, trocar por chamada de IA real (OCR + LLM).
 */
export function interpretarTexto(texto) {
  const valor = parseValor(texto);
  const data = dataISO(texto) || new Date().toISOString().slice(0, 10);
  
  const t = texto.toLowerCase();
  const isSaida = t.includes('recibo') || t.includes('pagamento') || t.includes('fornecedor') || t.includes('fatura');
  
  return {
    tipo: isSaida ? 'despesa' : 'receita',
    valor,
    data,
    categoria: isSaida ? 'fornecedor' : 'venda',
    descricao: 'Documento processado: ' + (t.slice(0, 30) + '...'),
    confianca: 0.5 // Heurística baixa
  };
}

/**
 * Ponto único de entrada para leitura de arquivos ou texto.
 */
export async function lerDocumento(arquivoOuTexto) {
  // Hoje: heurística. Amanhã: OCR + IA
  if (typeof arquivoOuTexto !== 'string') {
    return { error: 'Arquivo binário ainda não suportado, apenas texto' };
  }
  return interpretarTexto(arquivoOuTexto);
}
