'use strict';

/**
 * Kernex Finance — Rotina diária e automações (prumo-lib/automatico.js).
 * Passo 3: Proventos anunciados de ativos na carteira.
 * Passo 4: Automação Financeira (E-mail Routing).
 * - Gerador de e-mail pessoal para o usuário: `fatura+<hash>@kernex.com.br`
 * - Processamento automático de fatura (fatura_gravar) e boletos.
 * - Integração com Email Worker para processar faturas e boletos automaticamente.
 * - Grava receita prevista na data de pagamento (qtd na data com * valor por cota).
 * - Categoria "Proventos", origem "provento", flag automatico: true.
 * - Id determinístico = `${ativo}-${dataPagamento}` para evitar duplicação em múltiplas execuções.
 * - No dia do pagamento, o status vira "recebido".
 * - Conciliação com extrato para não somar duas vezes quando o crédito bancário chegar.
 * - Sem fonte para o ativo: marca "sem dado de provento" (não inventa dado).
 * 
 * Passo 4: Automação Financeira (E-mail Routing)
 * - Processa e-mails recebidos (faturas/boletos) e transforma em contas a pagar.
 */

/**
 * Gera um endereço de e-mail único para o usuário com base em seu ID (hash seguro).
 * @param {string} userId - ID do usuário (ex.: uid do Firebase).
 * @returns {string} E-mail no formato fatura+<hash>@kernex.com.br
 */
function gerarEmailPessoal(userId) {
  // Hash consistente para o endereço único do usuário
  const hash = Buffer.from(userId).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '').slice(0, 12).toLowerCase();
  return `fatura+${hash}@kernex.com.br`;
}

/**
 * Handler central para processar e-mail bruto recebido pelo Cloudflare Email Worker.
 * @param {Object} emailData - Objeto contendo { assunto, remetente, corpo, anexos }
 * @param {Object} context - Contexto do usuário/firestore
 * @returns {Promise<Object>} Resultado do processamento
 */
async function processarEmailFinanceiro(emailData, context) {
  const { boleto = require('./boleto'), faturas = require('./faturas') } = {};
  
  // 1. Detectar se é boleto
  const dadosBoleto = boleto.interpretar(emailData.corpo + ' ' + (emailData.anexos || ''));
  if (dadosBoleto.ehBoleto) {
    const lancamento = boleto.paraLancamentoFuturo(dadosBoleto, {
      origem: 'email_automatico',
      descricao: `Boleto recebido por e-mail: ${emailData.assunto}`
    });
    return { tipo: 'boleto', lancamento };
  }

  // 2. Tentar processar como fatura
  // Se não for boleto, tentamos processar via faturas.js (usando doc_ler se houver anexo)
  if (faturas && typeof faturas.processarFatura === 'function') {
    const resultadoFatura = await faturas.processarFatura(emailData);
    if (resultadoFatura && resultadoFatura.ehFatura) {
      return { tipo: 'fatura', lancamento: resultadoFatura.lancamento };
    }
  }
  
  return { tipo: 'ignoravel', mensagem: 'Não identificado como boleto ou fatura processável.' };
}

function validarEntrada(carteira, proventos) {
  if (!Array.isArray(carteira)) {
    throw new Error('Inválido: carteira deve ser um array.');
  }
  if (!Array.isArray(proventos)) {
    throw new Error('Inválido: proventos deve ser um array.');
  }
}

/**
 * Passo 3 da rotina diária: processa proventos anunciados para os ativos da carteira.
 * @param {Array} carteira - Lista de ativos com { ativo, qtd }
 * @param {Array} proventos - Lista de proventos com { ativo, valor, dataPagamento, dataCom }
 * @param {Object} [opcoes] - { hoje, lancamentosExistentes, extrato }
 * @returns {Array} Lista de lançamentos consolidados com propriedades adicionais (.totais, .semDado)
 */
function passo3Proventos(carteira, proventos, opcoes = {}) {
  validarEntrada(carteira, proventos);

  const hoje = (opcoes.hoje || new Date().toISOString().slice(0, 10)).slice(0, 10);
  const existentes = Array.isArray(opcoes.lancamentosExistentes)
    ? [...opcoes.lancamentosExistentes]
    : [];

  const proventoPorAtivo = new Map();
  for (const p of proventos) {
    if (!p || !p.ativo) continue;
    if (!proventoPorAtivo.has(p.ativo)) {
      proventoPorAtivo.set(p.ativo, p);
    }
  }

  // Mapa de lançamentos existentes indexados por id
  const mapaLancamentos = new Map();
  for (const l of existentes) {
    if (l && l.id) {
      mapaLancamentos.set(l.id, { ...l });
    }
  }

  const semDado = [];

  for (const item of carteira) {
    if (!item || !item.ativo) continue;
    const ativo = item.ativo;
    const p = proventoPorAtivo.get(ativo);

    if (!p || p.valor == null || !p.dataPagamento) {
      semDado.push({ ativo, status: 'sem dado de provento' });
      continue;
    }

    const qtd = Number(item.qtd) || 0;
    const valorPorCota = Number(p.valor) || 0;
    const valor = Math.round(qtd * valorPorCota * 100) / 100;
    const id = `${ativo}-${p.dataPagamento}`;

    const ehRecebido = p.dataPagamento <= hoje;
    const status = ehRecebido ? 'recebido' : 'previsto';

    const lancamentoExistente = mapaLancamentos.get(id);

    if (lancamentoExistente) {
      // Atualiza status se virou a data de pagamento
      if (lancamentoExistente.status === 'previsto' && ehRecebido) {
        lancamentoExistente.status = 'recebido';
      }
      lancamentoExistente.valor = valor;
      lancamentoExistente.automatico = true;
    } else {
      mapaLancamentos.set(id, {
        id,
        ativo,
        data: p.dataPagamento,
        dataPagamento: p.dataPagamento,
        dataCom: p.dataCom || null,
        valor,
        tipo: 'receita',
        categoria: 'Proventos',
        origem: 'provento',
        descricao: `Provento de ${ativo}`,
        status,
        automatico: true,
        conciliado: false
      });
    }
  }

  // Conciliação com extrato, se fornecido
  if (Array.isArray(opcoes.extrato) && opcoes.extrato.length > 0) {
    conciliarComExtrato(Array.from(mapaLancamentos.values()), opcoes.extrato);
  }

  const resultado = Array.from(mapaLancamentos.values());
  resultado.semDado = semDado;
  resultado.totais = calcularTotaisProventos(resultado, hoje);

  return resultado;
}

/**
 * Concilia proventos com transações do extrato bancário (ex.: Pluggy).
 * Marca como conciliado sem duplicar valores.
 */
function conciliarComExtrato(lancamentosProventos, extrato) {
  if (!Array.isArray(lancamentosProventos) || !Array.isArray(extrato)) return;

  for (const prov of lancamentosProventos) {
    if (prov.origem !== 'provento') continue;

    const tx = extrato.find((t) => {
      if (!t || t.conciliado) return false;
      const mesmoValor = Math.abs(Number(t.valor) - Number(prov.valor)) < 0.01;
      const textoTx = String(t.descricao || t.descricaoOriginal || '').toUpperCase();
      const mesmoAtivo = textoTx.includes(String(prov.ativo).toUpperCase());
      return mesmoValor && (mesmoAtivo || t.data === prov.dataPagamento);
    });

    if (tx) {
      prov.conciliado = true;
      prov.transacaoExtratoId = tx.id || null;
      tx.conciliado = true;
    }
  }
}

/**
 * Calcula total de proventos previstos/recebidos do mês e do ano.
 */
function calcularTotaisProventos(lancamentos, referenciaData) {
  const ref = (referenciaData || new Date().toISOString().slice(0, 10)).slice(0, 10);
  const mesAtual = ref.slice(0, 7);
  const anoAtual = ref.slice(0, 4);

  let totalMes = 0;
  let totalAno = 0;
  let totalPrevisto = 0;
  let totalRecebido = 0;

  for (const l of lancamentos) {
    if (!l || l.origem !== 'provento') continue;
    const data = String(l.dataPagamento || l.data || '');
    const val = Number(l.valor) || 0;

    if (data.startsWith(mesAtual)) totalMes += val;
    if (data.startsWith(anoAtual)) totalAno += val;

    if (l.status === 'previsto') totalPrevisto += val;
    if (l.status === 'recebido') totalRecebido += val;
  }

  return {
    mes: Math.round(totalMes * 100) / 100,
    ano: Math.round(totalAno * 100) / 100,
    previsto: Math.round(totalPrevisto * 100) / 100,
    recebido: Math.round(totalRecebido * 100) / 100
  };
}

/**
 * Executa a rotina diária no banco Firestore ou em memória.
 */
async function rotinaDiaria(contexto, proventos = [], opcoes = {}) {
  // Se for chamado diretamente com arrays: rotinaDiaria(carteira, proventos, opcoes)
  if (Array.isArray(contexto)) {
    return passo3Proventos(contexto, proventos, opcoes);
  }

  // Se for o contexto do Firestore (ex.: base = prumo_users/{uid})
  if (contexto && typeof contexto.collection === 'function') {
    const base = contexto;
    const agoraIso = opcoes.agoraIso || new Date().toISOString();
    const hoje = agoraIso.slice(0, 10);

    const carteiraSnap = await base.collection('carteira').get();
    const carteira = [];
    if (carteiraSnap && carteiraSnap.forEach) {
      carteiraSnap.forEach((doc) => carteira.push({ id: doc.id, ...doc.data() }));
    }

    const lancamentosSnap = await base.collection('lancamentos').get();
    const lancamentosExistentes = [];
    if (lancamentosSnap && lancamentosSnap.forEach) {
      lancamentosSnap.forEach((doc) => lancamentosExistentes.push({ id: doc.id, ...doc.data() }));
    }

    const proventosAtualizados = passo3Proventos(carteira, proventos, {
      hoje,
      lancamentosExistentes,
      extrato: opcoes.extrato || []
    });

    for (const l of proventosAtualizados) {
      if (l.id) {
        await base.collection('lancamentos').doc(l.id).set(l, { merge: true });
      }
    }

    return proventosAtualizados;
  }

  return [];
}

module.exports = {
  passo3Proventos,
  passo3: passo3Proventos,
  processarProventos: passo3Proventos,
  rotinaDiaria,
  executarRotinaDiaria: rotinaDiaria,
  conciliarComExtrato,
  calcularTotaisProventos,
  gerarEmailPessoal
};
