// apps/contabilidade/src/lib/classificacao.js
// Motor de sugestão de conta contábil. Puro: recebe dados, devolve sugestão,
// sem efeitos colaterais (salvar cabe ao chamador, ex.: dados.js/localStorage).

function normalizar(texto) {
  if (texto == null) return '';
  return String(texto)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove acentos
    .replace(/[^a-z0-9\s]/g, ' ');
}

function extrairRegra(entrada) {
  if (entrada == null) return null;
  if (typeof entrada === 'string') {
    return { conta: entrada, categoria: undefined };
  }
  if (typeof entrada === 'object') {
    return { conta: entrada.conta, categoria: entrada.categoria };
  }
  return null;
}

function sugerirConta(mov, historico, regras) {
  if (!mov) {
    return { conta: undefined, categoria: undefined, confianca: 0 };
  }

  const descricao = mov.descricao || '';
  const contraparte = mov.contraparte || '';
  const texto = normalizar(descricao);

  // 1. Histórico de correções do contador para esta contraparte.
  //    Descrição igual tem prioridade; senão, vale qualquer correção
  //    já registrada para a mesma contraparte.
  if (historico && contraparte && historico[contraparte]) {
    const entradas = historico[contraparte];
    if (entradas[descricao]) {
      const e = entradas[descricao];
      return { conta: e.conta, categoria: e.categoria, confianca: 0.9 };
    }
    const chaves = Object.keys(entradas);
    if (chaves.length > 0) {
      const e = entradas[chaves[0]];
      return { conta: e.conta, categoria: e.categoria, confianca: 0.9 };
    }
  }

  // 2. Regras de palavra-chave (radical sem acento casa com texto com/sem acento).
  if (regras) {
    const pares = Object.entries(regras);
    for (let i = 0; i < pares.length; i++) {
      const regra = extrairRegra(pares[i][1]);
      if (!regra || !regra.conta) continue;
      if (normalizar(pares[i][0]) && texto.includes(normalizar(pares[i][0]))) {
        return { conta: regra.conta, categoria: regra.categoria, confianca: 1 };
      }
    }
  }

  // 3. Sem regra e sem histórico: confiança zero.
  return { conta: undefined, categoria: undefined, confianca: 0 };
}

function aprender(historico, correcao) {
  if (!historico || !correcao) return;
  const mov = correcao.movimentacao;
  if (!mov || !mov.contraparte) return;
  if (!historico[mov.contraparte]) {
    historico[mov.contraparte] = {};
  }
  historico[mov.contraparte][mov.descricao || ''] = {
    conta: correcao.conta,
    categoria: correcao.categoria
  };
}

module.exports = { sugerirConta, aprender };
