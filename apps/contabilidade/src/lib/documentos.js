/**
 * Leitura de documentos contábeis por heurística (sem IA ainda).
 * Puro ESM, sem DOM, para rodar em Node.js e em testes.
 *
 * interpretarTexto(texto) devolve sugestão de lançamento:
 * { tipo:'entrada'|'saida', valor, data:'AAAA-MM-DD', categoria, descricao, confianca }
 *
 * lerDocumento(arquivoOuTexto) é o ponto único de entrada. Hoje delega para
 * interpretarTexto; amanhã chamará OCR + IA (troca só esta função).
 */

// Valores em reais: aceita "R$ 1.234,56", "1234,56", "1.234,56", "1234.56".
// Números puros sem casas decimais (ex.: ano/data) são ignorados.
const VALOR_RE = /(?:R\$\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{2})?|\d+(?:[.,]\d{2})?)/g;

// Datas: AAAA-MM-DD, DD/MM/AAAA, DD-MM-AAAA, DD.MM.AAAA
const DATA_ISO_RE = /(\d{4})-(\d{2})-(\d{2})/;
const DATA_BR_RE = /(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/;

const ENTRADA_SINAIS = ['nota fiscal', 'nf-e', 'nfce', 'venda', 'faturamento', 'recebimento', 'receita'];
const SAIDA_SINAIS = ['recibo', 'pagamento', 'fornecedor', 'despesa', 'compra', 'boleto', 'fatura'];

function valorNumerico(texto) {
  let v = texto;
  if (v.includes(',')) {
    v = v.replace(/\./g, '').replace(',', '.');
  }
  const n = Number(v);
  return isNaN(n) ? null : n;
}

function ehValorReal(bruto) {
  return /[.,]/.test(bruto);
}

function extrairMaiorValor(texto) {
  let maior = null;
  let m;
  while ((m = VALOR_RE.exec(texto)) !== null) {
    if (!ehValorReal(m[1])) continue; // ignora ano/dia/mês soltos
    const n = valorNumerico(m[1]);
    if (n !== null && (maior === null || n > maior)) {
      maior = n;
    }
  }
  return maior;
}

function extrairData(texto) {
  const mIso = texto.match(DATA_ISO_RE);
  if (mIso) {
    return `${mIso[1]}-${mIso[2]}-${mIso[3]}`;
  }
  const mBr = texto.match(DATA_BR_RE);
  if (mBr) {
    return `${mBr[3]}-${String(mBr[2]).padStart(2, '0')}-${String(mBr[1]).padStart(2, '0')}`;
  }
  return null;
}

function categoriaPorTexto(normalizado, tipo) {
  if (tipo === 'entrada') {
    if (normalizado.includes('consultoria') || normalizado.includes('serviço') || normalizado.includes('servico')) return 'serviços';
    if (normalizado.includes('venda') || normalizado.includes('faturamento')) return 'vendas';
    return 'receitas';
  }
  if (normalizado.includes('fornecedor') || normalizado.includes('compra')) return 'compras';
  if (normalizado.includes('pagamento') || normalizado.includes('recibo')) return 'pagamentos';
  if (normalizado.includes('boleto') || normalizado.includes('fatura')) return 'contas a pagar';
  return 'geral';
}

function calcularConfianca(valor, data, tipo, achouEntrada, achouSaida) {
  let c = 0.4;
  if (valor !== null) c += 0.3;
  if (data !== null) c += 0.2;
  if ((achouEntrada && !achouSaida) || (achouSaida && !achouEntrada)) c += 0.1;
  if (tipo === 'entrada' && achouEntrada && !achouSaida) c += 0.1;
  if (tipo === 'saida' && achouSaida && !achouEntrada) c += 0.1;
  return Math.min(1, Math.max(0, Math.round(c * 100) / 100));
}

export async function interpretarTexto(texto) {
  if (typeof texto !== 'string' || texto.trim() === '') {
    return {
      tipo: 'saida',
      valor: null,
      data: null,
      categoria: null,
      descricao: '',
      confianca: 0,
    };
  }

  const normalizado = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  const valor = extrairMaiorValor(texto);
  const data = extrairData(texto);

  let achouEntrada = false;
  let achouSaida = false;
  for (const s of ENTRADA_SINAIS) if (normalizado.includes(s)) achouEntrada = true;
  for (const s of SAIDA_SINAIS) if (normalizado.includes(s)) achouSaida = true;

  let tipo = 'saida';
  if (achouEntrada && !achouSaida) {
    tipo = 'entrada';
  } else if (achouSaida && !achouEntrada) {
    tipo = 'saida';
  } else {
    tipo = 'saida';
  }

  const categoria = categoriaPorTexto(normalizado, tipo);
  const descricao = texto.trim().slice(0, 200);
  const confianca = calcularConfianca(valor, data, tipo, achouEntrada, achouSaida);

  return { tipo, valor, data, categoria, descricao, confianca };
}

/**
 * Ponto único de leitura de documento. Recebe texto puro (ou, no futuro, um arquivo).
 * Hoje delega para interpretarTexto; amanhã chamará OCR + IA — troca só aqui.
 */
export async function lerDocumento(arquivoOuTexto) {
  if (typeof arquivoOuTexto === 'string') {
    return interpretarTexto(arquivoOuTexto);
  }
  return interpretarTexto('');
}
