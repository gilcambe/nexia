/**
 * Regras de obrigações fiscais do KERNEX Contabilidade.
 * Puro ESM sem dependências de DOM.
 */

export function obrigacoesDoMes(regime, ano, mes) {
  const reg = regime === 'presumido' ? 'presumido' : 'simples';
  const a = Number(ano) || new Date().getFullYear();
  const mNum = Number(mes) || new Date().getMonth() + 1;
  const m = String(mNum).padStart(2, '0');
  const ultDiaNum = new Date(Date.UTC(a, mNum, 0)).getUTCDate();

  const fmtData = (dia) => {
    const d = Math.min(dia, ultDiaNum);
    return `${a}-${m}-${String(d).padStart(2, '0')}`;
  };

  if (reg === 'presumido') {
    return [
      {
        nome: 'DCTFWeb',
        vencimento: fmtData(15),
        descricao: 'Declaração de Débitos e Créditos Tributários Federais Previdenciários (modelo)',
      },
      {
        nome: 'FGTS Digital',
        vencimento: fmtData(20),
        descricao: 'Recolhimento mensal do FGTS (modelo)',
      },
      {
        nome: 'PIS/COFINS',
        vencimento: fmtData(25),
        descricao: 'DARF PIS e COFINS sobre faturamento (modelo)',
      },
      {
        nome: 'DARF IRPJ/CSLL',
        vencimento: fmtData(ultDiaNum),
        descricao: 'DARF IRPJ e CSLL apuração trimestral (modelo)',
      },
    ];
  }

  // Simples Nacional (padrão inclusive para regime inválido)
  return [
    {
      nome: 'eSocial',
      vencimento: fmtData(7),
      descricao: 'Folha de pagamento e eventos de eSocial (modelo)',
    },
    {
      nome: 'DCTFWeb',
      vencimento: fmtData(15),
      descricao: 'Declaração de Débitos e Créditos Tributários Federais (modelo)',
    },
    {
      nome: 'DAS',
      vencimento: fmtData(20),
      descricao: 'Documento de Arrecadação do Simples Nacional (modelo)',
    },
    {
      nome: 'FGTS Digital',
      vencimento: fmtData(20),
      descricao: 'Recolhimento mensal do FGTS (modelo)',
    },
  ];
}
