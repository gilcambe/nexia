import test from 'node:test';
import assert from 'node:assert';
import { lerArquivoExtrato } from '../../src/lib/importar.js';

test('importar extrato via arquivo CSV simples', async () => {
  const conteudoCSV = "data,descricao,valor\n2026-01-01,Pix Recebido,150.00\n2026-01-02,Pagamento Boleto,-50.00";
  const arquivoSimulado = {
    name: 'extrato.csv',
    text: async () => conteudoCSV
  };

  const movimentos = await lerArquivoExtrato(arquivoSimulado);
  assert.strictEqual(movimentos.length, 2);
  assert.strictEqual(movimentos[0].descricao, 'Pix Recebido');
  assert.strictEqual(movimentos[0].valor, 150.00);
});

test('formato desconhecido devolve erro claro e não quebra', async () => {
  const arquivoInvalido = {
    name: 'documento.xyz',
    text: async () => 'conteudo invalido'
  };

  await assert.rejects(
    async () => {
      await lerArquivoExtrato(arquivoInvalido);
    },
    /Formato não suportado/
  );
});
