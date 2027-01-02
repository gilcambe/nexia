// Sugestão rápida de categoria por palavra-chave, com aprendizado simples
// (palavraChave -> categoria) guardado no dados.js. Usada na fila de exceções da
// conciliação para já chegar com a categoria preenchida. Função pura e testável.
// (O classificacao.js é outro motor, por regras/histórico do contador.)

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

// Sugere a categoria de uma movimentação a partir da descrição.
// `aprendidas` = { palavraChave: categoria } guardado pelo contador (ver dados.js).
export function sugerirCategoria(descricao, aprendidas = {}) {
  const t = String(descricao || '').toLowerCase().trim();
  if (!t) return '';
  for (const [chave, categoria] of Object.entries(aprendidas || {})) {
    if (chave && categoria && t.includes(chave)) return categoria;
  }
  for (const [re, categoria] of REGRAS) if (re.test(t)) return categoria;
  return '';
}

// Palavra-chave de aprendizado: a primeira palavra significativa da descrição.
export function chaveAprendizado(descricao) {
  const palavras = String(descricao || '').toLowerCase().match(/[a-zà-ú0-9]{3,}/gi) || [];
  return palavras[0] || '';
}
