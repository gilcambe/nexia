'use strict';

// NEXIA Body Coach — o que as pessoas usam (24/12/2026). Só contagem: quantas vezes cada tela foi aberta no dia,
// somando todo mundo, e em que passo cada conta está (questionário, 1º treino). Nada de saúde e nada de quem abriu o quê.
// O celular soma sozinho e manda uma vez por dia: 1 gravação por pessoa por dia, para não gastar o banco grátis.

const crypto = require('node:crypto');

const DIA = 86400000;
const diaBR = (t) => new Date(t - 3 * 3600000).toISOString().slice(0, 10);
const EVENTOS = ['visita', 'experimentou', 'quis_salvar'];
const MARCOS = ['questionario', 'treino'];
const TELA_OK = /^[a-z0-9-]{1,24}(\/[a-z0-9-]{1,24}){0,2}$/; // sem código de pessoa (que tem maiúscula ou é comprido)

const somar = (a, b) => { const o = { ...(a || {}) }; for (const [k, n] of Object.entries(b)) o[k] = (Number(o[k]) || 0) + n; return o; };

/** Visitante sem conta: conta a visita, o teste sem cadastro e o "quero salvar". Só número, sem guardar nada da pessoa. */
async function usoPublico(body, db, agora = Date.now()) {
  if (!EVENTOS.includes(body.evento)) return [400, { error: 'Pedido inválido.' }];
  const ref = db.collection('bc_uso').doc(diaBR(agora));
  const d = (await ref.get()).data?.() || {};
  await ref.set({ dia: diaBR(agora), eventos: somar(d.eventos, { [body.evento]: 1 }) }, { merge: true });
  return [200, { ok: true }];
}
// Um código que não volta a ser o endereço da internet da pessoa: só para limitar pedidos repetidos.
const codigoVisitante = (headers = {}) => {
  const ip = headers['cf-connecting-ip'] || String(headers['x-forwarded-for'] || '').split(',')[0].trim() || 'sem';
  return `v-${crypto.createHash('sha256').update(`${ip}|${diaBR(Date.now())}`).digest('hex').slice(0, 16)}`;
};

async function usoEnviar(body, uid, db, agora = Date.now()) {
  const conta = db.collection('bc_acesso').doc(uid);
  const c = (await conta.get()).data?.() || {};
  const hoje = diaBR(agora);
  const telas = {};
  if (c.usoDia !== hoje) { // uma vez por dia por conta: ninguém consegue inflar o número
    for (const [k, n] of Object.entries(body.telas && typeof body.telas === 'object' ? body.telas : {}).slice(0, 60)) {
      const v = Math.min(50, Math.max(0, Math.round(Number(n) || 0)));
      if (v && TELA_OK.test(k)) telas[k] = v;
    }
  }
  const marcos = { ...(c.marcos || {}) };
  let mudou = false;
  for (const m of Array.isArray(body.marcos) ? body.marcos : []) if (MARCOS.includes(m) && !marcos[m]) { marcos[m] = agora; mudou = true; }
  const temTelas = Object.keys(telas).length > 0;
  if (temTelas) {
    const ref = db.collection('bc_uso').doc(hoje);
    const d = (await ref.get()).data?.() || {};
    const pessoas = Object.fromEntries(Object.keys(telas).map((k) => [k, 1]));
    await ref.set({ dia: hoje, telas: somar(d.telas, telas), pessoas: somar(d.pessoas, pessoas) }, { merge: true });
  }
  if (temTelas || mudou) await conta.set({ ...(temTelas ? { usoDia: hoje } : {}), ...(mudou ? { marcos } : {}) }, { merge: true });
  return [200, { ok: true }];
}

/** Resumo para o dono: telas mais abertas e o caminho das contas novas dos últimos 30 dias. */
function resumoUso(dias, contas, pagos, agora = Date.now()) {
  let telas = {}; let pessoas = {}; let eventos = {};
  for (const d of dias) { telas = somar(telas, d.telas || {}); pessoas = somar(pessoas, d.pessoas || {}); eventos = somar(eventos, d.eventos || {}); }
  const novas = contas.filter((c) => c.inicio > agora - 30 * DIA && c.tipo !== 'coach');
  return {
    telas: Object.entries(telas).map(([tela, n]) => ({ tela, n, pessoas: pessoas[tela] || 0 })).sort((a, b) => b.pessoas - a.pessoas || b.n - a.n).slice(0, 40),
    funil: {
      visitas: eventos.visita || 0, experimentou: eventos.experimentou || 0, quisSalvar: eventos.quis_salvar || 0,
      contas: novas.length,
      questionario: novas.filter((c) => c.marcos && c.marcos.questionario).length,
      treino: novas.filter((c) => c.marcos && c.marcos.treino).length,
      pagou: novas.filter((c) => pagos.has(c.uid)).length,
    },
  };
}

module.exports = { usoPublico, codigoVisitante, usoEnviar, resumoUso };
