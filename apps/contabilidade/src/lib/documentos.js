/**
 * Funções de processamento de documentos para o KERNEX Contabilidade.
 * Heurística base para leitura de notas/recibos.
 */
import { parseValor, dataISO } from '../../../src/lib/formato.js';

/**
 * Interpreta texto de um documento e sugere um lançamento.
 * Heurística:
 * - Tipo: 'entrada' se contiver 'nota' ou 'venda', senão 'saída'.
 * - Valor: maior número encontrado.
 * - Data: primeira data encontrada.
 * - Categoria: palavra-chave.
 */
export function interpretarTexto(texto) {
  if (!texto) return null;
  const t = texto.toLowerCase();

  const valor = parseValor(texto);
  const data = dataISO(texto) || new Date().toISOString().slice(0, 10);
  
  const tipo = (t.includes('nota') || t.includes('venda')) ? 'receita' : 'despesa';
  const categoria = t.includes('fornecedor') ? 'fornecedores' : 'geral';
  
  return {
    tipo,
    valor,
    data,
    categoria,
    descricao: 'Documento processado: ' + t.slice(0, 30) + '...',
    confianca: 0.5
  };
}

/**
 * Ponto único para leitura de documentos.
 * Futuramente chamará OCR + IA.
 */
export async function lerDocumento(arquivoOuTexto) {
  // TODO: Integrar OCR/IA real aqui.
  const texto = typeof arquivoOuTexto === 'string' ? arquivoOuTexto : '';
  return interpretarTexto(texto);
}
