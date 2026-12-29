/**
 * Leitura heurística de documentos contábeis.
 * NOTA: Esta é uma implementação baseada em heurísticas simples.
 * Futuramente, esta função será substituída por uma integração com IA/OCR.
 */
import { parseValor, dataISO } from '../../../../src/lib/formato.js';

export function interpretarTexto(texto) {
  if (!texto) return null;

  // 1. Extração do valor (maior valor encontrado)
  const valor = parseValor(texto);

  // 2. Extração da data (tentar encontrar uma data no texto)
  // Procura padrões de data simples DD/MM/AAAA, DD-MM-AAAA ou AAAA-MM-DD
  const dataMatch = texto.match(/(\d{1,2}[-\/.]\d{1,2}[-\/.]\d{2,4})|(\d{4}[-\/.]\d{2}[-\/.]\d{2})/);
  const data = dataMatch ? dataISO(dataMatch[0]) : new Date().toISOString().slice(0, 10);

  // 3. Determinação de tipo e categoria por palavras-chave
  const textoLower = texto.toLowerCase();
  let tipo = 'saida'; // padrão
  let categoria = 'geral';

  if (textoLower.includes('nota fiscal') || textoLower.includes('venda') || textoLower.includes('receita')) {
    tipo = 'receita';
    categoria = 'venda';
  } else if (textoLower.includes('recibo') || textoLower.includes('pagamento') || textoLower.includes('fornecedor') || textoLower.includes('despesa')) {
    tipo = 'despesa';
    categoria = 'fornecedor';
  }

  return {
    tipo,
    valor,
    data,
    categoria,
    descricao: 'Documento processado: ' + texto.substring(0, 50) + '...',
    confianca: 0.5 // heurística simples
  };
}

/**
 * Ponto de entrada unificado para leitura de documentos.
 * Substitua a chamada a interpretarTexto por uma chamada à API de IA/OCR quando disponível.
 */
export async function lerDocumento(arquivoOuTexto) {
  // Se for um arquivo (Blob/File), aqui entraria a lógica de upload e OCR.
  // Por enquanto, assumimos que é uma string de texto.
  const texto = typeof arquivoOuTexto === 'string' ? arquivoOuTexto : '';
  return interpretarTexto(texto);
}
