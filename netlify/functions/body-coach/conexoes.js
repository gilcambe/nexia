'use strict';
// NEXIA Body Coach — conexões (25/12/2026): agenda (.ics), planilha (.csv) e assistente de IA (MCP), cada uma com um
// endereço secreto só dela. O banco guarda só o resumo (sha256) do endereço: quem apaga a conexão, desliga na hora.
// Tudo é leitura: por aqui ninguém muda nada na conta. Quem pede é a própria pessoa, na tela Conexões.
const crypto = require('node:crypto');
const { prefsLimpas } = require('./push');

const TIPOS = ['agenda', 'planilha', 'ia', 'telegram'];
const COL = 'bc_conexoes';
const resumo = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
const novoToken = () => crypto.randomBytes(24).toString('base64url');
const BR = 3 * 3600000;
const diaBR = (t = Date.now()) => new Date(t - BR).toISOString().slice(0, 10);

async function minhas(db, uid) {
  const s = await db.collection(COL).where('uid', '==', uid).limit(20).get();
  return s.docs.map((d) => ({ id: d.id, ...d.data() }));
}
async function conexoes(body, uid, db) {
  const { acao } = body;
  if (acao === 'conexao_ver') return [200, { ligadas: (await minhas(db, uid)).map((c) => ({ tipo: c.tipo, em: c.em, usadoEm: c.usadoEm || 0 })), telegram: process.env.BODYCOACH_TELEGRAM_TOKEN ? process.env.BODYCOACH_TELEGRAM_BOT || '' : '' }];
  if (!TIPOS.includes(body.tipo)) return [400, { error: 'Conexão inválida.' }];
  if (acao === 'conexao_criar') {
    for (const c of await minhas(db, uid)) if (c.tipo === body.tipo) await db.collection(COL).doc(c.id).delete();
    const token = novoToken();
    await db.collection(COL).doc(resumo(token)).set({ uid, tipo: body.tipo, em: Date.now() });
    return [200, { token }]; // só aparece agora
  }
  if (acao === 'conexao_apagar') {
    for (const c of await minhas(db, uid)) if (c.tipo === body.tipo) await db.collection(COL).doc(c.id).delete();
    return [200, { ok: true }];
  }
  return [400, { error: 'Pedido inválido.' }];
}
async function donoDoToken(db, token, tipo) {
  if (!/^[\w-]{32}$/.test(String(token || ''))) return null;
  const d = (await db.collection(COL).doc(resumo(token)).get()).data?.();
  return d && d.tipo === tipo ? d.uid : null;
}

// ---------- dados da pessoa ----------
const lista = async (db, uid, col, campo, n) => (await db.collection('bodycoach_users').doc(uid).collection(col).orderBy(campo, 'desc').limit(n).get()).docs.map((d) => d.data());
const treinosDe = (db, uid, n = 60) => lista(db, uid, 'workouts', 'done_at', n);
const refeicoesDe = (db, uid, n = 60) => lista(db, uid, 'meals', 'created_at', n);
const medidasDe = (db, uid, n = 40) => lista(db, uid, 'progress_entries', 'taken_at', n);

// ---------- agenda ----------
const esc = (s) => String(s || '').replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n').slice(0, 300);
const dobrar = (l) => { const out = []; let s = l; while (Buffer.byteLength(s) > 73) { let n = 73; while (Buffer.byteLength(s.slice(0, n)) > 73) n -= 1; out.push(s.slice(0, n)); s = ` ${s.slice(n)}`; } out.push(s); return out.join('\r\n'); };
const SEM = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const local = (dia, hora) => `${dia.replace(/-/g, '')}T${hora.replace(':', '')}00`;
const maisMin = (dia, hora, min) => { const t = new Date(Date.parse(`${dia}T${hora}:00Z`) + min * 60000).toISOString(); return local(t.slice(0, 10), t.slice(11, 16)); };
function ics({ prefs, aulas }, agora = Date.now()) {
  const hoje = diaBR(agora); const ev = []; const selo = new Date(agora).toISOString().replace(/[-:]|\.\d+/g, '');
  const por = (uid, dia, hora, min, titulo, texto, regra) => ev.push('BEGIN:VEVENT', `UID:${uid}@bodycoach`, `DTSTAMP:${selo}`, `DTSTART;TZID=America/Sao_Paulo:${local(dia, hora)}`, `DTEND;TZID=America/Sao_Paulo:${maisMin(dia, hora, min)}`, `SUMMARY:${esc(titulo)}`, `DESCRIPTION:${esc(texto)}`, ...(regra ? [`RRULE:${regra}`] : []), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT15M', `DESCRIPTION:${esc(titulo)}`, 'END:VALARM', 'END:VEVENT');
  const app = 'https://bodycoach.kernex.com.br/body-coach/';
  if (prefs.treino.ativo && prefs.treino.dias.length) {
    let d = hoje; for (let i = 0; i < 7 && !prefs.treino.dias.includes(new Date(`${d}T12:00:00Z`).getUTCDay()); i += 1) d = new Date(Date.parse(`${d}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);
    por('treino', d, prefs.treino.hora, 60, '💪 Treino', `Abrir o treino de hoje: ${app}workout`, `FREQ=WEEKLY;BYDAY=${prefs.treino.dias.map((x) => SEM[x]).join(',')}`);
  }
  if (prefs.refeicao.ativo) prefs.refeicao.horas.forEach((h) => por(`refeicao-${h.replace(':', '')}`, hoje, h, 20, `🍽️ ${(prefs.refeicao.nomes || {})[h] || 'Refeição'}`, `Ver a dieta: ${app}nutrition`, 'FREQ=DAILY'));
  for (const a of aulas) por(`aula-${a.id}`, a.data, a.hora, a.duracao || 60, `🏋️ Aula${a.local ? ` · ${a.local}` : ''}`, `Minha semana: ${app}ferramentas/minha-semana`);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KERNEX//Body Coach//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Body Coach', 'X-WR-TIMEZONE:America/Sao_Paulo', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H', 'BEGIN:VTIMEZONE', 'TZID:America/Sao_Paulo', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:-0300', 'TZOFFSETTO:-0300', 'TZNAME:-03', 'END:STANDARD', 'END:VTIMEZONE', ...ev, 'END:VCALENDAR'].map(dobrar).join('\r\n') + '\r\n';
}
async function agendaDe(db, uid) {
  const prefs = prefsLimpas(((await db.collection('bc_push').doc(uid).get()).data?.() || {}).prefs); const hoje = diaBR();
  const { proximos } = require('./horarios'); const eu = (await db.collection('bc_diretorio').doc(uid).get()).data?.() || {}; const ehCoach = eu.papel === 'coach'; const dono = ehCoach ? uid : eu.coachUid;
  const doc = dono ? (await db.collection('bc_horarios').doc(dono).get()).data?.() || {} : {};
  const aulas = proximos(doc, hoje, 30, ehCoach ? undefined : uid).filter((a) => !a.cancelado && a.alunoUid !== 'LIVRE').map((a) => ({ id: `${a.id}-${a.data}`, data: a.data, hora: a.hora, duracao: a.duracao, local: a.local }));
  return ics({ prefs, aulas: aulas.slice(0, 100) });
}

// ---------- planilha ----------
// Texto que começa com = + - @ vira fórmula em planilha: ganha uma aspa na frente.
const cel = (v) => { if (v == null) return ''; if (typeof v === 'number') return Number.isFinite(v) ? String(Math.round(v * 100) / 100) : ''; let s = String(v).slice(0, 300); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const csv = (l) => l.map((r) => r.map(cel).join(',')).join('\r\n') + '\r\n';
const dataHora = (iso) => { const t = Date.parse(iso); return Number.isFinite(t) ? new Date(t - BR).toISOString().slice(0, 16).replace('T', ' ') : ''; };
const min = (l) => (l || []).reduce((a, c) => a + (Number(c.minutos) || 0), 0);
const TABELAS = {
  treinos: async (db, uid) => [['Data', 'Treino', 'Minutos', 'Séries', 'Kg levantados', 'Cardio (min)'], ...(await treinosDe(db, uid, 200)).map((t) => [dataHora(t.done_at), t.title, Number(t.duration_min) || 0, Number(t.sets) || 0, Number(t.volume_kg) || 0, min(t.cardio)])],
  cargas: async (db, uid) => [['Data', 'Exercício', 'Carga (kg)', 'Repetições'], ...(await treinosDe(db, uid, 200)).flatMap((t) => Object.entries(t.melhores || {}).map(([n, m]) => [dataHora(t.done_at), n, Number(m.weight) || 0, Number(m.reps) || 0]))],
  refeicoes: async (db, uid) => [['Data', 'Refeição', 'Calorias', 'Proteína (g)', 'Carboidrato (g)', 'Gordura (g)'], ...(await refeicoesDe(db, uid, 300)).map((m) => [dataHora(m.created_at), m.name || m.description || m.meal_type, Number(m.calories) || 0, Number(m.protein) || 0, Number(m.carbs) || 0, Number(m.fat) || 0])],
  peso: async (db, uid) => [['Data', 'Peso (kg)', 'Gordura (%)'], ...(await medidasDe(db, uid, 200)).filter((m) => m.weight_kg != null).map((m) => [String(m.taken_at).slice(0, 10), Number(m.weight_kg), m.body_fat_pct != null ? Number(m.body_fat_pct) : null])],
};

// ---------- assistente de IA (MCP, só leitura) ----------
const obj = (props = {}) => ({ type: 'object', properties: props, additionalProperties: false });
const qtd = { quantidade: { type: 'integer', minimum: 1, maximum: 60, description: 'Quantos registros, do mais novo para o mais antigo' } };
const FERRAMENTAS = [
  { name: 'meus_treinos', title: 'Meus treinos', description: 'Treinos feitos pela pessoa no Body Coach: data, duração, séries, kg levantados, melhores cargas e cardio.', inputSchema: obj(qtd) },
  { name: 'minhas_refeicoes', title: 'Minhas refeições', description: 'Refeições anotadas, com calorias e macronutrientes.', inputSchema: obj(qtd) },
  { name: 'meu_peso', title: 'Meu peso e gordura', description: 'Histórico de peso e percentual de gordura.', inputSchema: obj(qtd) },
  { name: 'minha_ficha', title: 'Minha ficha e objetivo', description: 'Objetivo, ficha de treino atual e nome da dieta.', inputSchema: obj() },
].map((f) => ({ ...f, annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false } }));
async function usarFerramenta(db, uid, nome, args) {
  const n = Math.min(60, Math.max(1, Math.round(Number(args && args.quantidade) || 20)));
  if (nome === 'meus_treinos') return (await treinosDe(db, uid, n)).map((t) => ({ data: dataHora(t.done_at), treino: t.title, minutos: t.duration_min, series: t.sets, kg_total: t.volume_kg, melhores: t.melhores, cardio: t.cardio }));
  if (nome === 'minhas_refeicoes') return (await refeicoesDe(db, uid, n)).map((m) => ({ data: dataHora(m.created_at), refeicao: m.name || m.description, kcal: m.calories, proteina_g: m.protein, carboidrato_g: m.carbs, gordura_g: m.fat }));
  if (nome === 'meu_peso') return (await medidasDe(db, uid, n)).filter((m) => m.weight_kg != null).map((m) => ({ data: String(m.taken_at).slice(0, 10), peso_kg: m.weight_kg, gordura_pct: m.body_fat_pct }));
  if (nome === 'minha_ficha') {
    const p = (await db.collection('bodycoach_users').doc(uid).collection('profile').doc('main').get()).data?.() || {}; const o = p.onboarding || {};
    return { objetivo: o.goal || o.objetivo || null, dias_por_semana: o.days_per_week || o.dias || null, ficha: p.ficha_coach ? { nome: p.ficha_coach.nome, dias: (p.ficha_coach.dias || []).map((d) => ({ dia: d.titulo, exercicios: (d.exercicios || []).map((e) => `${e.nome}: ${e.series}x${e.reps}${e.carga ? ` (${e.carga})` : ''}`) })) } : null, dieta: p.plano_nutri ? p.plano_nutri.titulo : null };
  }
  return null;
}
const VERSOES = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
async function mcp(db, uid, m) {
  const ok = (result) => ({ jsonrpc: '2.0', id: m.id, result }); const erro = (code, message) => ({ jsonrpc: '2.0', id: m && m.id !== undefined ? m.id : null, error: { code, message } });
  if (!m || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return erro(-32600, 'Pedido inválido');
  if (m.id === undefined) return null; // aviso: não tem resposta
  const p = m.params || {};
  if (m.method === 'initialize') return ok({ protocolVersion: VERSOES.includes(p.protocolVersion) ? p.protocolVersion : VERSOES[1], capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'body-coach', title: 'Body Coach', version: '1.0.0' }, instructions: 'Dados de treino, alimentação e peso da própria pessoa, só leitura. Responda em português simples. Não dê diagnóstico médico.' });
  if (m.method === 'ping') return ok({});
  if (m.method === 'tools/list') return ok({ tools: FERRAMENTAS });
  if (m.method === 'tools/call') {
    if (!FERRAMENTAS.some((f) => f.name === p.name)) return erro(-32602, 'Ferramenta desconhecida');
    return ok({ content: [{ type: 'text', text: JSON.stringify(await usarFerramenta(db, uid, p.name, p.arguments)) }] });
  }
  return erro(-32601, 'Método desconhecido');
}
async function marcarUso(db, token) { const ref = db.collection(COL).doc(resumo(token)); const d = (await ref.get()).data?.(); if (d && Date.now() - (d.usadoEm || 0) > 6 * 3600000) await ref.set({ usadoEm: Date.now() }, { merge: true }); }
module.exports = { conexoes, donoDoToken, agendaDe, ics, csv, TABELAS, mcp, marcarUso, resumo, novoToken, treinosDe, diaBR, COL };
