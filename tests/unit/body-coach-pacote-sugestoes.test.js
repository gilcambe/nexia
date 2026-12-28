'use strict';
// Sugestões aprovadas pelo dono (14/12/2026): áudio no chat, áudios guiados, estilo da voz, cor do app,
// meu treino guiado, repetir último treino e resumo no WhatsApp.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');
const SRC = path.join(__dirname, '../../apps/body-coach/src');
const ler = (p) => fs.readFileSync(path.join(SRC, p), 'utf8');
async function modulo(rel, extras = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-pac-'));
  for (const [nome, conteudo] of Object.entries(extras)) fs.writeFileSync(path.join(dir, nome), conteudo);
  let js = ts.transpileModule(ler(rel), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  js = js.replace(/from '\.\/(\w+)'/g, "from './$1.mjs'");
  fs.writeFileSync(path.join(dir, 'm.mjs'), js);
  return import(require('node:url').pathToFileURL(path.join(dir, 'm.mjs')).href);
}

test('chat: servidor aceita só áudio data URL e devolve áudio no video_ver', () => {
  const s = fs.readFileSync(path.join(__dirname, '../../netlify/functions/body-coach-chat.js'), 'utf8');
  assert.match(s, /acao === 'audio_enviar'/);
  assert.match(s, /data:audio\\\/\(webm\|mp4\|ogg\|mpeg\|aac\)/);
  assert.match(s, /v\.audio \? \{ audio: v\.audio \} : \{ video: v\.video \}/);
  assert.match(ler('pages/chat/page.tsx'), /<GravarAudio onEnviar=/);
});

test('meu treino guiado: limpa, limita e vira blocos sem descanso no fim', async () => {
  const m = await modulo('lib/ferramentas/meusGuiados.ts');
  assert.equal(m.limparGuiado({ exercicios: ['', ' '] }), null);
  const g = m.limparGuiado({ nome: 'Pernas', exercicios: ['Agachamento', 'Afundo'], trabalho: 40, descanso: 20, voltas: 2 });
  const t = m.paraTreinoPronto(g);
  assert.equal(t.blocos.filter((b) => !b.descanso).length, 4);
  assert.equal(t.blocos.filter((b) => b.descanso).length, 3, 'sem descanso depois do último');
  assert.equal(m.limparGuiado({ exercicios: ['X'], trabalho: 99999, voltas: 0 }).trabalho, 600);
});

test('resumo no WhatsApp usa só a última semana', async () => {
  const m = await modulo('lib/ferramentas/resumoWhats.ts');
  const agora = Date.parse('2026-12-14T12:00:00Z');
  const txt = m.textoResumoSemana([
    { done_at: '2026-12-13T10:00:00Z', duration_min: 50, volume_kg: 3000, cardio: [{ km: 2.5 }] },
    { done_at: '2026-12-01T10:00:00Z', duration_min: 60, volume_kg: 9999 },
  ], agora);
  assert.match(txt, /Treinos: 1/);
  assert.match(txt, /50 min/);
  assert.match(txt, /2,5 km/);
  assert.doesNotMatch(txt, /9\.999|9999/);
  assert.match(m.linkWhats('a b'), /^https:\/\/wa\.me\/\?text=a%20b$/);
});

test('cor do app: só muda o tom; laranja devolve a marca do coach', async () => {
  const src = ler('lib/tema.ts');
  assert.match(src, /if \(cor === 'laranja'\) aplicarMarca\(marcaGuardada\(\)\)/);
  assert.match(src, /addEventListener\('bc-marca'/);
  assert.match(ler('pages/profile/page.tsx'), /<CorDoApp \/>/);
  assert.match(ler('main.tsx'), /aplicarCor\(\)/);
});

test('áudios guiados, estilo da voz, repetir treino e telas ligadas', async () => {
  const a = await modulo('lib/ferramentas/audiosGuiados.ts');
  assert.ok(a.AUDIOS.length >= 10);
  for (const c of a.CATEGORIAS_AUDIO) assert.ok(a.AUDIOS.some((x) => x.categoria === c), c);
  const voz = ler('lib/ferramentas/vozCoach.ts');
  assert.match(voz, /INCENTIVOS_POR_ESTILO\[estiloVoz\(\)\]/);
  assert.match(voz, /u\.pitch = est\.pitch/);
  const f = ler('pages/ferramentas/page.tsx');
  assert.match(f, /id: 'audios'/);
  assert.match(f, /\['Meus', \.\.\.CATEGORIAS_PRONTOS, 'Corrida'\]/);
  assert.match(ler('pages/ferramentas/TreinosProntos.tsx'), /<MeusGuiados onTocar=\{setAtivo\} \/>/);
  const w = ler('pages/workout/page.tsx');
  assert.match(w, /guardarUltimoTreino\(user\.id, session\)/);
  assert.match(w, /data-testid="repetir-treino"/);
  assert.match(ler('pages/ferramentas/Resumo.tsx'), /data-testid="resumo-whatsapp"/);
});
