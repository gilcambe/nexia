function conferir(contabil, fiscal) {
  const lancamentos = (contabil && Array.isArray(contabil.lancamentos)) ? contabil.lancamentos : [];
  const notas = (fiscal && Array.isArray(fiscal.notas)) ? fiscal.notas : [];

  const diferenças = [];

  // 1) Valores no fiscal que não existem no contábil
  const contSet = new Set();
  for (const l of lancamentos) {
    if (l && l.valor != null) contSet.add(Math.round(Number(l.valor) * 100));
  }

  for (const n of notas) {
    if (!n || n.total == null) continue;
    const v = n.total;
    const vC = Math.round(Number(v) * 100);
    if (!contSet.has(vC)) {
      const cfop = n.cfop || '';
      const num = n.numero || '';
      let causa = `Nota nº ${num} (CFOP ${cfop}) presente no fiscal mas ausente no contábil`;
      diferenças.push({
        contabil: null,
        valor: v,
        ondeEsta: 'fiscal',
        causaProvavel: causa
      });
    }
  }

  // 2) Valores no contábil que não existem no fiscal
  const fiscalSet = new Set();
  for (const n of notas) {
    if (n && n.total != null) fiscalSet.add(Math.round(Number(n.total) * 100));
  }

  for (const l of lancamentos) {
    if (!l || l.valor == null) continue;
    const vC = Math.round(Number(l.valor) * 100);
    if (!fiscalSet.has(vC)) {
      diferenças.push({
        contabil: l.conta || 'desconhecida',
        valor: l.valor,
        ondeEsta: 'contabil',
        causaProvavel: 'Lançamento manual sem documento fiscal correspondente'
      });
    }
  }

  return diferenças;
}

module.exports = { conferir };
