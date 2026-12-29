import { lerArquivoExtrato } from '../../src/lib/importar.js';
import { describe, it, expect } from 'node:test';

describe('contabilidade-importar', () => {
  it('deve importar CSV simples', async () => {
    const csv = '2023-10-01,Pix Recebido,100.50,Cliente X\n2023-10-02,Pagamento Aluguel,-2000.00,Imobiliaria';
    const resultado = await lerArquivoExtrato(csv);
    
    expect(resultado.ok).toBe(true);
    expect(resultado.length).toBe(2);
    expect(resultado[0].valor).toBe(100.5);
    expect(resultado[1].valor).toBe(-2000);
  });

  it('deve retornar erro para formato desconhecido', async () => {
    const lixo = 'isto nao e um extrato bancario valido';
    const resultado = await lerArquivoExtrato(lixo);
    
    expect(resultado.ok).toBe(false);
    expect(resultado.erro).toBe('Formato desconhecido: não foi possível identificar o formato do arquivo');
  });

  it('deve lidar com Excel (simulado via csv)', async () => {
    const excelSimulado = {
      nome: 'extrato.xlsx',
      conteudo: 'Data,Descricao,Valor\n01/10/2023,Compra,50.00',
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    };
    const resultado = await lerArquivoExtrato(excelSimulado);
    
    expect(resultado.ok).toBe(true);
    expect(resultado.length).toBe(1);
    expect(resultado.formato).toBe('excel');
  });
});
