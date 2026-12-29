
/**
 * Lógica de processamento de documentos para KERNEX Contabilidade.
 * 
 * NOTA: Esta versão utiliza heurística simples. Em breve será integrada com IA (OCR+LLM).
 * Ponto de entrada: lerDocumento()
 */

import { parseValor, dataISO } from '../../../../src/lib/formato.js';

/**
 * Heurística para interpretar texto de nota/recibo.
 */
export function interpretarTexto(texto) {
  const t = (texto || '').toLowerCase();
  
  // 1. Tentar achar data
  const dataMatch = t.match(/(\d{2})[/-](\d{2})[/-](\d{4})/);
  const data = dataMatch ? dataISO(`${dataMatch[1]}/${dataMatch[2]}/${dataMatch[3]}`) : new Date().toISOString().slice(0, 10);
  
  // 2. Tentar achar valor
  const valor = parseValor(texto);
  
  // 3. Identificar tipo e categoria baseada em palavras-chave
  let tipo = 'saida'; // padrão
  let categoria = 'geral';
  
  if (t.includes('nota fiscal') || t.includes('venda') || t.includes('recebido')) {
    tipo = 'receita';
    categoria = 'vendas';
  } else if (t.includes('recibo') || t.includes('fornecedor') || t.includes('pagamento') || t.includes('boleto')) {
    tipo = 'saida';
    categoria = 'fornecedores';
  }
  
  return {
    tipo,
    valor,
    data,
    categoria,
    descricao: t.slice(0, 50),
    confianca: 0.5 // heurística simples
  };
}

/**
 * Função principal para ler arquivo ou texto.
 * Futuramente chamará serviço de IA com OCR.
 */
export async function lerDocumento(arquivoOuTexto) {
  // Se for arquivo (File), simularemos leitura de texto
  // Por ora, tratamos apenas como string
  const texto = typeof arquivoOuTexto === 'string' ? arquivoOuTexto : '';
  return interpretarTexto(texto);
}
