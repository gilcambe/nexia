
import { lerExtrato } from './conciliacao.js';

/**
 * Ponto único de entrada para ler extratos de diferentes formatos.
 * @param {File | string} arquivo Objeto File ou conteúdo (string para CSV/OFX)
 * @returns {Promise<Array>} Lista de movimentos formatados
 */
export async function lerArquivoExtrato(arquivo) {
  if (typeof arquivo === 'string') {
    return lerExtrato(arquivo);
  }

  const nome = arquivo.name.toLowerCase();
  
  if (nome.endsWith('.csv')) {
    const texto = await arquivo.text();
    return lerExtrato(texto);
  }
  
  if (nome.endsWith('.xlsx')) {
    // Nota: Requer 'xlsx' (SheetJS) como dependência.
    // Como estamos no ambiente node/browser, se não houver a lib, devolve erro.
    try {
      const { read, utils } = await import('xlsx');
      const data = await arquivo.arrayBuffer();
      const workbook = read(data, { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const json = utils.sheet_to_json(sheet, { header: 1 });
      
      // Converte a planilha para CSV simples (assumindo cabeçalho na linha 0)
      const csv = json.map(row => row.join(',')).join('\n');
      return lerExtrato(csv);
    } catch (e) {
      throw new Error('Formato XLSX não suportado ou erro na leitura.');
    }
  }

  if (nome.endsWith('.pdf')) {
    // PDF escaneado ou texto complexo exige IA, por enquanto marcamos para conferência.
    return { status: 'precisa de conferência', mensagem: 'PDF de extrato ainda não suportado automaticamente.' };
  }

  throw new Error('Formato de arquivo não suportado.');
}
