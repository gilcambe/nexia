import { test, describe, it, expect } from 'node:test';
import { lerDocumento } from '../apps/contabilidade/src/lib/documentos.js';
import { salvarLancamento, lancamentos } from './src/lib/dados.js';

describe('Kernex Contabilidade - Documentos', () => {
  it('deve interpretar texto de nota fiscal de venda como entrada', () => {
    const texto = 'Nota Fiscal de Venda no valor de R$ 1.234,56 em 10/11/2025';
    const sugestao = lerDocumento(texto);
    expect(sugestao.tipo).toBe('receita'); // 'receita' ou 'entrada' conforme api
    expect(sugestao.valor).toBe(1234.56);
    expect(sugestao.data).toBe('2025-11-10');
  });

  it('deve interpretar texto de recibo de fornecedor como despesa', () => {
    const texto = 'Recibo de pagamento ao fornecedor R$ 500,00 dia 15/11/2025';
    const sugestao = lerDocumento(texto);
    expect(sugestao.tipo).toBe('despesa');
    expect(sugestao.valor).toBe(500);
    expect(sugestao.data).toBe('2025-11-15');
  });

  it('deve confirmar a criação de lançamento apenas na empresa escolhida', () => {
    const empresaA = 'emp_123';
    const empresaB = 'emp_456';
    const dados = {
      empresaId: empresaA,
      tipo: 'receita',
      valor: 100,
      data: '2025-11-01',
      descricao: 'Teste',
      categoria: 'venda'
    };
    
    salvarLancamento(dados);
    
    const lancsA = lancamentos(empresaA);
    const lancsB = lancamentos(empresaB);
    
    expect(lancsA.length).toBe(1);
    expect(lancsA[0].empresaId).toBe(empresaA);
    expect(lancsB.length).toBe(0);
  });
});
