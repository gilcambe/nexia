'use strict';
// NEXIA Body Coach — endereço das conexões (25/12/2026). GET ?agenda=TOKEN (calendário) · GET ?planilha=TOKEN&tabela=treinos
// · POST ?ia=TOKEN (assistente de IA, MCP) · POST ?telegram=1 (robô). O token no endereço é a chave: nunca vai para o log.
const { checkRateLimit } = require('./middleware');
const C = require('./body-coach/conexoes');
const T = require('./body-coach/telegram');
const texto = (statusCode, tipo, body, extra = {}) => ({ statusCode, headers: { 'Content-Type': tipo, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'private, max-age=900', ...extra }, body });
const json = (s, o) => texto(s, 'application/json; charset=utf-8', o == null ? '' : JSON.stringify(o), { 'Cache-Control': 'no-store' });
exports.handler = async (event, deps = {}) => {
  const q = event.queryStringParameters || {}; const metodo = String(event.httpMethod || 'GET').toUpperCase();
  try {
    const db = deps.db || require('./firebase-init').db; if (!db) return json(503, { error: 'Indisponível agora.' });
    const limite = deps.limite || ((k) => checkRateLimit(k, 'body-coach-conexao'));
    if (metodo === 'POST' && q.telegram) {
      const h = event.headers || {}; if (!process.env.BODYCOACH_TELEGRAM_TOKEN || h['x-telegram-bot-api-secret-token'] !== T.segredo()) return json(403, { error: 'Não autorizado.' });
      const m = JSON.parse(event.body || '{}').message; const r = m ? await T.receber(db, m) : null;
      return json(200, r ? { method: 'sendMessage', chat_id: m.chat.id, text: r } : {});
    }
    const tipo = q.agenda ? 'agenda' : q.planilha ? 'planilha' : q.ia ? 'ia' : ''; const token = q[tipo];
    if (!tipo) return json(404, { error: 'Não encontrado.' });
    const uid = await C.donoDoToken(db, token, tipo); if (!uid) return json(404, { error: 'Esta conexão foi desligada.' });
    const rl = await limite(`${tipo}:${uid}`); if (!rl.ok) return json(429, { error: 'Muitos pedidos seguidos.' });
    if (tipo === 'ia') {
      if (metodo !== 'POST') return texto(405, 'application/json', '{}', { Allow: 'POST' });
      let m; try { m = JSON.parse(event.body || ''); } catch { return json(400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido' } }); }
      const r = await C.mcp(db, uid, m); await C.marcarUso(db, token).catch(() => 0); return r ? json(200, r) : texto(202, 'application/json', '');
    }
    if (metodo !== 'GET' && metodo !== 'HEAD') return json(405, { error: 'Use GET.' });
    await C.marcarUso(db, token).catch(() => 0);
    if (tipo === 'agenda') return texto(200, 'text/calendar; charset=utf-8', await C.agendaDe(db, uid));
    const t = Object.hasOwn(C.TABELAS, q.tabela || '') ? q.tabela : 'treinos'; return texto(200, 'text/csv; charset=utf-8', C.csv(await C.TABELAS[t](db, uid)));
  } catch (e) { console.error('body-coach-conexao', (e && e.message) || e); return json(503, { error: 'Indisponível agora.' }); }
};
