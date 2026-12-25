'use strict';
// Jogos, sensores, descobertas, semana e tópicos das ferramentas (25/12/2026). Dados fictícios.
const test = require('node:test'); const assert = require('node:assert/strict'); const path = require('node:path'); const fs = require('node:fs'); const os = require('node:os'); const { pathToFileURL } = require('node:url'); const esbuild = require('esbuild');
const SRC = path.join(__dirname, '../../apps/body-coach/src');
async function carregar(a) { const saida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bc-')), 'm.mjs'); await esbuild.build({ entryPoints: [path.join(SRC, 'lib', a)], bundle: true, format: 'esm', outfile: saida, logLevel: 'silent', alias: { '@': SRC } }); return import(pathToFileURL(saida).href); }
test('repetições pelo movimento do braço: conta 10 roscas e ignora tremida', async () => {
  const { ContadorMovimento } = await carregar('ferramentas/sensores.ts');
  const c = new ContadorMovimento(); for (let t = 0; t < 25000; t += 20) { const a = ((1 - Math.cos((t / 2500) * 2 * Math.PI)) / 2) * 2.1; c.leitura(0.3 * Math.sin(t / 37), 9.8 * Math.cos(a), 9.8 * Math.sin(a), t); }
  assert.ok(Math.abs(c.reps - 10) <= 1, `contou ${c.reps}`);
  const p = new ContadorMovimento(); for (let t = 0; t < 20000; t += 20) p.leitura(0.4 * Math.sin(t / 50), 9.7 + 0.3 * Math.sin(t / 90), 0.5, t); assert.equal(p.reps, 0);
});
test('batimentos pelo dedo: acha 72 e 128 com ruído; sem pulso não inventa', async () => {
  const { bpmDoDedo } = await carregar('ferramentas/sensores.ts'); let x = 7; const rnd = () => { x = (x * 16807) % 2147483647; return x / 2147483647 - 0.5; };
  const sinal = (bpm) => Array.from({ length: 450 }, (_, i) => { const t = i * 33.4 + rnd() * 6; const f = (t / 60000) * bpm; return [t, 190 + 4 * Math.sin(t / 4000) + 1.6 * Math.sin(2 * Math.PI * f) + 0.6 * Math.sin(4 * Math.PI * f + 1) + rnd() * 0.8]; });
  for (const b of [58, 72, 128]) { const r = bpmDoDedo(sinal(b)); assert.ok(r && Math.abs(r.bpm - b) <= 2, `${b} -> ${r && r.bpm}`); }
  assert.equal(bpmDoDedo(Array.from({ length: 450 }, (_, i) => [i * 33, 190 + rnd() * 2])), null); assert.equal(bpmDoDedo([]), null);
});
test('hora de parar: só quando as repetições ficam bem mais lentas', async () => { const { horaDeParar } = await carregar('ferramentas/sensores.ts'); assert.equal(horaDeParar([2, 2.1, 2, 2.2, 2.3]), false); assert.equal(horaDeParar([2, 2.1, 2, 3.2, 3.5]), true); });
test('jogos: o chefão só perde vida com treino da semana, e a viagem soma os km', async () => {
  const J = await carregar('ferramentas/jogos.ts'); const agora = Date.parse('2026-12-23T15:00:00Z'); const t = (d, o = {}) => ({ done_at: `${d}T12:00:00Z`, sets: 10, volume_kg: 3000, ...o });
  const s = J.semanaDe([t('2026-12-21'), t('2026-12-22', { cardio: [{ minutos: 20, km: 3 }] }), t('2026-12-10')], [], [], agora); assert.equal(s.treinos, 2); assert.equal(s.kg, 6000); assert.equal(s.cardioMin, 20); assert.equal(s.km, 3);
  const c = J.chefao(s, 3, agora); assert.equal(c.total - c.vida, 2 * 120 + 20 * 6 + 20 * 2); assert.equal(J.chefao({ ...s, treinos: 0, series: 0, cardioMin: 0, refeicoes: 0 }, 3, agora).vida, c.total);
  const v = J.viagem(Array.from({ length: 15 }, () => t('2026-12-01')), []); assert.equal(v.km, 75); assert.equal(v.de, 'Petrópolis'); assert.equal(v.para, 'Juiz de Fora'); assert.equal(v.falta, 110);
  assert.ok(J.missoes(s, J.mediaDasSemanas([], [], [], agora), 3).every((m) => m.meta > 0));
});
test('o que funciona: aponta diferença clara e fica quieto quando não há dados', async () => {
  const { descobrir } = await carregar('ferramentas/descobertas.ts'); const dias = []; const treinos = [];
  for (let i = 0; i < 24; i += 1) { const d = new Date(Date.UTC(2026, 9, 1 + i * 2, 15)).toISOString(); const bom = i % 2 === 0; dias.push({ data: d.slice(0, 10), sono: bom ? 8 : 5 }); treinos.push({ done_at: d, melhores: { Supino: { weight: (bom ? 66 : 60) + (i % 3), reps: 8 } } }); }
  const r = descobrir(treinos, dias).find((x) => x.id === 'sono'); assert.ok(r && r.diferenca > 0.05); assert.match(r.frase, /mais forte/); assert.deepEqual(descobrir(treinos.slice(0, 4), dias), []);
});
test('semana refeita: repõe o que faltou sem empilhar dias e deixa leve quem dormiu mal', async () => {
  const { refazer } = await carregar('ferramentas/refazSemana.ts'); const b = { hoje: '2026-12-23', diasTreino: [1, 3, 5] }; // seg, qua, sex
  const r = refazer({ ...b, feitos: [] }); assert.ok(r.mudou); assert.equal(r.dias.filter((d) => d.oque === 'treino').length, 3);
  assert.equal(refazer({ ...b, feitos: ['2026-12-21'] }).mudou, false); const l = refazer({ ...b, feitos: ['2026-12-21'], sono: 4 }); assert.equal(l.dias[2].oque, 'leve');
});
test('ferramentas: cada uma está em um tópico só', async () => {
  const { TOPICOS } = await carregar('ferramentas/topicos.ts'); const l = TOPICOS.flatMap((t) => t.itens); assert.equal(new Set(l).size, l.length);
  const pg = fs.readFileSync(path.join(SRC, 'pages/ferramentas/page.tsx'), 'utf8'); const ids = [...pg.matchAll(/\{ id: '([\w-]+)', grupo:/g)].map((m) => m[1]); assert.deepEqual(ids.filter((i) => !l.includes(i)), []); assert.deepEqual(l.filter((i) => !ids.includes(i)), []);
});
test('avatar: todo movimento tem arquivo leve para homem e mulher', async () => {
  const { MOVIMENTOS, clipe, CARDIOS } = await carregar('avatar/movimentos.ts'); const pasta = path.join(SRC, '../public/avatar');
  for (const m of MOVIMENTOS) for (const s of ['m', 'f']) assert.ok(fs.existsSync(path.join(pasta, `${clipe(m.id, s)}.mp4`)), `${s} ${m.id}`);
  const { DEFAULT_EXTENSIONS } = require('../../lib/safe-path'); for (const f of fs.readdirSync(pasta)) assert.ok(DEFAULT_EXTENSIONS.has(path.extname(f)), `${f} não vai para o ar`);
  for (const f of fs.readdirSync(pasta)) assert.ok(fs.statSync(path.join(pasta, f)).size < 800 * 1024, f); assert.ok(CARDIOS('f').length >= 6 && CARDIOS('m').length >= 6);
});
test('personagem: arte existe e as barras só contam o que foi registrado em 4 semanas', async () => {
  const { HEROIS, CENAS, montar, barras, nivel } = await carregar('avatar/personagens.ts'); const pasta = path.join(SRC, '../public/avatar');
  for (const x of [...HEROIS.map((h) => h.id), ...CENAS.map((c) => `cena-${c.id}`)]) assert.ok(fs.existsSync(path.join(pasta, `${x}.webp`)), x);
  assert.equal(montar(null, 'f').sexo, 'f'); assert.equal(montar({ base: 'm-1', nome: ' Zé ', pele: 'negra' }, 'f').nome, 'Zé'); assert.equal(montar({ base: 'nao-existe' }, 'm').sexo, 'm');
  const agora = Date.parse('2026-12-25T12:00:00Z'); const zero = barras([], [], [], 70, 4, agora); assert.ok(zero.every((b) => b.valor === 0)); assert.equal(nivel(zero), 1);
  const b = barras([{ done_at: '2026-12-20T10:00:00Z', volume_kg: 17500, cardio: [{ minutos: 300 }] }, { done_at: '2026-10-01T10:00:00Z', volume_kg: 99999 }], [], [], 70, 4, agora);
  assert.deepEqual(b.map((x) => x.valor), [6, 50, 50, 0, 25]);
});
test('virar personagem: acha a pessoa, corta em volta e escolhe a melhor repetição', async () => {
  const { medirPessoa, corte, maiorPedaco, melhorVolta } = await carregar('avatar/recorte.ts'); const w = 64; const h = 72; const m = new Float32Array(w * h); const f = new Float32Array(w * h);
  const pinta = (a, x0, y0, x1, y1) => { for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) a[y * w + x] = 1; };
  pinta(m, 20, 10, 44, 72); pinta(f, 28, 12, 36, 22); pinta(m, 0, 0, 5, 5);
  const so = maiorPedaco(m, w, h); assert.equal(so[0], 0); assert.equal(so[30 * w + 30], 1); assert.equal(medirPessoa(new Float32Array(w * h), f, w, h), null);
  const p = medirPessoa(so, f, w, h); assert.ok(Math.abs(p.pessoa.x - 20 / 64) < 0.02 && Math.abs(p.pessoa.y - 10 / 72) < 0.02 && p.rosto);
  for (const todo of [true, false]) { const c = corte(p.pessoa, p.rosto, 640, 720, todo); assert.ok(Math.abs(c.w / c.h - 8 / 9) < 0.001); assert.ok(c.y <= p.pessoa.y * 720 + 1 && c.y + c.h <= 721); }
  const q = Array.from({ length: 40 }, (_, i) => Float32Array.from({ length: 8 }, (_v, k) => Math.sin((i / 14) * Math.PI * 2 + k))); const b = melhorVolta(q, 10); assert.equal((b.ate - b.de) % 14, 0); assert.ok(b.dif < 0.01);
});
