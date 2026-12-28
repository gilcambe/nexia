'use strict';
// TV no cardio: vídeo ao vivo do canal oficial, TV que segue pelo app e música de outros apps.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const tv = require('../../netlify/functions/body-coach-tv.js');
const ler = (p) => fs.readFileSync(path.join(__dirname, '../..', p), 'utf8');

test('só canais oficiais da lista do app; lê o vídeo ao vivo da página /live', async () => {
  const lista = ler('apps/body-coach/src/lib/tvGratis.ts');
  const doApp = [...lista.matchAll(/canal: '(UC[\w-]{22})'/g)].map((m) => m[1]).sort();
  assert.deepStrictEqual([...tv._interno.CANAIS].sort(), doApp, 'servidor e app com a mesma lista');
  const fora = await tv.handler({ httpMethod: 'GET', queryStringParameters: { canal: 'UCxxxxxxxxxxxxxxxxxxxxxx' } });
  assert.strictEqual(fora.statusCode, 400);

  const { lerPagina } = tv._interno;
  const vivo = '<link rel="canonical" href="https://www.youtube.com/watch?v=vZaUMIWKvwQ">"isLive":true';
  assert.deepStrictEqual(lerPagina(vivo), { videoId: 'vZaUMIWKvwQ', aoVivo: true });
  assert.strictEqual(lerPagina(vivo + '"status":"LIVE_STREAM_OFFLINE"').aoVivo, false, 'transmissão marcada mas ainda não começou');
  assert.deepStrictEqual(lerPagina('<html></html>'), { videoId: '', aoVivo: false });

  let idas = 0;
  const fake = async () => { idas++; return { ok: true, text: async () => vivo }; };
  tv._interno.cache.clear();
  const canal = doApp[0];
  const r1 = await tv.handler({ httpMethod: 'GET', queryStringParameters: { canal } }, { fetch: fake });
  const r2 = await tv.handler({ httpMethod: 'GET', queryStringParameters: { canal } }, { fetch: fake });
  assert.strictEqual(r1.statusCode, 200);
  assert.strictEqual(JSON.parse(r2.body).videoId, 'vZaUMIWKvwQ');
  assert.strictEqual(idas, 1, 'guarda 10 min: não vai ao YouTube a cada pessoa');
  assert.match(ler('lib/routes.js'), /'\/api\/body-coach-tv': 'body-coach-tv'/);
  assert.match(ler('cloudflare/functions.js'), /'body-coach-tv': \(\) => require/);
});

test('TV fica no AppShell (segue pelo app) e nenhum canal pirata/pago', () => {
  assert.match(ler('apps/body-coach/src/components/feature/AppShell.tsx'), /<MiniTv \/>/);
  const mini = ler('apps/body-coach/src/components/feature/MiniTv.tsx');
  assert.match(mini, /data-testid="tv-mini"/);
  assert.match(mini, /data-testid="tv-topo"/);
  assert.doesNotMatch(mini, /live_stream\?channel=/, 'embed de canal não toca mais no YouTube');
  const lista = ler('apps/body-coach/src/lib/tvGratis.ts');
  const enderecos = [...lista.matchAll(/(?:hls|url|site): '([^']+)'/g)].map((m) => m[1]);
  for (const u of enderecos) {
    assert.match(u, /^https:\/\//, u);
    assert.doesNotMatch(u, /\d+\.\d+\.\d+\.\d+|sportv|combate|premiere|telecine|hbo/i, `fonte não oficial: ${u}`);
  }
});

test('treino com tela bloqueada não pausa Spotify/YouTube por padrão', () => {
  const tb = ler('apps/body-coach/src/lib/treinoBloqueado.ts');
  assert.match(tb, /getItem\(CHAVE_CONTROLES\) === '1'/, 'controles na tela (que pausam a música) só se o aluno ligar');
  const ini = tb.indexOf('export async function ligarBloqueado');
  const corpo = tb.slice(ini, tb.indexOf('\n}\n', ini));
  assert.ok(corpo.indexOf('if (!controlesLigados())') < corpo.indexOf('new Audio('), 'modo música vem antes do <audio>');
  assert.match(corpo, /ligarFundoWebAudio\(\)/);
  assert.match(ler('apps/body-coach/src/pages/workout/page.tsx'), /data-testid="controles-tela"/);
});
