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
    '041': 'Banrisul',
    '070': 'BRB',
    '077': 'Banco Inter',
    '085': 'Ailos',
    '104': 'Caixa Econômica',
    '136': 'Unicred',
    '208': 'BTG Pactual',
    '212': 'Banco Original',
    '237': 'Bradesco',
    '260': 'Nubank',
    '290': 'PagBank',
    '336': 'C6 Bank',
    '341': 'Itaú',
    '380': 'PicPay',
    '389': 'Banco Mercantil do Brasil',
    '422': 'Banco Safra',
    '652': 'Itaú Unibanco',
    '655': 'Banco Votorantim',
    '748': 'Sicredi',
    '756': 'Sicoob'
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

    // Padrão 47 dígitos com formatação típica (pontos, espaços ou traços)
    const mFormatado = texto.match(/\b\d{5}[.\s]?\d{5}[\s.-]+\d{5}[.\s]?\d{5,6}[\s.-]+\d{5}[.\s]?\d{5,6}[\s.-]+\d[\s.-]+\d{14}\b/);
    if (mFormatado && limpar(mFormatado[0]).length === 47) return mFormatado[0].replace(/\s+/g, ' ').trim();

    // Padrão 47 dígitos com formatação original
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

  /**
   * Interpreta texto bruto ou linha digitável e extrai todos os dados do boleto.
   */
  function interpretar(entrada) {
    if (!entrada) return { ehBoleto: false };
    let textoBruto = '';
    let dadosPredefinidos = {};

    if (typeof entrada === 'string') {
      textoBruto = entrada;
    } else if (typeof entrada === 'object') {
      dadosPredefinidos = entrada;
      if (entrada.linhaDigitavel || entrada.linha_digitavel || entrada.codigoBarras || entrada.codigo_barras) {
        textoBruto = String(entrada.linhaDigitavel || entrada.linha_digitavel || entrada.codigoBarras || entrada.codigo_barras);
      } else {
        textoBruto = String(entrada.texto || entrada.corpo || entrada.conteudo || '');
      }
    }

    const candidata = extrairLinhaDigitavel(textoBruto) || textoBruto;
    const digitos = limpar(candidata);
    const dadosTexto = extrairDadosTexto(textoBruto);

    const vencimentoFinal = dadosPredefinidos.vencimento || dadosTexto.vencimento || null;
    const beneficiarioFinal = dadosPredefinidos.beneficiario || dadosTexto.beneficiario || null;
    const valorPre = typeof dadosPredefinidos.valor === 'number' && !isNaN(dadosPredefinidos.valor) ? dadosPredefinidos.valor : null;

    if (digitos.length === 47) {
      const bancoCod = digitos.slice(0, 3);
      const bancoNome = BANCOS[bancoCod] || `Banco ${bancoCod}`;
      const fator = digitos.slice(33, 37);
      const valorStr = digitos.slice(37, 47);
      const valor = Number(valorStr) / 100;
      const vencimento = fatorParaData(fator) || vencimentoFinal;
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
        valor: valor > 0 ? valor : (valorPre != null ? valorPre : (dadosTexto.valor || 0)),
        beneficiario: beneficiarioFinal || dadosTexto.beneficiario || bancoNome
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
        vencimento: vencimentoFinal,
        valor: valor > 0 ? valor : (valorPre != null ? valorPre : (dadosTexto.valor || 0)),
        beneficiario: beneficiarioFinal || dadosTexto.beneficiario || 'Concessionária / Tributo'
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
        vencimento: fatorParaData(digitos.slice(5, 9)) || vencimentoFinal,
        valor: (Number(digitos.slice(9, 19)) / 100) || (valorPre != null ? valorPre : (dadosTexto.valor || 0)),
        beneficiario: beneficiarioFinal || dadosTexto.beneficiario || 'Boleto bancário'
      };
    }

    return { ehBoleto: false };
  }

  /**
   * Converte um boleto interpretado ou texto em objeto pronto para gravação em lançamentos futuros.
   * Marca conferir: true e status: "pendente".
   */
  function paraLancamentoFuturo(boletoOuTexto, opcoes = {}) {
    let b;
    if (typeof boletoOuTexto === 'string') {
      b = interpretar(boletoOuTexto);
    } else if (boletoOuTexto && (boletoOuTexto.ehBoleto || boletoOuTexto.tipo === 'banco' || boletoOuTexto.tipo === 'concessionaria')) {
      b = boletoOuTexto;
    } else if (boletoOuTexto && typeof boletoOuTexto === 'object') {
      b = interpretar(boletoOuTexto);
      if (!b.ehBoleto) b = boletoOuTexto;
    } else {
      b = {};
    }

    const vencimento = b.vencimento || opcoes.vencimento || null;
    const valor = typeof b.valor === 'number' && !isNaN(b.valor) ? b.valor : (opcoes.valor || 0);
    const beneficiario = b.beneficiario || opcoes.beneficiario || b.banco || 'Boleto';

    return {
      id: opcoes.id || undefined,
      descricao: opcoes.descricao || `Boleto: ${beneficiario}`,
      valor: valor,
      vencimento: vencimento,
      data: vencimento || opcoes.hoje || new Date().toISOString().slice(0, 10),
      tipo: 'despesa',
      categoria: 'Contas',
      status: 'pendente',
      conferir: true,
      origem: opcoes.origem || 'email',
      linha_digitavel: b.linhaDigitavel || b.linha_digitavel || opcoes.linha_digitavel || opcoes.linhaDigitavel || '',
      codigo_barras: b.codigoBarras || b.codigo_barras || opcoes.codigo_barras || opcoes.codigoBarras || '',
      beneficiario: beneficiario,
      banco: b.banco || '',
      email_id: opcoes.emailId || opcoes.email_id || b.email_id || null,
      criado_em: opcoes.agoraIso || new Date().toISOString()
    };
  }

  /**
   * Grava boleto no Firestore como lançamento futuro / pendente.
   * Evita duplicatas conferindo se o ID já existe.
   */
  async function gravarBoleto(base, boletoOuTexto, opcoes = {}) {
    if (!base || typeof base.collection !== 'function') {
      throw new Error('Base de dados do Firestore inválida');
    }

    const lancamento = paraLancamentoFuturo(boletoOuTexto, opcoes);
    const emailId = opcoes.emailId || opcoes.email_id || lancamento.email_id || null;
    const lancamentoId = opcoes.id || (emailId ? `bol-${emailId}` : `bol-${Date.now().toString(36)}`);
    lancamento.id = lancamentoId;
    if (emailId) lancamento.email_id = emailId;

    const docRef = base.collection('lancamentos').doc(lancamentoId);
    const docExistente = await docRef.get();
    if (docExistente && docExistente.exists) {
      return { ok: true, duplicado: true, id: lancamentoId, lancamento };
    }

    await docRef.set(lancamento);
    return { ok: true, gravado: true, id: lancamentoId, lancamento };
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
    paraLancamentoFuturo,
    paraLancamento: paraLancamentoFuturo,
    gravarBoleto
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else {
    raiz.MB = raiz.MB || {};
    raiz.MB.boleto = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
