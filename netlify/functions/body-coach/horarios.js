'use strict';

// NEXIA Body Coach — agenda do coach (12/12/2026): horários fixos de cada aluno (ex.: seg/qua/sex 07:00),
// aulas avulsas e cancelamento de um dia só. O coach vê os próximos 7 dias; o aluno vê os próximos horários dele.
// Grátis: um documento por coach em bc_horarios. Ninguém vê horário de outro aluno.

const { avisar, avisarConversa, slot } = require('./push');
const { agendaAluno, avisarEspera } = require('./agendaAluno');

const limpa = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const hojeBR = (t = Date.now()) => new Date(t - 3 * 3600000).toISOString().slice(0, 10);
const somaDias = (data, n) => new Date(Date.parse(`${data}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const diaSemana = (data) => new Date(`${data}T12:00:00Z`).getUTCDay();
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const idNovo = () => Math.random().toString(36).slice(2, 10);

function limpar(body, alunosOk) {
  const base = (x) => ({
    id: limpa(x && x.id, 12).replace(/[^a-z0-9]/gi, '') || idNovo(),
    alunoUid: limpa(x && x.alunoUid, 80),
    hora: limpa(x && x.hora, 5),
    duracao: Math.min(240, Math.max(15, Math.round(Number(x && x.duracao) || 60))),
    local: limpa(x && x.local, 60),
  });
  const fixos = (Array.isArray(body.fixos) ? body.fixos : []).slice(0, 200)
    .map((x) => ({ ...base(x), dia: Math.round(Number(x && x.dia)) }))
    .filter((x) => alunosOk.has(x.alunoUid) && HORA.test(x.hora) && x.dia >= 0 && x.dia <= 6);
  const hoje = hojeBR();
  const avulsos = (Array.isArray(body.avulsos) ? body.avulsos : []).slice(0, 200)
    .map((x) => ({ ...base(x), data: limpa(x && x.data, 10), obs: limpa(x && x.obs, 120) }))
    .filter((x) => alunosOk.has(x.alunoUid) && HORA.test(x.hora) && DATA.test(x.data) && x.data >= somaDias(hoje, -1));
  return { fixos, avulsos };
}

/** Horários de [de, de+dias): fixos que caem no dia da semana + avulsos, sem os cancelados, em ordem. */
function proximos(doc, de, dias, soAluno) {
  const fixos = (doc && doc.fixos) || [];
  const avulsos = (doc && doc.avulsos) || [];
  const cancelados = (doc && doc.cancelados) || {};
  const out = [];
  for (let i = 0; i < dias; i += 1) {
    const data = somaDias(de, i);
    const ds = diaSemana(data);
    for (const f of fixos) if (f.dia === ds) out.push({ ...f, data, fixo: true });
    for (const a of avulsos) if (a.data === data) out.push({ ...a, fixo: false });
  }
  return out
    .filter((x) => !soAluno || x.alunoUid === soAluno)
    .map((x) => ({ ...x, cancelado: !!cancelados[`${x.data}|${x.id}`] }))
    .sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));
}

// Lembrete da aula, 1 hora antes, para o coach e para o aluno (24/12/2026). Cada agenda guarda em `slots` as horas
// em que tem aviso, para o robô de 5 em 5 minutos ler só quem é da vez (limite grátis do banco).
const UMA_HORA = 3600000;
const slotsDe = (doc) => [...new Set([...(doc.fixos || []), ...(doc.avulsos || [])].filter((x) => HORA.test(x.hora)).map((x) => slot(x.hora)))].sort();
async function lembrarAulas(db, t, s) {
  const col = db.collection('bc_horarios');
  // Agendas salvas antes deste lembrete ganham os `slots` uma vez, de madrugada.
  if (s === '03:00') {
    for (const d of (await col.limit(500).get()).docs) if (!Array.isArray(d.data().slots)) await col.doc(d.id).set({ slots: slotsDe(d.data()) }, { merge: true });
  }
  const alvo = new Date(t + UMA_HORA - 3 * UMA_HORA);
  const data = alvo.toISOString().slice(0, 10);
  const sAula = slot(alvo.toISOString().slice(11, 16));
  const marca = `${data} ${sAula}`;
  let enviados = 0;
  for (const d of (await col.where('slots', 'array-contains', sAula).limit(300).get()).docs) {
    const doc = d.data();
    if (doc.lembrou === marca) continue; // o robô rodou duas vezes no mesmo bloco
    const aulas = proximos(doc, data, 1).filter((x) => !x.cancelado && x.alunoUid !== 'LIVRE' && slot(x.hora) === sAula);
    if (!aulas.length) continue;
    await col.doc(d.id).set({ lembrou: marca }, { merge: true });
    const pessoa = async (uid) => (await db.collection('bc_diretorio').doc(uid).get()).data?.() || {};
    const coach = await pessoa(d.id);
    const nomes = [];
    for (const a of aulas) {
      const aluno = await pessoa(a.alunoUid);
      if (aluno.coachUid !== d.id && !a.experimental) continue; // saiu da equipe: o horário antigo não avisa ninguém
      nomes.push(aluno.nome || a.nome || 'Aluno');
      enviados += await avisar(db, a.alunoUid, { titulo: `Aula às ${a.hora} 💪`, corpo: `Com ${coach.nome || 'seu coach'}${a.local ? `, em ${a.local}` : ''}. Falta 1 hora.`, url: '', tag: 'aula', urgente: true }, 'aulas').catch(() => 0);
    }
    if (nomes.length) enviados += await avisar(db, d.id, { titulo: `Aula às ${aulas[0].hora} 📅`, corpo: `${nomes.join(', ')}${aulas[0].local ? `, em ${aulas[0].local}` : ''}. Falta 1 hora.`, url: 'coach/agenda', tag: 'aula', urgente: true }, 'aulas').catch(() => 0);
  }
  return enviados;
}

async function horarios(body, uid, db, eu) {
  const acao = body.acao;
  const doAluno = await agendaAluno(body, uid, db, eu, { proximos, slotsDe, hojeBR });
  if (doAluno) return doAluno;
  if (!['horarios_ver', 'horarios_salvar', 'horario_cancelar', 'meus_horarios'].includes(acao)) return null;
  const dir = db.collection('bc_diretorio');
  const col = db.collection('bc_horarios');
  const souCoach = eu && eu.papel === 'coach';

  if (acao === 'meus_horarios') {
    if (!eu || eu.papel !== 'aluno' || !eu.coachUid) return [200, { horarios: [] }];
    const doc = (await col.doc(eu.coachUid).get()).data?.() || {};
    const lista = proximos(doc, hojeBR(), 14, uid).slice(0, 6).map(({ data, hora, duracao, local, cancelado, fixo }) => ({ data, hora, duracao, local, cancelado, fixo }));
    return [200, { horarios: lista }];
  }

  if (!souCoach) return [403, { error: 'Só o coach.' }];
  const alunos = (await dir.where('coachUid', '==', uid).limit(500).get().catch(() => ({ docs: [] }))).docs
    .map((d) => ({ uid: d.id, nome: limpa(d.data().nome, 60) || 'Aluno', foto: typeof d.data().foto === 'string' ? d.data().foto : '' }))
    .sort((a, b) => a.nome.localeCompare(b.nome));
  const alunosOk = new Set(alunos.map((a) => a.uid));
  const ref = col.doc(uid);
  const atual = (await ref.get()).data?.() || {};
  // Horário livre e aula experimental não têm aluno da equipe: antes sumiam ao salvar.
  const experimentais = new Map((atual.avulsos || []).filter((a) => a.experimental).map((a) => [a.id, a]));
  alunosOk.add('LIVRE');
  experimentais.forEach((a) => alunosOk.add(a.alunoUid));

  if (acao === 'horarios_ver') {
    const de = DATA.test(body.de) ? body.de : hojeBR();
    const pacotes = {};
    for (const d of (await db.collection('bc_pacotes').where('coach', '==', uid).limit(300).get()).docs) { const p = d.data(); pacotes[p.aluno] = { total: p.total, dadas: p.dadas || [], restam: Math.max(0, p.total - (p.dadas || []).length) }; }
    return [200, { experimental: !!atual.experimental, espera: (atual.espera || []).map((e) => e.nome), pacotes, fixos: atual.fixos || [], avulsos: atual.avulsos || [], proximos: proximos(atual, de, 7), alunos: alunos.map(({ uid: u, nome }) => ({ uid: u, nome })), hoje: hojeBR() }];
  }
  if (acao === 'horarios_salvar') {
    const limpo = limpar(body, alunosOk);
    const fixos = limpo.fixos.filter((f) => f.alunoUid !== 'LIVRE');
    const avulsos = limpo.avulsos.map((a) => { const e = experimentais.get(a.id); return e && e.alunoUid === a.alunoUid ? { ...a, experimental: true, nome: e.nome || '' } : a; });
    // Cancelamentos de dias que já passaram não servem mais.
    const ontem = somaDias(hojeBR(), -1);
    const cancelados = Object.fromEntries(Object.entries(atual.cancelados || {}).filter(([k]) => k.slice(0, 10) >= ontem));
    const novo = { ...atual, coachUid: uid, fixos, avulsos, cancelados };
    const antes = new Set((atual.avulsos || []).map((a) => a.id));
    await ref.set({ ...novo, slots: slotsDe({ fixos, avulsos }), em: Date.now() });
    const vaga = avulsos.find((a) => a.alunoUid === 'LIVRE' && !antes.has(a.id));
    if (vaga) await avisarEspera(db, novo, vaga);
    return [200, { fixos, avulsos, proximos: proximos({ fixos, avulsos, cancelados }, hojeBR(), 7) }];
  }
  // horario_cancelar: cancela (ou volta) um horário num dia só e avisa o aluno.
  const data = limpa(body.data, 10);
  const id = limpa(body.id, 12);
  const h = proximos(atual, data, 1).find((x) => x.id === id);
  if (!DATA.test(data) || !h) return [404, { error: 'Horário não encontrado.' }];
  const cancelados = { ...(atual.cancelados || {}) };
  const chave = `${data}|${id}`;
  const cancelar = body.cancelar !== false;
  if (cancelar) cancelados[chave] = true; else delete cancelados[chave];
  await ref.set({ cancelados }, { merge: true });
  const [, m, d] = data.split('-');
  await avisarConversa(db, h.alunoUid, eu.nome, cancelar ? `❌ Horário de ${DIAS[diaSemana(data)]} ${d}/${m} às ${h.hora} cancelado.` : `✅ Horário de ${DIAS[diaSemana(data)]} ${d}/${m} às ${h.hora} confirmado de novo.`).catch(() => {});
  return [200, { ok: true, cancelado: cancelar }];
}

// Alunos podem pedir horários "LIVRE".
function livreAdicionar(avulsos, data, hora, duracao, local) {
  return [...avulsos, { id: Math.random().toString(36).slice(2, 10), alunoUid: 'LIVRE', data, hora, duracao, local }];
}
function livrePedir(avulsos, id, alunoUid) {
  return avulsos.map((a) => (a.id === id && a.alunoUid === 'LIVRE' ? { ...a, alunoUid } : a));
}

module.exports = { lembrarAulas, slotsDe, horarios, proximos, limpar, livreAdicionar, livrePedir };
