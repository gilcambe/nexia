'use strict';
/**
 * Kernex Finance — Leitor e validador de boletos bancários e concessionárias (FEBRABAN).
 * Usado na leitura de PDFs, fotos e e-mails recebidos via Email Routing.
 * Converte boleto identificado em lançamento futuro com status "pendente" e "conferir: true".
 */
(function (raiz) {
  const BANCOS = {
    '001': 'Banco do Brasil',
    '033': 'Santander',
    '104': 'Caixa Econômica',
    '237': 'Bradesco',
    '341': 'Itaú',
    '077': 'Banco Inter',
    '260': 'Nubank',
    '336': 'C6 Bank',
    '212': 'Banco Original',
    '756': 'Sicoob',
    '748': 'Sicredi',
    '041': 'Banrisul',
    '422': 'Banco Safra',
    '655': 'Banco Votorantim',
    '208': 'BTG Pactual'
  };

  const limpar = (s) => String(s || '').replace(/\D/g, '');

  function modulo10(bloco) {
    let soma = 0;
    let peso = 2;
    for (let i = bloco.length - 1; i >= 0; i--) {
      let mul = Number(bloco[i]) * peso;
      if (mul > 9) mul = Math.floor(mul / 10) + (mul % 10);
      soma += mul;
      peso = peso === 2 ? 1 : 2;
    }
    const resto = soma % 10;
    return resto === 0 ? 0 : 10 - resto;
  }

  function modulo11(bloco, base = 9) {
    let soma = 0;
    let peso = 2;
    for (let i = bloco.length - 1; i >= 0; i--) {
      soma += Number(bloco[i]) * peso;
      peso = peso >= base ? 2 : peso + 1;
    }
    const resto = soma % 11;
    const dv = 11 - resto;
    if (dv === 0 || dv === 10 || dv === 11) return 1;
    return dv;
  }

  /**
   * Converte o fator de vencimento FEBRABAN de 4 dígitos em data ISO (YYYY-MM-DD).
   * Considera a base original de 07/10/1997 e a virada de ciclo de 22/02/2025 (fator 1000).
   */
  function fatorParaData(fator) {
    const f = Number(fator);
    if (!f || f <= 0) return null;
    const base1 = new Date(Date.UTC(1997, 9, 7));
    const data1 = new Date(base1.getTime() + f * 86400000);
    const anoAtual = new Date().getUTCFullYear();
    let dataFinal = data1;
    if (data1.getUTCFullYear() < anoAtual - 1) {
      dataFinal = new Date(base1.getTime() + (f + 9000) * 86400000);
    }
    return dataFinal.toISOString().slice(0, 10);
  }

  function validarLinhaDigitavel(linha) {
    const digitos = limpar(linha);
    if (digitos.length === 47) {
      // Boleto bancário de 47 dígitos
      const c1 = digitos.slice(0, 9);
      const dv1 = Number(digitos[9]);
      const c2 = digitos.slice(10, 20);
      const dv2 = Number(digitos[20]);
      const c3 = digitos.slice(21, 31);
      const dv3 = Number(digitos[31]);
      return modulo10(c1) === dv1 && modulo10(c2) === dv2 && modulo10(c3) === dv3;
    }
    if (digitos.length === 48) {
      // Concessionárias / Tributos de 48 dígitos
      for (let i = 0; i < 4; i++) {
        const bloco = digitos.slice(i * 12, i * 12 + 11);
        const dv = Number(digitos[i * 12 + 11]);
        if (modulo10(bloco) !== dv && modulo11(bloco) !== dv) return false;
      }
      return true;
    }
    return false;
  }

  function linhaParaCodigoBarras(linha) {
    const d = limpar(linha);
    if (d.length === 47) {
      return (
        d.slice(0, 3) + // Banco
        d.slice(3, 4) + // Moeda
        d.slice(32, 33) + // DV geral
        d.slice(33, 37) + // Fator vencimento
        d.slice(37, 47) + // Valor
        d.slice(4, 9) + // Campo livre 1
        d.slice(10, 20) + // Campo livre 2
        d.slice(21, 31) // Campo livre 3
      );
    }
    if (d.length === 48) {
      return d.slice(0, 11) + d.slice(12, 23) + d.slice(24, 35) + d.slice(36, 47);
    }
    return '';
  }

  /**
   * Encontra linha digitável ou código de barras solto dentro de texto livre (e-mails, corpo, etc).
   */
  function extrairLinhaDigitavel(texto) {
    if (!texto || typeof texto !== 'string') return null;
    // Padrão 47 dígitos com formatação
    const m47 = texto.match(/\b\d{5}[.\s]?\d{5}\s+\d{5}[.\s]?\d{6}\s+\d{5}[.\s]?\d{6}\s+\d\s+\d{14}\b/);
    if (m47) return m47[0].replace(/\s+/g, ' ').trim();

    // Padrão 48 dígitos concessionária
    const m48 = texto.match(/\b\d{11,12}[-.\s]?\d{11,12}[-.\s]?\d{11,12}[-.\s]?\d{11,12}\b/);
    if (m48 && limpar(m48[0]).length === 48) return m48[0].replace(/\s+/g, ' ').trim();

    // Sequência direta de 47 ou 48 dígitos contínuos
    const mDireto = texto.match(/\b(\d{47}|\d{48})\b/);
    if (mDireto) return mDireto[0];

    // Código de barras de 44 dígitos
    const m44 = texto.match(/\b\d{44}\b/);
    if (m44) return m44[0];

    return null;
  }

  /**
   * Extrai dados complementares de texto (beneficiário, vencimento explícito, valor explícito).
   */
  function extrairDadosTexto(texto) {
    if (!texto || typeof texto !== 'string') return {};
    const dados = {};

    // Vencimento em texto
    const mVenc = texto.match(/(?:vencimento|vence(?:\s+em)?|data\s+de\s+vencimento|venc\.?)\s*[:.-]?\s*(\d{2})[/-](\d{2})[/-](\d{4})/i);
    if (mVenc) {
      dados.vencimento = `${mVenc[3]}-${mVenc[2]}-${mVenc[1]}`;
    }

    // Valor em texto
    const mVal = texto.match(/(?:valor(?:\s+do\s+documento|\s+a\s+pagar|\s+total)?|total\s+a\s+pagar)\s*[:.-]?\s*(?:R\$\s*)?([\d.,]+)/i);
    if (mVal) {
      const vLimpo = mVal[1].replace(/\./g, '').replace(',', '.');
      const num = parseFloat(vLimpo);
      if (!isNaN(num) && num > 0) dados.valor = num;
    }

    // Beneficiário / Emissor
    const mBen = texto.match(/(?:benefici[aá]rio|cedente|emissor|favorecido)\s*[:.-]?\s*([^\n\r,;]{3,50})/i);
    if (mBen) {
      dados.beneficiario = mBen[1].trim();
    }

    return dados;
  }

  function detectarSenhaPdf(texto) {
    if (!texto || typeof texto !== 'string') return false;
    return /senha|password|protegid[oa]|digite\s+os\s+(?:primeiros|últimos)\s+dígitos/i.test(texto);
  }

  /**
   * Interpreta texto bruto ou linha digitável e extrai todos os dados do boleto.
   */
  function interpretar(entrada) {
    if (!entrada) return { ehBoleto: false };
    const textoBruto = String(entrada);
    const candidata = extrairLinhaDigitavel(textoBruto) || textoBruto;
    const digitos = limpar(candidata);
    const dadosTexto = extrairDadosTexto(textoBruto);

    if (digitos.length === 47) {
      const bancoCod = digitos.slice(0, 3);
      const bancoNome = BANCOS[bancoCod] || `Banco ${bancoCod}`;
      const fator = digitos.slice(33, 37);
      const valorStr = digitos.slice(37, 47);
      const valor = Number(valorStr) / 100;
      const vencimento = fatorParaData(fator) || dadosTexto.vencimento || null;
      const valido = validarLinhaDigitavel(digitos);
      const codigoBarras = linhaParaCodigoBarras(digitos);

      return {
        ehBoleto: true,
        tipo: 'banco',
        valido,
        linhaDigitavel: candidata,
        codigoBarras,
        banco: bancoNome,
        bancoCodigo: bancoCod,
        vencimento,
        valor: valor > 0 ? valor : (dadosTexto.valor || 0),
        beneficiario: dadosTexto.beneficiario || bancoNome
      };
    }

    if (digitos.length === 48) {
      const valido = validarLinhaDigitavel(digitos);
      const codigoBarras = linhaParaCodigoBarras(digitos);
      let valor = 0;
      // Dígito 3 indica se valor é efetivo (6 ou 8)
      if (digitos[2] === '6' || digitos[2] === '8') {
        const valBloco = codigoBarras.slice(4, 15);
        valor = Number(valBloco) / 100;
      }
      return {
        ehBoleto: true,
        tipo: 'concessionaria',
        valido,
        linhaDigitavel: candidata,
        codigoBarras,
        banco: 'Concessionária / Tributo',
        vencimento: dadosTexto.vencimento || null,
        valor: valor > 0 ? valor : (dadosTexto.valor || 0),
        beneficiario: dadosTexto.beneficiario || 'Concessionária / Tributo'
      };
    }

    if (digitos.length === 44) {
      return {
        ehBoleto: true,
        tipo: 'codigo_barras',
        valido: true,
        linhaDigitavel: '',
        codigoBarras: digitos,
        banco: BANCOS[digitos.slice(0, 3)] || 'Boleto bancário',
        vencimento: fatorParaData(digitos.slice(5, 9)) || dadosTexto.vencimento || null,
        valor: Number(digitos.slice(9, 19)) / 100 || dadosTexto.valor || 0,
        beneficiario: dadosTexto.beneficiario || 'Boleto bancário'
      };
    }

    return { ehBoleto: false };
  }

  /**
   * Converte um boleto interpretado ou texto em objeto pronto para gravação em lançamentos futuros.
   * Marca conferir: true e status: "pendente".
   */
  function paraLancamentoFuturo(boletoOuTexto, opcoes = {}) {
    const b = typeof boletoOuTexto === 'string' ? interpretar(boletoOuTexto) : (boletoOuTexto || {});
    const vencimento = b.vencimento || opcoes.vencimento || null;
    const valor = typeof b.valor === 'number' && !isNaN(b.valor) ? b.valor : (opcoes.valor || 0);
    const beneficiario = b.beneficiario || opcoes.beneficiario || b.banco || 'Boleto';

    return {
      descricao: opcoes.descricao || `Boleto: ${beneficiario}`,
      valor: valor,
      vencimento: vencimento,
      data: vencimento || opcoes.hoje || new Date().toISOString().slice(0, 10),
      tipo: 'despesa',
      categoria: 'Contas',
      status: 'pendente',
      conferir: true,
      origem: opcoes.origem || 'email',
      linha_digitavel: b.linhaDigitavel || opcoes.linha_digitavel || '',
      codigo_barras: b.codigoBarras || opcoes.codigo_barras || '',
      beneficiario: beneficiario,
      banco: b.banco || '',
      criado_em: opcoes.agoraIso || new Date().toISOString()
    };
  }

  const api = {
    BANCOS,
    limpar,
    modulo10,
    modulo11,
    fatorParaData,
    validarLinhaDigitavel,
    linhaParaCodigoBarras,
    extrairLinhaDigitavel,
    extrairDadosTexto,
    detectarSenhaPdf,
    interpretar,
    lerBoleto: interpretar,
    paraLancamentoFuturo
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else {
    raiz.MB = raiz.MB || {};
    raiz.MB.boleto = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
