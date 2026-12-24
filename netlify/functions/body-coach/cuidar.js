'use strict';
// NEXIA Body Coach — cuidar do aluno (24/12/2026): pausa (viagem, doença), pesquisa do mês, aniversário e interessados.
const { avisar } = require('./push');

const limpa = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const hojeBR = (t = Date.now()) => new Date(t - 3 * 3600000).toISOString().slice(0, 10);
const DATA = /^\d{4}-\d{2}-\d{2}$/;
const ACOES = ['pausa_salvar', 'satisfacao_ver', 'satisfacao_responder', 'satisfacao_painel', 'aniversario_salvar', 'interessados_listar'];
/** Em pausa hoje? Os lembretes de treino e o "sentimos sua falta" ficam quietos. */
const emPausa = (d, hoje = hojeBR()) => !!(d && d.pausa && d.pausa.ate >= hoje);

async function cuidar(body, uid, db, eu) {
  const acao = body.acao;
  if (!ACOES.includes(acao)) return null;
  const dir = db.collection('bc_diretorio');
  const col = db.collection('bc_satisfacao');

  if (acao === 'pausa_salvar') {
    const ate = limpa(body.ate, 10);
    if (ate && (!DATA.test(ate) || ate < hojeBR() || ate > hojeBR(Date.now() + 120 * 86400000))) return [400, { error: 'Escolha uma data de volta de hoje até 4 meses.' }];
    const pausa = ate ? { ate, motivo: limpa(body.motivo, 80) } : null;
    if (eu) await dir.doc(uid).set({ pausa }, { merge: true });
    if (eu && eu.coachUid) await avisar(db, eu.coachUid, { titulo: ate ? '⏸️ Aluno em pausa' : '▶️ Aluno voltou da pausa', corpo: ate ? `${eu.nome || 'Um aluno'} para até ${ate.slice(8, 10)}/${ate.slice(5, 7)}${pausa.motivo ? `: ${pausa.motivo}` : ''}.` : `${eu.nome || 'Um aluno'} voltou a treinar.`, url: `coach/acompanha/${uid}`, tag: 'pausa' }).catch(() => 0);
    return [200, { pausa }];
  }
  if (acao === 'aniversario_salvar') {
    const dia = limpa(body.dia, 5);
    if (dia && !/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(dia)) return [400, { error: 'Data inválida.' }];
    if (eu) await dir.doc(uid).set({ aniversario: dia }, { merge: true });
    return [200, { dia }];
  }

  const mes = hojeBR().slice(0, 7);
  if (acao === 'satisfacao_ver' || acao === 'satisfacao_responder') {
    if (!eu || eu.papel !== 'aluno' || !eu.coachUid) return [200, { perguntar: false }];
    const ref = col.doc(`${uid}__${mes}`);
    const ja = (await ref.get()).data?.();
    if (acao === 'satisfacao_ver') return [200, { perguntar: !ja && Number(hojeBR().slice(8)) >= 20 }];
    const nota = Math.round(Number(body.nota));
    if (!(nota >= 0 && nota <= 10)) return [400, { error: 'Dê uma nota de 0 a 10.' }];
    await ref.set({ aluno: uid, coach: eu.coachUid, nome: eu.nome || 'Aluno', nota, texto: limpa(body.texto, 400), mes, em: Date.now() });
    if (nota <= 6) await avisar(db, eu.coachUid, { titulo: `${eu.nome || 'Um aluno'} deu nota ${nota}`, corpo: limpa(body.texto, 120) || 'Vale uma conversa hoje.', url: `chat?com=${uid}`, tag: 'satisfacao' }).catch(() => 0);
    return [200, { perguntar: false }];
  }

  if (!eu || eu.papel !== 'coach') return [403, { error: 'Só o coach.' }];
  if (acao === 'satisfacao_painel') {
    const l = (await col.where('coach', '==', uid).limit(500).get()).docs.map((d) => d.data()).sort((a, b) => b.em - a.em);
    const desteMes = l.filter((x) => x.mes === mes);
    return [200, { media: desteMes.length ? Math.round((desteMes.reduce((s, x) => s + x.nota, 0) / desteMes.length) * 10) / 10 : null, respostas: l.slice(0, 40).map(({ aluno, nome, nota, texto, mes: m }) => ({ aluno, nome, nota, texto, mes: m })) }];
  }
  // interessados: pediram ou marcaram aula experimental e ainda não são alunos
  const [pedidos, agenda] = await Promise.all([db.collection('bc_pedidos_personal').where('coachUid', '==', uid).limit(100).get(), db.collection('bc_horarios').doc(uid).get()]);
  const m = new Map();
  for (const d of pedidos.docs) { const p = d.data(); if (p.status !== 'aceito') m.set(p.alunoUid || d.id, { uid: p.alunoUid || d.id, nome: p.nome || 'Aluno', situacao: p.status === 'pendente' ? 'Pediu para treinar e espera a sua resposta' : 'Você recusou o pedido', em: p.em || 0 }); }
  for (const a of (agenda.data?.() || {}).avulsos || []) if (a.experimental) m.set(a.alunoUid, { uid: a.alunoUid, nome: a.nome || 'Visitante', situacao: `Aula experimental ${a.data.slice(8, 10)}/${a.data.slice(5, 7)} às ${a.hora}`, em: Date.parse(`${a.data}T12:00:00Z`) });
  const lista = [];
  for (const x of m.values()) { const d = (await dir.doc(x.uid).get()).data?.() || {}; if (d.coachUid !== uid && d.parceiroUid !== uid) lista.push({ ...x, livre: !d.coachUid }); }
  return [200, { interessados: lista.sort((a, b) => b.em - a.em).slice(0, 50) }];
}

/** 09:00: avisa o coach dos aniversários do dia, já com a mensagem pronta na conversa. */
async function avisarAniversarios(db, t, s) {
  if (s !== '09:00') return 0;
  const hoje = hojeBR(t);
  let n = 0;
  for (const d of (await db.collection('bc_diretorio').where('aniversario', '==', hoje.slice(5)).limit(300).get()).docs) {
    const a = d.data();
    if (!a.coachUid || a.parabens === hoje) continue;
    await db.collection('bc_diretorio').doc(d.id).set({ parabens: hoje }, { merge: true });
    const texto = `Parabéns, ${(a.nome || '').split(' ')[0]}! 🎉 Muita saúde e um ano de muitos treinos.`;
    n += await avisar(db, a.coachUid, { titulo: `🎂 Hoje é aniversário de ${a.nome || 'um aluno'}`, corpo: 'Toque para mandar os parabéns: a mensagem já está escrita.', url: `chat?com=${encodeURIComponent(d.id)}&texto=${encodeURIComponent(texto)}`, tag: 'aniversario' }).catch(() => 0);
  }
  return n;
}
module.exports = { cuidar, emPausa, avisarAniversarios };
