/**
 * Lógica de obrigações contábeis.
 * Puro ESM.
 */

export function obrigacoesDoMes(regime, ano, mes) {
  const m = String(mes).padStart(2, '0');
  const d = (dia) => `${ano}-${m}-${String(dia).padStart(2, '0')}`;
  
  const obrigações = [
    { nome: 'FGTS', vencimento: d(7), descricao: 'Guia de Recolhimento do FGTS' },
    { nome: 'eSocial', vencimento: d(15), descricao: 'Envio das informações da folha' }
  ];

  if (regime === 'presumido') {
    obrigações.push({ nome: 'PIS/COFINS', vencimento: d(25), descricao: 'Pagamento das contribuições PIS e COFINS' });
  } else {
    // Simples Nacional (regra padrão)
    obrigações.push({ nome: 'DAS', vencimento: d(20), descricao: 'Documento de Arrecadação do Simples Nacional' });
  }

  return obrigações;
}

export function statusObrigacao(feito, vencimento, hoje = new Date().toISOString().slice(0, 10)) {
  if (feito) return 'feito';
  if (vencimento < hoje) return 'vencido';
  return 'a-vencer';
}
