import { test, describe, expect } from 'node:test';
import { lerArquivoExtrato } from '../../src/lib/importar.js';
import { lerExtrato } from '../apps/contabilidade/src/lib/conciliacao.js';

describe('Importação de extratos', () => {
  test('deve ler um CSV simples (via lerExtrato) e retornar os movimentos', () => {
    const csvContent = '2023-10-01,Compra,100.00\n2023-10-02,Venda,-50.00';
    const result = lerExtrato(csvContent, 'csv');
    expect(result.length).toBe(2);
    expect(result[0].valor).toBe(100.00);
    expect(result[1].valor).toBe(50.00);
  });

  test('deve tratar formato não suportado com erro claro', () => {
    const result = lerArquivoExtrato({ name: 'teste.xyz', type: 'application/octet-stream', content: '???' });
    expect(result).toHaveProperty('error');
    expect(result.error).toMatch(/Formato não suportado/);
  });

  test('deve marcar PDF como precisa de conferência', () => {
    const result = lerArquivoExtrato({ name: 'extrato.pdf', type: 'application/pdf', content: 'fake-pdf-content' });
    expect(result).toHaveProperty('status');
    expect(result.status).toBe('precisa de conferência');
  });
});
