'use strict';
// NEXIA Body Coach — robô do Telegram (25/12/2026). Só funciona quando o dono cria o robô e guarda BODYCOACH_TELEGRAM_TOKEN
// (e BODYCOACH_TELEGRAM_BOT com o nome dele) no servidor. A pessoa liga a conta pelo botão da tela Conexões.
const crypto = require('node:crypto');
const { donoDoToken, treinosDe, diaBR, resumo, COL } = require('./conexoes');
const segredo = () => crypto.createHash('sha256').update(`webhook:${process.env.BODYCOACH_TELEGRAM_TOKEN || ''}`).digest('hex');
const num = (s) => Number(String(s).replace(',', '.'));

/** Entende "supino 10 com 40", "peso 80,5", "cardio 30 min esteira" e "resumo". */
function entender(t) {
  const s = String(t || '').trim(); let m;
  if ((m = /^\/start\s+([\w-]{32})$/.exec(s))) return { tipo: 'ligar', token: m[1] };
  if (/^\/?(parar|sair|stop)$/i.test(s)) return { tipo: 'sair' };
  if (/^\/?resumo$/i.test(s)) return { tipo: 'resumo' };
  if ((m = /^peso\s+(\d{2,3}(?:[.,]\d{1,2})?)\s*(?:kg)?$/i.exec(s))) { const kg = num(m[1]); return kg >= 25 && kg <= 350 ? { tipo: 'peso', kg } : { tipo: 'nada' }; }
  if ((m = /^(?:cardio\s+)?(\d{1,3})\s*min(?:utos)?\s*(?:de\s+|na\s+|no\s+)?(.{0,30})$/i.exec(s))) return { tipo: 'cardio', minutos: Number(m[1]), nome: m[2].trim() || 'cardio' };
  if ((m = /^(.{3,50}?)\s+(\d{1,3})\s*(?:x|com|de|reps?\s*(?:com|de)?)\s*(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:kg|quilos)?$/i.exec(s))) return { tipo: 'serie', nome: m[1].trim(), reps: Number(m[2]), kg: num(m[3]) };
  return { tipo: 'nada' };
}
const AJUDA = 'Escreva assim:\n• supino 10 com 40\n• 30 min esteira\n• peso 80,5\n• resumo\nPara desligar: parar';
async function anotar(db, uid, e, agora) {
  const base = db.collection('bodycoach_users').doc(uid); const dia = diaBR(agora); const iso = new Date(agora).toISOString();
  if (e.tipo === 'peso') { await base.collection('progress_entries').doc(String(agora)).set({ id: agora, user_id: uid, taken_at: iso, weight_kg: e.kg }); return `Peso ${String(e.kg).replace('.', ',')} kg anotado.`; }
  const ref = base.collection('workouts').doc(`telegram-${dia}`); const w = (await ref.get()).data?.() || { user_id: uid, title: 'Treino pelo Telegram', done_at: iso, duration_min: 0, exercises: 0, sets: 0, volume_kg: 0, series_por_grupo: {}, melhores: {}, cardio: [], origem: 'telegram' };
  if (e.tipo === 'cardio') { w.cardio = [...(w.cardio || []), { tipo: e.nome, minutos: e.minutos, km: null }]; w.duration_min += e.minutos; await ref.set(w); return `${e.minutos} min de ${e.nome} anotados.`; }
  const antes = (w.melhores || {})[e.nome]; w.sets += 1; w.volume_kg += e.reps * e.kg; w.melhores = { ...w.melhores, ...(!antes || e.kg > antes.weight || (e.kg === antes.weight && e.reps > antes.reps) ? { [e.nome]: { weight: e.kg, reps: e.reps } } : {}) }; w.exercises = Object.keys(w.melhores).length; await ref.set(w);
  return `${e.nome}: ${e.reps} com ${String(e.kg).replace('.', ',')} kg. Série ${w.sets} de hoje.`;
}
async function receber(db, msg, agora = Date.now()) {
  const chat = msg && msg.chat && msg.chat.type === 'private' ? String(msg.chat.id) : ''; if (!chat) return null;
  const e = entender(msg.text); const ref = db.collection('bc_telegram').doc(chat);
  if (e.tipo === 'ligar') { const uid = await donoDoToken(db, e.token, 'telegram'); if (!uid) return 'Este convite não vale mais. Abra Conexões no app e toque de novo em Telegram.'; await ref.set({ uid, em: agora, conexao: resumo(e.token) }); return `Pronto, conta ligada! 💪\n${AJUDA}`; }
  const l = (await ref.get()).data?.(); const viva = l && (await db.collection(COL).doc(l.conexao).get()).data?.();
  if (!viva || viva.uid !== l.uid) { if (l) await ref.delete(); return 'Para começar, abra o Body Coach, vá em Conexões e toque em Telegram.'; }
  if (e.tipo === 'sair') { await db.collection(COL).doc(l.conexao).delete(); await ref.delete(); return 'Desliguei. Quando quiser voltar, é só ligar de novo no app.'; }
  if (e.tipo === 'resumo') { const t = await treinosDe(db, l.uid, 30); const s = t.filter((x) => agora - Date.parse(x.done_at) < 7 * 86400000); return `Últimos 7 dias: ${s.length} treinos, ${s.reduce((a, x) => a + (Number(x.sets) || 0), 0)} séries e ${Math.round(s.reduce((a, x) => a + (Number(x.volume_kg) || 0), 0)).toLocaleString('pt-BR')} kg levantados.`; }
  return e.tipo === 'nada' ? AJUDA : anotar(db, l.uid, e, agora);
}
module.exports = { entender, receber, segredo };
