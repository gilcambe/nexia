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
const PASTA3D = path.join(SRC, '../public/avatar3d');
test('atleta 3D: todo movimento tem arquivo ou é calculado, e tudo vai para o ar', async () => {
  const { MOVIMENTOS, CARDIOS, CORPOS } = await carregar('avatar/movimentos.ts'); const { DEFAULT_EXTENSIONS } = require('../../lib/safe-path');
  for (const m of MOVIMENTOS) assert.ok(m.corpo ? ['m', 'f'].every((x) => fs.existsSync(path.join(PASTA3D, `corpo-${x}-${m.corpo}.json`))) : m.clipe ? fs.existsSync(path.join(PASTA3D, `mov-${m.clipe}.glb`)) : m.ciclo > 0, m.id); assert.ok(CARDIOS.length >= 10); assert.equal(new Set(MOVIMENTOS.map((m) => m.id)).size, MOVIMENTOS.length);
  for (const f of [CORPOS.m.corpo, CORPOS.f.corpo, CORPOS.m.foto, CORPOS.f.foto, CORPOS.f.olhos, 'mov-base.glb', 'LICENCA.txt']) assert.ok(fs.existsSync(path.join(PASTA3D, f)), f);
  for (const f of fs.readdirSync(PASTA3D)) { assert.ok(DEFAULT_EXTENSIONS.has(path.extname(f)), `${f} não vai para o ar`); assert.ok(fs.statSync(path.join(PASTA3D, f)).size < 3.6e6, f); }
});
test('atleta 3D: aparece no início de todos e o corpo usa a cor da foto', () => {
  const ler = (f) => fs.readFileSync(path.join(SRC, f), 'utf8'); for (const f of ['pages/home/page.tsx', 'pages/coach/MeusAlunos.tsx']) assert.match(ler(f), /<CartaoPersonagem/, f);
  const c = ler('lib/avatar/cena.ts'); assert.match(c, /fotoReal\(mt, rosto\)/); assert.match(c, /mt\.toneMapped = false/); // luz por cima da pintura = pele laranja
  const e = ler('lib/avatar/esqueleto.ts'); assert.match(e, /mirar\(/); assert.match(c, /esq\.mirar\(/); assert.match(c, /prefers-reduced-motion/);
});
test('atleta 3D: gravação completa, e quem corre fica com o quadril alto (nunca agachado)', () => {
  for (const f of fs.readdirSync(PASTA3D).filter((x) => x.startsWith('corpo-'))) { const c = JSON.parse(fs.readFileSync(path.join(PASTA3D, f), 'utf8')); assert.equal(Buffer.from(c.giros, 'base64').length, c.ossos.length * c.n * 8, f); assert.equal(c.quadril.length, c.n * 3, f); if (/corrida|rua|caminhada/.test(f)) { assert.ok(c.vel > 1, f); assert.ok(Math.min(...c.quadril.filter((_, i) => i % 3 === 1)) > 0.8, f); } }
});
test('atleta 3D: exercício calculado fecha a volta sem tranco e nunca atravessa o chão', async () => {
  const { MOVIMENTOS } = await carregar('avatar/movimentos.ts'); const { poseDe } = await carregar('avatar/poses.ts'); const num = (o) => (typeof o === 'number' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(num) : []);
  for (const m of MOVIMENTOS.filter((x) => !x.clipe && !x.corpo)) { let ant = poseDe(m.id, 0.999, 0.95, 0.09, 0.95); for (let k = 0; k < 1000; k += 1) { const p = poseDe(m.id, k / 1000, 0.95, 0.09, 0.95); assert.ok(num(p).every(Number.isFinite), m.id); for (const x of p.pes) assert.ok(x.p[1] > 0.05, `${m.id} pé`); [p.quadril, ...p.maos, ...p.pes.map((x) => x.p)].forEach((v, i) => { const a = [ant.quadril, ...ant.maos, ...ant.pes.map((x) => x.p)][i]; assert.ok(Math.hypot(v[0] - a[0], v[1] - a[1], v[2] - a[2]) < 0.01, `${m.id} pulo em ${k}`); }); ant = p; } }
});
test('personagem: cenário existe e as barras só contam o que foi registrado em 4 semanas', async () => {
  const { HEROIS, CENAS, montar, barras, nivel } = await carregar('avatar/personagens.ts'); assert.equal(HEROIS.length, 2);
  for (const c of CENAS) assert.ok(fs.existsSync(path.join(PASTA3D, `cena-${c.id}.webp`)), c.id);
  assert.equal(montar(null, 'f').sexo, 'f'); assert.equal(montar({ base: 'm-1', nome: ' Zé ' }, 'f').nome, 'Zé'); assert.equal(montar({ base: 'nao-existe', cena: 'orla' }, 'm').cena, 'academia');
  const agora = Date.parse('2026-12-25T12:00:00Z'); const zero = barras([], [], [], 70, 4, agora); assert.ok(zero.every((b) => b.valor === 0)); assert.equal(nivel(zero), 1);
  const b = barras([{ done_at: '2026-12-20T10:00:00Z', volume_kg: 17500, cardio: [{ minutos: 300 }] }, { done_at: '2026-10-01T10:00:00Z', volume_kg: 99999 }], [], [], 70, 4, agora);
  assert.deepEqual(b.map((x) => x.valor), [6, 50, 50, 0, 25]);
});
