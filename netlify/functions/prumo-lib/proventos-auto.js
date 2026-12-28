'use strict';
// #4654 (dono 20/12: "o máximo de automações"): proventos entram sozinhos. A rotina diária olha os proventos
// de cada FII/ação/ETF da carteira (Yahoo, grátis, já usado pelo assessor em cotacoes.proventos12m) e grava
// em 'dividendos' (a mesma coleção do cadastro manual, que a aba Investimentos já mostra: calendário e
// "recebido no ano"). Não vira lançamento: o crédito de verdade chega pelo banco e somaria 2 vezes.
// Honesto: o Yahoo dá a data com e o valor por cota, não a data do pagamento nem quantas cotas você tinha
// naquele dia. Por isso cada provento automático leva estimativa: true e o rótulo "estimativa".

const TICKER = /^[A-Z]{4}\d{1,2}$/;
const JANELA_DIAS = 45; // só proventos recentes: não inventa histórico de antes de a pessoa ter o ativo
const DIAS_PAGAR = 15; // depois da data com, o pagamento costuma cair em até ~15 dias: aí conta como recebido (estimativa)
const diasEntre = (a, b) => (Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000;
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

const idDe = (tk, data) => `auto-${tk}-${data}`;
const tipoDe = (tk) => (/11$/.test(tk) ? 'rendimento' : 'dividendo');

/**
 * Função pura. itens = carteira; provs = { TICKER: { lista: [{ data, valor }] } }; jaTem = Set de ids gravados.
 * Devolve os proventos novos para gravar em 'dividendos'.
 */
function proventosNovos(itens, provs, hoje, jaTem = new Set()) {
  const desde = new Date(Date.parse(hoje + 'T00:00:00Z') - JANELA_DIAS * 86400000).toISOString().slice(0, 10);
  const qtdPorTk = {};
  for (const i of itens || []) {
    const tk = String((i && i.ticker) || '').toUpperCase();
    const q = Number(i && i.quantidade);
    if (TICKER.test(tk) && q > 0) qtdPorTk[tk] = (qtdPorTk[tk] || 0) + q;
  }
  const out = [];
  for (const [tk, qtd] of Object.entries(qtdPorTk)) {
    const p = provs && provs[tk];
    for (const ev of (p && p.lista) || []) {
      if (!(ev.valor > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(String(ev.data)) || ev.data < desde || ev.data > hoje) continue;
      const id = idDe(tk, ev.data);
      if (jaTem.has(id)) continue;
      const valor = r2(ev.valor * qtd);
      if (!(valor > 0)) continue;
      out.push({ id, ativo: tk, data: ev.data, valor, tipo: tipoDe(tk), recebido: diasEntre(ev.data, hoje) >= DIAS_PAGAR, por_cota: ev.valor, quantidade: qtd,
        origem: 'automatico', estimativa: true, rotulo: 'estimativa: data com e cotas de hoje (Yahoo)' });
    }
  }
  return out;
}

const col2 = (c, colecao, id) => c.base.collection(colecao).doc(id);
/** A pessoa já cadastrou este provento à mão? Mesmo ativo, pago entre a data com e o fim do prazo normal (30 dias). */
const lancadoAMao = (n, gravados) => (gravados || []).some((d) => d.origem !== 'automatico' && String(d.ativo || '').trim().toUpperCase() === n.ativo && diasEntre(n.data, String(d.data)) >= 0 && diasEntre(n.data, String(d.data)) <= 30);

/** Passo da rotina diária: busca e grava. Devolve quantos entraram. Nunca derruba a rotina. */
async function rodarProventos(c, buscar) {
  const itens = c.listarCarteira ? await c.listarCarteira() : await c.listar(c.base.collection('carteira'));
  const tks = [...new Set((itens || []).map((i) => String(i.ticker || '').toUpperCase()).filter((t) => TICKER.test(t)))];
  if (!tks.length) return { novos: 0, ativos: 0 };
  const pegar = buscar || ((tk) => require('./cotacoes').proventos12m(tk, (c.deps && c.deps.fetch) || fetch, Date.parse(c.agoraIso)));
  const provs = {};
  for (const tk of tks) provs[tk] = await pegar(tk).catch(() => null);
  const col = c.base.collection('dividendos');
  const gravados = await c.listar(col);
  // Ids que a rotina já gravou um dia: o que a pessoa apagou não volta sozinho.
  const vistosRef = col2(c, 'config', 'proventos_auto');
  let vistos = [];
  try { const s = await vistosRef.get(); vistos = (s && s.exists && s.data().ids) || []; } catch { /* sem registro ainda */ }
  const jaTem = new Set([...gravados.map((d) => d.id), ...vistos]);
  const hoje = require('./previsto').hojeDe(c.agoraIso);
  // Os automáticos ainda "a receber": cancelado na fonte sai; valor por cota corrigido na fonte é corrigido aqui; e passa a
  // recebido (estimativa) quando passa o prazo normal de pagamento. Fonte fora do ar ou vazia não apaga nada.
  let cancelados = 0;
  for (const d of gravados) {
    if (d.origem !== 'automatico' || d.recebido) continue;
    const { id, ...resto } = d; const lista = (provs[d.ativo] && provs[d.ativo].lista) || [];
    const ev = lista.find((x) => x.data === d.data);
    if (lista.length && !ev) { await col.doc(id).delete(); vistos = vistos.filter((x) => x !== id); jaTem.delete(id); cancelados++; continue; }
    const certo = ev && ev.valor > 0 && ev.valor !== d.por_cota ? { por_cota: ev.valor, valor: r2(ev.valor * d.quantidade) } : {};
    const recebido = diasEntre(d.data, hoje) >= DIAS_PAGAR;
    if (recebido || certo.valor) await col.doc(id).set({ ...resto, ...certo, recebido });
  }
  const novos = proventosNovos(itens, provs, hoje, jaTem).filter((n) => !lancadoAMao(n, gravados));
  for (const { id, ...d } of novos) await col.doc(id).set({ ...d, criado_em: c.agoraIso });
  if (novos.length || cancelados) await vistosRef.set({ ids: [...vistos, ...novos.map((n) => n.id)].slice(-300) });
  return { novos: novos.length, cancelados, ativos: tks.length, sem_dado: tks.filter((t) => !provs[t]).length };
}

module.exports = { proventosNovos, rodarProventos, idDe, JANELA_DIAS, DIAS_PAGAR };
