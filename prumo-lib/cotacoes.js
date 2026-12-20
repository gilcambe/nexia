'use strict';

/**
 * Processa proventos anunciados (ex.: Yahoo events=div) e monta lançamentos
 * de receita prevista para cada ativo da carteira.
 *
 * Regras:
 * - Um lançamento por ativo com provento: valor = quantidade na carteira x valor por cota.
 * - Id determinístico = `${ativo}-${dataPagamento}`, para não duplicar se rodar de novo.
 * - Ativo sem provento: ignora (não inventa dado).
 * - Entrada inválida: lança erro com mensagem contendo 'Inválido'.
 */
function validarEntrada(carteira, proventos) {
  if (!Array.isArray(carteira)) {
    throw new Error('Inválido: carteira deve ser um array.');
  }
  if (!Array.isArray(proventos)) {
    throw new Error('Inválido: proventos deve ser um array.');
  }
}

function processarProventos(carteira, proventosYahoo) {
  validarEntrada(carteira, proventosYahoo);

  const proventoPorAtivo = new Map();
  for (const p of proventosYahoo) {
    if (!p || !p.ativo) continue;
    if (!proventoPorAtivo.has(p.ativo)) {
      proventoPorAtivo.set(p.ativo, p);
    }
  }

  const lancamentos = [];
  for (const a of carteira) {
    if (!a || !a.ativo) continue;
    const p = proventoPorAtivo.get(a.ativo);
    if (!p || p.valor == null || p.dataPagamento == null) continue;

    const qtd = Number(a.qtd) || 0;
    const valorPorCota = Number(p.valor) || 0;
    const valor = Math.round((qtd * valorPorCota) * 100) / 100;

    lancamentos.push({
      id: `${a.ativo}-${p.dataPagamento}`,
      ativo: a.ativo,
      dataPagamento: p.dataPagamento,
      valor,
      tipo: 'receita',
      categoria: 'Proventos',
      origem: 'provento',
      descricao: `Provento de ${a.ativo}`
    });
  }

  return lancamentos;
}

module.exports = { processarProventos };
