'use strict';
// NEXIA Body Coach — mensagem agendada do coach (24/12/2026): ele escreve agora e ela sai no dia e na hora escolhidos.
const { avisarConversa } = require('./push');

const limpa = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const agoraBR = (t) => new Date(t - 3 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
const QUANDO = /^\d{4}-\d{2}-\d{2} ([01]\d|2[0-3]):[0-5]\d$/;
const MAX = 30;

async function agendadas(body, uid, db, eu, outro) {
  const acao = body.acao;
  if (!['agendada_criar', 'agendada_listar', 'agendada_apagar'].includes(acao)) return null;
  if (eu.papel !== 'coach') return [403, { error: 'Só o coach agenda mensagens.' }];
  const col = db.collection('bc_agendadas');
  const minhas = async () => (await col.where('de', '==', uid).limit(200).get()).docs.map((d) => ({ id: d.id, ...d.data() }));
  if (acao === 'agendada_criar') {
    const texto = limpa(body.texto, 1500); const quando = limpa(body.quando, 16);
    if (!texto) return [400, { error: 'Escreva a mensagem.' }];
    if (!QUANDO.test(quando) || quando <= agoraBR(Date.now())) return [400, { error: 'Escolha um dia e uma hora que ainda não passaram.' }];
    if (quando > agoraBR(Date.now() + 366 * 86400000)) return [400, { error: 'Dá para agendar até 1 ano à frente.' }];
    if ((await minhas()).filter((m) => m.para === outro).length >= MAX) return [409, { error: 'Você já tem muitas mensagens agendadas para este aluno.' }];
    await col.add({ de: uid, para: outro, texto, quando, dia: quando.slice(0, 10), em: Date.now() });
  } else if (acao === 'agendada_apagar') {
    const ref = col.doc(limpa(body.id, 60).replace(/[^a-zA-Z0-9_-]/g, '') || '_');
    const m = (await ref.get()).data?.();
    if (!m || m.de !== uid) return [404, { error: 'Essa mensagem já saiu ou foi apagada.' }];
    await ref.delete();
  }
  const lista = (await minhas()).filter((m) => m.para === outro).sort((a, b) => a.quando.localeCompare(b.quando)).map(({ id, texto, quando }) => ({ id, texto, quando }));
  return [200, { agendadas: lista }];
}

/** Robô de 5 em 5 minutos: manda as que já deram a hora (as de ontem também, se o robô ficou parado). */
async function enviarAgendadas(db, t) {
  const agora = agoraBR(t);
  let enviadas = 0;
  for (const dia of [agoraBR(t - 86400000).slice(0, 10), agora.slice(0, 10)]) {
    for (const d of (await db.collection('bc_agendadas').where('dia', '==', dia).limit(300).get()).docs) {
      const m = d.data();
      if (m.quando > agora) continue;
      await db.collection('bc_agendadas').doc(d.id).delete(); // apaga antes de mandar: nunca sai duas vezes
      const dir = db.collection('bc_diretorio');
      const aluno = (await dir.doc(m.para).get()).data?.() || {};
      if (aluno.coachUid !== m.de && aluno.parceiroUid !== m.de) continue; // saiu da equipe
      const coach = (await dir.doc(m.de).get()).data?.() || {};
      await db.collection('bc_conversas').doc([m.de, m.para].sort().join('__')).collection('mensagens').add({ de: m.de, texto: m.texto, em: Date.now() });
      await avisarConversa(db, m.para, coach.nome || 'Seu coach', m.texto).catch(() => 0);
      enviadas += 1;
    }
  }
  return enviadas;
}
module.exports = { agendadas, enviarAgendadas };
