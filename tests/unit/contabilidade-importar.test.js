import { test, describe, expect } from 'node:test';
import { lerArquivoExtrato } from '../../apps/contabilidade/src/lib/importar.js';

describe('Importação de extratos', () => {
  test('deve ler CSV simples e retornar movimentos', () => {
    const csvContent = 'Data,Descricao,Valor\n2023-10-01,Compra,100.00\n2023-10-02,Venda,-50.00';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const result = lerArquivoExtrato(blob);
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ data: '2023-10-01', descricao: 'Compra', valor: 100.00 });
  });

  test('deve retornar erro para formato desconhecido', () => {
    const blob = new Blob(['conteudo estranho'], { type: 'application/octet-stream' });
    expect(() => lerArquivoExtrato(blob)).toThrow('Formato de arquivo não suportado');
  });
});
