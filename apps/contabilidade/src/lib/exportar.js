// Exportação de dados: monta CSV e dispara o download no navegador.
// As funções que montam texto são puras (testáveis); só `baixarArquivo` usa o navegador.

const csvCampo = (v) => {
  const s = String(v ?? '');
  return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

const umReal = (n) => String(Number(n) || 0).replace('.', ',');

// CSV dos lançamentos de uma empresa (separador ';', padrão do Excel em pt-BR).
export function lancamentosParaCSV(lancamentos) {
  const cab = ['Data', 'Tipo', 'Categoria', 'Descrição', 'Valor'];
  const linhas = (lancamentos || []).map((l) => [
    l.data,
    l.tipo === 'saida' ? 'Saída' : 'Entrada',
    l.categoria || '',
    l.descricao || '',
    umReal(l.valor),
  ]);
  return [cab, ...linhas].map((c) => c.map(csvCampo).join(';')).join('\r\n');
}

// CSV da agenda de obrigações.
export function obrigacoesParaCSV(linhas) {
  const cab = ['Empresa', 'Obrigação', 'Vencimento', 'Situação', 'Descrição'];
  const corpo = (linhas || []).map((o) => [
    o.empresa || '',
    o.nome || '',
    o.vencimento || '',
    o.feita ? 'Feito' : 'Pendente',
    o.descricao || '',
  ]);
  return [cab, ...corpo].map((c) => c.map(csvCampo).join(';')).join('\r\n');
}

// Dispara o download de um arquivo no navegador.
export function baixarArquivo(nome, conteudo, tipo = 'text/csv;charset=utf-8') {
  // BOM no começo para o Excel abrir o CSV com acento certo.
  const bom = tipo.includes('csv') ? '\uFEFF' : '';
  const blob = new Blob([bom + conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
