
import { read, utils } from 'xlsx';

/**
 * Ponto único para leitura de extratos.
 * Detecta o formato e processa.
 * PDF, XLSX, CSV.
 */
export async function lerArquivoExtrato(arquivo) {
  const nome = arquivo.name.toLowerCase();
  
  // PDF
  if (nome.endsWith('.pdf')) {
    // PDF (texto bruto): marcar para IA
    return { status: 'precisa-de-conferencia', erro: 'PDF precisa de processamento por IA', tipo: 'pdf' };
  }

  // XLSX ou CSV
  if (nome.endsWith('.xlsx') || nome.endsWith('.csv')) {
    try {
      const buffer = await arquivo.arrayBuffer();
      const workbook = read(buffer, { type: 'array' });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const json = utils.sheet_to_json(sheet);
      
      // Mapeamento esperado (a adaptar conforme o motor de conciliação)
      // Esperamos campos como: data, descricao, valor
      return { 
        status: 'sucesso', 
        dados: json.map(item => ({
          data: item.data || item.Data || '',
          descricao: item.descricao || item.Descricao || item.Historico || '',
          valor: parseFloat(item.valor || item.Valor || 0)
        }))
      };
    } catch (e) {
      return { status: 'erro', erro: 'Formato de planilha inválido' };
    }
  }

  return { status: 'erro', erro: 'Formato não suportado' };
}
