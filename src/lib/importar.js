import * as XLSX from 'xlsx';

/**
 * Ponto único para importar arquivos de extrato.
 * Detecta o formato e processa.
 * PDF, neste momento, é marcado para conferência manual pela IA.
 */
export async function lerArquivoExtrato(file) {
  const nome = file.name.toLowerCase();
  
  // 1. Processar Excel/CSV
  if (nome.endsWith('.xlsx') || nome.endsWith('.xls') || nome.endsWith('.csv')) {
    return await lerPlanilha(file);
  }

  // 2. PDF
  if (nome.endsWith('.pdf')) {
    return {
      sucesso: false,
      mensagem: 'PDF detectado. Este formato exige extração via IA (a implementar). Precisa de conferência.',
      erro: 'PDF_PRECISA_IA'
    };
  }

  return {
    sucesso: false,
    mensagem: 'Formato de arquivo não suportado.',
    erro: 'FORMATO_INVALIDO'
  };
}

async function lerPlanilha(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet);
        
        // Retorna os dados para serem conciliados pelo motor existente
        resolve({
          sucesso: true,
          dados: json
        });
      } catch (err) {
        resolve({
          sucesso: false,
          mensagem: 'Erro ao processar planilha.',
          erro: 'ERRO_XLSX'
        });
      }
    };
    reader.onerror = () => resolve({ sucesso: false, mensagem: 'Erro de leitura.', erro: 'ERRO_LEITURA' });
    reader.readAsArrayBuffer(file);
  });
}
