const { lerExtrato } = require('../apps/contabilidade/src/lib/conciliacao');

/**
 * Lê o arquivo e delega para o lerExtrato conforme o tipo.
 * @param {File | Blob} arquivo
 * @returns {Promise<Array>}
 */
async function lerArquivoExtrato(arquivo) {
  if (!arquivo) throw new Error('Arquivo inválido');

  const nome = arquivo.name.toLowerCase();
  
  // PDF: ponto onde a IA entra depois.
  if (nome.endsWith('.pdf')) {
    return [{ descricao: 'Arquivo PDF enviado, precisa de conferência (IA)', valor: 0, tipo: 'entrada', id: 'pdf_' + Math.random() }];
  }

  // Ler texto
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const conteudo = e.target.result;
        const formato = nome.endsWith('.xlsx') ? 'csv' : 'csv'; // SheetJS ficaria aqui
        resolve(lerExtrato(conteudo, formato));
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsText(arquivo);
  });
}

module.exports = { lerArquivoExtrato };
