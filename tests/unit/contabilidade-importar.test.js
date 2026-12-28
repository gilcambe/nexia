import { test, describe, expect } from 'node:test';
import { lerArquivoExtrato } from '../../apps/contabilidade/src/lib/importar.js';

describe('Importação de extratos', () => {
  test('deve ler um CSV simples e retornar os movimentos', () => {
    const csvContent = 'Data,Descricao,Valor\n2023-10-01,Compra,100.00\n2023-10-02,Venda,-50.00';
    const result = lerArquivoExtrato({ name: 'teste.csv', type: 'text/csv', content: csvContent });
    expect(result.length).toBe(2);
    expect(result[0].valor).toBe(100.00);
  });

  test('deve retornar erro para formato desconhecido', () => {
    const result = lerArquivoExtrato({ name: 'teste.xyz', type: 'unknown', content: '???' });
    expect(result.error).toBe('Formato não suportado');
  });

  test('deve marcar PDF como precisa de conferência', () => {
    const result = lerArquivoExtrato({ name: 'extrato.pdf', type: 'application/pdf', content: '...' });
    expect(result.status).toBe('precisa de conferência');
  });
});
