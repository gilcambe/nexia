/**
 * Lógica de processamento de documentos para o KERNEX Contabilidade.
 * Leitura por heurística (IA plugável futuramente).
 */

export function interpretarTexto(texto) {
  const t = texto.toLowerCase();
  
  // Heurística de valor (busca valor em R$ ou apenas números com vírgula)
  const matchValor = texto.match(/(?:R\$\s?)?(\d{1,3}(?:\.\d{3})*,\d{2})/);
  const valor = matchValor ? parseFloat(matchValor[1].replace(/\./g, '').replace(',', '.')) : 0;

  // Heurística de data (busca formato AAAA-MM-DD, DD/MM/AAAA ou DD/MM/AA)
  const matchData = texto.match(/(\d{4})-(\d{2})-(\d{2})|(\d{2})\/(\d{2})\/(\d{2,4})/);
  let data = new Date().toISOString().slice(0, 10);
  if (matchData) {
    if (matchData[1]) {
      data = `${matchData[1]}-${matchData[2]}-${matchData[3]}`;
    } else {
      const dia = matchData[4], mes = matchData[5], anoRaw = matchData[6];
      const ano = anoRaw.length === 2 ? '20' + anoRaw : anoRaw;
      data = `${ano}-${mes.padStart(2, '0')}-${dia.padStart(2, '0')}`;
    }
  }

  // Heurística de tipo/categoria
  const eEntrada = t.includes('nota fiscal') || t.includes('venda');
  const tipo = eEntrada ? 'receita' : 'despesa';
  const categoria = eEntrada ? 'vendas' : 'fornecedor';

  return {
    tipo,
    valor,
    data,
    categoria,
    descricao: 'Processado automaticamente',
    confianca: 0.5 // Baseado apenas em heurística
  };
}

/**
 * Ponto único de entrada para ler documentos.
 * Futuramente chamará OCR e IA via API.
 */
export async function lerDocumento(arquivoOuTexto) {
  // Se for objeto File/Blob, ler como texto aqui (simulação)
  const texto = typeof arquivoOuTexto === 'string' ? arquivoOuTexto : await arquivoOuTexto.text();
  return interpretarTexto(texto);
}
