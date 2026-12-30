// Todo treino guiado (HIIT, abdômen, Hyrox...) deve MOSTRAR o exercício, não só o cronômetro.
// Garante que o resolvedor visualExercicio só aponta para clipes do atleta e fotos de demonstração
// que existem de verdade, e que o player e o Hyrox usam esse visual.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '../../apps/body-coach/src');
const ler = (p) => fs.readFileSync(path.join(raiz, p), 'utf8');

const VIS = ler('lib/ferramentas/visualExercicio.ts');
const CLIPE_REAL = ler('lib/avatar/clipeReal.ts');
const DB = ler('lib/exerciseDb.ts');

const conj = (src, nome) => new Set([...(new RegExp(`${nome} = new Set[^[]*\\[([^\\]]*)\\]`).exec(src)[1].matchAll(/'([^']+)'/g))].map((m) => m[1]));

test('visualExercicio: clipes apontados existem para os dois sexos', () => {
  const clipesM = conj(CLIPE_REAL, 'CLIPES_M');
  const clipesF = conj(CLIPE_REAL, 'CLIPES_F');
  const bloco = /const CLIPE_POR_TEXTO[^[]*\[([\s\S]*?)\n\];/.exec(VIS)[1];
  const usados = [...bloco.matchAll(/,\s*'([a-z]+)'\]/g)].map((m) => m[1]);
  assert.ok(usados.length >= 10, 'poucos movimentos mapeados');
  for (const c of usados) {
    assert.ok(clipesM.has(c), `clipe sem vídeo masculino: ${c}`);
    assert.ok(clipesF.has(c), `clipe sem vídeo feminino: ${c}`);
  }
});

test('visualExercicio: fotos de demonstração apontadas existem no banco', () => {
  const webp = conj(DB, 'IDS_COM_DEMO');
  const jpg = conj(DB, 'IDS_DEMO_JPG');
  const parecida = new Set(Object.keys(Object.fromEntries([...(/const DEMO_PARECIDA[^{]*\{([^}]*)\}/.exec(DB)[1].matchAll(/'([^']+)':/g))].map((m) => [m[1], 1]))));
  const temDemo = (id) => webp.has(id) || jpg.has(id) || parecida.has(id);
  const aliases = [...(/const ALIAS_DEMO[^[]*\[([\s\S]*?)\n\];/.exec(VIS)[1].matchAll(/,\s*'([^']+)'\]/g))].map((m) => m[1]);
  assert.ok(aliases.length >= 6, 'poucos aliases de demo');
  for (const id of aliases) assert.ok(temDemo(id), `demo inexistente no banco: ${id}`);
});

test('player e Hyrox mostram o exercício (vídeo ou foto), não só o relógio', () => {
  for (const arq of ['pages/ferramentas/TreinosProntos.tsx', 'pages/ferramentas/Hyrox.tsx']) {
    const s = ler(arq);
    assert.match(s, /visualExercicio/, `${arq} não usa visualExercicio`);
    assert.match(s, /AvatarVideo/, `${arq} não mostra o atleta em vídeo`);
    assert.match(s, /DemoExecucao/, `${arq} não mostra a foto de demonstração`);
  }
});
