'use strict';

// NEXIA Body Coach — acompanhamento coach x aluno (15/12/2026). Só entre coach e aluno vinculados
// (o roteador já conferiu o vínculo antes de chamar). Tudo grátis, no mesmo banco:
// - notas privadas do coach sobre o aluno (o aluno nunca lê): bc_notas_coach/{coach}__{aluno}
// - pedido de troca de exercício (aluno pede, coach aprova/recusa): bc_trocas
// - versões da ficha (guardadas a cada ficha nova, com "voltar"): bc_ficha_versoes/{aluno}
// - metas combinadas (coach cria, os dois veem o progresso real): bc_metas/{coach}__{aluno}
// - linha do tempo do acompanhamento (mensagens do coach, metas, trocas e versões): só leitura

const crypto = require('crypto');
const { avisarConversa } = require('./push');

const limpa = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const novoId = () => crypto.randomBytes(6).toString('hex');
const MAX_NOTAS = 200;
const MAX_VERSOES = 20;
const MAX_METAS = 12;
const MOTIVOS = ['dor', 'aparelho', 'nao_sei', 'outro'];
const TIPOS_META = ['treinos_semana', 'peso', 'carga'];
const ACOES = ['nota_listar', 'nota_salvar', 'nota_apagar', 'troca_pedir', 'troca_pedidos', 'troca_responder',
  'versoes_listar', 'versao_voltar', 'meta_listar', 'meta_salvar', 'meta_apagar', 'acompanhamento_ver'];
const ESCRITAS = ['nota_salvar', 'nota_apagar', 'troca_pedir', 'troca_responder', 'versao_voltar', 'meta_salvar', 'meta_apagar'];

/** Guarda a ficha atual do aluno como versão antes de trocar (chamado por gravarPrescricao). */
async function guardarVersao(db, aluno, fichaAtual, por) {
  if (!fichaAtual || !Array.isArray(fichaAtual.dias)) return;
  const ref = db.collection('bc_ficha_versoes').doc(aluno);
  const atual = (await ref.get()).data?.() || {};
  const versoes = Array.isArray(atual.versoes) ? atual.versoes : [];
  const v = { id: novoId(), em: Date.now(), por: limpa(por, 60) || 'Coach', nome: limpa(fichaAtual.nome, 80), ficha: fichaAtual };
  await ref.set({ versoes: [v, ...versoes].slice(0, MAX_VERSOES) });
}

/** O que mudou de uma ficha para outra, em frases curtas (para a tela de versões). */
function diferencas(antes, depois) {
  const lista = (f) => (f && Array.isArray(f.dias) ? f.dias : []).flatMap((d, i) => (d.exercicios || []).map((e) => ({ dia: d.titulo || `Treino ${i + 1}`, ...e })));
  const a = lista(antes); const d = lista(depois);
  const chave = (e) => `${e.dia}|${e.id || e.nome}`;
  const mapaA = new Map(a.map((e) => [chave(e), e]));
  const mapaD = new Map(d.map((e) => [chave(e), e]));
  const out = [];
  for (const [k, e] of mapaD) {
    const x = mapaA.get(k);
    if (!x) out.push(`+ ${e.nome} (${e.dia})`);
    else if (x.series !== e.series || x.reps !== e.reps || x.carga !== e.carga) out.push(`${e.nome}: ${x.series}x${x.reps}${x.carga ? ` ${x.carga}` : ''} → ${e.series}x${e.reps}${e.carga ? ` ${e.carga}` : ''}`);
  }
  for (const [k, e] of mapaA) if (!mapaD.has(k)) out.push(`- ${e.nome} (${e.dia})`);
  return out.slice(0, 30);
}

/** Progresso real de uma meta com os dados do aluno (diretório e perfil). */
function progressoMeta(m, dAluno, pesoAtual) {
  if (m.tipo === 'treinos_semana') {
    const atual = Number(dAluno && dAluno.semana && dAluno.semana.treinos) || 0;
    return { atual, pct: Math.min(100, Math.round((atual / Math.max(1, m.alvo)) * 100)) };
  }
  if (m.tipo === 'peso') {
    if (!(pesoAtual > 0) || !(m.inicio > 0)) return { atual: pesoAtual || null, pct: 0 };
    const total = m.alvo - m.inicio;
    const feito = pesoAtual - m.inicio;
    return { atual: pesoAtual, pct: total === 0 ? 100 : Math.max(0, Math.min(100, Math.round((feito / total) * 100))) };
  }
  // carga: melhor kg registrado no exercício (progressão que o servidor já guarda a cada treino)
  const prog = (dAluno && dAluno.progressao) || {};
  const alvoNome = String(m.exercicio || '').toLowerCase();
  let melhor = 0;
  for (const p of Object.values(prog)) if (p && String(p.nome || '').toLowerCase() === alvoNome) melhor = Math.max(melhor, Number(p.melhor && p.melhor.kg) || 0);
  return { atual: melhor || null, pct: Math.min(100, Math.round((melhor / Math.max(1, m.alvo)) * 100)) };
}

async function pesoDe(db, aluno) {
  const s = await db.collection('bodycoach_users').doc(aluno).collection('progress_entries').orderBy('taken_at', 'desc').limit(5).get().catch(() => null);
  const e = (s ? s.docs.map((x) => x.data()) : []).find((x) => x && x.weight_kg != null);
  return e ? Number(e.weight_kg) : null;
}

async function acompanha(body, uid, db, eu, { outro, dOutro, msgs }) {
  const acao = body.acao;
  if (!ACOES.includes(acao)) return null;
  const souCoach = eu.papel === 'coach';
  const coach = souCoach ? uid : outro;
  const aluno = souCoach ? outro : uid;
  const dAluno = souCoach ? dOutro : eu;
  const nomeAluno = limpa(dAluno && dAluno.nome, 60) || 'Aluno';
  const soCoach = () => [403, { error: 'Só o coach.' }];

  // ---- notas privadas ----
  if (acao.startsWith('nota_')) {
    if (!souCoach) return soCoach();
    const ref = db.collection('bc_notas_coach').doc(`${coach}__${aluno}`);
    const notas = ((await ref.get()).data?.() || {}).notas || [];
    if (acao === 'nota_listar') return [200, { notas }];
    if (acao === 'nota_apagar') {
      const id = limpa(body.id, 20);
      const resto = notas.filter((n) => n.id !== id);
      await ref.set({ notas: resto });
      return [200, { notas: resto }];
    }
    const texto = limpa(body.texto, 2000);
    if (!texto) return [400, { error: 'Escreva a nota.' }];
    const id = limpa(body.id, 20);
    const fixa = body.fixa === true;
    let nova;
    if (id && notas.some((n) => n.id === id)) nova = notas.map((n) => (n.id === id ? { ...n, texto, fixa, editada: Date.now() } : n));
    else nova = [{ id: novoId(), texto, fixa, em: Date.now() }, ...notas].slice(0, MAX_NOTAS);
    await ref.set({ notas: nova });
    return [200, { notas: nova }];
  }

  // ---- pedidos de troca de exercício ----
  if (acao === 'troca_pedir') {
    if (souCoach) return [403, { error: 'Quem pede a troca é o aluno.' }];
    const exercicio = limpa(body.exercicio, 80);
    if (!exercicio) return [400, { error: 'Qual exercício quer trocar?' }];
    const motivo = MOTIVOS.includes(body.motivo) ? body.motivo : 'outro';
    const p = { aluno: uid, coach, nome: nomeAluno, exercicio, exId: limpa(body.exId, 60), grupo: limpa(body.grupo, 30), motivo, detalhe: limpa(body.detalhe, 300), sugestoes: (Array.isArray(body.sugestoes) ? body.sugestoes : []).slice(0, 5).map((s) => ({ id: limpa(s && s.id, 60), nome: limpa(s && s.nome, 80) })).filter((s) => s.nome), status: 'aberto', em: Date.now() };
    const r = await db.collection('bc_trocas').add(p);
    const txt = { dor: 'sente dor', aparelho: 'o aparelho vive ocupado', nao_sei: 'não sabe fazer', outro: 'quer outra opção' }[motivo];
    await avisarConversa(db, coach, nomeAluno, `🔁 ${nomeAluno} pediu para trocar ${exercicio} (${txt}).`).catch(() => {});
    return [200, { pedido: { id: r.id, ...p } }];
  }
  if (acao === 'troca_pedidos') {
    const s = await db.collection('bc_trocas').where(souCoach ? 'coach' : 'aluno', '==', uid).limit(100).get().catch(() => ({ docs: [] }));
    const lista = s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => p.aluno === aluno && p.coach === coach).sort((a, b) => b.em - a.em).slice(0, 30);
    return [200, { pedidos: lista }];
  }
  if (acao === 'troca_responder') {
    if (!souCoach) return soCoach();
    const ref = db.collection('bc_trocas').doc(limpa(body.id, 60));
    const p = (await ref.get()).data?.();
    if (!p || p.coach !== uid || p.aluno !== aluno) return [404, { error: 'Pedido não encontrado.' }];
    if (p.status !== 'aberto') return [409, { error: 'Esse pedido já foi respondido.' }];
    const aprovar = body.aprovar === true;
    const novo = aprovar ? { id: limpa(body.novoId, 60), nome: limpa(body.novoNome, 80) } : null;
    if (aprovar && !novo.nome) return [400, { error: 'Escolha o exercício novo.' }];
    let naFicha = false;
    if (aprovar) {
      // Troca na ficha do coach (se o exercício estiver nela), guardando a versão anterior.
      const perfil = db.collection('bodycoach_users').doc(aluno).collection('profile').doc('main');
      const f = ((await perfil.get()).data?.() || {}).ficha_coach;
      if (f && Array.isArray(f.dias)) {
        const igual = (e) => (p.exId && e.id === p.exId) || String(e.nome || '').toLowerCase() === p.exercicio.toLowerCase();
        if (f.dias.some((d) => (d.exercicios || []).some(igual))) {
          await guardarVersao(db, aluno, f, eu.nome);
          const nova = { ...f, em: Date.now(), dias: f.dias.map((d) => ({ ...d, exercicios: (d.exercicios || []).map((e) => (igual(e) ? { ...e, id: novo.id || e.id, nome: novo.nome } : e)) })) };
          await perfil.set({ ficha_coach: nova }, { merge: true });
          naFicha = true;
        }
      }
    }
    await ref.set({ status: aprovar ? 'aprovado' : 'recusado', novo, resposta: limpa(body.resposta, 300), respondidoEm: Date.now() }, { merge: true });
    const texto = aprovar
      ? `✅ Troca aprovada: ${p.exercicio} → ${novo.nome}.${naFicha ? ' Já está na sua ficha.' : ''}${body.resposta ? ` ${limpa(body.resposta, 300)}` : ''}`
      : `❌ Mantenha ${p.exercicio} por enquanto.${body.resposta ? ` ${limpa(body.resposta, 300)}` : ''}`;
    const m = { de: uid, texto, em: Date.now() };
    await msgs.add(m);
    await avisarConversa(db, aluno, eu.nome, texto).catch(() => {});
    return [200, { ok: true, naFicha }];
  }

  // ---- versões da ficha ----
  if (acao === 'versoes_listar' || acao === 'versao_voltar') {
    if (!souCoach && acao !== 'versoes_listar') return soCoach(); // o aluno só vê o que mudou na ficha dele
    const versoes = ((await db.collection('bc_ficha_versoes').doc(aluno).get()).data?.() || {}).versoes || [];
    const perfil = db.collection('bodycoach_users').doc(aluno).collection('profile').doc('main');
    const atual = ((await perfil.get()).data?.() || {}).ficha_coach || null;
    if (acao === 'versoes_listar') {
      return [200, { versoes: versoes.map((v, i) => ({ id: v.id, em: v.em, por: v.por, nome: v.nome, mudou: diferencas(v.ficha, i === 0 ? atual : versoes[i - 1].ficha) })) }];
    }
    const v = versoes.find((x) => x.id === limpa(body.id, 20));
    if (!v) return [404, { error: 'Versão não encontrada.' }];
    if (atual) await guardarVersao(db, aluno, atual, eu.nome);
    await perfil.set({ ficha_coach: { ...v.ficha, em: Date.now() }, ficha_coach_dia: 0 }, { merge: true });
    const texto = `↩️ Voltei a sua ficha para a versão de ${new Date(v.em - 3 * 3600000).toISOString().slice(0, 10).split('-').reverse().join('/')}. Já está no seu app.`;
    await msgs.add({ de: uid, texto, em: Date.now() });
    await avisarConversa(db, aluno, eu.nome, texto).catch(() => {});
    return [200, { ok: true }];
  }

  // ---- metas combinadas ----
  if (acao.startsWith('meta_')) {
    const ref = db.collection('bc_metas').doc(`${coach}__${aluno}`);
    let metas = ((await ref.get()).data?.() || {}).metas || [];
    if (acao === 'meta_salvar' || acao === 'meta_apagar') {
      if (!souCoach) return soCoach();
      if (acao === 'meta_apagar') metas = metas.filter((m) => m.id !== limpa(body.id, 20));
      else {
        const tipo = TIPOS_META.includes(body.tipo) ? body.tipo : null;
        const alvo = Math.round(Number(body.alvo) * 10) / 10;
        if (!tipo || !(alvo > 0 && alvo < 1000)) return [400, { error: 'Escolha o tipo e o número da meta.' }];
        if (tipo === 'carga' && !limpa(body.exercicio, 80)) return [400, { error: 'Qual exercício?' }];
        const prazo = /^\d{4}-\d{2}-\d{2}$/.test(String(body.prazo || '')) ? body.prazo : null;
        const id = limpa(body.id, 20);
        const base = { tipo, alvo, exercicio: tipo === 'carga' ? limpa(body.exercicio, 80) : '', prazo, titulo: limpa(body.titulo, 80) };
        if (id && metas.some((m) => m.id === id)) metas = metas.map((m) => (m.id === id ? { ...m, ...base } : m));
        else {
          if (metas.length >= MAX_METAS) return [400, { error: `No máximo ${MAX_METAS} metas por aluno.` }];
          metas = [{ id: novoId(), ...base, criada: Date.now(), inicio: tipo === 'peso' ? await pesoDe(db, aluno) : null }, ...metas];
          const texto = `🎯 Nova meta combinada: ${base.titulo || (tipo === 'treinos_semana' ? `${alvo} treinos por semana` : tipo === 'peso' ? `chegar a ${alvo} kg` : `${alvo} kg no ${base.exercicio}`)}${prazo ? ` até ${prazo.split('-').reverse().join('/')}` : ''}.`;
          await msgs.add({ de: uid, texto, em: Date.now() });
          await avisarConversa(db, aluno, eu.nome, texto).catch(() => {});
        }
      }
      await ref.set({ metas });
    }
    const peso = metas.some((m) => m.tipo === 'peso') ? await pesoDe(db, aluno) : null;
    const comProgresso = metas.map((m) => ({ ...m, ...progressoMeta(m, dAluno, peso) }));
    // Meta batida pela primeira vez: marca a data (o app comemora e o coach fica sabendo).
    const novasBatidas = comProgresso.filter((m) => m.pct >= 100 && !m.batidaEm);
    if (novasBatidas.length) {
      const agora = Date.now();
      metas = metas.map((m) => (novasBatidas.some((b) => b.id === m.id) ? { ...m, batidaEm: agora } : m));
      await ref.set({ metas });
      for (const b of novasBatidas) await avisarConversa(db, coach, nomeAluno, `🏆 ${nomeAluno} bateu a meta: ${b.titulo || b.tipo}.`).catch(() => {});
      for (const m of comProgresso) if (novasBatidas.some((b) => b.id === m.id)) m.batidaEm = agora;
    }
    return [200, { metas: comProgresso }];
  }

  // ---- linha do tempo do acompanhamento ----
  if (acao === 'acompanhamento_ver') {
    const s = await msgs.orderBy('em', 'desc').limit(150).get().catch(() => ({ docs: [] }));
    const doCoach = s.docs.map((d) => d.data()).filter((m) => m && m.de === coach && m.texto).slice(0, 80)
      .map((m) => ({ em: m.em, tipo: m.ref ? 'comentario' : /ficha|versão|plano alimentar/i.test(m.texto) ? 'plano' : /meta/i.test(m.texto) ? 'meta' : /troca/i.test(m.texto) ? 'troca' : 'mensagem', texto: limpa(m.texto, 400) }));
    const metas = ((await db.collection('bc_metas').doc(`${coach}__${aluno}`).get()).data?.() || {}).metas || [];
    const batidas = metas.filter((m) => m.batidaEm).map((m) => ({ em: m.batidaEm, tipo: 'conquista', texto: `Meta batida: ${m.titulo || m.tipo}` }));
    const treinos = (Array.isArray(dAluno && dAluno.historico) ? dAluno.historico : []).slice(0, 30).map((h) => ({ em: h.em, tipo: 'treino', texto: `Treino feito: ${limpa(h.titulo, 80)}${h.min ? ` (${h.min} min)` : ''}` }));
    const linha = [...doCoach, ...batidas, ...treinos].filter((x) => x.em > 0).sort((a, b) => b.em - a.em).slice(0, 120);
    return [200, { linha }];
  }
  return null;
}

module.exports = { acompanha, guardarVersao, diferencas, progressoMeta, ESCRITAS };

// Grade de constância (15/12/2026): todos os alunos do coach x últimos 28 dias (treinou ou não),
// a partir da presença que o servidor já guarda a cada treino. Só leitura.
const diaBR = (t) => new Date(t - 3 * 3600000).toISOString().slice(0, 10);
function gradeConstancia(alunos, agora = Date.now(), dias = 28) {
  const datas = Array.from({ length: dias }, (_, i) => diaBR(agora - (dias - 1 - i) * 86400000));
  const linhas = alunos.map((a) => {
    const feitos = new Set((Array.isArray(a.historico) ? a.historico : []).filter((h) => h && h.em > agora - dias * 86400000).map((h) => diaBR(h.em)));
    const marcas = datas.map((d) => feitos.has(d));
    return { uid: a.uid, nome: limpa(a.nome, 60) || 'Aluno', marcas, total: marcas.filter(Boolean).length };
  }).sort((x, y) => x.total - y.total || x.nome.localeCompare(y.nome));
  return { datas, linhas };
}
async function constancia(body, uid, db, eu) {
  if (body.acao !== 'alunos_constancia') return null;
  if (!eu || eu.papel !== 'coach') return [403, { error: 'Só o coach.' }];
  const docs = (await db.collection('bc_diretorio').where('coachUid', '==', uid).limit(300).get().catch(() => ({ docs: [] }))).docs;
  return [200, gradeConstancia(docs.map((d) => ({ uid: d.id, ...d.data() })))];
}
module.exports.constancia = constancia;
module.exports.gradeConstancia = gradeConstancia;
