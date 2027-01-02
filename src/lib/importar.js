
import { lerExtrato } from './conciliacao.js';

export function lerArquivoExtrato(arquivo) {
  // A lógica de IO (FileReader, etc.) fica no componente React.
  // Esta função assume que recebeu o conteúdo do arquivo como string.
  // Se for PDF, ainda não resolvemos (IA).
  if (typeof arquivo !== 'string') {
    return {
      movimentos: [],
      ok: false,
      status: 'erro',
      erro: 'Arquivo não é texto'
    };
  }
  
  if (arquivo.startsWith('%PDF')) {
    return {
      movimentos: [],
      ok: true,
      status: 'precisa de conferência',
      precisaConferencia: true,
      aviso: 'PDF requer processamento especial'
    };
  }

  const movimentos = lerExtrato(arquivo);
  return {
    movimentos,
    ok: true,
    status: 'ok'
  };
}
