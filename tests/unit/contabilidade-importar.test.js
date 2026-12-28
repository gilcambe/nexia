import { test, describe, expect } from 'node:test';
import { lerArquivoExtrato } from '../apps/contabilidade/src/lib/conciliacao.js';

describe('Importação de extratos', () => {
  test('deve retornar erro para formato desconhecido', async () => {
    const arquivoDesconhecido = { name: 'teste.txt', content: 'texto puro' };
    const resultado = await lerArquivoExtrato(arquivoDesconhecido);
    expect(resultado.erro).toBe('Formato não suportado');
  });

  test('deve processar CSV simples simulando a lógica existente', async () => {
    // Mock de um arquivo CSV que o lerExtrato atual (colado) aceita
    const csvContent = 'Data,Descricao,Valor\n2023-01-01,Compra,100.00';
    const arquivoCsv = { name: 'extrato.csv', content: csvContent };
    
    // Supondo que lerArquivoExtrato delegará para a lógica existente
    const resultado = await lerArquivoExtrato(arquivoCsv);
    expect(resultado.movimentos).toBeDefined();
    expect(resultado.movimentos.length).toBeGreaterThan(0);
    expect(resultado.movimentos[0].descricao).toBe('Compra');
  });
});
