'use strict';

/**
 * Kernex Finance — Leitor e processador de faturas de cartão de crédito (prumo-lib/faturas.js).
 * Suporta leitura a partir de texto (e-mails, OCR, PDFs) e converte em conta a pagar / lançamento futuro.
  * Todas as faturas gravadas automaticamente recebem conferir: true e status: "pendente".
 * Suporta integração via Email Routing com endereços personalizados.
 */

(function (raiz) {
  const EMISSORES = [
    { id: 'nubank', nome: 'Nubank', regex: /nubank|nu\s+pagamentos/i },
    { id: 'itau', nome: 'Itaú', regex: /ita[uú]|itaucard/i },
    { id: 'bradesco', nome: 'Bradesco', regex: /bradesco|bradescard/i },
    { id: 'santander', nome: 'Santander', regex: /santander/i },
    { id: 'bb', nome: 'Banco do Brasil', regex: /banco do brasil|bb\b|ourocard/i },
    { id: 'inter', nome: 'Banco Inter', regex: /banco inter|\binter\b/i },
    { id: 'c6', nome: 'C6 Bank', regex: /c6\s*bank|\bc6\b/i },
    { id: 'caixa', nome: 'Caixa Econômica', regex: /caixa econ[oô]mica|\bcaixa\b/i },
    { id: 'btg', nome: 'BTG Pactual', regex: /btg(?:\s+pactual)?/i },
    { id: 'xp', nome: 'XP Investimentos', regex: /\bxp\b|xp investimentos/i },
    { id: 'neon', nome: 'Neon', regex: /\bneon\b/i },
    { id: 'pan', nome: 'Banco Pan', regex: /banco pan|\bpan\b/i },
    { id: 'digio', nome: 'Digio', regex: /\bdigio\b/i },
    { id: 'picpay', nome: 'PicPay', regex: /picpay/i },
    { id: 'mercadopago', nome: 'Mercado Pago', regex: /mercado\s*pago/i },
    { id: 'pagbank', nome: 'PagBank', regex: /pagbank|pagseguro/i },
    { id: 'will', nome: 'Will Bank', regex: /will\s*bank|\bwill\b/i },
    { id: 'sicredi', nome: 'Sicredi', regex: /sicredi/i },
    { id: 'sicoob', nome: 'Sicoob', regex: /sicoob/i }
  ];

  function detectarEmissor(texto) {
    if (!texto || typeof texto !== 'string') return null;
    for (const e of EMISSORES) {
      if (e.regex.test(texto)) return e.nome;
    }
    return null;
  }

  function converterDataIso(dia, mes, ano) {
    const d = String(dia).padStart(2, '0');
    const m = String(mes).padStart(2, '0');
    const a = String(ano).length === 2 ? `20${ano}` : String(ano);
    return `${a}-${m}-${d}`;
  }

  function normalizarValor(str) {
    if (!str) return 0;
    const s = String(str).trim();
    if (s.includes(',') && s.includes('.')) {
      return parseFloat(s.replace(/\./g, '').replace(',', '.'));
    }
    if (s.includes(',')) {
      return parseFloat(s.replace(',', '.'));
    }
    if (s.includes('.')) {
      const partes = s.split('.');
      if (partes.length === 2 && partes[1].length === 2) {
        return parseFloat(s);
      }
      if (partes.length > 2 || (partes.length === 2 && partes[1].length === 3)) {
        return parseFloat(s.replace(/\./g, ''));
      }
      return parseFloat(s);
    }
    return parseFloat(s) || 0;
  }

  function extrairVencimento(texto) {
    if (!texto || typeof texto !== 'string') return null;

    // ISO: "2026-10-15" ou "2026/10/15"
    const mIso = texto.match(/(?:vencimento|vence(?:\s+(?:em|dia))?|data\s+de\s+vencimento|venc\.?)\s*[:.-]?\s*(\d{4})[/-](\d{2})[/-](\d{2})/i);
    if (mIso) {
      return `${mIso[1]}-${mIso[2]}-${mIso[3]}`;
    }

    // "Vencimento: DD/MM/AAAA" ou "vence em DD/MM/AAAA" ou "vence dia DD/MM/AAAA"
    const mVenc = texto.match(/(?:vencimento|vence(?:\s+(?:em|dia))?|data\s+de\s+vencimento|venc\.?)\s*[:.-]?\s*(\d{2})[/-](\d{2})[/-](\d{2,4})/i);
    if (mVenc) {
      return converterDataIso(mVenc[1], mVenc[2], mVenc[3]);
    }

    // Padrão com mês por extenso ex.: "15 de janeiro de 2026"
    const MESES = {
      jan: '01', fev: '02', mar: '03', abr: '04', mai: '05', jun: '06',
      jul: '07', ago: '08', set: '09', out: '10', nov: '11', dez: '12'
    };
    const mExtenso = texto.match(/(?:vencimento|vence(?:\s+(?:em|dia))?|data\s+de\s+vencimento|venc\.?)\s*[:.-]?\s*(\d{1,2})\s+de\s+([a-z]{3})[a-z]*\s+(?:de\s+)?(\d{4})/i);
    if (mExtenso) {
      const mesSigla = mExtenso[2].toLowerCase().slice(0, 3);
      if (MESES[mesSigla]) {
        return converterDataIso(mExtenso[1], MESES[mesSigla], mExtenso[3]);
      }
    }

    return null;
  }

  function extrairValores(texto) {
    if (!texto || typeof texto !== 'string') return { total: 0, minimo: 0 };
    let total = 0;
    let minimo = 0;

    // Valor total da fatura
    const mTotal = texto.match(/(?:total\s+da\s+fatura|valor\s+da\s+fatura|valor\s+a\s+pagar|total\s+a\s+pagar|fatura\s+atual|saldo\s+atual|total\s+desta\s+fatura|valor\s+total|fatura\s+(?:no\s+valor\s+de|de)|total\s+fechado|valor\s+fechado)\s*(?:é\s+de\s*)?[:.-]?\s*(?:R\$\s*)?([\d.,]+)/i);
    if (mTotal) {
      const num = normalizarValor(mTotal[1]);
      if (!isNaN(num) && num > 0) total = num;
    }

    // Pagamento mínimo
    const mMin = texto.match(/(?:pagamento\s+m[íi]nimo|valor\s+m[íi]nimo|m[íi]nimo)\s*[:.-]?\s*(?:R\$\s*)?([\d.,]+)/i);
    if (mMin) {
      const num = normalizarValor(mMin[1]);
      if (!isNaN(num) && num > 0) minimo = num;
    }

    // Fallback: se não achou total explícito, procura menção de R$ com palavra fatura por perto
    if (total === 0) {
      const mGen = texto.match(/fatura[\s\S]{0,100}?(?:R\$\s*)([\d.,]+)/i);
      if (mGen) {
        const num = normalizarValor(mGen[1]);
        if (!isNaN(num) && num > 0) total = num;
      }
    }

    return { total, minimo };
  }

  function extrairFinalCartao(texto) {
    if (!texto || typeof texto !== 'string') return null;
    const m = texto.match(/(?:final|cart[aã]o(?:\s+final)?|\*{4}|\.{4})\s*[:.-]?\s*(\d{4})/i);
    return m ? m[1] : null;
  }

  function detectarSenhaPdf(entrada) {
    if (!entrada) return false;
    if (typeof entrada === 'object') {
      if (entrada.comSenha || entrada.com_senha || entrada.protegido || entrada.password || entrada.encrypted) return true;
      if (entrada.name === 'PasswordException' || /password|senha/i.test(entrada.message || '')) return true;
      entrada = entrada.texto || entrada.corpo || entrada.mensagem || entrada.erro || '';
    }
    if (typeof entrada !== 'string') return false;
    return (
      /\/Encrypt\s+\d+\s+\d+\s+R\b/.test(entrada) ||
      /senha|password|protegid[oa]|criptografad[oa]|encrypted|digite\s+os\s+(?:primeiros|últimos|\d+)?\s*dígitos|insira\s+a\s+senha|informe\s+(?:a\s+)?senha/i.test(entrada)
    );
  }

  function interpretarFatura(entrada) {
    if (!entrada) return { ehFatura: false };
    let texto = '';
    let dadosPredefinidos = {};

    if (typeof entrada === 'string') {
      texto = entrada;
    } else if (typeof entrada === 'object') {
      dadosPredefinidos = entrada;
      const partes = [];
      if (entrada.assunto) partes.push(String(entrada.assunto));
      if (entrada.corpo) partes.push(String(entrada.corpo));
      if (entrada.texto) partes.push(String(entrada.texto));
      if (entrada.conteudo) partes.push(String(entrada.conteudo));
      if (Array.isArray(entrada.anexos)) {
        for (const anexo of entrada.anexos) {
          if (anexo && anexo.texto) partes.push(String(anexo.texto));
        }
      }
      texto = partes.join('\n');
    }

    const comSenha = detectarSenhaPdf(entrada) || detectarSenhaPdf(texto);
    if (comSenha) {
      return {
        ehFatura: true,
        comSenha: true,
        valido: false,
        status: 'erro_senha',
        emissor: detectarEmissor(texto) || dadosPredefinidos.emissor || 'Cartão de crédito',
        valor: 0,
        vencimento: null,
        aviso: 'PDF com senha: abra no app do banco e tire um print da página.'
      };
    }

    if (!texto && typeof entrada === 'object') {
      return {
        ehFatura: true,
        emissor: entrada.emissor || entrada.banco || 'Cartão de crédito',
        valor: Number(entrada.valor) || 0,
        vencimento: entrada.vencimento || entrada.data || null,
        cartaoFinal: entrada.cartaoFinal || entrada.final || null,
        valido: (Number(entrada.valor) || 0) > 0
      };
    }

    const ehFatura = /fatura|cart[aã]o|fechamento|melhor\s+dia|limite\s+dispon[íi]vel/i.test(texto) ||
      Boolean(dadosPredefinidos.ehFatura || dadosPredefinidos.tipo === 'fatura' || /fatura/i.test(dadosPredefinidos.assunto || ''));
    if (!ehFatura) return { ehFatura: false };

    const emissor = dadosPredefinidos.emissor || detectarEmissor(texto) || 'Cartão de crédito';
    const vencimento = dadosPredefinidos.vencimento || extrairVencimento(texto);
    const { total, minimo } = extrairValores(texto);
    const valor = (dadosPredefinidos.valor != null && !isNaN(dadosPredefinidos.valor) && Number(dadosPredefinidos.valor) > 0)
      ? Number(dadosPredefinidos.valor)
      : total;
    const pagamentoMinimo = (dadosPredefinidos.pagamentoMinimo != null && !isNaN(dadosPredefinidos.pagamentoMinimo))
      ? Number(dadosPredefinidos.pagamentoMinimo)
      : minimo;
    const cartaoFinal = dadosPredefinidos.cartaoFinal || dadosPredefinidos.final || extrairFinalCartao(texto);

    return {
      ehFatura: true,
      emissor,
      vencimento,
      valor,
      pagamentoMinimo,
      cartaoFinal,
      valido: valor > 0
    };
  }

  /**
   * Converte uma fatura interpretada em objeto de lançamento/conta a pagar para persistência.
   * Marca status: 'pendente' e conferir: true.
   */
  function paraContaPagar(faturaOuTexto, opcoes = {}) {
    const f = typeof faturaOuTexto === 'string'
      ? interpretarFatura(faturaOuTexto)
      : (faturaOuTexto && faturaOuTexto.ehFatura !== undefined ? faturaOuTexto : (interpretarFatura(faturaOuTexto) || faturaOuTexto || {}));
    const emissor = f.emissor || opcoes.emissor || 'Cartão de crédito';
    const vencimento = f.vencimento || opcoes.vencimento || null;
    const valor = typeof f.valor === 'number' && !isNaN(f.valor) ? f.valor : (opcoes.valor || 0);
    const finalCartao = f.cartaoFinal ? ` final ${f.cartaoFinal}` : '';
    const hoje = (opcoes.hoje || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const emailId = opcoes.emailId || opcoes.email_id || f.emailId || f.email_id ||
      (typeof faturaOuTexto === 'object' && faturaOuTexto && (faturaOuTexto.messageId || faturaOuTexto.emailId || faturaOuTexto.email_id)) || null;

    const res = {
      id: opcoes.id || undefined,
      descricao: opcoes.descricao || `Fatura ${emissor}${finalCartao}`,
      valor: valor,
      vencimento: vencimento,
      data: vencimento || hoje,
      tipo: 'despesa',
      categoria: 'Cartão de crédito',
      status: f.comSenha ? 'erro_senha' : (opcoes.status || 'pendente'),
      conferir: true,
      origem: opcoes.origem || 'email',
      emissor: emissor,
      cartao_final: f.cartaoFinal || opcoes.cartao_final || null,
      email_id: emailId,
      criado_em: opcoes.agoraIso || new Date().toISOString()
    };
    if (f.comSenha) {
      res.aviso = f.aviso || 'PDF com senha: abra no app do banco e tire um print ou envie o documento aberto.';
    }
    return res;
  }

  /**
   * Grava a fatura no Firestore como conta a pagar / lançamento pendente.
   * Evita duplicatas conferindo se o ID já existe.
   */
  async function gravarFatura(base, faturaOuTexto, opcoes = {}) {
    if (!base || typeof base.collection !== 'function') {
      throw new Error('Base de dados do Firestore inválida');
    }

    const conta = paraContaPagar(faturaOuTexto, opcoes);
    const contaId = conta.id || (conta.email_id ? `fat-${conta.email_id}` : `fat-${Date.now().toString(36)}`);
    conta.id = contaId;

    const docRef = base.collection('lancamentos').doc(contaId);
    const docExistente = await docRef.get();
    if (docExistente && docExistente.exists) {
      return { ok: true, duplicado: true, id: contaId, conta };
    }

    await docRef.set(conta);
    return { ok: true, gravado: true, id: contaId, conta };
  }

  const api = {
    EMISSORES,
    detectarEmissor,
    extrairVencimento,
    extrairValores,
    extrairFinalCartao,
    detectarSenhaPdf,
    interpretarFatura,
    interpretar: interpretarFatura,
    paraContaPagar,
    paraLancamento: paraContaPagar,
    gravarFatura,
    fatura_gravar: gravarFatura,
    faturaGravar: gravarFatura
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    raiz.MB = raiz.MB || {};
    raiz.MB.faturas = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
