// Obrigações fiscais do mês por regime. As datas são os vencimentos PADRÃO de cada
// obrigação; feriados podem antecipar e quem confirma e entrega é o contador.
// Função pura (sem tela nem banco): dá para testar no node.
// `mes` é 1-based (1 = janeiro).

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
      { nome: 'DCTFWeb', vencimento: fmtData(15), descricao: 'Declaração de débitos e créditos tributários federais previdenciários.' },
      { nome: 'FGTS Digital', vencimento: fmtData(20), descricao: 'Recolhimento mensal do FGTS dos empregados.' },
      { nome: 'PIS/COFINS', vencimento: fmtData(25), descricao: 'DARF de PIS e COFINS sobre o faturamento.' },
      { nome: 'DARF IRPJ/CSLL', vencimento: fmtData(ultDiaNum), descricao: 'IRPJ e CSLL da apuração trimestral.' },
    ];
  }

  // Simples Nacional (padrão, inclusive para regime desconhecido).
  return [
    { nome: 'eSocial', vencimento: fmtData(7), descricao: 'Folha de pagamento e eventos do eSocial.' },
    { nome: 'DCTFWeb', vencimento: fmtData(15), descricao: 'Declaração de débitos e créditos tributários federais.' },
    { nome: 'DAS', vencimento: fmtData(20), descricao: 'Documento de arrecadação do Simples Nacional.' },
    { nome: 'FGTS Digital', vencimento: fmtData(20), descricao: 'Recolhimento mensal do FGTS dos empregados.' },
  ];
}

// Chave única de uma obrigação de uma empresa num mês — usada para marcar "feito".
export const chaveObrigacao = (empresaId, ano, mes, nome) =>
  `${empresaId}|${ano}-${String(mes).padStart(2, '0')}|${nome}`;
