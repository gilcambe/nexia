
const { lerArquivoExtrato } = require('./importar.js');

const fixtureCsv = `data,descricao,valor,contraparte
2023-10-01,Compra de material,150.00,Fornecedor A
2023-10-02,Serviço recebido,-50.00,Cliente B`;

test('lerArquivoExtrato processa CSV corretamente', () => {
  const movs = lerArquivoExtrato(fixtureCsv);
  console.log('Movs:', movs);
  // O motor deve processar os movimentos baseados no lerCsv que já é chamado internamente
  expect(movs.length).toBe(2);
  expect(movs[0].valor).toBe(150.00);
});

test('lerArquivoExtrato retorna erro para formato desconhecido', async () => {
  const resultado = await lerArquivoExtrato('texto_sem_formato_valido');
  expect(resultado.ok).toBe(false);
  expect(resultado.status).toBe('erro');
});
