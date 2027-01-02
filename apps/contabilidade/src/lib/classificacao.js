// Classificação inteligente de movimentações bancárias.
// Primeiro olha o que o contador já corrigiu antes (aprendizado), depois regras por
// palavra-chave. Tudo em código, sem limite de IA. Função pura e testável.

const REGRAS = [
  [/tarifa|cesta|pacote|manuten..o de conta|iof|juros|encargo|anuidade/i, 'Tarifas bancárias'],
  [/folha|sal.rio|pr.[ -]?labore|rescis|f.rias|d.cimo|13.|vale|adiantamento/i, 'Folha'],
  [/fgts|inss|gps|\bdas\b|darf|imposto|tribut|pis|cofins|\biss\b|icms|simples nacional/i, 'Impostos'],
  [/fornecedor|compra|insumo|mercadoria|atacad|distribuidora/i, 'Fornecedores'],
  [/energia|\bluz\b|.gua|telefone|internet|aluguel|condom.nio|locacao|loca..o/i, 'Despesas fixas'],
  [/combust.vel|diesel|gasolina|\bposto\b|\betanol\b/i, 'Combustível'],
  [/manuten..o|revis.o|conserto|oficina|\bpe.a/i, 'Manutenção'],
  [/venda|recebiment|\bcliente\b|pix recebido|boleto recebido|maquin|cart.o/i, 'Vendas'],
  [/transfer|\bted\b|\bdoc\b|pix enviado|aplica..o|resgate/i, 'Transferências'],
];

// Sugere a conta/categoria de uma movimentação.
// `aprendidas` = { palavraChave: conta } guardado pelo contador (ver dados.js).
export function sugerirConta(descricao, aprendidas = {}) {
  const t = String(descricao || '').toLowerCase().trim();
  if (!t) return '';
  for (const [chave, conta] of Object.entries(aprendidas || {})) {
    if (chave && conta && t.includes(chave)) return conta;
  }
  for (const [re, conta] of REGRAS) if (re.test(t)) return conta;
  return '';
}

// Palavra-chave de aprendizado: a primeira palavra significativa da descrição.
export function chaveAprendizado(descricao) {
  const palavras = String(descricao || '').toLowerCase().match(/[a-zà-ú0-9]{3,}/gi) || [];
  return palavras[0] || '';
}
