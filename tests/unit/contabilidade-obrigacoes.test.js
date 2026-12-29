
import { obrigacoesDoMes } from '../lib/obrigacoes.js';

describe('Contabilidade - Obrigações', () => {
  test('Simples Nacional gera DAS no dia 20', () => {
    const obrs = obrigacoesDoMes('simples', 2025, 5);
    const das = obrs.find(o => o.nome === 'DAS');
    expect(das).toBeDefined();
    expect(das.vencimento).toBe('2025-05-20');
  });

  test('Presumido gera obrigações corretas', () => {
    const obrs = obrigacoesDoMes('presumido', 2025, 5);
    const nomes = obrs.map(o => o.nome);
    expect(nomes).toContain('DCTFWeb');
    expect(nomes).toContain('PIS/COFINS');
  });

  test('Datas caem no mês/ano pedido', () => {
    const obrs = obrigacoesDoMes('simples', 2025, 2);
    obrs.forEach(o => {
      expect(o.vencimento.startsWith('2025-02')).toBe(true);
    });
  });

  test('Regime inválido cai em Simples', () => {
    const obrs = obrigacoesDoMes('inexistente', 2025, 5);
    const nomes = obrs.map(o => o.nome);
    expect(nomes).toContain('DAS');
  });
});
