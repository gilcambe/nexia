// Coração do KERNEX Contabilidade: conciliação banco × sistema, feita em CÓDIGO (conta exata, sem limite de IA).
// A IA entra só depois, para ler PDF difícil e sugerir classificação — aqui é tudo determinístico e testável.

const cent = (v) => Math.round((Number(v) || 0) * 100);
const reais = (c) => Math.round(c) / 100;

// Lê um valor em real escrito de vários jeitos: "1.234,56", "1234.56", "R$ 1.234,56", "-50,00".
export function lerValor(txt) {
  if (typeof txt === 'number') return txt;
  let s = String(txt).trim().replace(/r\$|\s/gi, '');
  const neg = /^-/.test(s) || /\)$/.test(s);
  s = s.replace(/[()]/g, '').replace(/^-/, '');
  if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.'); // 1.234,56
  else if (s.includes(',')) s = s.replace(',', '.'); // 1234,56
  const n = parseFloat(s);
  if (!Number.isFinite(n)) return NaN;
  return neg ? -n : n;
}

const umaData = (txt) => {
  const s = String(txt).trim();
  let m = /(\d{4})-(\d{2})-(\d{2})/.exec(s); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(s); if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  m = /^(\d{4})(\d{2})(\d{2})/.exec(s); if (m) return `${m[1]}-${m[2]}-${m[3]}`; // OFX AAAAMMDD
  return null;
};

// Lê o extrato do banco de texto: OFX simples, ou CSV "data;descrição;valor" (; ou , ou tab).
// Entrada no banco = valor positivo; saída = negativo.
export function lerExtrato(texto) {
  const t = String(texto || '');
  const movs = [];
  if (/<STMTTRN>/i.test(t)) {
    for (const bloco of t.split(/<STMTTRN>/i).slice(1)) {
      const data = umaData((/<DTPOSTED>([^<\n]+)/i.exec(bloco) || [])[1] || '');
      const valor = lerValor((/<TRNAMT>([^<\n]+)/i.exec(bloco) || [])[1] || 'NaN');
      const memo = ((/<(?:MEMO|NAME)>([^<\n]+)/i.exec(bloco) || [])[1] || '').trim();
      if (data && Number.isFinite(valor)) movs.push(mov(data, valor, memo));
    }
    return movs;
  }
  for (const linha of t.split(/\r?\n/)) {
    if (!linha.trim()) continue;
    // Extrato BR usa ';' (porque a vírgula é o decimal). Só cai no ',' se não houver ';'/tab.
    let col = linha.split(/[;\t]/).map((x) => x.trim().replace(/^"|"$/g, ''));
    if (col.length < 2) col = linha.split(',').map((x) => x.trim().replace(/^"|"$/g, ''));
    if (col.length < 2) continue;
    const data = umaData(col[0]); if (!data) continue;
    const valor = lerValor(col[col.length - 1]);
    if (!Number.isFinite(valor)) continue;
    movs.push(mov(data, valor, col.slice(1, -1).join(' ').trim()));
  }
  return movs;
}

const mov = (data, valor, descricao) => ({ data, valor: reais(cent(valor)), descricao: descricao || '', tipo: valor >= 0 ? 'entrada' : 'saida' });

const diasEntre = (a, b) => Math.abs((new Date(a) - new Date(b)) / 86400000);

// Concilia os movimentos do extrato com os lançamentos do sistema (razão/livro-caixa).
// Casa por valor igual + mesmo tipo + data próxima (janela em dias). Guloso pela data mais perto.
export function conciliar(extrato, lancamentos, { janelaDias = 3 } = {}) {
  const movs = (extrato || []).map((m, i) => ({ ...m, _i: i, _c: cent(Math.abs(m.valor)), _t: m.tipo }));
  const lans = (lancamentos || []).map((l, i) => ({ ...l, _i: i, _c: cent(Math.abs(l.valor)), _t: l.tipo, _usado: false }));
  const casados = [];
  for (const mv of movs) {
    let melhor = null, melhorD = Infinity;
    for (const l of lans) {
      if (l._usado || l._c !== mv._c || l._t !== mv._t) continue;
      const d = diasEntre(mv.data, l.data);
      if (d <= janelaDias && d < melhorD) { melhor = l; melhorD = d; }
    }
    if (melhor) { melhor._usado = true; mv._casado = true; casados.push({ extrato: limpo(mv), lancamento: limpo(melhor), dias: melhorD }); }
  }
  const soNoBanco = movs.filter((m) => !m._casado).map(limpo);        // no banco, sem lançamento (ex.: pagamento sem nota)
  const soNoSistema = lans.filter((l) => !l._usado).map(limpo);       // lançado, mas não achou no extrato
  const saldoExtrato = reais((extrato || []).reduce((s, m) => s + cent(m.valor), 0));
  const saldoSistema = reais((lancamentos || []).reduce((s, l) => s + cent(l.tipo === 'saida' ? -Math.abs(l.valor) : Math.abs(l.valor)), 0));
  return {
    casados,
    soNoBanco,
    soNoSistema,
    saldoExtrato,
    saldoSistema,
    diferenca: reais(cent(saldoExtrato) - cent(saldoSistema)),
    bate: cent(saldoExtrato) === cent(saldoSistema),
    taxa: movs.length ? Math.round((casados.length / movs.length) * 100) : 0,
  };
}

// Fila de exceções: o que o contador precisa olhar, com um motivo sugerido.
export function filaExcecoes(resultado) {
  const fila = [];
  for (const m of resultado.soNoBanco) fila.push({ ...m, origem: 'banco', motivo: m.tipo === 'saida' ? 'saída sem lançamento (pagamento sem nota?)' : 'entrada sem lançamento (cliente ou sócio?)' });
  for (const l of resultado.soNoSistema) fila.push({ ...l, origem: 'sistema', motivo: 'lançado, mas não achei no extrato' });
  return fila;
}

// Agrupa os casados por contraparte (categoria/descrição) — o efeito das "377 abas", sem virar 377 abas.
export function porContraparte(resultado) {
  const g = new Map();
  for (const c of resultado.casados) {
    const nome = (c.lancamento.categoria || c.lancamento.descricao || c.extrato.descricao || 'Sem nome').trim();
    const at = g.get(nome) || { contraparte: nome, itens: 0, total: 0 };
    at.itens += 1; at.total = reais(cent(at.total) + cent(Math.abs(c.lancamento.valor)));
    g.set(nome, at);
  }
  return [...g.values()].sort((a, b) => b.total - a.total);
}

// Ponto único para processamento de arquivos (CSV, XLSX, PDF).
// Detecta o formato e delega ao lerExtrato ou marca como 'precisa de conferência'.
export async function lerArquivoExtrato(file) {
  const nome = file.name.toLowerCase();
  if (nome.endsWith('.pdf')) {
    return { erro: 'precisa de conferência' }; // TODO: Integração IA para PDF
  }
  const reader = new FileReader();
  return new Promise((resolve) => {
    reader.onload = async (e) => {
      const conteudo = e.target.result;
      if (nome.endsWith('.xlsx')) {
        // Exige xlsx no projeto; assume que o build resolve a dependência
        const XLSX = await import('xlsx');
        const workbook = XLSX.read(conteudo, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const csv = XLSX.utils.sheet_to_csv(workbook.Sheets[sheetName]);
        resolve(lerExtrato(csv));
      } else {
        resolve(lerExtrato(conteudo));
      }
    };
    if (nome.endsWith('.xlsx')) reader.readAsBinaryString(file);
    else reader.readAsText(file);
  });
}

function limpo(x) { const { _i, _c, _t, _usado, _casado, ...resto } = x; return resto; }
