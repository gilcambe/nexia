import { lerArquivoExtrato } from './importar';

// Teste de importação de um CSV simples
const csvSimples = `data,descricao,valor
2024-01-01,Compra Mercado,150.00
2024-01-02,Pagamento Pix,20.00`;

async function testarImportacao() {
  const movs = await lerArquivoExtrato(csvSimples);
  if (movs.length !== 2) throw new Error('Falha na quantidade de movimentos CSV');
  console.log('CSV Teste passou');
}

testarImportacao().catch(console.error);
