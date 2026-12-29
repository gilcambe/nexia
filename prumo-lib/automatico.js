'use strict';

/**
 * Kernex Finance — Rotina diária e automações (prumo-lib/automatico.js).
 * Passo 3: Proventos anunciados de ativos na carteira.
 * - Grava receita prevista na data de pagamento (qtd na data com * valor por cota).
 * - Categoria "Proventos", origem "provento", flag automatico: true.
 * - Id determinístico = `${ativo}-${dataPagamento}` para evitar duplicação em múltiplas execuções.
 * - No dia do pagamento, o status vira "recebido".
 * - Conciliação com extrato para não somar duas vezes quando o crédito bancário chegar.
 * - Sem fonte para o ativo: marca "sem dado de provento" (não inventa dado).
 */

const crypto = typeof require !== 'undefined' ? require('crypto') : null;
let boletoLib = null;
try {
  boletoLib = require('./boleto');
} catch (_) {
  // Boleto carregado sob demanda se disponível globalmente
}

function hashCodigo(codigo) {
  const str = String(codigo || '').trim();
  if (crypto && crypto.createHash) {
    return crypto.createHash('sha256').update(str).digest('hex');
  }
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h) + str.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h).toString(16).padStart(16, '0');
}

function gerarCodigoAleatorio(tamanho = 16) {
  if (crypto && crypto.randomBytes) {
    return crypto.randomBytes(Math.ceil(tamanho / 2)).toString('hex').slice(0, tamanho);
  }
  return (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).slice(0, tamanho);
}

function extrairCodigoEmail(destinatario) {
  if (!destinatario || typeof destinatario !== 'string') return null;
  const m = destinatario.match(/fatura\+([a-zA-Z0-9_-]+)@/i);
  return m ? m[1] : null;
}

function gerarEnderecoEmail(codigo, dominio = 'kernex.com.br') {
  return `fatura+${codigo}@${dominio}`;
}

/**
 * Obtém ou cria o endereço de e-mail exclusivo para captura de faturas e boletos do usuário.
 * Salva o hash na coleção global 'prumo_email_captura' para busca rápida e segura.
 */
async function obterOuCriarEnderecoEmail(base, deps = {}, opcoes = {}) {
  if (!base || typeof base.collection !== 'function') return null;
  const dominio = opcoes.dominio || 'kernex.com.br';
  const configDoc = await base.collection('config').doc('email_fatura').get();

  if (configDoc && configDoc.exists && configDoc.data() && configDoc.data().codigo) {
    const dados = configDoc.data();
    return {
      codigo: dados.codigo,
      email: dados.email || gerarEnderecoEmail(dados.codigo, dominio),
      hash: dados.hash || hashCodigo(dados.codigo),
      criado_em: dados.criado_em || null
    };
  }

  const codigo = gerarCodigoAleatorio(16);
  const hash = hashCodigo(codigo);
  const email = gerarEnderecoEmail(codigo, dominio);
  const agoraIso = opcoes.agoraIso || new Date().toISOString();

  const dadosConfig = { codigo, email, hash, criado_em: agoraIso };
  await base.collection('config').doc('email_fatura').set(dadosConfig);

  // Mapeamento global hash -> uid para o Email Worker resolver sem expor dados
  if (deps.db && typeof deps.db.collection === 'function' && opcoes.uid) {
    await deps.db.collection('prumo_email_captura').doc(hash).set({
      uid: opcoes.uid,
      criado_em: agoraIso
    });
  }

  return dadosConfig;
}

/**
 * Valida destinatário e resolve o UID a partir do código do e-mail.
 */
async function resolverCodigoEmail(codigoOuDestinatario, deps = {}) {
  const codigo = extrairCodigoEmail(codigoOuDestinatario) || String(codigoOuDestinatario || '').trim();
  if (!codigo || codigo.length < 6) return null;
  const hash = hashCodigo(codigo);

  if (deps.db && typeof deps.db.collection === 'function') {
    const doc = await deps.db.collection('prumo_email_captura').doc(hash).get();
    if (doc && doc.exists && doc.data() && doc.data().uid) {
      return { uid: doc.data().uid, hash, codigo };
    }
  }
  return null;
}

/**
 * Processa e-mail recebido pelo Cloudflare Email Routing:
 * - Valida código (se inválido, ignora)
 * - Evita duplicações (messageId/hash de email)
 * - Detecta PDFs com senha
 * - Grava boletos como lançamento futuro (pendente, conferir)
 * - Grava faturas como conta a pagar / lançamento pendente (conferir)
 */
async function processarEmailRecebido(email = {}, contexto = {}) {
  const { base, db, uid, agoraIso = new Date().toISOString() } = contexto;
  if (!email || !email.para) {
    return { ok: false, erro: 'destinatario_ausente' };
  }

  const codigo = extrairCodigoEmail(email.para);
  if (!codigo) {
    return { ok: false, ignorado: true, motivo: 'codigo_invalido' };
  }

  let usuarioBase = base;
  if (!usuarioBase && db && typeof db.collection === 'function') {
    const resolvido = await resolverCodigoEmail(codigo, { db });
    if (!resolvido || !resolvido.uid) {
      return { ok: false, ignorado: true, motivo: 'codigo_desconhecido' };
    }
    usuarioBase = db.collection('prumo_users').doc(resolvido.uid);
  }

  if (!usuarioBase || typeof usuarioBase.collection !== 'function') {
    return { ok: false, erro: 'base_nao_encontrada' };
  }

  const messageId = String(email.messageId || email.id || hashCodigo(String(email.de) + String(email.assunto) + String(email.data || '')));
  const emailDocRef = usuarioBase.collection('emails_recebidos').doc(messageId);
  const emailExistente = await emailDocRef.get();
  if (emailExistente && emailExistente.exists) {
    return { ok: true, duplicado: true, status: 'ja_processado' };
  }

  const corpoTexto = String(email.corpo || email.texto || '');
  const anexos = Array.isArray(email.anexos) ? email.anexos : [];
  const blib = contexto.boletoLib || boletoLib || (typeof globalThis !== 'undefined' && globalThis.MB && globalThis.MB.boleto);

  // Verificação de PDF com senha
  const temSenha = Boolean(
    (blib && typeof blib.detectarSenhaPdf === 'function' && blib.detectarSenhaPdf(corpoTexto)) ||
    anexos.some((a) => a && a.comSenha) ||
    /senha|password|protegid[oa]|digite\s+os\s+(?:primeiros|últimos)\s+dígitos/i.test(corpoTexto)
  );

  if (temSenha) {
    const registro = {
      id: messageId,
      de: email.de || '',
      para: email.para,
      assunto: email.assunto || '',
      recebido_em: agoraIso,
      status: 'erro_senha',
      conferir: true,
      aviso: 'PDF com senha: abra no app do banco e tire um print ou envie o documento aberto.'
    };
    await emailDocRef.set(registro);
    return { ok: true, status: 'erro_senha', registro };
  }

  // Tenta interpretar boleto no texto do e-mail
  let boletoInfo = blib && typeof blib.interpretar === 'function' ? blib.interpretar(corpoTexto) : null;
  if (!boletoInfo || !boletoInfo.ehBoleto) {
    // Procura por linha digitável em texto ou anexo
    for (const anexo of anexos) {
      if (anexo && anexo.texto && blib) {
        boletoInfo = blib.interpretar(anexo.texto);
        if (boletoInfo && boletoInfo.ehBoleto) break;
      }
    }
  }

  if (boletoInfo && boletoInfo.ehBoleto) {
    const lancamento = blib.paraLancamentoFuturo(boletoInfo, {
      origem: 'email',
      agoraIso,
      descricao: `Boleto por e-mail: ${boletoInfo.beneficiario || 'Boleto'}`
    });
    const lancamentoId = `bol-${messageId}`;
    await usuarioBase.collection('lancamentos').doc(lancamentoId).set({
      id: lancamentoId,
      ...lancamento,
      email_id: messageId
    });

    const registro = {
      id: messageId,
      de: email.de || '',
      para: email.para,
      assunto: email.assunto || '',
      recebido_em: agoraIso,
      status: 'processado',
      tipo: 'boleto',
      conferir: true,
      lancamento_id: lancamentoId
    };
    await emailDocRef.set(registro);
    return { ok: true, status: 'boleto_gravado', lancamento, registro };
  }

  // Tenta interpretar fatura de cartão
  const faturaValorMatch = corpoTexto.match(/(?:total da fatura|valor da fatura|valor a pagar|fatura atual)\s*[:.-]?\s*(?:R\$\s*)?([\d.,]+)/i);
  const faturaVencMatch = corpoTexto.match(/(?:vencimento|vence em)\s*[:.-]?\s*(\d{2})[/-](\d{2})[/-](\d{4})/i);

  if (faturaValorMatch || /fatura/i.test(email.assunto || '')) {
    const valorNum = faturaValorMatch ? parseFloat(faturaValorMatch[1].replace(/\./g, '').replace(',', '.')) : 0;
    const vencimento = faturaVencMatch ? `${faturaVencMatch[3]}-${faturaVencMatch[2]}-${faturaVencMatch[1]}` : null;
    const contaId = `fat-${messageId}`;

    const faturaDoc = {
      id: contaId,
      descricao: email.assunto ? `Fatura: ${email.assunto}` : 'Fatura de Cartão',
      valor: valorNum,
      vencimento,
      data: vencimento || agoraIso.slice(0, 10),
      tipo: 'despesa',
      categoria: 'Cartão de crédito',
      status: 'pendente',
      conferir: true,
      origem: 'email',
      email_id: messageId,
      criado_em: agoraIso
    };

    await usuarioBase.collection('lancamentos').doc(contaId).set(faturaDoc);

    const registro = {
      id: messageId,
      de: email.de || '',
      para: email.para,
      assunto: email.assunto || '',
      recebido_em: agoraIso,
      status: 'processado',
      tipo: 'fatura',
      conferir: true,
      lancamento_id: contaId
    };
    await emailDocRef.set(registro);
    return { ok: true, status: 'fatura_gravada', fatura: faturaDoc, registro };
  }

  // E-mail recebido mas sem documento identificável: registra como pendente de conferência
  const registro = {
    id: messageId,
    de: email.de || '',
    para: email.para,
    assunto: email.assunto || '',
    recebido_em: agoraIso,
    status: 'sem_documento',
    conferir: true,
    aviso: 'Nenhum boleto ou fatura identificada no e-mail.'
  };
  await emailDocRef.set(registro);
  return { ok: true, status: 'sem_documento', registro };
}

function parseDataBr(texto) {
  const m = String(texto || '').match(/(?:vencimento|vence em)\s*[:.-]?\s*(\d{2})[/-](\d{2})[/-](\d{4})/i);
  return m ? new Date(`${m[3]}-${m[2]}-${m[1]}T12:00:00Z`) : null;
}

function parseValorBr(texto) {
  const m = String(texto || '').match(/(?:total da fatura|valor da fatura|valor a pagar|fatura atual)\s*[:.-]?\s*(?:R\$\s*)?([\d.]+,\d{2})/i);
  return m ? parseFloat(m[1].replace(/\./g, '').replace(',', '.')) : 0;
}

/**
 * Handler simples do Email Worker: email(email, db) -> 'ok' | 'ignored'.
 * - Código inválido/desconhecido: 'ignored'.
 * - Mesmo e-mail (id) duas vezes: 'ignored'.
 * - db pode oferecer resolverCodigo(codigo), jaProcessado(id), marcarProcessado(id),
 *   fatura_gravar(dados) e boleto_gravar(dados). Sem resolverCodigo, só valida o formato.
 * - Se o texto não traz valor/vencimento legíveis, grava como "conferir" com valor mínimo.
 */
async function email(msg = {}, db = {}) {
  const codigo = extrairCodigoEmail(msg.to || msg.para);
  if (!codigo) return 'ignored';
  if (typeof db.resolverCodigo === 'function') {
    if (!(await db.resolverCodigo(codigo))) return 'ignored';
  } else if (!/^[a-zA-Z0-9]{6,16}$/.test(codigo)) {
    return 'ignored';
  }

  const id = String(msg.id || msg.messageId || hashCodigo(`${msg.from}|${msg.subject}|${msg.date || ''}`));
  if (typeof db.jaProcessado === 'function' && db.jaProcessado(id)) return 'ignored';

  const anexos = Array.isArray(msg.attachments) ? msg.attachments : [];
  const pdf = anexos.find((a) => a && /\.pdf$/i.test(a.filename || '') && a.content);
  let texto = String(msg.text || '');
  if (pdf) {
    const buf = Buffer.from(String(pdf.content), 'base64');
    if (/\/Encrypt\b/.test(buf.toString('latin1'))) return 'ignored';
    texto += `\n${buf.toString('latin1')}`;
  }

  const valorLido = parseValorBr(texto);
  const vencLido = parseDataBr(texto);
  const dados = {
    descricao: msg.subject ? `Fatura: ${msg.subject}` : 'Fatura de Cartão',
    valor: valorLido > 0 ? valorLido : 0.01,
    vencimento: vencLido || new Date(Date.now() + 7 * 86400000),
    origem: 'email',
    email_id: id,
    conferir: true
  };
  if (typeof db.fatura_gravar === 'function') await db.fatura_gravar(dados);
  if (typeof db.marcarProcessado === 'function') db.marcarProcessado(id);
  return 'ok';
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
  hashCodigo,
  extrairCodigoEmail,
  gerarEnderecoEmail,
  obterOuCriarEnderecoEmail,
  resolverCodigoEmail,
  processarEmailRecebido,
  email
};
