'use strict';
// #4651 (dono 20/12: "o máximo de automações"): conciliação sozinha. O mesmo gasto chegava 2 vezes:
// a notificação do banco grava 'nt-...' na hora e, no dia seguinte, o Meu Pluggy grava 'pg-...'. A conta fixa
// prevista pela rotina (origem 'automatico'/'recorrencia') também somava junto com o débito de verdade.
// Regra: mesmo sentido (despesa/receita), mesmo valor em centavos e data perto = mesmo movimento.
// O lançamento que já existe FICA (com a categoria que a pessoa corrigiu) e ganha os dados do banco
// (data, valor, banco_id). O do banco não é gravado à parte. 'conciliado_desfazer' separa os dois de novo.
// Dois candidatos à mesma distância = dúvida: grava o do banco marcado 'conferir', nunca junta no chute.

const DIAS_NOTIFICACAO = 3;
const DIAS_PREVISTO = 5;
const DIA = 86400000;
const cent = (v) => Math.round(Math.abs(Number(v) || 0) * 100);
const dia = (s) => Date.parse(String(s || '').slice(0, 10) + 'T00:00:00Z');
const DO_BANCO = new Set(['openfinance', 'extrato']);
const PREVISTO = new Set(['automatico', 'recorrencia']);

/** Que tipo de par um lançamento já gravado pode ser: 'notificacao', 'previsto' ou null (não concilia). */
function tipoDoAlvo(l) {
  if (!l || l.banco_id || DO_BANCO.has(l.origem) || l.categoria === 'fatura') return null;
  if (l.origem === 'notificacao') return 'notificacao';
  if (PREVISTO.has(l.origem) || l.status === 'previsto') return 'previsto';
  return null;
}

/**
 * Acha o lançamento já gravado que é o mesmo movimento do 'novo' (vindo do banco).
 * Devolve { alvo, tipo } | { duvida: true, candidatos } | null. Função pura.
 */
function acharPar(novo, existentes) {
  if (!novo || !(cent(novo.valor) > 0)) return null;
  const d0 = dia(novo.data); if (!Number.isFinite(d0)) return null;
  const cands = [];
  for (const l of existentes || []) {
    const tipo = tipoDoAlvo(l);
    if (!tipo || l.tipo !== novo.tipo || cent(l.valor) !== cent(novo.valor)) continue;
    const dist = Math.abs(dia(l.data) - d0) / DIA;
    if (!(dist <= (tipo === 'notificacao' ? DIAS_NOTIFICACAO : DIAS_PREVISTO))) continue;
    cands.push({ alvo: l, tipo, dist });
  }
  if (!cands.length) return null;
  // Notificação ganha do previsto (é o mesmo gasto visto antes); depois, o mais perto na data.
  cands.sort((a, b) => (a.tipo === b.tipo ? 0 : a.tipo === 'notificacao' ? -1 : 1) || a.dist - b.dist);
  const [p, s] = cands;
  if (s && s.tipo === p.tipo && s.dist === p.dist) return { duvida: true, candidatos: cands.map((x) => x.alvo.id) };
  return { alvo: p.alvo, tipo: p.tipo };
}

/** O lançamento que já existia, agora com os dados do banco. Guarda o 'antes' e o movimento do banco para desfazer. */
function juntar(alvo, novo, novoId, agoraIso) {
  const antes = { data: alvo.data, valor: alvo.valor, status: alvo.status || null, conferir: !!alvo.conferir };
  const out = { ...alvo, data: novo.data, valor: novo.valor, conferir: false, banco_id: novoId, conciliado_em: agoraIso,
    conciliado_tipo: alvo.origem === 'notificacao' ? 'notificacao' : 'previsto', antes, banco: { ...novo } };
  if (novo.status) out.status = novo.status;
  if (!alvo.instituicao && novo.instituicao) out.instituicao = novo.instituicao;
  return out;
}

/**
 * Grava um movimento do banco conciliando com o que já existe. 'existentes' é atualizado na memória.
 * Devolve 'conciliado' | 'duvida' | 'novo'.
 */
async function gravarConciliando(col, novo, novoId, existentes, agoraIso) {
  const par = acharPar(novo, existentes);
  if (par && par.alvo) {
    const junto = juntar(par.alvo, novo, novoId, agoraIso);
    await col.doc(par.alvo.id).set(junto);
    const i = existentes.indexOf(par.alvo); if (i >= 0) existentes[i] = { ...junto, id: par.alvo.id };
    return 'conciliado';
  }
  const item = par && par.duvida ? { ...novo, conferir: true, conferir_motivo: 'parece com outro lançamento já gravado' } : novo;
  await col.doc(novoId).set(item);
  existentes.push({ ...item, id: novoId });
  return par && par.duvida ? 'duvida' : 'novo';
}

/** Notificação que chega DEPOIS do banco: se o banco já trouxe o mesmo movimento, a notificação não entra.
 *  O que já foi juntado com uma notificação não conta: esta é de outra compra de mesmo valor. */
function bancoJaTem(l, existentes) {
  return (existentes || []).some((x) => (DO_BANCO.has(x.origem) || x.banco_id) && x.conciliado_tipo !== 'notificacao' && x.tipo === l.tipo && cent(x.valor) === cent(l.valor)
    && Math.abs(dia(x.data) - dia(l.data)) <= DIAS_NOTIFICACAO * DIA);
}

/** IDs de movimentos do banco que já estão dentro de um lançamento conciliado (para a sincronização não regravar). */
const idsConciliados = (lista) => (lista || []).filter((l) => l && l.banco_id).map((l) => l.banco_id);

async function agirConciliar(acao, body, c) {
  if (acao !== 'conciliado_desfazer') return null;
  const id = String((body && body.id) || '').slice(0, 120);
  if (!id) return [400, { error: 'Diga qual lançamento separar.' }];
  const col = c.base.collection('lancamentos');
  const s = await col.doc(id).get();
  if (!s || !s.exists) return [404, { error: 'Esse lançamento não existe.' }];
  const l = s.data() || {};
  if (!l.banco_id || !l.banco) return [409, { error: 'Esse lançamento não foi juntado com o banco.' }];
  const { banco_id, banco, antes, conciliado_em, conciliado_tipo, ...resto } = l;
  const volta = { ...resto, data: antes && antes.data, valor: antes && antes.valor, conferir: !!(antes && antes.conferir), separado_em: c.agoraIso };
  if (antes && antes.status) volta.status = antes.status; else delete volta.status;
  await col.doc(id).set(volta);
  // O do banco vira lançamento próprio (origem do banco: nunca é alvo de outra conciliação).
  await col.doc(banco_id).set({ ...banco, separado_em: c.agoraIso });
  return [200, { ok: true, id, banco_id }];
}

module.exports = { acharPar, juntar, gravarConciliando, bancoJaTem, idsConciliados, agirConciliar, tipoDoAlvo, DIAS_NOTIFICACAO, DIAS_PREVISTO };
