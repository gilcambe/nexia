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
  assert.match(tela, /accept="video\/\*(,image\/\*)?"/);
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

test('cron do robô: 1 exercício por vez, avança a fila e para na cota sem avançar', async () => {
  const db = fakeDb();
  const old = process.env.YOUTUBE_API_KEY;
  process.env.YOUTUBE_API_KEY = 'x';
  const original = global.fetch;
  global.fetch = async () => ({ ok: true, status: 200, json: async () => ({ items: [{ id: { videoId: 'abcdefghijk' }, snippet: { title: 't', channelTitle: 'c' } }] }) });
  try {
    const lista = [{ id: 'a-a', nome: 'Aaa' }, { id: 'b-b', nome: 'Bbb' }];
    const agora = Date.UTC(2026, 11, 13, 15);
    assert.equal((await vb.rodarFila(db, agora, lista)).feitos, 1);
    assert.equal((await vb.rodarFila(db, agora, lista)).feitos, 1);
    assert.equal((await vb.rodarFila(db, agora, lista)).ja, 1, 'volta ao começo e pula quem já tem');
    db.dados.set('bc_video_cota/fila', { i: 0 });
    db.dados.delete('bc_video_padrao/a-a'); db.dados.delete('bc_video_busca/a-a');
    db.dados.set('bc_video_cota/2026-12-13', { n: vb.BUSCAS_DIA });
    assert.equal((await vb.rodarFila(db, agora, lista)).parou, 'cota');
    assert.equal(db.dados.get('bc_video_cota/fila').i, 0);
  } finally { global.fetch = original; if (old === undefined) delete process.env.YOUTUBE_API_KEY; else process.env.YOUTUBE_API_KEY = old; }
  // A fila do cron é a biblioteca menos os vídeos livres.
  const fila = require('../../netlify/functions/body-coach/videosFila.json');
  const livres = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/lib/videosLivres.ts'), 'utf8');
  for (const it of fila) assert.ok(!livres.includes(`'${it.id}':`), it.id);
  assert.ok(fila.length >= 290);
  assert.match(fs.readFileSync(path.join(__dirname, '../../cloudflare/worker.js'), 'utf8'), /lembretes\.rodarVideos\(at\)/);
});

test('loja: buscar filtra dentro do app (ofertas + catálogo) e não abre a Amazon sozinho', () => {
  const loja = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/pages/ferramentas/Loja.tsx'), 'utf8');
  assert.doesNotMatch(loja, /window\.open/);
  assert.match(loja, /<OfertasDoDia busca=\{b\} \/>/);
  assert.match(loja, /data-testid="loja-busca-fora"/);
  const of = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/pages/ferramentas/OfertasDoDia.tsx'), 'utf8');
  assert.match(of, /data-testid="ofertas-busca"/);
});

test('coach apaga o próprio vídeo (servidor e as duas telas)', async () => {
  const { executar } = require('../../netlify/functions/body-coach-chat.js');
  assert.equal(typeof executar, 'function');
  const dados = new Map();
  const ref = (k) => ({
    get: async () => ({ exists: dados.has(k), data: () => dados.get(k) }),
    set: async (v) => { dados.set(k, v); },
    delete: async () => { dados.delete(k); },
    collection: (c) => ({ doc: (d) => ref(`${k}/${c}/${d}`) }),
  });
  const db = { collection: (c) => ({ doc: (d) => ref(`${c}/${d}`) }) };
  dados.set('bc_diretorio/c1', { papel: 'coach' });
  dados.set('bc_demos/c1__supino', { video: 'x' });
  dados.set('bc_demos_idx/c1', { lista: ['supino', 'remada'] });
  const r = await executar({ acao: 'demo_apagar', exercicio: 'supino' }, 'c1', db).catch((e) => [500, { error: e.message }]);
  assert.equal(r[0], 200, JSON.stringify(r));
  assert.equal(dados.has('bc_demos/c1__supino'), false);
  assert.deepEqual(dados.get('bc_demos_idx/c1').lista, ['remada']);
  const srv = fs.readFileSync(path.join(__dirname, '../../netlify/functions/body-coach-chat.js'), 'utf8');
  assert.match(srv, /acao === 'demo_apagar'/);
  assert.match(fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/pages/coach/Demonstracoes.tsx'), 'utf8'), /data-testid="demo-apagar"/);
  assert.match(fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/components/feature/VideoDoCoach.tsx'), 'utf8'), /data-testid="demo-coach-apagar"/);
});

test('vídeo padrão para todos: sem perfil escolhido e sem coach também (dono, 14/12/2026)', async () => {
  const { executar } = require('../../netlify/functions/body-coach-chat.js');
  const dados = new Map();
  const ref = (k) => ({
    get: async () => ({ exists: dados.has(k), data: () => dados.get(k) }),
    set: async (v) => { dados.set(k, v); },
    collection: (c) => ({ doc: (d) => ref(`${k}/${c}/${d}`) }),
  });
  const db = { collection: (c) => ({ doc: (d) => ref(`${c}/${d}`) }) };
  dados.set('bc_video_padrao/abdominal-remador', { video: 'https://www.youtube-nocookie.com/embed/abcdefghijk', titulo: 'T', canal: 'C', em: Date.now() });
  // sem perfil (antes: 409 e nenhum vídeo)
  let r = await executar({ acao: 'demo_ver', exercicio: 'abdominal-remador', nome: 'Abdominal remador' }, 'u1', db);
  assert.equal(r[0], 200, JSON.stringify(r));
  assert.match(r[1].padrao.video, /abcdefghijk/);
  // aluno sem coach
  dados.set('bc_diretorio/u2', { papel: 'aluno' });
  r = await executar({ acao: 'demo_ver', exercicio: 'abdominal-remador', nome: 'Abdominal remador' }, 'u2', db);
  assert.equal(r[0], 200, JSON.stringify(r));
  assert.match(r[1].padrao.video, /abcdefghijk/);
  assert.ok(require('../../netlify/functions/body-coach/acesso').LIVRES.includes('demo_ver'), 'vídeo não depende do Premium');
  const tela = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/components/feature/VideoDoCoach.tsx'), 'utf8');
  assert.doesNotMatch(tela, /p === 'nenhum' \|\|/, 'aluno sem coach também pede o vídeo');
  assert.match(tela, /data-testid="demo-ver-youtube"/, 'sem vídeo: botão para ver no YouTube');
});

test('treino com tela bloqueada: som mudo com 5 s ou mais e volta sozinho ao treino', () => {
  const tb = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/lib/treinoBloqueado.ts'), 'utf8');
  const n = Number((tb.match(/const n = (\d+);/) || [])[1]);
  assert.ok(n / 8000 >= 5, `som mudo precisa de 5 s ou mais (tem ${n / 8000} s)`);
  // Como o Spotify: liga sozinho, o som não é silêncio puro (o Chrome congela página muda) e a
  // tela de bloqueio tem botões no descanso.
  assert.match(tb, /getItem\(CHAVE\) !== '0'/, 'liga sozinho, a menos que o aluno tenha desligado');
  const hz = Number((tb.match(/FUNDO_HZ = (\d+)/) || [])[1]);
  const amp = Number((tb.match(/FUNDO_AMPLITUDE = (\d+)/) || [])[1]);
  assert.ok(hz > 0 && hz <= 25, 'tom grave que o ouvido não escuta');
  assert.ok(amp >= 100 && amp <= 1000, 'baixo, mas acima do silêncio que o Chrome detecta');
  assert.ok(Number.isInteger((hz * n) / 8000), 'repetição emenda sem clique');
  assert.doesNotMatch(tb, /volume = 0\.01/);
  const dt = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/pages/workout/components/DescansoTimer.tsx'), 'utf8');
  assert.match(dt, /controlesTelaBloqueada\(\{ pular/);
  assert.match(tb, /'nexttrack'/);
  assert.match(fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/pages/workout/page.tsx'), 'utf8'), /addEventListener\('pointerdown', tocar/);
  const and = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/lib/treinoAndamento.ts'), 'utf8');
  assert.match(and, /export const andamentoRecente/);
  assert.match(fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/pages/home/page.tsx'), 'utf8'), /andamentoRecente\(lerAndamento\(user\.id\)\)\) navigate\('\/workout'\)/);
  assert.match(fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/pages/workout/page.tsx'), 'utf8'), /andamentoRecente\(andamento\)\) continuar\(andamento\)/);
});
