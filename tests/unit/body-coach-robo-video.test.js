'use strict';
// Robô de vídeos do Body Coach: busca no YouTube, limite diário, cache, padrão e vídeos livres (12/12/2026).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vb = require('../../netlify/functions/body-coach/videoBusca');

function fakeDb() {
  const dados = new Map();
  return {
    dados,
    collection: (c) => ({ doc: (d) => ({
      get: async () => ({ data: () => dados.get(`${c}/${d}`) }),
      set: async (v) => { dados.set(`${c}/${d}`, v); },
    }) }),
  };
}
const ok = (ids) => async (url) => {
  ok.ultima = url;
  return { ok: true, status: 200, json: async () => ({ items: ids.map((id) => ({ id: { videoId: id }, snippet: { title: `Vídeo ${id}`, channelTitle: 'Canal' } })) }) };
};
const erro = (status, reason) => async () => ({ ok: false, status, json: async () => ({ error: { errors: [{ reason }] } }) });
const env = { YOUTUBE_API_KEY: 'x' };

test('busca no YouTube devolve vídeos embutíveis e filtra id inválido', async () => {
  const f = ok(['abcdefghijk', 'ruim', 'ABCDEFGHIJ_']);
  const r = await vb.buscarNoYoutube('Supino reto', { env, fetchFn: f });
  assert.deepEqual(r.map((x) => x.id), ['abcdefghijk', 'ABCDEFGHIJ_']);
  assert.equal(r[0].video, 'https://www.youtube-nocookie.com/embed/abcdefghijk');
  assert.match(ok.ultima, /videoEmbeddable=true/);
  assert.match(ok.ultima, /safeSearch=strict/);
});

test('sem chave, API desligada e cota viram motivo claro', async () => {
  await assert.rejects(vb.buscarNoYoutube('x', { env: {}, fetchFn: ok([]) }), (e) => e.codigo === 'sem_chave');
  await assert.rejects(vb.buscarNoYoutube('x', { env, fetchFn: erro(403, 'accessNotConfigured') }), (e) => e.codigo === 'api_desativada');
  await assert.rejects(vb.buscarNoYoutube('x', { env, fetchFn: erro(403, 'quotaExceeded') }), (e) => e.codigo === 'cota');
  assert.equal(vb.chave({ GEMINI_API_KEY: 'g' }), 'g');
});

test('sugestões usam cache e respeitam o limite de buscas do dia', async () => {
  const db = fakeDb();
  let chamadas = 0;
  const f = async (u) => { chamadas++; return ok(['abcdefghijk'])(u); };
  const agora = Date.UTC(2026, 11, 12, 15);
  const a = await vb.sugestoes(db, 'supino-reto', 'Supino reto', { env, fetchFn: f, agora });
  const b = await vb.sugestoes(db, 'supino-reto', 'Supino reto', { env, fetchFn: f, agora });
  assert.equal(a.length, 1); assert.deepEqual(a, b); assert.equal(chamadas, 1);
  db.dados.set('bc_video_cota/2026-12-12', { n: vb.BUSCAS_DIA });
  await assert.rejects(vb.sugestoes(db, 'remada', 'Remada baixa', { env, fetchFn: f, agora }), (e) => e.codigo === 'cota');
});

test('padrão guarda o primeiro vídeo e, se falhar, não tenta de novo logo em seguida', async () => {
  const db = fakeDb();
  const p = await vb.padrao(db, 'agachamento-sumo', 'Agachamento sumo', { env, fetchFn: ok(['abcdefghijk']) });
  assert.equal(p.video, 'https://www.youtube-nocookie.com/embed/abcdefghijk');
  assert.equal((await vb.padrao(db, 'agachamento-sumo', '', {})).video, p.video);
  let chamadas = 0;
  const f = async () => { chamadas++; return erro(403, 'accessNotConfigured')(); };
  assert.equal(await vb.padrao(db, 'rosca-21', 'Rosca 21', { env, fetchFn: f }), null);
  assert.equal(await vb.padrao(db, 'rosca-21', 'Rosca 21', { env, fetchFn: f }), null);
  assert.equal(chamadas, 1);
});

test('preencher para quando a API não está ligada e conta os que já tinham', async () => {
  const db = fakeDb();
  db.dados.set('bc_video_padrao/a', { video: 'https://www.youtube-nocookie.com/embed/abcdefghijk' });
  const r = await vb.preencher(db, [{ id: 'a', nome: 'Aaa' }, { id: 'b', nome: 'Bbb' }, { id: 'c', nome: 'Ccc' }], { env: {}, fetchFn: ok([]) });
  assert.deepEqual(r, { feitos: 0, ja: 1, sem: 0, parou: 'sem_chave' });
  const r2 = await vb.preencher(db, [{ id: 'b', nome: 'Bbb' }], { env, fetchFn: ok(['abcdefghijk']) });
  assert.equal(r2.feitos, 1);
});

test('vídeos livres: só CC0, versão fixa, e a tela do exercício usa vídeo livre, robô e fotos nessa ordem', () => {
  const lib = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/lib/videosLivres.ts'), 'utf8');
  assert.match(lib, /CC0/);
  assert.match(lib, /workout-free-videos@v2\.0\.0\/media\/video\//);
  assert.ok((lib.match(/^ {2}'[a-z0-9-]+': '[a-z0-9-]+',$/gm) || []).length >= 40);
  const tela = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/components/feature/VideoDoCoach.tsx'), 'utf8');
  assert.ok(tela.indexOf('demo-livre') < tela.indexOf('demo-padrao-youtube'));
  assert.match(tela, /acao: 'video_sugerir'/);
  const srv = fs.readFileSync(path.join(__dirname, '../../netlify/functions/body-coach-chat.js'), 'utf8');
  assert.match(srv, /acao === 'video_sugerir'/);
  assert.match(srv, /acao === 'video_preencher'/);
});

test('no Worker o fetch é chamado sem perder o vínculo (sem "Illegal invocation")', async () => {
  const original = global.fetch;
  global.fetch = function (url) {
    if (this !== undefined && this !== globalThis) throw new TypeError('Illegal invocation');
    return Promise.resolve({ ok: true, status: 200, json: async () => ({ items: [{ id: { videoId: 'abcdefghijk' }, snippet: { title: 't', channelTitle: 'c' } }] }) });
  };
  try {
    const r = await vb.buscarNoYoutube('Rosca', { env: { YOUTUBE_API_KEY: 'x' } });
    assert.equal(r.length, 1);
  } finally { global.fetch = original; }
  assert.match(fs.readFileSync(path.join(__dirname, '../../netlify/functions/body-coach/videoBusca.js'), 'utf8'), /fetchPadrao = \(\.\.\.a\) => fetch\(\.\.\.a\)/);
});

test('coach escolhe vídeo do celular/PC direto na tela do exercício; vídeo pequeno vai sem reduzir', () => {
  const tela = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/components/feature/VideoDoCoach.tsx'), 'utf8');
  assert.match(tela, /data-testid="demo-coach-arquivo-entrada"/);
  assert.match(tela, /accept="video\/\*"/);
  assert.match(tela, /arquivoInicial=\{arquivo\}/);
  const grav = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/lib/gravar.ts'), 'utf8');
  assert.match(grav, /export function cabeSemReduzir/);
  assert.match(grav, /setTimeout\(\(\) => erro\(new Error\(naoAbre\)\), 15000\)/, 'vídeo que não abre não pode travar a tela');
  const ts = require('typescript');
  const src = ts.transpileModule(grav, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const m = { exports: {} };
  new Function('module', 'exports', src)(m, m.exports);
  assert.equal(m.exports.cabeSemReduzir({ type: 'video/mp4', size: 400000 }), true);
  assert.equal(m.exports.cabeSemReduzir({ type: 'video/quicktime', size: 400000, name: 'IMG_1.MOV' }), false);
  assert.equal(m.exports.cabeSemReduzir({ type: 'video/mp4', size: 5000000 }), false);
});
