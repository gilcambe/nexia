'use strict';
// Biblioteca ampla de exercícios do coach, busca falada/escrita, link do YouTube e vídeo no "Importar ficha" (12/12/2026).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');
const { pathToFileURL } = require('node:url');

const lib = path.join(__dirname, '../../apps/body-coach/src/lib');
const js = (src) => ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;

async function carregar() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-biblio-'));
  fs.writeFileSync(path.join(dir, 'exerciseDb.mjs'), js(fs.readFileSync(path.join(lib, 'exerciseDb.ts'), 'utf8')));
  fs.writeFileSync(path.join(dir, 'biblio.mjs'), js(fs.readFileSync(path.join(lib, 'bibliotecaExercicios.ts'), 'utf8')).replace(/from ['"]\.\/exerciseDb['"]/, "from './exerciseDb.mjs'"));
  return import(pathToFileURL(path.join(dir, 'biblio.mjs')).href);
}

test('biblioteca tem muito mais variações, sem repetir id, e cada grupo tem pelo menos 15 opções', async () => {
  const b = await carregar();
  assert.ok(b.BIBLIOTECA.length >= 300, `só ${b.BIBLIOTECA.length}`);
  const ids = b.BIBLIOTECA.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, 'id repetido');
  for (const g of ['peito', 'costas', 'ombros', 'biceps', 'triceps', 'quadriceps', 'posterior', 'gluteos', 'panturrilha', 'abdomen']) {
    assert.ok(b.contarPorGrupo(g) >= 15, `${g}: ${b.contarPorGrupo(g)}`);
  }
  // O banco do treino automático continua igual: as variações não entram nele.
  const fonte = fs.readFileSync(path.join(lib, 'exerciseDb.ts'), 'utf8');
  assert.equal((fonte.match(/^ {2}ex\(/gm) || []).length, 80);
});

test('busca entende palavras fora de ordem, plural e sinônimos (polia = cabo, halter = halteres)', async () => {
  const { buscarExercicios } = await carregar();
  const nomes = (q, g) => buscarExercicios(q, g).map((e) => e.nome);
  assert.equal(nomes('supino inclinado maquina')[0], 'Supino inclinado na máquina');
  assert.ok(nomes('puxada polia supinada').includes('Puxada supinada'));
  assert.ok(nomes('remada unilateral cabo').includes('Remada unilateral no cabo'));
  assert.ok(nomes('crucifixo halter inclinado').includes('Crucifixo inclinado com halteres'));
  assert.ok(nomes('rosca scott').length >= 3, 'variações de rosca Scott');
  assert.ok(nomes('', 'gluteos').length >= 15);
  assert.equal(nomes('xyzabc').length, 0);
  // Filtro de grupo respeitado.
  assert.ok(buscarExercicios('elevação', 'ombros').every((e) => e.grupo === 'ombros'));
});

test('pedido falado separa nome, séries, repetições e descanso', async () => {
  const { lerPedido } = await carregar();
  assert.deepEqual(lerPedido('supino inclinado na máquina 4 séries de 10, descanso 60'), { busca: 'supino inclinado na maquina', series: 4, reps: '10', descanso: 60 });
  assert.deepEqual(lerPedido('Agachamento búlgaro 3x12'), { busca: 'agachamento bulgaro', series: 3, reps: '12' });
  assert.deepEqual(lerPedido('rosca direta tres series de oito a doze descanso 2 minutos'), { busca: 'rosca direta', series: 3, reps: '8–12', descanso: 120 });
  assert.deepEqual(lerPedido('leg press'), { busca: 'leg press' });
});

test('servidor aceita link do YouTube (vira endereço sem cookies) e recusa outros links', () => {
  const { linkYoutube } = require('../../netlify/functions/body-coach-chat.js');
  const e = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ';
  assert.equal(linkYoutube('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), e);
  assert.equal(linkYoutube('https://youtu.be/dQw4w9WgXcQ?si=abc'), e);
  assert.equal(linkYoutube('https://m.youtube.com/watch?feature=share&v=dQw4w9WgXcQ'), e);
  assert.equal(linkYoutube('https://youtube.com/shorts/dQw4w9WgXcQ'), e);
  assert.equal(linkYoutube(' https://www.youtube.com/live/dQw4w9WgXcQ '), e);
  assert.equal(linkYoutube('https://evil.com/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(linkYoutube('javascript:alert(1)'), null);
  assert.equal(linkYoutube('https://youtu.be/curto'), null);
});

test('demo_salvar guarda o link do YouTube e demo_ver devolve para o aluno do coach', async () => {
  const { executar } = require('../../netlify/functions/body-coach-chat.js');
  const dados = {};
  const col = (p) => ({
    doc: (id) => ({
      get: async () => ({ id, exists: !!(dados[p] || {})[id], data: () => (dados[p] || {})[id] }),
      set: async (v, o) => { (dados[p] ||= {})[id] = o && o.merge ? { ...((dados[p] || {})[id] || {}), ...v } : v; },
      delete: async () => { delete (dados[p] || {})[id]; },
      collection: (sub) => col(`${p}/${id}/${sub}`),
    }),
    add: async (v) => { const id = `m${Object.keys(dados[p] || {}).length + 1}`; (dados[p] ||= {})[id] = v; return { id }; },
    where: (c, op, val) => ({ limit: () => ({ get: async () => ({ docs: Object.entries(dados[p] || {}).filter(([, d]) => d[c] === val).map(([id, d]) => ({ id, data: () => d })) }) }) }),
    limit: (k) => ({ get: async () => ({ docs: Object.entries(dados[p] || {}).slice(0, k).map(([id, d]) => ({ id, data: () => d })) }) }),
    orderBy: () => ({ limit: (k) => ({ get: async () => ({ docs: Object.entries(dados[p] || {}).slice(0, k).map(([id, d]) => ({ id, data: () => d })) }) }) }),
  });
  const db = { collection: col };
  const [, c] = await executar({ acao: 'perfil', papel: 'coach', nome: 'Gil' }, 'coach1', db);
  await executar({ acao: 'perfil', papel: 'aluno', nome: 'Ana' }, 'ana', db);
  await executar({ acao: 'vincular', codigo: c.perfil.codigo }, 'ana', db);
  const [st] = await executar({ acao: 'demo_salvar', exercicio: 'puxada-supinada', video: 'https://youtu.be/dQw4w9WgXcQ' }, 'coach1', db);
  assert.equal(st, 200);
  const [, v] = await executar({ acao: 'demo_ver', exercicio: 'puxada-supinada' }, 'ana', db);
  assert.equal(v.video, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  const [ruim, r] = await executar({ acao: 'demo_salvar', exercicio: 'puxada-supinada', video: 'https://site.com/video.mp4' }, 'coach1', db);
  assert.equal(ruim, 400);
  assert.match(r.error, /YouTube/);
});

test('"Importar ficha" reconhece vídeo e explica onde ele entra; vídeo do YouTube toca na ficha', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-imp-'));
  const fonte = fs.readFileSync(path.join(lib, 'coach/importarFicha.ts'), 'utf8');
  fs.writeFileSync(path.join(dir, 'fichaCoach.mjs'), 'export const idDoNome = (n) => n;');
  fs.writeFileSync(path.join(dir, 'imp.mjs'), js(fonte).replace(/from ['"]\.\/fichaCoach['"]/, "from './fichaCoach.mjs'"));
  const { ehVideo } = await import(pathToFileURL(path.join(dir, 'imp.mjs')).href);
  assert.equal(ehVideo({ type: 'video/quicktime', name: 'IMG_0001.MOV' }), true);
  assert.equal(ehVideo({ type: '', name: 'treino.mp4' }), true);
  assert.equal(ehVideo({ type: 'application/pdf', name: 'ficha.pdf' }), false);
  assert.equal(ehVideo({ type: 'image/jpeg', name: 'ficha.jpg' }), false);
  const comp = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/components/feature/ImportarFicha.tsx'), 'utf8');
  assert.match(comp, /if \(arquivos\.some\(ehVideo\)\)/);
  assert.match(comp, /Vídeo do exercício/);
  const video = fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src/components/feature/VideoDoCoach.tsx'), 'utf8');
  assert.match(video, /data-testid="demo-coach-youtube"/);
  assert.match(video, /data-testid="demo-buscar-web"/);
});
