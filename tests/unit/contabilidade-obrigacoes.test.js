import { describe, it, expect } from 'node:test';
import { obrigacoesDoMes } from '../apps/contabilidade/src/lib/obrigacoes.js';

describe('Obrigações Contábeis', () => {
  it('deve gerar DAS no dia 20 para Simples Nacional', () => {
    const obrs = obrigacoesDoMes('simples', 2024, 5);
    const das = obrs.find(o => o.nome === 'DAS');
    expect(das).toBeDefined();
    expect(das.vencimento).toBe('2024-05-20');
  });

  it('deve gerar obrigações de Lucro Presumido', () => {
    const obrs = obrigacoesDoMes('presumido', 2024, 5);
    expect(obrs.some(o => o.nome === 'PIS/COFINS')).toBe(true);
    expect(obrs.some(o => o.nome === 'DARF IRPJ/CSLL')).toBe(true);
  });

  it('deve manter todas as datas dentro do mês/ano pedido', () => {
    const obrs = obrigacoesDoMes('simples', 2024, 2);
    obrs.forEach(o => {
      expect(o.vencimento.startsWith('2024-02')).toBe(true);
    });
  });

  it('regime inválido deve cair em Simples Nacional', () => {
    const obrs = obrigacoesDoMes('desconhecido', 2024, 5);
    expect(obrs.some(o => o.nome === 'DAS')).toBe(true);
  });
});
