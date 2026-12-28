'use strict';
// Dono 27/12/2026: aviso diário para quem ainda não abriu o Body Coach hoje.
const test = require('node:test'); const assert = require('node:assert/strict');
const push = require('../../netlify/functions/body-coach/push.js'); const { avisarVisitaDoDia } = require('../../netlify/functions/body-coach/voltar.js'); const { rodarLembretes } = require('../../netlify/functions/body-coach/lembretes.js');
const T = Date.parse('2026-12-27T22:30:00Z'), HOJE = '2026-12-27', D = 86400000, dia = (n) => new Date(T - 3 * 3600000 - n * D).toISOString().slice(0, 10);
const banco = (dados) => ({ dados, collection: (c) => ({ limit: () => ({ get: async () => ({ docs: Object.entries(dados[c] || {}).map(([id, d]) => ({ id, data: () => d })) }) }),
  doc: (id) => ({ get: async () => ({ data: () => (dados[c] || {})[id] }), set: async (v) => { (dados[c] ||= {})[id] = { ...(dados[c] || {})[id], ...v }; } }) }) });
async function rodar(dados) { const foi = {}; const antes = push.avisar; push.avisar = async (_, uid, a, tipo) => { assert.equal(tipo, 'visita'); foi[uid] = a; return 1; }; const db = banco(dados); try { await avisarVisitaDoDia(db, T); const n = Object.keys(foi).length; assert.equal(await avisarVisitaDoDia(db, T), 0, 'uma vez por dia'); assert.equal(Object.keys(foi).length, n); } finally { push.avisar = antes; } return foi; }
const S = { subs: [{}] };

test('testador que não abriu pela Play hoje é avisado todo dia, com a contagem certa', async () => {
  const f = await rodar({ bc_push: { falta: S, abriu: S, acabou: S, antigo: S, desligou: { ...S, prefs: { visita: false } }, semAparelho: { subs: [] } },
    bc_testadores: { falta: { em: T - 6 * D, dias: [dia(6), dia(5), dia(1)] }, abriu: { em: T - D, dias: [HOJE] }, acabou: { em: T - 20 * D, dias: Array.from({ length: 14 }, (_, i) => dia(i + 1)) }, antigo: { em: T - 90 * D, dias: [dia(80)] }, desligou: { em: T, dias: [] }, semAparelho: { em: T, dias: [] } } });
  assert.deepEqual(Object.keys(f), ['falta']); assert.match(f.falta.corpo, /3 de 14 dias.*Play Store/);
});
test('os outros: avisa do 1º ao 3º dia sem abrir; quem abriu hoje, sumiu há mais tempo ou está em pausa fica quieto', async () => {
  const f = await rodar({ bc_push: { ontem: S, tres: S, quatro: S, hoje: S, novo: S, volta: { ...S, ultimoAvisoVolta: HOJE } }, bc_acesso: { ontem: { ultimoUso: dia(1) }, tres: { ultimoUso: dia(3) }, quatro: { ultimoUso: dia(4) }, hoje: { ultimoUso: HOJE }, volta: { ultimoUso: dia(3) } } });
  assert.deepEqual(Object.keys(f).sort(), ['ontem', 'tres']);
});
test('liga por padrão, dá para desligar e só roda às 19:30', () => {
  assert.equal(push.prefsLimpas({}).visita, true); assert.equal(push.prefsLimpas({ visita: false }).visita, false);
  assert.match(rodarLembretes.toString(), /s === '19:30' \? await require\('\.\/voltar'\)\.avisarVisitaDoDia/);
});
