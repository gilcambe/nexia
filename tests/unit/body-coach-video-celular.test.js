'use strict';
// "Hoje" do coach, risco com check-in/hábitos e lembretes das pendências (12/12/2026).
const test = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('../../netlify/functions/body-coach-chat.js');


function fakeDb() {
  const dados = {};
  let n = 0;
  const lista = (p) => Object.entries(dados[p] || {}).map(([id, d]) => ({ id, data: () => d }));
  const col = (p) => ({
    doc: (id) => {
      if (id === '') throw new Error('Path must be a non-empty string');
      return {
        get: async () => ({ id, exists: !!(dados[p] || {})[id], data: () => (dados[p] || {})[id] }),
        set: async (v, o) => { (dados[p] ||= {})[id] = o && o.merge ? { ...((dados[p] || {})[id] || {}), ...v } : v; },
        delete: async () => { delete (dados[p] || {})[id]; },
        collection: (sub) => col(`${p}/${id}/${sub}`),
      };
    },
    add: async (v) => { const id = `m${++n}`; (dados[p] ||= {})[id] = v; return { id }; },
    where: (campo, op, val) => ({ limit: () => ({ get: async () => ({ docs: lista(p).filter((d) => d.data()[campo] === val) }) }) }),
    limit: (k) => ({ get: async () => ({ docs: lista(p).slice(0, k) }) }),
    orderBy: (campo) => ({ limit: (k) => ({ get: async () => ({ docs: lista(p).slice(0, k) }) }) }),
  });
  return { collection: col, dados };
}
const hoje = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);

async function montar() {
  const db = fakeDb();
  const [, c] = await executar({ acao: 'perfil', papel: 'coach', nome: 'Gil' }, 'coach1', db);
  for (const [id, nome] of [['ana', 'Ana'], ['bob', 'Bob']]) { await executar({ acao: 'perfil', papel: 'aluno', nome }, id, db); await executar({ acao: 'vincular', codigo: c.perfil.codigo }, id, db); }
  await executar({ acao: 'perfil', papel: 'aluno', nome: 'Eva' }, 'eva', db); // sem coach
  return db;
}
const fs = require('node:fs');
const path = require('node:path');
const src = (p) => fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src', p), 'utf8');
const B64 = 'AAAAGGZ0eXBtcDQy';

test('demo_salvar aceita o vídeo do iPhone (codecs com vírgula/aspas) e guarda o tipo simples', async () => {
  const db = await montar();
  for (const [tipo, esperado] of [
    ['video/mp4;codecs="avc1.42E01E, mp4a.40.2"', 'video/mp4'],
    ['video/mp4;codecs=avc1', 'video/mp4'],
    ['video/webm;codecs=vp8', 'video/webm'],
    ['video/mp4', 'video/mp4'],
  ]) {
    const [s] = await executar({ acao: 'demo_salvar', exercicio: 'supino', video: `data:${tipo};base64,${B64}` }, 'coach1', db);
    assert.equal(s, 200, tipo);
    assert.equal(db.dados.bc_demos['coach1__supino'].video, `data:${esperado};base64,${B64}`);
  }
  // aluno vê o vídeo do coach
  assert.equal((await executar({ acao: 'demo_ver', exercicio: 'supino' }, 'ana', db))[1].video, `data:video/mp4;base64,${B64}`);
});

test('demo_salvar continua recusando o que não é vídeo, grande demais ou de aluno', async () => {
  const db = await montar();
  assert.equal((await executar({ acao: 'demo_salvar', exercicio: 'x', video: `data:text/html;base64,${B64}` }, 'coach1', db))[0], 400);
  assert.equal((await executar({ acao: 'demo_salvar', exercicio: 'x', video: 'data:video/mp4;base64,<script>' }, 'coach1', db))[0], 400);
  assert.equal((await executar({ acao: 'demo_salvar', exercicio: 'x', video: `data:video/mp4;base64,${'A'.repeat(700001)}` }, 'coach1', db))[0], 400);
  assert.equal((await executar({ acao: 'demo_salvar', exercicio: 'x', video: `data:video/mp4;base64,${B64}` }, 'ana', db))[0], 403);
});

test('gravação: mp4 primeiro, tipo sem codecs, galeria sem câmera e nova tentativa menor', () => {
  const g = src('lib/gravar.ts');
  assert.ok(g.indexOf("'video/mp4;codecs=avc1'") < g.indexOf("'video/webm;codecs=vp8'"));
  assert.match(g, /type: tipoBase\(rec\.mimeType \|\| tipo\)/);
  assert.match(g, /export function podeGaleria\(\)/);
  assert.match(g, /comprimirArquivo\(arquivo, inicioSeg, onProgresso, Math\.round\(bps \/ 2\)/);
  const gv = src('components/feature/GravadorVideo.tsx');
  assert.match(gv, /!camera && !podeGaleria\(\)/);
  assert.match(gv, /fase === 'pronto' && camera &&/);
});

test('baixar vídeo: botão próprio e o baixar quebrado do player escondido', () => {
  for (const p of ['components/feature/VideoDoCoach.tsx', 'pages/coach/Demonstracoes.tsx', 'pages/chat/page.tsx']) {
    const s = src(p);
    assert.match(s, /<BaixarVideo /, p);
    assert.match(s, /controlsList="nodownload"/, p);
  }
  const b = src('lib/baixarVideo.ts');
  assert.match(b, /nav\.share\(\{ files: \[arquivo\]/);
  assert.match(b, /a\.download = arquivo\.name/);
});

test('nome do arquivo baixado', () => {
  // cópia da função pura (o arquivo é TypeScript)
  const nomeArquivo = (nome, tipo) => { const base = (nome || 'video').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'video'; return `${base}.${tipo.includes('mp4') ? 'mp4' : 'webm'}`; };
  assert.match(src('lib/baixarVideo.ts'), /return `\$\{base\}\.\$\{tipo\.includes\('mp4'\) \? 'mp4' : 'webm'\}`;/);
  assert.equal(nomeArquivo('Supino reto com barra', 'video/mp4'), 'supino-reto-com-barra.mp4');
  assert.equal(nomeArquivo('Elevação lateral', 'video/webm'), 'elevacao-lateral.webm');
});
