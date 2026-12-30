
import { lerArquivoExtrato } from '../../src/lib/importar.js';
import assert from 'assert';

describe('Importação de Extratos', () => {
  it('deve importar CSV simples', async () => {
    const csv = '2023-01-01,Compra,100.00\n2023-01-02,Venda,200.00';
    const movs = await lerArquivoExtrato(csv);
    assert.strictEqual(movs.length, 2);
    assert.strictEqual(movs[0].valor, 100);
    assert.strictEqual(movs[1].valor, 200);
  });

  it('deve retornar erro para formato desconhecido', async () => {
    const invalido = 'Conteúdo sem sentido';
    const movs = await lerArquivoExtrato(invalido);
    assert.strictEqual(movs.ok, false);
  });
});
