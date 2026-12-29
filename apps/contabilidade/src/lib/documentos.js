
export function interpretarTexto(texto) {
  const t = texto.toLowerCase();
  
  // Heurística simples para valor
  const valorMatch = t.match(/(?:r\$\s*)?(\d{1,3}(?:\.\d{3})*(?:,\d{2})?)/);
  let valor = 0;
  if (valorMatch) {
    valor = parseFloat(valorMatch[1].replace(/\./g, '').replace(',', '.'));
  }

  // Heurística para data (AAAA-MM-DD ou DD/MM/AAAA)
  const dataMatch = t.match(/(\d{4})-(\d{2})-(\d{2})/) || t.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  let data = new Date().toISOString().slice(0, 10);
  if (dataMatch) {
    if (dataMatch[1].length === 4) {
      data = `${dataMatch[1]}-${dataMatch[2]}-${dataMatch[3]}`;
    } else {
      data = `${dataMatch[3]}-${dataMatch[2]}-${dataMatch[1]}`;
    }
  }

  // Heurística para tipo
  const tipo = (t.includes('nota fiscal') || t.includes('venda') || t.includes('recebido')) ? 'receita' : 'despesa';
  
  return {
    tipo,
    valor,
    data,
    categoria: tipo === 'receita' ? 'venda' : 'fornecedor',
    descricao: 'Documento processado automaticamente',
    confianca: 0.5
  };
}

/**
 * Ponto único para leitura de documentos.
 * Hoje usa heurística, futuramente integrará com IA/OCR.
 */
export async function lerDocumento(arquivoOuTexto) {
  // Se for arquivo (File), aqui entraria o processamento de imagem/PDF.
  // Por enquanto, supomos que já foi extraído o texto.
  const texto = typeof arquivoOuTexto === 'string' ? arquivoOuTexto : '';
  return interpretarTexto(texto);
}
