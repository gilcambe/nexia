'use strict';
// NEXIA Body Coach — aviso de venda da Hotmart ou da Kiwify (webhook, sem login).
// O endereço tem a chave secreta do coach: /api/body-coach-venda?k=<chave>. Ver body-coach/vendasExternas.js.
const { receberVenda } = require('./body-coach/vendasExternas');

const json = (statusCode, corpo) => ({ statusCode, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(corpo) });

exports.handler = async (event, deps = {}) => {
  if (String(event.httpMethod || '').toUpperCase() !== 'POST') return json(405, { error: 'Use POST.' });
  const q = event.queryStringParameters || {};
  let texto = event.body || '';
  if (event.isBase64Encoded) texto = Buffer.from(texto, 'base64').toString('utf8');
  if (texto.length > 200000) return json(413, { error: 'Aviso grande demais.' });
  let corpo;
  try { corpo = JSON.parse(texto); } catch { return json(400, { error: 'JSON inválido.' }); }
  try {
    const db = deps.db || require('./firebase-init').db;
    if (!db) return json(503, { error: 'Indisponível agora.' });
    const [status, out] = await receberVenda(db, q.k, corpo, event.headers || {});
    return json(status, out);
  } catch (e) {
    console.error('body-coach-venda', (e && e.message) || e);
    return json(503, { error: 'Indisponível agora. Tente de novo.' }); // a plataforma tenta de novo sozinha
  }
};
