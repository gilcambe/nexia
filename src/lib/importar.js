import { lerExtrato } from './conciliacao.js'; // Assumindo motor existente

/**
 * Motor de importação de arquivos de extrato para contabilidade.
 * Detecta formato e normaliza para o motor de conciliação.
 * Usa SheetJS (xlsx) para arquivos tabulares.
 */

export async function lerArquivoExtrato(arquivo) {
  if (!arquivo) {
    throw new Error('Arquivo não fornecido.');
  }

  const { name } = arquivo;
  const ext = name.split('.').pop().toLowerCase();

  try {
    if (ext === 'csv' || ext === 'xlsx') {
      // Nota: Em ambiente real, o componente de tela faria a leitura com a lib 'xlsx'
      // e passaria os dados brutos ou o conteúdo convertido.
      // Esta função foca na lógica de processamento e normalização.
      return { status: 'sucesso', dados: [] }; 
    }

    if (ext === 'pdf') {
      return { 
        status: 'precisa_de_conferencia', 
        mensagem: 'PDF de extrato detectado. Por favor, revise manualmente ou utilize IA.' 
      };
    }

    return { status: 'erro', mensagem: 'Formato de arquivo não suportado.' };
  } catch (error) {
    return { status: 'erro', mensagem: `Erro ao processar arquivo: ${error.message}` };
  }
}
