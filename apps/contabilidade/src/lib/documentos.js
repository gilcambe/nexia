/**
 * Leitura de documentos para contabilidade.
 * Heurística inicial para extrair dados de texto de notas/recibos.
 * Ponto único para expansão futura com IA/OCR.
 */
import { parseValor, dataISO } from '../../../src/lib/formato.js';

export function interpretarTexto(texto) {
  if (!texto) return null;

  // Heurística de tipo
  const t = texto.toLowerCase();
  const tipo = (t.includes('nota fiscal') || t.includes('venda')) ? 'receita' : 'despesa';

  // Heurística de valor
  const valor = parseValor(texto);

  // Heurística de data
  const data = dataISO(texto) || new Date().toISOString().slice(0, 10);

  // Categoria básica
  let categoria = 'geral';
  if (t.includes('fornecedor')) categoria = 'fornecedor';
  else if (t.includes('serviço')) categoria = 'servico';
  else if (t.includes('produto')) categoria = 'produto';

  return {
    tipo,
    valor,
    data,
    categoria,
    descricao: texto.slice(0, 50) + '...',
    confianca: 0.5, // Heurística baixa
  };
}

/**
 * Ponto único de entrada.
 * Futuramente chamará serviço de OCR + IA.
 */
export async function lerDocumento(arquivoOuTexto) {
  // Se for arquivo, aqui entraria o processamento de imagem/PDF
  const texto = typeof arquivoOuTexto === 'string' ? arquivoOuTexto : '';
  return interpretarTexto(texto);
}
