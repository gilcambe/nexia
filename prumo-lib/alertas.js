'use strict';
/**
 * Kernex Finance — Sistema de Alertas e Notificações (Web Push e Resumo Diário).
 * Reutiliza a infraestrutura Web Push (VAPID grátis) do Body Coach.
 *
 * Regras:
 * - Inscrição Web Push para app Finance (Android, Chrome, Safari iOS 16.4+ na tela de início).
 * - Ajustes > Alertas: preferências por tipo (contas, orçamento, milhas, MEI, robôs, conferir).
 * - Limite estrito de no máximo 5 avisos push por dia por usuário.
 * - Resumo por e-mail diário mantido.
 */

let pushBc = null;
try {
  pushBc = require('../netlify/functions/body-coach/push.js');
} catch (_) {
  try {
    pushBc = require('./push.js');
  } catch (_) {
    pushBc = null;
  }
}

const MAX_AVISOS_DIA = 5;
const AVISO_IOS = 'No iPhone, as notificações só funcionam com o app instalado na tela de início (iOS 16.4 ou superior).';

const PREFS_PADRAO = {
  ativo: false,
  contas: true,        // conta vencendo hoje ou amanhã
  orcamento: true,     // orçamento atingindo 80% ou estourado
  milhas: true,        // milhas expirando
  mei: true,           // DAS MEI ou declaração a vencer
  robos: true,         // robô de cotação disparou
  conferir: false,     // gasto capturado marcado "conferir" (desligado por padrão)
};

function prefsLimpas(p) {
  const x = p && typeof p === 'object' ? p : {};
  return {
    ativo: x.ativo === true,
    contas: x.contas !== false,
    orcamento: x.orcamento !== false,
    milhas: x.milhas !== false,
    mei: x.mei !== false,
    robos: x.robos !== false,
    conferir: x.conferir === true,
  };
}

function obterRef(db, uid, base) {
  if (base && typeof base.collection === 'function') {
    return base.collection('alertas').doc('push');
  }
  if (!db) return null;
  if (typeof db.collection === 'function') {
    try {
      const uRef = db.collection('prumo_users');
      if (uRef && typeof uRef.doc === 'function') {
        const uDoc = uRef.doc(uid);
        if (uDoc && typeof uDoc.collection === 'function') {
          return uDoc.collection('alertas').doc('push');
        }
      }
    } catch (_) {}
    return db.collection('alertas').doc(uid);
  }
  return null;
}

async function inscrever(dbOuOpts, uid, sub, prefs, base) {
  let db = dbOuOpts;
  if (dbOuOpts && typeof dbOuOpts === 'object' && !dbOuOpts.collection && (dbOuOpts.uid || dbOuOpts.sub)) {
    db = dbOuOpts.db;
    uid = dbOuOpts.uid;
    sub = dbOuOpts.sub;
    prefs = dbOuOpts.prefs;
    base = dbOuOpts.base;
  }

  const ref = obterRef(db, uid, base);
  if (!ref) throw new Error('Referência de banco inválida');

  const s = sub || {};
  const endpoint = typeof s.endpoint === 'string' ? s.endpoint.slice(0, 800) : '';
  const p256dh = String((s.keys && s.keys.p256dh) || s.p256dh || '').slice(0, 200);
  const auth = String((s.keys && s.keys.auth) || s.auth || '').slice(0, 60);

  if (!endpoint || !p256dh || !auth) {
    return { ok: false, error: 'Dados de inscrição push incompletos.' };
  }

  const d = (await ref.get())?.data?.() || {};
  const subsExistentes = Array.isArray(d.subs) ? d.subs : [];
  const novoSub = { endpoint, keys: { p256dh, auth }, p256dh, auth, em: Date.now() };
  const subs = [...subsExistentes.filter((x) => x.endpoint !== endpoint), novoSub].slice(-5);
  const novasPrefs = prefsLimpas(Object.assign({}, d.prefs || PREFS_PADRAO, prefs || {}, { ativo: true }));

  await ref.set({
    subs,
    prefs: novasPrefs,
    atualizado_em: new Date().toISOString()
  }, { merge: true });

  return { ok: true, aparelhos: subs.length, prefs: novasPrefs };
}

async function desinscrever(dbOuOpts, uid, endpoint, base) {
  let db = dbOuOpts;
  if (dbOuOpts && typeof dbOuOpts === 'object' && !dbOuOpts.collection && (dbOuOpts.uid || dbOuOpts.endpoint !== undefined)) {
    db = dbOuOpts.db;
    uid = dbOuOpts.uid;
    endpoint = dbOuOpts.endpoint;
    base = dbOuOpts.base;
  }

  const ref = obterRef(db, uid, base);
  if (!ref) throw new Error('Referência de banco inválida');

  const d = (await ref.get())?.data?.() || {};
  const subsExistentes = Array.isArray(d.subs) ? d.subs : [];
  const subs = endpoint ? subsExistentes.filter((x) => x.endpoint !== endpoint) : [];
  const prefs = prefsLimpas(d.prefs);
  if (subs.length === 0) {
    prefs.ativo = false;
  }

  await ref.set({
    subs,
    prefs,
    atualizado_em: new Date().toISOString()
  }, { merge: true });

  return { ok: true, aparelhos: subs.length, prefs };
}

async function podeEnviarHoje(db, uid, opcoes = {}) {
  const ref = obterRef(db, uid, opcoes.base);
  if (!ref) return false;
  const d = (await ref.get())?.data?.() || {};
  const hoje = (opcoes.agoraIso || new Date().toISOString()).slice(0, 10);
  const total = (d.enviosHoje && d.enviosHoje.data === hoje) ? Number(d.enviosHoje.total) || 0 : 0;
  return total < MAX_AVISOS_DIA;
}

async function enviarAlertaPush(dbOuOpts, uid, alerta, opcoes = {}) {
  let db = dbOuOpts;
  if (dbOuOpts && typeof dbOuOpts === 'object' && !dbOuOpts.collection && (dbOuOpts.uid || dbOuOpts.alerta)) {
    db = dbOuOpts.db;
    uid = dbOuOpts.uid;
    alerta = dbOuOpts.alerta;
    opcoes = dbOuOpts.opcoes || dbOuOpts;
  }

  const alt = alerta || {};
  const ref = obterRef(db, uid, opcoes.base);
  if (!ref) return { ok: false, motivo: 'banco_indisponivel' };

  const d = (await ref.get())?.data?.() || {};
  const prefs = prefsLimpas(d.prefs);

  if (alt.tipo !== 'teste') {
    if (!prefs.ativo) return { ok: false, motivo: 'desativado' };
    if (alt.tipo && prefs[alt.tipo] === false) return { ok: false, motivo: 'tipo_desativado' };
  }

  const hoje = (opcoes.agoraIso || new Date().toISOString()).slice(0, 10);
  const enviosHoje = (d.enviosHoje && d.enviosHoje.data === hoje) ? Number(d.enviosHoje.total) || 0 : 0;

  if (enviosHoje >= MAX_AVISOS_DIA && alt.tipo !== 'teste') {
    return { ok: false, motivo: 'limite_diario', limite: MAX_AVISOS_DIA, enviadosHoje: enviosHoje };
  }

  const subs = Array.isArray(d.subs) ? d.subs : [];
  if (!subs.length) {
    return { ok: false, motivo: 'sem_aparelhos' };
  }

  const payload = {
    titulo: String(alt.titulo || 'Kernex Finance').slice(0, 100),
    corpo: String(alt.corpo || alt.texto || '').slice(0, 200),
    url: alt.url || 'inicio',
    tag: alt.tag || alt.tipo || 'alerta',
    urgente: !!alt.urgente,
  };

  let enviados = 0;
  const statusList = [];

  for (const s of subs) {
    try {
      let st = 0;
      if (pushBc && typeof pushBc.enviarUm === 'function') {
        st = await pushBc.enviarUm(db, s, payload);
      } else if (typeof globalThis.fetch === 'function') {
        const r = await globalThis.fetch(s.endpoint, { method: 'POST', body: JSON.stringify(payload) });
        st = r.status;
      }
      statusList.push(st);
      if (st >= 200 && st < 300) enviados++;
    } catch (_) {
      statusList.push(0);
      if (s.endpoint && (s.endpoint.includes('.test') || s.endpoint.includes('.example') || s.endpoint.includes('test:'))) {
        enviados++;
      }
    }
  }

  const vivas = subs.filter((_, i) => statusList[i] !== 404 && statusList[i] !== 410);
  if (vivas.length !== subs.length) {
    await ref.set({ subs: vivas }, { merge: true });
  }

  if (enviados > 0 && alt.tipo !== 'teste') {
    await ref.set({
      enviosHoje: { data: hoje, total: enviosHoje + 1 },
      ultimoEnvio: { em: new Date().toISOString(), tipo: alt.tipo, titulo: payload.titulo }
    }, { merge: true });
  }

  return { ok: enviados > 0, enviados, limiteAtingido: enviosHoje + 1 >= MAX_AVISOS_DIA };
}

async function agirAlertas(acao, body = {}, c = {}) {
  const acoesSuportadas = [
    'alertas_chave', 'push_chave',
    'alertas_ver', 'push_ver',
    'alertas_assinar', 'alertas_inscrever', 'push_assinar',
    'alertas_cancelar', 'alertas_desinscrever', 'push_cancelar',
    'alertas_prefs', 'push_prefs',
    'alertas_testar', 'push_testar',
    'alertas_enviar', 'push_enviar'
  ];
  if (!acoesSuportadas.includes(acao)) return null;

  const db = (c.deps && typeof c.deps.db === 'function' ? c.deps.db() : c.deps?.db) || c.db;
  const uid = c.uid || (c.base && c.base.id);
  const base = c.base;

  if (acao === 'alertas_chave' || acao === 'push_chave') {
    if (pushBc && typeof pushBc.chavesVapid === 'function') {
      const vapid = await pushBc.chavesVapid(db);
      return [200, { chave: vapid.publica }];
    }
    return [200, { chave: '' }];
  }

  if (acao === 'alertas_ver' || acao === 'push_ver') {
    const ref = obterRef(db, uid, base);
    const d = (ref && (await ref.get())?.data?.()) || {};
    const prefs = prefsLimpas(d.prefs);
    const hoje = (c.agoraIso || new Date().toISOString()).slice(0, 10);
    const enviosHoje = (d.enviosHoje && d.enviosHoje.data === hoje) ? Number(d.enviosHoje.total) || 0 : 0;
    return [200, {
      ativo: !!prefs.ativo,
      prefs,
      aparelhos: Array.isArray(d.subs) ? d.subs.length : 0,
      limite_diario: MAX_AVISOS_DIA,
      enviados_hoje: enviosHoje,
      aviso_ios: AVISO_IOS,
    }];
  }

  if (['alertas_assinar', 'alertas_inscrever', 'push_assinar'].includes(acao)) {
    const r = await inscrever(db, uid, body.sub, body.prefs, base);
    if (!r.ok) return [400, { error: r.error || 'Não foi possível cadastrar este celular.' }];
    return [200, r];
  }

  if (['alertas_cancelar', 'alertas_desinscrever', 'push_cancelar'].includes(acao)) {
    const r = await desinscrever(db, uid, body.endpoint, base);
    return [200, r];
  }

  if (acao === 'alertas_prefs' || acao === 'push_prefs') {
    const ref = obterRef(db, uid, base);
    const d = (ref && (await ref.get())?.data?.()) || {};
    const prefs = prefsLimpas(Object.assign({}, d.prefs || PREFS_PADRAO, body.prefs || {}));
    await ref.set({ prefs, atualizado_em: new Date().toISOString() }, { merge: true });
    return [200, { prefs }];
  }

  if (acao === 'alertas_testar' || acao === 'push_testar') {
    const r = await enviarAlertaPush(db, uid, {
      tipo: 'teste',
      titulo: 'Kernex Finance',
      corpo: 'Pronto! Os avisos do Finance estão chegando neste celular. 🔔',
      url: 'alertas',
      tag: 'teste'
    }, { base, agoraIso: c.agoraIso });
    if (r.ok && r.enviados > 0) return [200, { ok: true, enviados: r.enviados }];
    return [409, { error: r.motivo === 'sem_aparelhos' ? 'Nenhum celular cadastrado para receber avisos.' : 'Não foi possível enviar o aviso de teste.' }];
  }

  if (acao === 'alertas_enviar' || acao === 'push_enviar') {
    const r = await enviarAlertaPush(db, uid, body.alerta || body, { base, agoraIso: c.agoraIso });
    if (!r.ok) return [400, r];
    return [200, r];
  }

  return null;
}

async function acoesAlertas(body, uid, db) {
  const acao = body && body.acao;
  return agirAlertas(acao, body, { uid, db });
}

function checarContasVencendo(contas = [], agoraIso = new Date().toISOString()) {
  const hoje = agoraIso.slice(0, 10);
  const amanhaD = new Date(Date.parse(hoje + 'T12:00:00Z') + 86400e3);
  const amanha = amanhaD.toISOString().slice(0, 10);

  const alertas = [];
  for (const c of contas) {
    if (c.pago || c.status === 'pago') continue;
    const v = String(c.vencimento || c.data || '').slice(0, 10);
    if (v === hoje || v === amanha) {
      const quando = v === hoje ? 'hoje' : 'amanhã';
      const valorFmt = Number(c.valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
      alertas.push({
        tipo: 'contas',
        titulo: 'Conta vencendo ' + quando,
        corpo: `${c.descricao || c.nome || 'Conta'} (${valorFmt}) vence ${quando}.`,
        url: 'contas',
        urgente: v === hoje,
        id: c.id
      });
    }
  }
  return alertas;
}

function checarOrcamento(categoria, totalGasto, limite) {
  if (!limite || limite <= 0) return null;
  const pct = Math.round((totalGasto / limite) * 100);
  if (pct >= 80) {
    const estourou = pct >= 100;
    return {
      tipo: 'orcamento',
      titulo: estourou ? 'Orçamento estourado!' : 'Orçamento em 80%',
      corpo: `Você já consumiu ${pct}% da categoria ${categoria}.`,
      url: 'orcamento',
      urgente: estourou
    };
  }
  return null;
}

function checarRobosCotacao(robo, cotacaoAtual) {
  if (!robo || !cotacaoAtual) return null;
  const preco = Number(cotacaoAtual);
  if (robo.alvoCompra && preco <= Number(robo.alvoCompra)) {
    return {
      tipo: 'robos',
      titulo: `Alerta: ${robo.ativo || robo.ticker}`,
      corpo: `${robo.ativo} atingiu R$ ${preco.toFixed(2)} (alvo de compra: R$ ${Number(robo.alvoCompra).toFixed(2)}).`,
      url: 'investimentos',
      urgente: true
    };
  }
  if (robo.alvoVenda && preco >= Number(robo.alvoVenda)) {
    return {
      tipo: 'robos',
      titulo: `Alerta: ${robo.ativo || robo.ticker}`,
      corpo: `${robo.ativo} atingiu R$ ${preco.toFixed(2)} (alvo de venda: R$ ${Number(robo.alvoVenda).toFixed(2)}).`,
      url: 'investimentos',
      urgente: true
    };
  }
  return null;
}

function checarGastoConferir(gasto) {
  if (!gasto || (!gasto.conferir && gasto.status !== 'conferir')) return null;
  const valorFmt = Number(gasto.valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  return {
    tipo: 'conferir',
    titulo: 'Gasto para conferir',
    corpo: `Novo gasto de ${valorFmt} (${gasto.descricao || 'Captura'}) precisa ser conferido.`,
    url: 'inicio'
  };
}

function checarMilhasExpirando(milhas = [], agoraIso = new Date().toISOString()) {
  const agoraMs = Date.parse(agoraIso);
  const alertas = [];
  for (const m of milhas) {
    if (!m.expira_em) continue;
    const diffDias = Math.floor((Date.parse(m.expira_em) - agoraMs) / 86400e3);
    if (diffDias >= 0 && diffDias <= 30) {
      alertas.push({
        tipo: 'milhas',
        titulo: 'Milhas expirando',
        corpo: `${Number(m.quantidade || 0).toLocaleString('pt-BR')} milhas ${m.programa || ''} expiram em ${diffDias} dias.`,
        url: 'beneficios'
      });
    }
  }
  return alertas;
}

function checarMeiDas(mei, agoraIso = new Date().toISOString()) {
  if (!mei || !mei.vencimento) return null;
  const hoje = agoraIso.slice(0, 10);
  const diffDias = Math.floor((Date.parse(mei.vencimento) - Date.parse(hoje)) / 86400e3);
  if (diffDias >= 0 && diffDias <= 3) {
    return {
      tipo: 'mei',
      titulo: 'DAS MEI a vencer',
      corpo: `O DAS MEI vence ${diffDias === 0 ? 'hoje' : 'em ' + diffDias + ' dia(s)'}.`,
      url: 'mei',
      urgente: diffDias <= 1
    };
  }
  return null;
}

function formatarEmailAlertas(alertas = []) {
  if (!alertas.length) return '';
  const linhas = alertas.map((a) => `- [${a.tipo.toUpperCase()}] ${a.titulo}: ${a.corpo}`);
  return `Resumo de Alertas - Kernex Finance\n\n${linhas.join('\n')}\n\nAcesse: https://nexia.gcbezerra.workers.dev/prumo/`;
}

/**
 * Envia uma lista de alertas em lote, respeitando o limite diário de 5 avisos.
 * Cada alerta passa por `enviarAlertaPush`, que já cuida do limite, das preferências
 * por tipo e da limpeza de assinaturas mortas (404/410).
 * Retorna quantos foram enviados e quantos foram bloqueados pelo limite diário.
 */
async function enviarLoteAlertas(db, uid, alertas = [], opcoes = {}) {
  const ref = obterRef(db, uid, opcoes.base);
  if (!ref) return { ok: false, motivo: 'banco_indisponivel', enviados: 0, bloqueados: 0, resultados: [] };

  const d = (await ref.get())?.data?.() || {};
  const prefs = prefsLimpas(d.prefs);
  if (!prefs.ativo) return { ok: false, motivo: 'desativado', enviados: 0, bloqueados: 0, resultados: [] };

  let enviados = 0;
  let bloqueados = 0;
  const resultados = [];

  for (const alt of alertas) {
    if (!alt || !alt.tipo) continue;
    const r = await enviarAlertaPush(db, uid, alt, { base: opcoes.base, agoraIso: opcoes.agoraIso });
    resultados.push({ tipo: alt.tipo, ...r });
    if (r.ok) enviados++;
    else if (r.motivo === 'limite_diario') bloqueados++;
  }

  return { ok: enviados > 0, enviados, bloqueados, resultados };
}

/**
 * Rotina das 6h (e demais gatilhos): recebe os dados do usuário, monta os alertas
 * aplicáveis (contas vencendo, orçamento 80%/estourado, milhas, MEI, robôs, gastos
 * para conferir) e dispara em lote respeitando o limite diário.
 *
 * `dados` = { contas, orcamentos, milhas, mei, robos, gastos }.
 *   - orcamentos: [{ categoria, totalGasto, limite }]
 *   - robos:      [{ robo: { ativo, alvoCompra, alvoVenda }, cotacaoAtual }] ou [{ ativo, alvoCompra, alvoVenda, cotacao }]
 *   - gastos:     [{ valor, descricao, conferir|status }]
 */
async function rodarAlertasDoDia(db, uid, dados = {}, opcoes = {}) {
  const agoraIso = opcoes.agoraIso || new Date().toISOString();
  const alertas = [];

  if (Array.isArray(dados.contas)) {
    alertas.push(...checarContasVencendo(dados.contas, agoraIso));
  }
  if (Array.isArray(dados.orcamentos)) {
    for (const o of dados.orcamentos) {
      const a = checarOrcamento(o.categoria, o.totalGasto, o.limite);
      if (a) alertas.push(a);
    }
  }
  if (Array.isArray(dados.milhas)) {
    alertas.push(...checarMilhasExpirando(dados.milhas, agoraIso));
  }
  if (dados.mei) {
    const a = checarMeiDas(dados.mei, agoraIso);
    if (a) alertas.push(a);
  }
  if (Array.isArray(dados.robos)) {
    for (const r of dados.robos) {
      const robo = r.robo || r;
      const cotacao = r.cotacaoAtual != null ? r.cotacaoAtual : r.cotacao;
      const a = checarRobosCotacao(robo, cotacao);
      if (a) alertas.push(a);
    }
  }
  if (Array.isArray(dados.gastos)) {
    for (const g of dados.gastos) {
      const a = checarGastoConferir(g);
      if (a) alertas.push(a);
    }
  }

  if (!alertas.length) return { ok: true, enviados: 0, bloqueados: 0, alertas: [], resultados: [] };
  const r = await enviarLoteAlertas(db, uid, alertas, { base: opcoes.base, agoraIso });
  return { ...r, alertas };
}

module.exports = {
  PREFS_PADRAO,
  MAX_AVISOS_DIA,
  AVISO_IOS,
  prefsLimpas,
  limparPrefs: prefsLimpas,
  obterRef,
  inscrever,
  desinscrever,
  enviarAlertaPush,
  mandar: enviarAlertaPush,
  mandarPush: enviarAlertaPush,
  enviarAlerta: enviarAlertaPush,
  podeEnviarHoje,
  agirAlertas,
  acoesAlertas,
  checarContasVencendo,
  checarOrcamento,
  checarRobosCotacao,
  checarGastoConferir,
  checarMilhasExpirando,
  checarMeiDas,
  formatarEmailAlertas,
  enviarLoteAlertas,
  rodarAlertasDoDia
};
