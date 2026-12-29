import { test, describe, it, expect } from 'node:test';
import { lerDocumento } from '../../apps/contabilidade/src/lib/documentos.js';
import { salvarLancamento, lancamentos, apagarLancamento } from '../../src/lib/dados.js';

describe('Documentos Contábeis', () => {
  it('deve interpretar um documento simples', () => {
    const texto = 'Nota Fiscal de venda - R$ 1.234,56 em 10/11/2026';
    const sugestao = lerDocumento(texto);
    
    expect(sugestao.valor).toBe(1234.56);
    expect(sugestao.data).toBe('2026-11-10');
    expect(sugestao.tipo).toBe('entrada');
  });

  it('deve identificar saída em recibo de fornecedor', () => {
    const texto = 'Recibo de pagamento ao fornecedor R$ 500,00 15-11-2026';
    const sugestao = lerDocumento(texto);
    
    expect(sugestao.valor).toBe(500.00);
    expect(sugestao.tipo).toBe('saida');
  });

  it('confirmar deve criar um lançamento apenas na empresa correta', () => {
    const empresaIdA = 'emp_teste_a';
    const empresaIdB = 'emp_teste_b';
    const sugestao = { tipo: 'entrada', valor: 100, data: '2026-11-10', categoria: 'venda' };
    
    salvarLancamento({ ...sugestao, empresaId: empresaIdA });
    
    const lancsA = lancamentos(empresaIdA);
    const lancsB = lancamentos(empresaIdB);
    
    expect(lancsA.length).toBe(1);
    expect(lancsB.length).toBe(0);
    
    // Limpeza
    apagarLancamento(lancsA[0].id);
  });
});
