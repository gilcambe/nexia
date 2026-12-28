'use strict';
// NEXIA Body Coach — o aluno mexe na própria agenda (24/12/2026): pegar horário livre, trocar a aula de dia, desmarcar,
// entrar na lista de espera e, para quem ainda não é aluno, a aula experimental. O coach controla o pacote de aulas.
// Tudo no mesmo documento da agenda (bc_horarios/{coach}); pacotes em bc_pacotes/{coach}__{aluno}.
const { avisar } = require('./push');
const { acharCoach } = require('./personal');

const limpa = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const agoraBR = () => new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
const novoId = () => Math.random().toString(36).slice(2, 10);
const quando = (h) => `${h.data.slice(8, 10)}/${h.data.slice(5, 7)} às ${h.hora}`;
const ACOES = ['livres_ver', 'livre_pegar', 'aula_desmarcar', 'espera_mudar', 'agenda_config', 'pacote_salvar', 'pacote_aula'];
const livresDe = (doc) => (doc.avulsos || []).filter((a) => a.alunoUid === 'LIVRE' && `${a.data} ${a.hora}` > agoraBR()).sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora));

/** Avisa a lista de espera que abriu vaga. */
async function avisarEspera(db, doc, vaga, menos = '') {
  await Promise.all((doc.espera || []).filter((e) => e.uid !== menos).slice(0, 30).map((e) => avisar(db, e.uid, { titulo: 'Abriu um horário 🎉', corpo: `${quando(vaga)}. Quem tocar primeiro fica com ele.`, url: 'ferramentas/minha-semana', tag: 'vaga', urgente: true }, 'aulas').catch(() => 0)));
}
async function pacoteDe(db, coach, aluno) {
  const p = (await db.collection('bc_pacotes').doc(`${coach}__${aluno}`).get()).data?.();
  return p && p.total ? { total: p.total, dadas: p.dadas || [], restam: Math.max(0, p.total - (p.dadas || []).length) } : null;
}

async function agendaAluno(body, uid, db, eu, { proximos, slotsDe, hojeBR }) {
  const acao = body.acao;
  if (!ACOES.includes(acao)) return null;
  const col = db.collection('bc_horarios');
  const gravar = (coach, doc) => col.doc(coach).set({ ...doc, coachUid: coach, slots: slotsDe(doc), em: Date.now() });

  // ── Coach ──
  if (['agenda_config', 'pacote_salvar', 'pacote_aula'].includes(acao)) {
    if (!eu || eu.papel !== 'coach') return [403, { error: 'Só o coach.' }];
    if (acao === 'agenda_config') {
      const experimental = body.experimental === true;
      await col.doc(uid).set({ coachUid: uid, experimental }, { merge: true });
      await db.collection('bc_diretorio').doc(uid).set({ experimental }, { merge: true });
      return [200, { experimental }];
    }
    const aluno = limpa(body.aluno, 128);
    const a = aluno ? (await db.collection('bc_diretorio').doc(aluno).get()).data?.() : null;
    if (!a || (a.coachUid !== uid && a.parceiroUid !== uid)) return [403, { error: 'Esse aluno não é da sua equipe.' }];
    const ref = db.collection('bc_pacotes').doc(`${uid}__${aluno}`);
    if (acao === 'pacote_salvar') {
      const total = Math.min(200, Math.max(0, Math.round(Number(body.total) || 0)));
      if (!total) { await ref.delete(); return [200, { pacote: null }]; }
      await ref.set({ coach: uid, aluno, total, dadas: [], em: Date.now() }); // pacote novo começa cheio
      return [200, { pacote: await pacoteDe(db, uid, aluno) }];
    }
    const p = (await ref.get()).data?.();
    if (!p) return [404, { error: 'Esse aluno não tem pacote.' }];
    const chave = limpa(body.aula, 40);
    if (!chave) return [400, { error: 'Qual aula?' }];
    const dadas = (p.dadas || []).includes(chave) ? p.dadas.filter((x) => x !== chave) : [...(p.dadas || []), chave].slice(0, 200);
    if (dadas.length > p.total) return [409, { error: 'O pacote acabou. Faça um novo para este aluno.' }];
    await ref.set({ dadas }, { merge: true });
    const novo = await pacoteDe(db, uid, aluno);
    if (dadas.length > (p.dadas || []).length && novo.restam <= 1) await avisar(db, aluno, { titulo: novo.restam ? 'Falta 1 aula do seu pacote' : 'Seu pacote de aulas acabou', corpo: 'Fale com o seu coach para renovar.', url: 'chat', tag: 'pacote' }, 'aulas').catch(() => 0);
    return [200, { pacote: novo }];
  }

  // ── Aluno (ou visitante, pelo código do coach que aceita aula experimental) ──
  if (eu && eu.papel === 'coach') return [403, { error: 'Essa parte é do aluno.' }];
  let coach = (eu && eu.coachUid) || '';
  let visitante = false;
  if (body.codigo) {
    const c = await acharCoach(db, body.codigo);
    if (!c) return [404, { error: 'Profissional não encontrado.' }];
    visitante = c.id !== coach;
    if (visitante && (c.data().experimental !== true || c.data().buscavel !== true)) return [403, { error: 'Esse profissional não abriu aula experimental.' }];
    coach = c.id;
  }
  if (!coach) return [200, { livres: [], minhas: [], espera: false, pacote: null }];
  const doc = (await col.doc(coach).get()).data?.() || {};
  const minhas = () => proximos(doc, hojeBR(), 21, uid).filter((h) => !h.cancelado && `${h.data} ${h.hora}` > agoraBR()).slice(0, 10).map(({ id, data, hora, duracao, local, experimental }) => ({ id, data, hora, duracao, local, experimental: !!experimental }));
  const resposta = async () => [200, { livres: livresDe(doc).slice(0, 20).map(({ id, data, hora, duracao, local }) => ({ id, data, hora, duracao, local })), minhas: minhas(), espera: (doc.espera || []).some((e) => e.uid === uid), pacote: visitante ? null : await pacoteDe(db, coach, uid) }];
  if (acao === 'livres_ver') return resposta();
  const nome = (eu && eu.nome) || limpa(body.nome, 60) || 'Aluno';

  if (acao === 'espera_mudar') {
    if (visitante) return [403, { error: 'A lista de espera é para alunos.' }];
    doc.espera = (doc.espera || []).filter((e) => e.uid !== uid);
    if (body.sim === true) doc.espera.push({ uid, nome, em: Date.now() });
    await col.doc(coach).set({ coachUid: coach, espera: doc.espera }, { merge: true });
    return resposta();
  }

  // Aula que o aluno solta: cancela só aquele dia e o horário volta como livre.
  const soltar = (alvo) => {
    const h = alvo && proximos(doc, limpa(alvo.data, 10), 1, uid).find((x) => x.id === limpa(alvo.id, 12) && !x.cancelado);
    if (!h || `${h.data} ${h.hora}` <= agoraBR()) return null;
    if (h.fixo) doc.cancelados = { ...(doc.cancelados || {}), [`${h.data}|${h.id}`]: true };
    else doc.avulsos = doc.avulsos.filter((a) => a.id !== h.id);
    const vaga = { id: novoId(), alunoUid: 'LIVRE', data: h.data, hora: h.hora, duracao: h.duracao, local: h.local || '' };
    doc.avulsos = [...(doc.avulsos || []), vaga];
    return vaga;
  };

  if (acao === 'aula_desmarcar') {
    const vaga = soltar(body);
    if (!vaga) return [404, { error: 'Essa aula já passou ou já foi desmarcada.' }];
    await gravar(coach, doc);
    await avisar(db, coach, { titulo: '❌ Aula desmarcada', corpo: `${nome} desmarcou ${quando(vaga)}. O horário ficou livre.`, url: 'coach/agenda', tag: 'aula' }, 'aulas').catch(() => 0);
    await avisarEspera(db, doc, vaga, uid);
    return resposta();
  }

  // livre_pegar
  const id = limpa(body.id, 12);
  const livre = livresDe(doc).find((a) => a.id === id);
  if (!livre) return [409, { error: 'Esse horário acabou de ser ocupado. Escolha outro.' }];
  if (visitante && (doc.avulsos || []).some((a) => a.alunoUid === uid && a.experimental)) return [409, { error: 'Você já usou a aula experimental com esse profissional.' }];
  let solta = null;
  if (body.trocar) { solta = soltar(body.trocar); if (!solta) return [404, { error: 'A aula que você quer trocar já passou ou foi desmarcada.' }]; }
  doc.avulsos = doc.avulsos.map((a) => (a.id === id ? { ...a, alunoUid: uid, ...(visitante ? { experimental: true, nome } : {}) } : a));
  doc.espera = (doc.espera || []).filter((e) => e.uid !== uid);
  await gravar(coach, doc);
  if (visitante && !eu) await db.collection('bc_diretorio').doc(uid).set({ papel: 'aluno', nome, coachUid: '', codigo: '' }, { merge: true });
  await avisar(db, coach, { titulo: visitante ? '🙋 Aula experimental marcada' : solta ? '🔁 Aula remarcada' : '📅 Horário ocupado', corpo: `${nome}: ${solta ? `de ${quando(solta)} para ` : ''}${quando(livre)}.`, url: 'coach/agenda', tag: 'aula' }, 'aulas').catch(() => 0);
  if (solta) await avisarEspera(db, doc, solta, uid);
  return resposta();
}
module.exports = { agendaAluno, avisarEspera, pacoteDe };
