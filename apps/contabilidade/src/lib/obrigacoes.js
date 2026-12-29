/**
 * Lógica das obrigações fiscais do KERNEX Contabilidade.
 * Puro ESM (sem DOM), testável no Node.
 */

export function obrigacoesDoMes(regime, ano, mes) {
  const r = (regime === 'presumido') ? 'presumido' : 'simples';
  const dataBase = `${ano}-${String(mes).padStart(2, '0')}`;
  
  const lista = [];

  if (r === 'simples') {
    lista.push({ nome: 'DAS Simples Nacional', vencimento: `${dataBase}-20`, descricao: 'Guia de pagamento unificado do Simples Nacional.' });
    lista.push({ nome: 'GFIP/eSocial', vencimento: `${dataBase}-07`, descricao: 'Informações previdenciárias e trabalhistas.' });
  } else {
    lista.push({ nome: 'DARF IRPJ/CSLL', vencimento: `${dataBase}-30`, descricao: 'Impostos trimestrais (estimativa mensal).' });
    lista.push({ nome: 'DARF PIS/COFINS', vencimento: `${dataBase}-25`, descricao: 'Contribuições sociais.' });
    lista.push({ nome: 'DCTFWeb/eSocial', vencimento: `${dataBase}-15`, descricao: 'Declaração de débitos e créditos.' });
  }

  return lista;
}
