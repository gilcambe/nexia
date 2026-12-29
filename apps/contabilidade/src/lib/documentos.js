import { parseValor, dataISO } from '../../../src/lib/formato.js';

/**
 * Heurística de leitura de documentos.
 * Em breve trocará para uma função de IA (OCR + LLM).
 */
export function interpretarTexto(texto) {
  const t = texto.toLowerCase();
  
  // Detecção de tipo e categoria
  let tipo = 'saida';
  let categoria = 'geral';
  
  if (t.includes('nota fiscal') || t.includes('venda') || t.includes('faturamento')) {
    tipo = 'receita';
    categoria = 'venda';
  } else if (t.includes('recibo') || t.includes('pagamento') || t.includes('fornecedor') || t.includes('compra')) {
    tipo = 'saida';
    categoria = 'fornecedor';
  }

  // Extração básica de valor e data
  const valor = parseValor(texto);
  const data = dataISO(texto) || new Date().toISOString().slice(0, 10);

  return {
    tipo,
    valor,
    data,
    categoria,
    descricao: t.slice(0, 50) + '...',
    confianca: 0.5, // Heurística simples
  };
}

export async function lerDocumento(arquivoOuTexto) {
  // AQUI plugaremos a IA futuramente.
  // Por enquanto usa a heurística.
  const texto = typeof arquivoOuTexto === 'string' ? arquivoOuTexto : '';
  return interpretarTexto(texto);
}
