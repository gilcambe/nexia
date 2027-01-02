// apps/contabilidade/src/lib/classificacao.js
// Motor puro de sugestão de conta contábil.
// Regras: palavra-chave → conta reduzida.
// Histórico: correções já feitas pelo contador (contraparte/descrição).

function normalizar(texto) {
  if (texto == null) return "";
  return String(texto)
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function palavraChaveCasou(palavra, texto) {
  if (!palavra) return false;
  return texto.includes(normalizar(palavra));
}

export function sugerirConta(mov, historico, regras) {
  const movimento = mov || {};
  const texto = normalizar(
    `${movimento.descricao || ""} ${movimento.contraparte || ""}`
  );

  // 1) Regras do contador (palavra-chave → conta reduzida)
  for (const regra of regras || []) {
    if (!regra || !regra.palavra) continue;
    if (palavraChaveCasou(regra.palavra, texto)) {
      return {
        conta: regra.conta ?? null,
        categoria: regra.categoria ?? null,
        confianca: 0.85
      };
    }
  }

  // 2) Histórico de correções (contraparte igual, ou descrição igual)
  const contraparte = normalizar(movimento.contraparte);
  const descricao = normalizar(movimento.descricao);

  for (const item of historico || []) {
    if (!item) continue;
    if (
      contraparte &&
      item.contraparte &&
      normalizar(item.contraparte) === contraparte
    ) {
      return {
        conta: item.conta ?? null,
        categoria: item.categoria ?? null,
        confianca: 0.75
      };
    }
    if (
      descricao &&
      item.descricao &&
      normalizar(item.descricao) === descricao
    ) {
      return {
        conta: item.conta ?? null,
        categoria: item.categoria ?? null,
        confianca: 0.7
      };
    }
  }

  // 3) Sem regra nem histórico correspondente: sem sugestão
  return { conta: null, categoria: null, confianca: 0 };
}

export function aprender(historico, correcao) {
  if (!correcao) return historico || [];
  const entrada = {
    contraparte: correcao.contraparte || null,
    descricao: correcao.descricao || null,
    conta: correcao.conta || null,
    categoria: correcao.categoria || null
  };
  return [...(historico || []), entrada];
}
