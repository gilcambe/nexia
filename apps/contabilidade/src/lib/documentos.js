import { parseValor, dataISO } from '../../../src/lib/formato.js';

/**
 * Heurística de leitura de documentos.
 * SEM IA ainda — leitura por padrões.
 * Ponto de entrada que amanhã chamará a IA (OCR+IA).
 */
export async function lerDocumento(arquivoOuTexto) {
  // Amanhã: aqui entra o processamento de imagem (OCR) ou IA remota
  const texto = typeof arquivoOuTexto === 'string' ? arquivoOuTexto : '';
  return interpretarTexto(texto);
}

export function interpretarTexto(texto) {
  if (!texto) return null;

  const valor = parseValor(texto);
  const data = dataISO(texto) || new Date().toISOString().slice(0, 10);
  
  const t = texto.toLowerCase();
  
  let tipo = 'saida';
  let categoria = 'outros';
  
  if (t.includes('nota') || t.includes('venda') || t.includes('recebido')) {
    tipo = 'receita';
    categoria = 'venda';
  } else if (t.includes('recibo') || t.includes('fornecedor') || t.includes('pagamento') || t.includes('despesa')) {
    tipo = 'despesa';
    categoria = 'fornecedor';
  }

  return {
    tipo,
    valor,
    data,
    categoria,
    descricao: 'Leitura automática: ' + (texto.substring(0, 30) + '...'),
    confianca: 0.5 // Baixa confiança na heurística
  };
}
