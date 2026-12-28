'use strict';
// Robô de vídeos do Body Coach: acha no YouTube (API oficial, grátis) o vídeo de execução de cada exercício.
// - "Padrão" de cada exercício: o melhor resultado vira o vídeo que todo aluno vê quando o coach não gravou o dele.
// - Sugestões: o coach vê 4 opções e escolhe uma para ser a demonstração dele.
// Cota grátis da API: 10.000 unidades/dia; cada busca custa 100. Limite próprio de 90 buscas/dia e cache de 30 dias.
// Chave: YOUTUBE_API_KEY ou, se não houver, a GEMINI_API_KEY (também é chave do Google; funciona depois que
// a "YouTube Data API v3" é ativada no mesmo projeto do Google Cloud).

const BUSCAS_DIA = 90;
const CACHE_MS = 30 * 86400000;
const ID_OK = /^[A-Za-z0-9_-]{11}$/;

const chave = (env = process.env) => env.YOUTUBE_API_KEY || env.GEMINI_API_KEY || '';
const embed = (id) => `https://www.youtube-nocookie.com/embed/${id}`;
const exId = (v) => String(v || '').slice(0, 80).replace(/[^a-zA-Z0-9_-]/g, '');
const nomeLimpo = (v) => String(v || '').replace(/[<>"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80);

// Títulos da API vêm com entidades HTML (&#39;, &amp;, &quot;).
const texto = (t) => String(t || '')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .slice(0, 120);

class ErroBusca extends Error { constructor(codigo, msg) { super(msg); this.codigo = codigo; } }

const MOTIVOS = {
  sem_chave: 'O robô de vídeos ainda não está ligado (falta a chave do Google).',
  api_desativada: 'O robô de vídeos precisa que a "YouTube Data API v3" seja ativada no Google Cloud.',
  cota: 'O robô já fez as buscas de hoje. Amanhã ele continua.',
  falha: 'Não consegui buscar vídeos agora. Tente de novo em instantes.',
};

// No Cloudflare Worker o fetch precisa ser chamado "solto" (guardado numa variável dá "Illegal invocation").
const fetchPadrao = (...a) => fetch(...a);

async function buscarNoYoutube(nome, { env = process.env, fetchFn = fetchPadrao } = {}) {
  const k = chave(env);
  if (!k) throw new ErroBusca('sem_chave', MOTIVOS.sem_chave);
  const p = new URLSearchParams({
    part: 'snippet', type: 'video', maxResults: '6', q: `${nome} execução correta`,
    relevanceLanguage: 'pt', regionCode: 'BR', videoEmbeddable: 'true', safeSearch: 'strict', videoDuration: 'short', key: k,
  });
  let r;
  try { r = await fetchFn(`https://www.googleapis.com/youtube/v3/search?${p}`); } catch (e) {
    console.error('[videoBusca] fetch falhou:', e && e.message);
    throw new ErroBusca('falha', MOTIVOS.falha);
  }
  if (!r.ok) {
    let motivo = '';
    try { const j = await r.json(); motivo = JSON.stringify(j && j.error && j.error.errors || ''); } catch { /* sem corpo */ }
    console.error('[videoBusca] YouTube respondeu', r.status, motivo.slice(0, 300));
    if (r.status === 403 && /quota/i.test(motivo)) throw new ErroBusca('cota', MOTIVOS.cota);
    if (r.status === 403 || r.status === 400) throw new ErroBusca('api_desativada', MOTIVOS.api_desativada);
    throw new ErroBusca('falha', MOTIVOS.falha);
  }
  const j = await r.json();
  return (Array.isArray(j.items) ? j.items : [])
    .map((it) => ({ id: it && it.id && it.id.videoId, titulo: texto(it && it.snippet && it.snippet.title), canal: texto(it && it.snippet && it.snippet.channelTitle) }))
    .filter((x) => ID_OK.test(x.id || ''))
    .map((x) => ({ ...x, video: embed(x.id), thumb: `https://i.ytimg.com/vi/${x.id}/mqdefault.jpg` }));
}

// Conta as buscas do dia (horário de Brasília) e recusa depois do limite.
async function gastarBusca(db, agora = Date.now()) {
  const dia = new Date(agora - 3 * 3600000).toISOString().slice(0, 10);
  const ref = db.collection('bc_video_cota').doc(dia);
  const n = (((await ref.get()).data?.() || {}).n) || 0;
  if (n >= BUSCAS_DIA) throw new ErroBusca('cota', MOTIVOS.cota);
  await ref.set({ n: n + 1, em: agora });
}

// Sugestões para o coach (com cache de 30 dias por exercício).
async function sugestoes(db, exercicio, nome, opts = {}) {
  const ex = exId(exercicio);
  const n = nomeLimpo(nome);
  if (!ex || n.length < 3) return [];
  const agora = opts.agora || Date.now();
  const ref = db.collection('bc_video_busca').doc(ex);
  const c = (await ref.get()).data?.();
  if (c && Array.isArray(c.itens) && agora - (c.em || 0) < CACHE_MS) return c.itens;
  await gastarBusca(db, agora);
  const itens = (await buscarNoYoutube(n, opts)).slice(0, 4);
  await ref.set({ itens, nome: n, em: agora });
  return itens;
}

// Vídeo padrão do exercício (o primeiro resultado). Sem chave ou sem cota, devolve null sem erro.
async function padrao(db, exercicio, nome, opts = {}) {
  const ex = exId(exercicio);
  if (!ex) return null;
  const ref = db.collection('bc_video_padrao').doc(ex);
  const salvo = (await ref.get()).data?.();
  if (salvo && salvo.video) return salvo;
  const agora = opts.agora || Date.now();
  // Falhou há pouco (sem chave, API desligada, sem cota): não tenta de novo a cada tela aberta.
  if (salvo && salvo.falhou && agora - salvo.falhou < 6 * 3600000) return null;
  if (!nomeLimpo(nome)) return null;
  try {
    const [top] = await sugestoes(db, ex, nome, opts);
    if (!top) return null;
    const v = { video: top.video, titulo: top.titulo, canal: top.canal, em: opts.agora || Date.now() };
    await ref.set(v);
    return v;
  } catch { await ref.set({ falhou: agora }); return null; }
}

// Preenche os padrões que faltam (o coach toca "Achar vídeos que faltam"): até `max` por vez.
async function preencher(db, lista, opts = {}) {
  const out = { feitos: 0, ja: 0, sem: 0, parou: '' };
  for (const it of (Array.isArray(lista) ? lista : []).slice(0, opts.max || 15)) {
    const ex = exId(it && it.id);
    if (!ex) continue;
    const salvo = (await db.collection('bc_video_padrao').doc(ex).get()).data?.();
    if (salvo && salvo.video) { out.ja++; continue; }
    try {
      const [top] = await sugestoes(db, ex, it.nome, opts);
      if (!top) { out.sem++; continue; }
      await db.collection('bc_video_padrao').doc(ex).set({ video: top.video, titulo: top.titulo, canal: top.canal, em: opts.agora || Date.now() });
      out.feitos++;
    } catch (e) { out.parou = e instanceof ErroBusca ? e.codigo : 'falha'; break; }
  }
  return out;
}

// Cron do Worker (a cada 5 min): acha o vídeo de 1 exercício da fila por vez, até a cota do dia.
// Assim todo exercício da biblioteca ganha vídeo sozinho em poucos dias, sem ninguém abrir a tela.
// 1 por vez: o Worker grátis aceita só 50 chamadas por execução (e o cron roda outras tarefas juntas).
async function rodarFila(db, at = Date.now(), lista = require('./videosFila.json')) {
  if (!chave() || !lista.length) return { skipped: !lista.length ? 'fila vazia' : 'sem chave' };
  const ref = db.collection('bc_video_cota').doc('fila');
  const i = (((await ref.get()).data?.() || {}).i || 0) % lista.length;
  const r = await preencher(db, [lista[i]], { max: 1, agora: at });
  if (r.parou) return { i, parou: r.parou };
  await ref.set({ i: (i + 1) % lista.length, em: at });
  return { i, ...r };
}

module.exports = { rodarFila, buscarNoYoutube, sugestoes, padrao, preencher, ErroBusca, MOTIVOS, BUSCAS_DIA, chave };
