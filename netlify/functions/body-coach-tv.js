'use strict';
// NEXIA Body Coach — TV no cardio: qual vídeo está ao vivo agora no canal OFICIAL do YouTube.
// O YouTube não toca mais "live_stream?channel=" dentro de outro site ("vídeo não disponível"):
// só o vídeo da transmissão (watch?v=...). Este endpoint descobre esse vídeo, sem login e sem banco.
// Só canais da lista abaixo (a mesma de apps/body-coach/src/lib/tvGratis.ts; o teste confere).
// Guarda a resposta 10 min na memória: poucas idas ao YouTube, nada de D1.

const CANAIS = new Set([
  'UCZiYbVptd3PVPf4f6eR6UaQ', // CazéTV
  'UC376n347Ob5Lwzq2WGzF1AA', // SBT News
  'UCuiLR4p6wQ3xLEm15pEn1Xw', // Record News
  'UCoa-D_VfMkFrCYodrOC9-mA', // Band Jornalismo
  'UCd7VVhgnd2eCv9JEghvR_1w', // RedeTV!
  'UCvdwhh_fDyWccR42-rReZLw', // CNN Brasil
  'UCP391YRAjSOdM_bwievgaZA', // Jovem Pan News
  'UCLgti7NuK0RuW9wty-fxPjQ', // TV Senado
]);
const GUARDA_MS = 10 * 60 * 1000;
const cache = new Map();

const json = (statusCode, corpo, segundos = 0) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': segundos ? `public, max-age=${segundos}` : 'no-store' },
  body: JSON.stringify(corpo),
});

// Lê a página /live do canal: o endereço canônico é o vídeo da transmissão (ou da próxima, se offline).
function lerPagina(html) {
  const m = /<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/.exec(html);
  if (!m) return { videoId: '', aoVivo: false };
  const offline = /LIVE_STREAM_OFFLINE/.test(html);
  const aoVivo = !offline && /"isLive":true/.test(html);
  return { videoId: m[1], aoVivo };
}

async function aoVivoDoCanal(canal, fetcher, agora = Date.now()) {
  const g = cache.get(canal);
  if (g && agora - g.em < GUARDA_MS) return g.r;
  const resp = await fetcher(`https://www.youtube.com/channel/${canal}/live`, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36', 'Accept-Language': 'pt-BR,pt;q=0.9' },
  });
  const r = resp.ok ? lerPagina(await resp.text()) : { videoId: '', aoVivo: false };
  cache.set(canal, { em: agora, r });
  return r;
}

exports.handler = async (event, deps = {}) => {
  if (String(event.httpMethod || 'GET').toUpperCase() !== 'GET') return json(405, { error: 'Use GET.' });
  const canal = String((event.queryStringParameters || {}).canal || '');
  if (!CANAIS.has(canal)) return json(400, { error: 'Canal fora da lista.' });
  try {
    const r = await aoVivoDoCanal(canal, deps.fetch || fetch);
    return json(200, r, 300);
  } catch (e) {
    console.error('body-coach-tv', (e && e.message) || e);
    return json(503, { error: 'Não deu para ver o canal agora.' });
  }
};
exports._interno = { CANAIS, lerPagina, aoVivoDoCanal, cache };
