// prumo/painel-exec.js - Núcleo de cálculos do Painel Financeiro (funções puras)

const NOMES_MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function getFiltrosPadrao() {
  const agora = new Date();
  return {
    ano: agora.getFullYear(),
    mes: agora.getMonth() + 1,
    categoria: null,
    cartao: null,
  };
}

function filtrarTransacoes(transacoes, filtros = {}) {
  const lista = Array.isArray(transacoes) ? transacoes : [];
  const { ano, mes, categoria, cartao } = Object.assign({}, getFiltrosPadrao(), filtros);

  return lista.filter((t) => {
    if (!t || !t.data) return false;
    const [tAno, tMes] = t.data.split('-').map(Number);

    if (ano && tAno !== Number(ano)) return false;
    if (mes && tMes !== Number(mes)) return false;
    if (categoria && t.categoria !== categoria) return false;
    if (cartao && t.cartao !== cartao) return false;

    return true;
  });
}

function calcularTotais(transacoesFiltradas) {
  const lista = Array.isArray(transacoesFiltradas) ? transacoesFiltradas : [];
  let entradas = 0;
  let saidas = 0;

  for (const t of lista) {
    const val = Number(t.valor) || 0;
    if (t.tipo === 'entrada') {
      entradas += val;
    } else if (t.tipo === 'saida') {
      saidas += val;
    }
  }

  const saldo = entradas - saidas;
  const pctPoupada = entradas > 0 ? Number(((saldo / entradas) * 100).toFixed(2)) : 0;

  return {
    entradas: Number(entradas.toFixed(2)),
    saidas: Number(saidas.toFixed(2)),
    saldo: Number(saldo.toFixed(2)),
    pctPoupada: pctPoupada < 0 ? 0 : pctPoupada,
  };
}

function calcularEvolucao12Meses(transacoes, anoRef, mesRef) {
  const lista = Array.isArray(transacoes) ? transacoes : [];
  const agora = new Date();
  let ano = anoRef || agora.getFullYear();
  let mes = mesRef || (agora.getMonth() + 1);

  const resultado = [];

  // Gera os últimos 12 meses até (ano, mes)
  for (let i = 11; i >= 0; i--) {
    let m = mes - i;
    let a = ano;
    while (m <= 0) {
      m += 12;
      a -= 1;
    }
    while (m > 12) {
      m -= 12;
      a += 1;
    }

    const mesStr = String(m).padStart(2, '0');
    const prefixo = `${a}-${mesStr}`;

    const txsMes = lista.filter((t) => t && t.data && t.data.startsWith(prefixo));
    const totais = calcularTotais(txsMes);

    resultado.push({
      ano: a,
      mes: m,
      mesNome: `${NOMES_MESES[m - 1]}/${String(a).slice(-2)}`,
      entradas: totais.entradas,
      saidas: totais.saidas,
      saldo: totais.saldo,
    });
  }

  return resultado;
}

function calcularRankingCategorias(transacoesFiltradas, topN = 10) {
  const lista = Array.isArray(transacoesFiltradas) ? transacoesFiltradas : [];
  const saidas = lista.filter((t) => t && t.tipo === 'saida');
  
  const mapa = {};
  let totalGeral = 0;

  for (const t of saidas) {
    const cat = t.categoria || 'Outros';
    const val = Number(t.valor) || 0;
    mapa[cat] = (mapa[cat] || 0) + val;
    totalGeral += val;
  }

  const ranking = Object.keys(mapa).map((cat) => {
    const total = mapa[cat];
    const pctDoTotal = totalGeral > 0 ? Number(((total / totalGeral) * 100).toFixed(2)) : 0;
    return {
      categoria: cat,
      total: Number(total.toFixed(2)),
      pctDoTotal,
    };
  });

  ranking.sort((a, b) => b.total - a.total);

  return ranking.slice(0, topN);
}

function calcularComparativo(transacoes, anoRef, mesRef) {
  const lista = Array.isArray(transacoes) ? transacoes : [];
  const agora = new Date();
  const ano = anoRef || agora.getFullYear();
  const mes = mesRef || (agora.getMonth() + 1);

  // Mês atual
  const txsAtual = filtrarTransacoes(lista, { ano, mes });
  const atual = calcularTotais(txsAtual);

  // Mês anterior
  let anoAnt = ano;
  let mesAnt = mes - 1;
  if (mesAnt <= 0) {
    mesAnt = 12;
    anoAnt -= 1;
  }
  const txsAnterior = filtrarTransacoes(lista, { ano: anoAnt, mes: mesAnt });
  const anterior = calcularTotais(txsAnterior);

  // Mesmo mês ano passado
  const txsAnoPassado = filtrarTransacoes(lista, { ano: ano - 1, mes });
  const mesmoMesAnoPassado = calcularTotais(txsAnoPassado);

  return {
    atual,
    anterior,
    mesmoMesAnoPassado,
  };
}

function calcularSemafors(totais = {}, categoriasMedia = [], cartoesGasto = [], limitesCartoes = {}) {
  const t = Object.assign({ entradas: 0, saldo: 0, pctPoupada: 0 }, totais);

  // Saldo: verde > 0, amarelo entre -0.05*entradas e 0, vermelho < -0.05*entradas
  let saldoStatus = 'verde';
  const limiteNegativo = -0.05 * t.entradas;
  if (t.saldo < 0) {
    if (t.saldo >= limiteNegativo) {
      saldoStatus = 'amarelo';
    } else {
      saldoStatus = 'vermelho';
    }
  }

  // PctPoupada: verde >= 20, amarelo 5-20, vermelho < 5
  let pctStatus = 'verde';
  if (t.pctPoupada < 5) {
    pctStatus = 'vermelho';
  } else if (t.pctPoupada < 20) {
    pctStatus = 'amarelo';
  }

  // Categorias: verde <= 1.10*media, amarelo 1.10 < x <= 1.30*media, vermelho > 1.30*media
  const categoriasRes = (Array.isArray(categoriasMedia) ? categoriasMedia : []).map((c) => {
    const gasto = Number(c.gastoAtual ?? c.gasto ?? 0);
    const media = Number(c.media ?? 0);
    let status = 'verde';
    if (media > 0) {
      const razao = gasto / media;
      if (razao > 1.30) {
        status = 'vermelho';
      } else if (razao > 1.10) {
        status = 'amarelo';
      }
    }
    return {
      categoria: c.categoria,
      status,
    };
  });

  // Cartões: verde/amarelo/vermelho baseado em limite definido
  const cartoesRes = (Array.isArray(cartoesGasto) ? cartoesGasto : []).map((card) => {
    const nome = card.cartao;
    const gasto = Number(card.gasto || 0);
    const limite = Number(limitesCartoes[nome] || 0);

    let status = 'verde';
    if (limite > 0) {
      const uso = gasto / limite;
      if (uso > 1.0) {
        status = 'vermelho';
      } else if (uso > 0.80) {
        status = 'amarelo';
      }
    }
    return {
      cartao: nome,
      status,
    };
  });

  return {
    saldo: saldoStatus,
    pctPoupada: pctStatus,
    categorias: categoriasRes,
    cartoes: cartoesRes,
  };
}

function gerarInsights(totais, evolucao, ranking, comparativo, semafors) {
  const conclusoes = [];
  const riscos = [];
  const oportunidades = [];
  const recomendacoes = [];

  const t = totais || {};
  const s = semafors || {};

  if (t.saldo < 0 || s.saldo === 'vermelho') {
    riscos.push('Atenção: saldo negativo no período, indicando déficit financeiro.');
    recomendacoes.push('Reveja os gastos essenciais e corte despesas supérfluas para equilibrar o orçamento.');
  } else {
    conclusoes.push('As finanças fecharam o período no azul.');
  }

  if (t.pctPoupada < 5 || s.pctPoupada === 'vermelho') {
    oportunidades.push('O percentual de poupança está abaixo de 5%. Há grande oportunidade de melhorar a reserva financeira.');
    recomendacoes.push('Tente destinar pelo menos 10% a 20% da sua renda para investimentos ou poupança.');
  } else if (t.pctPoupada >= 20) {
    conclusoes.push('Excelente taxa de poupança acima de 20% da entrada.');
  }

  if (Array.isArray(s.categorias)) {
    for (const cat of s.categorias) {
      if (cat.status === 'vermelho') {
        riscos.push(`A categoria ${cat.categoria} está com gastos muito acima da média recente.`);
        recomendacoes.push(`Estabeleça um teto de gastos para ${cat.categoria} no próximo mês.`);
      }
    }
  }

  if (Array.isArray(s.cartoes)) {
    for (const card of s.cartoes) {
      if (card.status === 'vermelho') {
        riscos.push(`O cartão ${card.cartao} ultrapassou o limite estabelecido.`);
        recomendacoes.push(`Evite novas compras no cartão ${card.cartao} até a próxima fatura.`);
      }
    }
  }

  if (conclusoes.length === 0) conclusoes.push('Suas finanças estão estáveis no período analisado.');
  if (riscos.length === 0) riscos.push('Nenhum risco financeiro crítico detectado no momento.');
  if (oportunidades.length === 0) oportunidades.push('Mantenha o acompanhamento regular para identificar novas oportunidades.');
  if (recomendacoes.length === 0) recomendacoes.push('Continue registrando todas as transações para maior precisão.');

  return { conclusoes, riscos, oportunidades, recomendacoes };
}

function verificarDadosInsuficientes(transacoes) {
  const lista = Array.isArray(transacoes) ? transacoes : [];
  if (lista.length < 60) return true;

  const mesesDistintos = new Set();
  for (const t of lista) {
    if (t && t.data && typeof t.data === 'string' && t.data.length >= 7) {
      mesesDistintos.add(t.data.slice(0, 7));
    }
  }

  return mesesDistintos.size < 2;
}

module.exports = {
  getFiltrosPadrao,
  filtrarTransacoes,
  calcularTotais,
  calcularEvolucao12Meses,
  calcularRankingCategorias,
  calcularComparativo,
  calcularSemafors,
  gerarInsights,
  verificarDadosInsuficientes,
};
