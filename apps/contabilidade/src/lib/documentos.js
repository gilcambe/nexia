/**
 * Processador de documentos do KERNEX Contabilidade.
 * Heurística de extração de dados de notas e recibos.
 */
import { parseValor, dataISO } from '../../../src/lib/formato.js';

/**
 * Interpreta o texto de um documento para sugerir um lançamento.
 */
export function interpretarTexto(texto) {
  if (!texto) return null;

  const t = texto.toLowerCase();
  
  // Heurística de tipo
  let tipo = 'saida'; // padrão
  if (t.includes('nota fiscal') || t.includes('venda') || t.includes('recebi')) {
    tipo = 'entrada';
  }

  // Extração de valor
  const valor = parseValor(texto);

  // Extração de data
  const data = dataISO(texto) || new Date().toISOString().slice(0, 10);

  // Categoria baseada em palavras-chave
  let categoria = 'geral';
  if (t.includes('fornecedor') || t.includes('compra')) categoria = 'fornecedor';
  else if (t.includes('serviço') || t.includes('consultoria')) categoria = 'serviços';
  else if (t.includes('imposto')) categoria = 'impostos';
  else if (t.includes('aluguel')) categoria = 'aluguel';

  return {
    tipo,
    valor,
    data,
    categoria,
    descricao: 'Lançamento via documento',
    confianca: 0.5 // IA plugará valor maior
  };
}

/**
 * Ponto único de entrada.
 * Amanhã, esta função chamará a IA (OCR+IA) em vez da heurística.
 */
export async function lerDocumento(arquivoOuTexto) {
  // Se for arquivo, aqui entraria o processamento de OCR/IA.
  // Por enquanto, supomos que recebemos apenas o texto já extraído.
  return interpretarTexto(arquivoOuTexto);
}
