'use strict';

/**
 * Kernex Finance — Leitor e processador de faturas de cartão de crédito (prumo-lib/faturas.js).
 * Suporta leitura a partir de texto (e-mails, OCR, PDFs) e converte em conta a pagar / lançamento futuro.
 * Todas as faturas gravadas automaticamente recebem conferir: true e status: "pendente".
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
    { id: 'digio', nome: 'Digio', regex: /\bdigio\b/i }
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

  function extrairVencimento(texto) {
    if (!texto || typeof texto !== 'string') return null;

    // "Vencimento: DD/MM/AAAA" ou "vence em DD/MM/AAAA" ou "data de vencimento: DD-MM-YYYY"
    const mVenc = texto.match(/(?:vencimento|vence(?:\s+em)?|data\s+de\s+vencimento|venc\.?)\s*[:.-]?\s*(\d{2})[/-](\d{2})[/-](\d{2,4})/i);
    if (mVenc) {
      return converterDataIso(mVenc[1], mVenc[2], mVenc[3]);
    }

    // Padrão com mês por extenso ex.: "15 de janeiro de 2026"
    const MESES = {
      jan: '01', fev: '02', mar: '03', abr: '04', mai: '05', jun: '06',
      jul: '07', ago: '08', set: '09', out: '10', nov: '11', dez: '12'
    };
    const mExtenso = texto.match(/vencimento\s*[:.-]?\s*(\d{1,2})\s+de\s+([a-z]{3})[a-z]*\s+(?:de\s+)?(\d{4})/i);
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
    const mTotal = texto.match(/(?:total\s+da\s+fatura|valor\s+da\s+fatura|valor\s+a\s+pagar|total\s+a\s+pagar|fatura\s+atual|saldo\s+atual|total\s+desta\s+fatura)\s*[:.-]?\s*(?:R\$\s*)?([\d.,]+)/i);
    if (mTotal) {
      const v = mTotal[1].replace(/\./g, '').replace(',', '.');
      const num = parseFloat(v);
      if (!isNaN(num) && num > 0) total = num;
    }

    // Pagamento mínimo
    const mMin = texto.match(/(?:pagamento\s+m[íi]nimo|valor\s+m[íi]nimo|m[íi]nimo)\s*[:.-]?\s*(?:R\$\s*)?([\d.,]+)/i);
    if (mMin) {
      const v = mMin[1].replace(/\./g, '').replace(',', '.');
      const num = parseFloat(v);
      if (!isNaN(num) && num > 0) minimo = num;
    }

    // Fallback: se não achou total explícito, procura primeira menção de R$ com palavra fatura por perto
    if (total === 0) {
      const mGen = texto.match(/fatura[\s\S]{0,100}?(?:R\$\s*)([\d.,]+)/i);
      if (mGen) {
        const v = mGen[1].replace(/\./g, '').replace(',', '.');
        const num = parseFloat(v);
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

  function interpretarFatura(entrada) {
    if (!entrada) return { ehFatura: false };
    const texto = typeof entrada === 'string' ? entrada : String(entrada.texto || entrada.corpo || '');
    if (!texto && typeof entrada === 'object') {
      return {
        ehFatura: true,
        emissor: entrada.emissor || entrada.banco || 'Cartão de crédito',
        valor: Number(entrada.valor) || 0,
        vencimento: entrada.vencimento || entrada.data || null,
        cartaoFinal: entrada.cartaoFinal || entrada.final || null
      };
    }

    const ehFatura = /fatura|cart[aã]o|fechamento|melhor\s+dia|limite\s+dispon[íi]vel/i.test(texto);
    if (!ehFatura) return { ehFatura: false };

    const emissor = detectarEmissor(texto) || 'Cartão de crédito';
    const vencimento = extrairVencimento(texto);
    const { total, minimo } = extrairValores(texto);
    const cartaoFinal = extrairFinalCartao(texto);

    return {
      ehFatura: true,
      emissor,
      vencimento,
      valor: total,
      pagamentoMinimo: minimo,
      cartaoFinal,
      valido: total > 0
    };
  }

  /**
   * Converte uma fatura interpretada em objeto de lançamento/conta a pagar para persistência.
   * Marca status: 'pendente' e conferir: true.
   */
  function paraContaPagar(faturaOuTexto, opcoes = {}) {
    const f = typeof faturaOuTexto === 'string' ? interpretarFatura(faturaOuTexto) : (faturaOuTexto || {});
    const emissor = f.emissor || opcoes.emissor || 'Cartão de crédito';
    const vencimento = f.vencimento || opcoes.vencimento || null;
    const valor = typeof f.valor === 'number' && !isNaN(f.valor) ? f.valor : (opcoes.valor || 0);
    const finalCartao = f.cartaoFinal ? ` final ${f.cartaoFinal}` : '';
    const hoje = (opcoes.hoje || new Date().toISOString().slice(0, 10)).slice(0, 10);

    return {
      id: opcoes.id || undefined,
      descricao: opcoes.descricao || `Fatura ${emissor}${finalCartao}`,
      valor: valor,
      vencimento: vencimento,
      data: vencimento || hoje,
      tipo: 'despesa',
      categoria: 'Cartão de crédito',
      status: 'pendente',
      conferir: true,
      origem: opcoes.origem || 'email',
      emissor: emissor,
      cartao_final: f.cartaoFinal || null,
      email_id: opcoes.emailId || opcoes.email_id || null,
      criado_em: opcoes.agoraIso || new Date().toISOString()
    };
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
    interpretarFatura,
    interpretar: interpretarFatura,
    paraContaPagar,
    paraLancamento: paraContaPagar,
    gravarFatura
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    raiz.MB = raiz.MB || {};
    raiz.MB.faturas = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
