import { test, describe, expect } from 'node:test';
import { lerArquivoExtrato } from '../../apps/contabilidade/src/lib/conciliacao.js';

describe('Importação de extratos', () => {
  test('deve processar CSV simples corretamente', () => {
    const csvContent = "Data,Descricao,Valor\n2023-10-01,Compra,100.00\n2023-10-02,Pagamento,-50.00";
    const arquivo = { name: 'extrato.csv', type: 'text/csv', content: csvContent };
    
    const resultado = lerArquivoExtrato(arquivo);
    
    expect(resultado).toHaveLength(2);
    expect(resultado[0].descricao).toBe('Compra');
    expect(resultado[0].valor).toBe(100.00);
  });

  test('deve retornar erro claro para formato desconhecido', () => {
    const arquivo = { name: 'foto.jpg', type: 'image/jpeg', content: '...' };
    
    expect(() => lerArquivoExtrato(arquivo)).toThrow(/Formato de arquivo não suportado/);
  });
});
