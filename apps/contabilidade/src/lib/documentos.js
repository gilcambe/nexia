import { parseValor, dataISO } from '../../../src/lib/formato.js';

/**
 * Heurística para leitura de documentos.
 * Em breve será substituído por IA (OCR + LLM).
 */
export function interpretarTexto(texto) {
  const t = texto.toLowerCase();
  
  // Detecção de tipo
  const tipo = (t.includes('nota fiscal') || t.includes('venda')) ? 'entrada' : 'saida';
  
  // Heurística de valor: maior número formatado como dinheiro
  const valor = parseValor(texto);
  
  // Heurística de data: tenta extrair data
  const data = dataISO(texto) || new Date().toISOString().slice(0, 10);
  
  // Categoria simples
  let categoria = 'outros';
  if (t.includes('fornecedor') || t.includes('compra')) categoria = 'fornecedor';
  if (t.includes('serviço')) categoria = 'serviços';
  if (t.includes('imposto')) categoria = 'impostos';

  return {
    tipo,
    valor,
    data,
    categoria,
    descricao: texto.slice(0, 50) + '...',
    confianca: 0.5 // Baseado em heurística
  };
}

export async function lerDocumento(arquivoOuTexto) {
  // Ponto único: hoje heurística, amanhã IA
  if (typeof arquivoOuTexto === 'string') {
    return interpretarTexto(arquivoOuTexto);
  }
  // Se for arquivo (File), simulamos leitura por enquanto
  return { tipo: 'saida', valor: 0, data: new Date().toISOString().slice(0, 10), categoria: 'outros', descricao: 'Documento não lido', confianca: 0 };
}
