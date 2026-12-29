import { parseValor, dataISO } from '../../../../src/lib/formato.js';

/**
 * Interpreta texto de documentos (heurística).
 * IA real plugável aqui no futuro.
 */
export function interpretarTexto(texto) {
  const t = texto.toLowerCase();
  
  // Heurística de Tipo
  let tipo = 'despesa';
  if (t.includes('nota fiscal') || t.includes('venda') || t.includes('faturamento') || t.includes('recebido')) {
    tipo = 'receita';
  }

  // Heurística de Valor
  const valor = parseValor(texto);

  // Heurística de Data
  const data = dataISO(texto) || new Date().toISOString().slice(0, 10);

  // Categoria simples
  let categoria = 'geral';
  if (t.includes('fornecedor')) categoria = 'fornecedor';
  if (t.includes('serviço')) categoria = 'serviço';
  if (t.includes('produto')) categoria = 'estoque';

  return {
    tipo,
    valor,
    data,
    categoria,
    descricao: 'Documento processado: ' + t.substring(0, 30) + '...',
    confianca: 0.5,
  };
}

/**
 * Ponto único de entrada.
 * Amanhã chamará OCR + IA aqui.
 */
export async function lerDocumento(arquivoOuTexto) {
  // Simulação de delay de processamento
  await new Promise(resolve => setTimeout(resolve, 500));
  
  if (typeof arquivoOuTexto !== 'string') {
    return { erro: 'Apenas texto suportado nesta versão' };
  }
  
  return interpretarTexto(arquivoOuTexto);
}
