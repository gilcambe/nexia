import { parseValor, dataISO } from '../../../src/lib/formato.js';

/**
 * Heurística de leitura de documentos.
 * Em breve será substituído por IA com OCR.
 */
export function interpretarTexto(texto) {
  const valor = parseValor(texto);
  const data = dataISO(texto) || new Date().toISOString().slice(0, 10);
  
  const t = texto.toLowerCase();
  const isEntrada = t.includes('nota fiscal') || t.includes('venda') || t.includes('recebido');
  
  return {
    tipo: isEntrada ? 'receita' : 'despesa',
    valor,
    data,
    categoria: isEntrada ? 'Vendas' : 'Fornecedor',
    descricao: 'Documento processado automaticamente',
    confianca: 0.5,
  };
}

export async function lerDocumento(arquivoOuTexto) {
  // Ponto de entrada único. 
  // TODO: Implementar OCR e chamada de IA aqui no futuro.
  return interpretarTexto(typeof arquivoOuTexto === 'string' ? arquivoOuTexto : '');
}
