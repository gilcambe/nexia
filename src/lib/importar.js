/**
 * KERNEX Contabilidade — Importação unificada de arquivos de extrato
 * Suporta .xlsx, .csv, .ofx e .pdf (com detecção automática).
 */

function normalizarData(d) {
  if (!d) return '';
  const limpo = String(d).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(limpo)) return limpo;

  const mBr = limpo.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (mBr) {
    const dia = mBr[1].padStart(2, '0');
    const mes = mBr[2].padStart(2, '0');
    const ano = mBr[3];
    return `${ano}-${mes}-${dia}`;
  }

  const mOfx = limpo.match(/^(\d{4})(\d{2})(\d{2})/);
  if (mOfx) {
    return `${mOfx[1]}-${mOfx[2]}-${mOfx[3]}`;
  }

  return limpo;
}

function normalizarValor(v, tipoExtra = '') {
  if (typeof v === 'number') return Math.round(v * 100) / 100;
  if (!v) return 0;
  let str = String(v).trim().replace(/^R\$\s*/i, '');
  let negativo = false;

  if (str.startsWith('(') && str.endsWith(')')) {
    negativo = true;
    str = str.slice(1, -1).trim();
  }
  if (str.endsWith('-') || str.startsWith('-')) {
    negativo = true;
    str = str.replace(/-/g, '').trim();
  }
  if (/D$/i.test(str)) {
    negativo = true;
    str = str.replace(/[Dd]$/, '').trim();
  } else if (/C$/i.test(str)) {
    str = str.replace(/[Cc]$/, '').trim();
  }

  if (str.includes(',') && str.includes('.')) {
    if (str.indexOf('.') < str.indexOf(',')) {
      str = str.replace(/\./g, '').replace(',', '.');
    } else {
      str = str.replace(/,/g, '');
    }
  } else if (str.includes(',')) {
    str = str.replace(',', '.');
  }

  let num = parseFloat(str);
  if (isNaN(num)) return 0;
  if (negativo) num = -Math.abs(num);

  if (tipoExtra) {
    const t = String(tipoExtra).toLowerCase();
    if (t.includes('d') || t.includes('deb') || t.includes('saida') || t.includes('saída')) {
      num = -Math.abs(num);
    } else if (t.includes('c') || t.includes('cred') || t.includes('entrada')) {
      num = Math.abs(num);
    }
  }

  return Math.round(num * 100) / 100;
}

function detectarDelimitador(linhas) {
  const contadores = { ',': 0, ';': 0, '\t': 0 };
  for (const linha of linhas.slice(0, 10)) {
    for (const char of [',', ';', '\t']) {
      contadores[char] += linha.split(char).length - 1;
    }
  }
  let melhor = ';';
  let max = -1;
  for (const [delim, count] of Object.entries(contadores)) {
    if (count > max) {
      max = count;
      melhor = delim;
    }
  }
  return melhor;
}

function dividirLinhaCsv(linha, delim) {
  const colunas = [];
  let atual = '';
  let dentroAspas = false;
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (c === '"') {
      if (dentroAspas && linha[i + 1] === '"') {
        atual += '"';
        i++;
      } else {
        dentroAspas = !dentroAspas;
      }
    } else if (c === delim && !dentroAspas) {
      colunas.push(atual.trim());
      atual = '';
    } else {
      atual += c;
    }
  }
  colunas.push(atual.trim());
  return colunas;
}

export function lerOfx(conteudo) {
  const movs = [];
  const regexTrn = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi;
  let match;
  let idx = 0;
  while ((match = regexTrn.exec(conteudo)) !== null) {
    const bloco = match[1];
    const dt = normalizarData(bloco.match(/<DTPOSTED>\s*([^\s<]+)/i)?.[1] || '');
    const amtStr = bloco.match(/<TRNAMT>\s*([^\s<]+)/i)?.[1] || '0';
    const memo = (
      bloco.match(/<MEMO>\s*([^<\r\n]+)/i)?.[1] ||
      bloco.match(/<NAME>\s*([^<\r\n]+)/i)?.[1] ||
      ''
    ).trim();
    const fitid = (
      bloco.match(/<FITID>\s*([^<\r\n]+)/i)?.[1] ||
      bloco.match(/<CHECKNUM>\s*([^<\r\n]+)/i)?.[1] ||
      `ofx_${idx}`
    ).trim();
    const valor = normalizarValor(amtStr);

    movs.push({
      id: fitid,
      data: dt,
      descricao: memo || 'Lançamento',
      valor,
      doc: fitid,
    });
    idx++;
  }
  return movs;
}

export function lerCsv(conteudo) {
  const linhas = conteudo.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (linhas.length === 0) return [];

  const delim = detectarDelimitador(linhas);
  const primeira = dividirLinhaCsv(linhas[0], delim).map((c) => c.toLowerCase());

  let idxData = primeira.findIndex((c) => c.includes('data') || c === 'dt');
  let idxDesc = primeira.findIndex(
    (c) => c.includes('desc') || c.includes('hist') || c.includes('memo') || c.includes('detalhe')
  );
  let idxVal = primeira.findIndex(
    (c) => c.includes('valor') || c.includes('montante') || c.includes('quantia') || c.includes('amount')
  );
  let idxDoc = primeira.findIndex((c) => c.includes('doc') || c.includes('num') || c.includes('fitid'));
  let idxTipo = primeira.findIndex((c) => c === 'tipo' || c.includes('d/c') || c.includes('deb/cred'));

  const temCabecalho = idxData !== -1 || idxVal !== -1 || idxDesc !== -1;
  const inicio = temCabecalho ? 1 : 0;

  if (!temCabecalho) {
    idxData = 0;
    idxDesc = 1;
    idxVal = 2;
  } else {
    if (idxData === -1) idxData = 0;
    if (idxDesc === -1) idxDesc = 1;
    if (idxVal === -1) idxVal = Math.max(0, primeira.length - 1);
  }

  const movs = [];
  for (let i = inicio; i < linhas.length; i++) {
    const colunas = dividirLinhaCsv(linhas[i], delim);
    if (colunas.length < 2) continue;

    const dataRaw = colunas[idxData] || '';
    const descRaw = colunas[idxDesc] || '';
    const valRaw = colunas[idxVal] || '';
    const docRaw = idxDoc !== -1 ? colunas[idxDoc] : '';
    const tipoRaw = idxTipo !== -1 ? colunas[idxTipo] : '';

    const dt = normalizarData(dataRaw);
    const valor = normalizarValor(valRaw, tipoRaw);
    if (!dt && valor === 0 && !descRaw) continue;

    movs.push({
      id: docRaw || `${dt || 'mov'}_${i}`,
      data: dt,
      descricao: descRaw || 'Lançamento',
      valor,
      doc: docRaw || undefined,
    });
  }
  return movs;
}

export function lerExtrato(conteudo) {
  if (typeof conteudo !== 'string') return [];
  if (conteudo.includes('<OFX>') || conteudo.includes('<STMTTRN>') || conteudo.includes('OFXHEADER')) {
    return lerOfx(conteudo);
  }
  return lerCsv(conteudo);
}

async function extrairDados(arquivo) {
  let nome = '';
  let tipo = '';
  let texto = null;
  let buffer = null;

  if (typeof arquivo === 'string') {
    if (arquivo.includes('\n') || arquivo.includes('<OFX>') || arquivo.includes(';') || arquivo.includes(',')) {
      texto = arquivo;
    } else {
      nome = arquivo;
    }
  } else if (arquivo && typeof arquivo === 'object') {
    nome = arquivo.name || arquivo.nome || arquivo.filename || '';
    tipo = arquivo.type || arquivo.mimetype || '';

    if (typeof arquivo.text === 'function') {
      try {
        texto = await arquivo.text();
      } catch {}
    }
    if (typeof arquivo.arrayBuffer === 'function') {
      try {
        const ab = await arquivo.arrayBuffer();
        buffer = typeof Buffer !== 'undefined' ? Buffer.from(ab) : new Uint8Array(ab);
      } catch {}
    }

    if (arquivo.conteudo !== undefined) {
      if (typeof arquivo.conteudo === 'string') texto = arquivo.conteudo;
      else if (arquivo.conteudo instanceof Uint8Array || (typeof Buffer !== 'undefined' && Buffer.isBuffer(arquivo.conteudo))) {
        buffer = arquivo.conteudo;
      }
    }
    if (arquivo.texto !== undefined && typeof arquivo.texto === 'string') {
      texto = arquivo.texto;
    }
    if (arquivo.data !== undefined) {
      if (typeof arquivo.data === 'string') texto = arquivo.data;
      else if (arquivo.data instanceof Uint8Array || (typeof Buffer !== 'undefined' && Buffer.isBuffer(arquivo.data))) {
        buffer = arquivo.data;
      }
    }
    if (arquivo.buffer !== undefined) {
      buffer = arquivo.buffer;
    }
  }

  if (!texto && buffer) {
    try {
      texto = typeof Buffer !== 'undefined' && Buffer.isBuffer(buffer)
        ? buffer.toString('utf-8')
        : new TextDecoder('utf-8').decode(buffer);
    } catch {}
  }

  return { nome, tipo, texto, buffer };
}

export function detectarFormato(info) {
  const nome = (info?.nome || '').toLowerCase();
  const tipo = (info?.tipo || '').toLowerCase();
  const texto = info?.texto || '';
  const buffer = info?.buffer || null;
  const ext = nome.split('.').pop() || '';

  if (ext === 'xlsx' || ext === 'xls' || tipo.includes('spreadsheet') || tipo.includes('excel')) {
    return 'excel';
  }

  if (ext === 'pdf' || tipo.includes('pdf')) {
    return 'pdf';
  }

  if (buffer && buffer.length >= 4) {
    if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
      return 'pdf';
    }
    if (buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04) {
      return 'excel';
    }
  }

  if (ext === 'ofx' || ext === 'qfx' || tipo.includes('ofx')) {
    return 'ofx';
  }
  if (texto && (texto.includes('OFXHEADER') || texto.includes('<OFX>') || texto.includes('<STMTTRN>'))) {
    return 'ofx';
  }

  if (ext === 'csv' || ext === 'tsv' || ext === 'txt' || tipo.includes('csv')) {
    return 'csv';
  }
  if (texto && (texto.includes(',') || texto.includes(';') || texto.includes('\t'))) {
    const primeiraLinha = texto.split(/\r?\n/)[0] || '';
    if (primeiraLinha.includes(',') || primeiraLinha.includes(';') || primeiraLinha.includes('\t')) {
      return 'csv';
    }
  }

  return 'desconhecido';
}

function montarResultado(movimentos, { ok = true, status = 'ok', aviso = null, precisaConferencia = false, erro = null, formato = '' } = {}) {
  const arr = [...movimentos];
  arr.movimentos = arr;
  arr.ok = ok;
  arr.status = status;
  arr.aviso = aviso;
  arr.precisaConferencia = precisaConferencia;
  arr.erro = erro;
  arr.formato = formato;
  return arr;
}

async function lerExcel(dados) {
  try {
    let XLSX = null;
    try {
      const mod = await import('xlsx');
      XLSX = mod.default || mod;
    } catch {
      if (typeof globalThis !== 'undefined' && globalThis.XLSX) {
        XLSX = globalThis.XLSX;
      }
    }

    if (XLSX) {
      const wb = XLSX.read(dados.buffer || dados.texto, {
        type: dados.buffer ? 'buffer' : 'string',
      });
      const sheetName = wb.SheetNames[0];
      if (sheetName) {
        const sheet = wb.Sheets[sheetName];
        const csv = XLSX.utils.sheet_to_csv(sheet);
        const movs = lerCsv(csv);
        return montarResultado(movs, { ok: true, status: 'ok', formato: 'excel' });
      }
    }
  } catch {}

  // Fallback: se o arquivo foi passado como texto ou CSV rotulado como excel
  if (dados.texto && (dados.texto.includes(',') || dados.texto.includes(';'))) {
    const movs = lerCsv(dados.texto);
    if (movs.length > 0) {
      return montarResultado(movs, { ok: true, status: 'ok', formato: 'excel' });
    }
  }

  return montarResultado([], {
    ok: true,
    status: 'precisa de conferência',
    aviso: 'precisa de conferência',
    precisaConferencia: true,
    formato: 'excel',
  });
}

function lerPdf(dados) {
  const texto = dados.texto || '';
  // Se não há texto legível ou parece ser imagem escaneada
  if (!texto || texto.length < 20 || !/\d{2}[/-]\d{2}[/-]\d{2,4}/.test(texto)) {
    return montarResultado([], {
      ok: true,
      status: 'precisa de conferência',
      aviso: 'precisa de conferência',
      precisaConferencia: true,
      formato: 'pdf',
    });
  }

  // Tentar extrair linhas com data e valor
  const linhas = texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const movs = [];
  for (let i = 0; i < linhas.length; i++) {
    const linha = linhas[i];
    const matchData = linha.match(/(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})/);
    const matchValor = linha.match(/([-+]?\s*(?:R\$\s*)?\(?\d+[.,]\d{2}\)?)/i);
    if (matchData && matchValor) {
      const dt = normalizarData(matchData[1]);
      const val = normalizarValor(matchValor[1]);
      const desc = linha.replace(matchData[0], '').replace(matchValor[0], '').trim() || 'Lançamento';
      movs.push({
        id: `pdf_${i}`,
        data: dt,
        descricao: desc,
        valor: val,
      });
    }
  }

  if (movs.length === 0) {
    return montarResultado([], {
      ok: true,
      status: 'precisa de conferência',
      aviso: 'precisa de conferência',
      precisaConferencia: true,
      formato: 'pdf',
    });
  }

  return montarResultado(movs, { ok: true, status: 'ok', formato: 'pdf' });
}

export async function lerArquivoExtrato(arquivo) {
  if (!arquivo) {
    return montarResultado([], {
      ok: false,
      status: 'erro',
      erro: 'Arquivo não informado',
      formato: 'desconhecido',
    });
  }

  const dados = await extrairDados(arquivo);
  const formato = detectarFormato(dados);

  if (formato === 'desconhecido') {
    return montarResultado([], {
      ok: false,
      status: 'erro',
      erro: 'Formato desconhecido: não foi possível identificar o formato do arquivo',
      formato: 'desconhecido',
    });
  }

  if (formato === 'csv') {
    const movs = lerCsv(dados.texto || '');
    return montarResultado(movs, { ok: true, status: 'ok', formato: 'csv' });
  }

  if (formato === 'ofx') {
    const movs = lerOfx(dados.texto || '');
    return montarResultado(movs, { ok: true, status: 'ok', formato: 'ofx' });
  }

  if (formato === 'excel') {
    return await lerExcel(dados);
  }

  if (formato === 'pdf') {
    return lerPdf(dados);
  }

  return montarResultado([], {
    ok: false,
    status: 'erro',
    erro: 'Formato desconhecido',
    formato: 'desconhecido',
  });
}

export default lerArquivoExtrato;
