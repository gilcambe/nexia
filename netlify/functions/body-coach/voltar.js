'use strict';

// NEXIA Body Coach — aviso de volta: quem está de 3 a 30 dias sem treinar recebe um empurrão às 18:00
// (no máximo 1 aviso a cada 3 dias). Chamado por rodarLembretes (lembretes.js).

const push = require('./push');

const DIA = 86400000;
const diaBR = (t) => new Date(t - 3 * 3600000).toISOString().slice(0, 10);
const diasEntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DIA);

async function avisarQuemSumiu(db, t = Date.now()) {
  const hoje = diaBR(t);
  const snap = await db.collection('bc_push').limit(500).get();
  let avisados = 0;
  for (const doc of snap.docs) {
    const d = doc.data() || {};
    if (d.ultimoAvisoVolta && diasEntre(d.ultimoAvisoVolta, hoje) <= 3) continue;
    const eu = (await db.collection('bc_diretorio').doc(doc.id).get().catch(() => null))?.data?.() || {};
    if (require('./cuidar').emPausa(eu, hoje)) continue;
    const ultimo = Number(eu.ultimoTreino) || 0;
    if (!ultimo) continue;
    const dias = diasEntre(diaBR(ultimo), hoje);
    if (dias < 3 || dias > 30) continue;
    const ok = await push.avisar(db, doc.id, {
      titulo: 'Sentimos sua falta 💪',
      corpo: `Faz ${dias} dias do seu último treino. Um treino curto de 20 minutos hoje?`,
      url: 'workout',
      tag: 'volta',
    }, 'volta').catch(() => 0);
    if (ok > 0) {
      await db.collection('bc_push').doc(doc.id).set({ ultimoAvisoVolta: hoje }, { merge: true });
      avisados++;
    }
  }
  return avisados;
}

// Dono 27/12/2026: visita do dia. Às 19:30, quem ainda não abriu o app hoje recebe um aviso (dá para desligar em Avisos).
// Testador da Play: todos os dias, até completar 14 (só conta abrindo pelo app da Play). Os outros: até o 3º dia sem abrir;
// depois disso vale o "sentimos sua falta", para não virar incômodo.
const DIAS_TESTE = 14;
async function avisarVisitaDoDia(db, t = Date.now()) {
  const hoje = diaBR(t);
  const snap = await db.collection('bc_push').limit(500).get();
  const ler = async (c, uid) => (await db.collection(c).doc(uid).get().catch(() => null))?.data?.() || {};
  const um = async (doc) => {
    const d = doc.data() || {};
    if (!Array.isArray(d.subs) || !d.subs.length || d.ultimaVisita === hoje || !push.prefsLimpas(d.prefs).visita) return 0;
    const [eu, tst, ac] = await Promise.all([ler('bc_diretorio', doc.id), ler('bc_testadores', doc.id), ler('bc_acesso', doc.id)]);
    if (require('./cuidar').emPausa(eu, hoje)) return 0;
    const feitos = Array.isArray(tst.dias) ? tst.dias.length : 0;
    const testando = !!tst.em && feitos < DIAS_TESTE && diasEntre(diaBR(tst.em), hoje) <= 45;
    let aviso;
    if (testando) {
      if (tst.dias && tst.dias.includes(hoje)) return 0;
      aviso = { titulo: 'Falta a sua visita de hoje', corpo: `Você completou ${feitos} de ${DIAS_TESTE} dias de teste. Abra o Body Coach instalado pela Play Store.` };
    } else {
      const parado = ac.ultimoUso ? diasEntre(ac.ultimoUso, hoje) : 0;
      if (parado < 1 || parado > 3 || d.ultimoAvisoVolta === hoje) return 0;
      aviso = { titulo: 'Como foi o seu dia?', corpo: 'Abra o Body Coach e registre o treino, a refeição ou a água de hoje.' };
    }
    const ok = await push.avisar(db, doc.id, { ...aviso, url: '', tag: 'visita' }, 'visita').catch(() => 0);
    if (!ok) return 0;
    await db.collection('bc_push').doc(doc.id).set({ ultimaVisita: hoje }, { merge: true });
    return 1;
  };
  let avisados = 0;
  for (let i = 0; i < snap.docs.length; i += 10) avisados += (await Promise.all(snap.docs.slice(i, i + 10).map(um))).reduce((a, b) => a + b, 0);
  return avisados;
}

module.exports = { avisarQuemSumiu, avisarVisitaDoDia };
