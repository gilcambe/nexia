/**
 * Motor de classificação para KERNEX Contabilidade
 * Baseado no histórico de correções do contador e regras de palavra-chave
 */

export function sugerirConta(mov, historico = [], regras = []) {
  // 1. Tentar por histórico (contraparte + descrição exata)
  const matchHistorico = historico.find(h => 
    h.contraparte === mov.contraparte && h.descricao === mov.descricao
  );
  if (matchHistorico) {
    return { conta: matchHistorico.conta, categoria: matchHistorico.categoria, confianca: 0.9 };
  }

  // 2. Tentar por palavra-chave (regras)
  const matchRegra = regras.find(r => 
    mov.descricao.toLowerCase().includes(r.palavraChave.toLowerCase())
  );
  if (matchRegra) {
    return { conta: matchRegra.conta, categoria: matchRegra.categoria, confianca: 0.7 };
  }

  // 3. Sem sugestão forte
  return { conta: null, categoria: null, confianca: 0.1 };
}

export function aprender(historico, novaCorrecao) {
  const index = historico.findIndex(h => 
    h.contraparte === novaCorrecao.contraparte && h.descricao === novaCorrecao.descricao
  );

  if (index >= 0) {
    historico[index] = { ...novaCorrecao };
  } else {
    historico.push(novaCorrecao);
  }
  return historico;
}
