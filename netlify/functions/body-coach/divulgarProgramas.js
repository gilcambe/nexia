'use strict';
// Divulgação dos programas à venda (24/12/2026, pedido do dono): o app mostra os programas a quem treina sozinho
// e lembra coach e dono de postar. Quem tem coach só vê os programas do coach dele: conteúdos não se misturam.
const { avisar } = require('./push');
const { liberado, precoDeVenda } = require('./kernexVenda');

const DEZ_MIN = 10 * 60000;
const agoraBR = (t) => new Date(t - 3 * 3600000);
const diaBR = (t) => agoraBR(t).toISOString().slice(0, 10);

async function aVenda(db) {
  return (await db.collection('bc_programas').where('kernex', '==', true).limit(200).get()).docs
    .map((d) => ({ id: d.id, ...d.data() })).filter((p) => p.ativo !== false && !p.apagado && liberado(p));
}

// Guardado por 10 minutos: a tela Hoje abre muitas vezes e o limite grátis de leitura é por dia.
const guardado = new WeakMap();
async function lista(db, t) {
  const g = guardado.get(db);
  if (g && t - g.em < DEZ_MIN) return g.itens;
  const progs = await aVenda(db);
  const coaches = {};
  await Promise.all([...new Set(progs.map((p) => p.coachUid))].map(async (c) => { coaches[c] = (await db.collection('bc_diretorio').doc(c).get()).data?.() || {}; }));
  const itens = progs.map((p) => ({ p, c: coaches[p.coachUid] })).filter(({ c }) => c.codigo).map(({ p, c }) => ({ coachUid: p.coachUid,
    publico: { id: p.id, titulo: p.titulo, preco: precoDeVenda(p), semanas: p.semanas || 8, responsavel: p.responsavel || '', coach: c.marca?.nome || c.nome || 'Personal', codigo: c.usuario || c.codigo } }));
  guardado.set(db, { em: t, itens });
  return itens;
}

async function vitrine(body, uid, db, eu, t = Date.now()) {
  if (body.acao !== 'programas_vitrine') return null;
  if (eu && eu.papel === 'coach') return [200, { programas: [] }];
  const meuCoach = (eu && eu.coachUid) || '';
  const itens = (await lista(db, t)).filter((x) => !meuCoach || x.coachUid === meuCoach).map((x) => x.publico);
  // Cada dia começa por um programa diferente, para todos os coaches aparecerem.
  const inicio = itens.length ? Math.floor((t - 3 * 3600000) / 86400000) % itens.length : 0;
  return [200, { programas: [...itens.slice(inicio), ...itens.slice(0, inicio)].slice(0, 12) }];
}

/** Segunda, quarta e sexta às 11:00: "Seu post de hoje está pronto". No máximo um por dia para cada pessoa. */
async function lembrarDivulgar(db, t, s) {
  if (s !== '11:00' || ![1, 3, 5].includes(agoraBR(t).getUTCDay())) return 0;
  const progs = await aVenda(db);
  if (!progs.length) return 0;
  const dono = ((await db.collection('bc_config').doc('kernex').get()).data?.() || {}).donoUid;
  const quem = new Map(progs.map((p) => [p.coachUid, 'coach/programas']));
  if (dono) quem.set(dono, 'admin/painel');
  const hoje = diaBR(t);
  let enviados = 0;
  for (const [uid, url] of quem) {
    const ref = db.collection('bc_push').doc(uid);
    const d = (await ref.get()).data?.();
    if (!d || !Array.isArray(d.subs) || !d.subs.length || d.lembrouDivulgar === hoje) continue;
    await ref.set({ lembrouDivulgar: hoje }, { merge: true });
    enviados += await avisar(db, uid, { titulo: 'Seu post de hoje está pronto 📣', corpo: 'Toque, confira e poste.', url, tag: 'divulgar' });
  }
  return enviados;
}

module.exports = { vitrine, lembrarDivulgar };
