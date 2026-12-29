import { parseValor, dataISO } from '../../../src/lib/formato.js';

/**
 * Heurística simples para interpretar texto de documentos (notas/recibos).
 * TODO: Plugar IA para OCR e interpretação avançada no futuro.
 */
export function interpretarTexto(texto) {
  const t = texto.toLowerCase();
  
  // Valor (maior valor encontrado)
  const valor = parseValor(texto);

  // Data (tenta encontrar uma data no texto)
  const data = dataISO(new Date()); // Fallback hoje

  // Tipo e Categoria via palavras-chave
  let tipo = 'saida'; // padrão
  let categoria = 'geral';

  if (t.includes('nota fiscal') || t.includes('venda') || t.includes('recebido')) {
    tipo = 'receita';
    categoria = 'vendas';
  } else if (t.includes('recibo') || t.includes('pagamento') || t.includes('fornecedor') || t.includes('boleto')) {
    tipo = 'saida';
    categoria = 'fornecedor';
  }

  return {
    tipo,
    valor,
    data,
    categoria,
    descricao: 'Leitura automática de documento',
    confianca: 0.5
  };
}

/**
 * Ponto único de entrada para processamento.
 * Amanhã chamará OCR + IA.
 */
export async function lerDocumento(arquivoOuTexto) {
  // Se for objeto de arquivo (File/Blob), extrair texto (mock por enquanto)
  const texto = typeof arquivoOuTexto === 'string' ? arquivoOuTexto : 'Documento';
  return interpretarTexto(texto);
}
