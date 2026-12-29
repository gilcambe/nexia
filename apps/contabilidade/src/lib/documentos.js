import { parseValor, dataISO } from '../../../src/lib/formato';

/**
 * Heurística de interpretação de documentos.
 * Ponto único que será substituído por IA/OCR no futuro.
 */
export async function lerDocumento(arquivoOuTexto) {
  // TODO: Integrar com OCR e IA real aqui.
  return interpretarTexto(arquivoOuTexto);
}

export function interpretarTexto(texto) {
  const valor = parseValor(texto);
  
  // Extração simples de data (usa formato.js)
  const data = dataISO(texto) || new Date().toISOString().slice(0, 10);
  
  // Heurística de tipo/categoria
  const t = texto.toLowerCase();
  let tipo = 'saida';
  let categoria = 'geral';
  
  if (t.includes('nota fiscal') || t.includes('venda') || t.includes('recebido')) {
    tipo = 'receita';
    categoria = 'vendas';
  } else if (t.includes('recibo') || t.includes('pagamento') || t.includes('fornecedor') || t.includes('compra')) {
    tipo = 'despesa';
    categoria = 'fornecedores';
  }

  return {
    tipo,
    valor,
    data,
    categoria,
    descricao: 'Documento processado: ' + texto.substring(0, 30) + '...',
    confianca: 0.5 // Heurística básica
  };
}
