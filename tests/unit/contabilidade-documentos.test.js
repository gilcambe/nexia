import { describe, it, expect, beforeEach } from 'node:test';
import { salvarLancamento, lancamentos, salvarEmpresa } from '../../src/lib/dados.js';

// Setup de ambiente para testes (limpar local storage/memoria não é necessário se isolarmos por empresa)
// Usaremos IDs únicos de empresa para cada teste.

describe('Leitura de Documentos (Contabilidade)', () => {
  it('deve interpretar texto de nota fiscal de venda como entrada', () => {
    // Simulação do import que será feito em documentos.js
    const { lerDocumento } = await import('../lib/documentos.js');
    
    const texto = 'Nota fiscal de venda 12345. Valor: R$ 1.234,56. Data: 10/11/2024';
    const sugestao = lerDocumento(texto);
    
    expect(sugestao.tipo).toBe('entrada');
    expect(sugestao.valor).toBe(1234.56);
    expect(sugestao.data).toBe('2024-11-10');
  });

  it('deve interpretar recibo de fornecedor como saída', () => {
    const { lerDocumento } = await import('../lib/documentos.js');
    
    const texto = 'Recibo de pagamento ao fornecedor. Valor R$ 500,00. Data 05-11-2024';
    const sugestao = lerDocumento(texto);
    
    expect(sugestao.tipo).toBe('saída');
    expect(sugestao.valor).toBe(500);
    expect(sugestao.data).toBe('2024-11-05');
  });

  it('deve confirmar e criar 1 lançamento só na empresa escolhida', () => {
    const emp1 = salvarEmpresa({ nome: 'Empresa 1' });
    const emp2 = salvarEmpresa({ nome: 'Empresa 2' });
    
    const { lerDocumento } = await import('../lib/documentos.js');
    const texto = 'Recibo de serviço. Valor: 100,00. Data: 10/10/2024';
    const sugestao = lerDocumento(texto);
    
    // Simula a confirmação na interface
    salvarLancamento({ ...sugestao, empresaId: emp1.id });
    
    const l1 = lancamentos(emp1.id);
    const l2 = lancamentos(emp2.id);
    
    expect(l1.length).toBe(1);
    expect(l1[0].empresaId).toBe(emp1.id);
    expect(l2.length).toBe(0);
  });
});
