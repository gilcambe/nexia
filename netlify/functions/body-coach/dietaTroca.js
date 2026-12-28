'use strict';
// NEXIA Body Coach — aviso na véspera de trocar de dieta (24/12/2026). O app manda as próximas datas do rodízio;
// às 19:00 o robô lê só quem troca amanhã e confere no perfil se o rodízio ainda vale (o coach pode ter mandado outra).
const { avisar } = require('./push');

const DATA = /^\d{4}-\d{2}-\d{2}$/;
const diaBR = (t) => new Date(t - 3 * 3600000).toISOString().slice(0, 10);

async function salvarTrocas(db, uid, lista) {
  const trocas = (Array.isArray(lista) ? lista : []).filter((x) => x && DATA.test(x.em)).slice(0, 8);
  const ref = db.collection('bc_dieta_troca').doc(uid);
  if (!trocas.length) { await ref.delete(); return [200, { trocas: 0 }]; }
  await ref.set({ dias: trocas.map((x) => x.em), nomes: Object.fromEntries(trocas.map((x) => [x.em, String(x.nome || '').trim().slice(0, 60)])), em: Date.now() });
  return [200, { trocas: trocas.length }];
}

async function avisarVespera(db, t, s) {
  if (s !== '19:00') return 0;
  const amanha = diaBR(t + 86400000);
  let enviados = 0;
  for (const d of (await db.collection('bc_dieta_troca').where('dias', 'array-contains', amanha).limit(500).get()).docs) {
    const x = d.data();
    if (x.avisou === amanha) continue;
    await db.collection('bc_dieta_troca').doc(d.id).set({ avisou: amanha }, { merge: true });
    const p = (await db.collection('bodycoach_users').doc(d.id).collection('profile').doc('main').get()).data?.() || {};
    const vale = p.plano_nutri && p.ciclo_dieta && (p.ciclo_dieta.dietas || []).some((y) => y.plano && y.plano.importado_em === p.plano_nutri.importado_em);
    if (!vale) continue;
    enviados += await avisar(db, d.id, { titulo: 'Amanhã a dieta muda 🔄', corpo: `${(x.nomes || {})[amanha] || 'Começa a próxima dieta'}. Toque para ver a lista de compras.`, url: 'ferramentas/lista-compras', tag: 'dieta' }, 'refeicao').catch(() => 0);
  }
  return enviados;
}
module.exports = { salvarTrocas, avisarVespera };
