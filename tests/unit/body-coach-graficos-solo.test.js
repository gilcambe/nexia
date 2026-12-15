'use strict';
// Body Coach 15/12/2026: calendário do ano, força x peso do corpo, sono x carga, "Minha história",
// planilha do histórico e alto contraste.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const ts = require('typescript');
const SRC = path.join(__dirname, '..', '..', 'apps', 'body-coach', 'src');
const ler = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');

async function carregar(f) {
  const out = ts.transpileModule(ler(f), { compilerOptions: { module: ts.ModuleKind.ES2022, target: 'ES2022' } }).outputText;
  const arq = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gs-')), 'm.mjs');
  fs.writeFileSync(arq, out);
  return import(pathToFileURL(arq).href);
}

const iso = (d, h = 18) => new Date(`${d}T${String(h).padStart(2, '0')}:00:00`).toISOString();

test('calendário do ano: 53 semanas, sequência atual e maior', async () => {
  const { calendarioAno } = await carregar('lib/graficosSolo.ts');
  const hoje = new Date('2026-12-15T10:00:00');
  const treinos = [
    { done_at: iso('2026-12-13'), duration_min: 30 },
    { done_at: iso('2026-12-14'), duration_min: 80 },
    { done_at: iso('2026-11-01'), duration_min: 40 },
    { done_at: iso('2026-11-02'), duration_min: 40 },
    { done_at: iso('2026-11-03'), duration_min: 40 },
    { done_at: iso('2026-11-04'), duration_min: 10 },
  ];
  const c = calendarioAno(treinos, hoje);
  assert.equal(c.semanas.length, 53);
  assert.ok(c.semanas.every((s) => s.length === 7));
  assert.equal(c.semanas[0][0].dia > '2025-12-01', true);
  assert.equal(c.sequenciaAtual, 2, 'hoje sem treino não quebra a sequência de ontem');
  assert.equal(c.maiorSequencia, 4);
  assert.equal(c.diasTreinados, 6);
  const d14 = c.semanas.flat().find((x) => x.dia === '2026-12-14');
  assert.equal(d14.nivel, 4);
  assert.equal(c.semanas.flat().find((x) => x.dia === '2026-12-16').futuro, true);
  assert.equal(calendarioAno([], hoje).sequenciaAtual, 0);
});

test('força relativa: carga máxima ÷ peso do corpo, nível e próximo nível', async () => {
  const { forcaRelativa, nivelDe } = await carregar('lib/graficosSolo.ts');
  const treinos = [
    { done_at: iso('2026-10-01'), melhores: { 'Agachamento livre': { weight: 100, reps: 5 }, 'Supino reto': { weight: 60, reps: 10 } } },
    { done_at: iso('2026-11-01'), melhores: { 'Agachamento livre': { weight: 110, reps: 5 }, 'Rosca direta': { weight: 20, reps: 10 } } },
  ];
  const f = forcaRelativa(treinos, 80);
  const ag = f.find((x) => x.id === 'agachamento');
  assert.equal(ag.carga, Math.round(110 * (1 + 5 / 30)));
  assert.equal(ag.razao, Math.round((110 * (1 + 5 / 30) / 80) * 100) / 100);
  assert.equal(ag.nivel, 'intermediário');
  assert.equal(ag.proximo, Math.ceil(1.75 * 80));
  assert.equal(ag.meses.length, 2);
  assert.ok(f.find((x) => x.id === 'supino'));
  assert.equal(f.find((x) => x.id === 'terra'), undefined, 'sem terra registrado, não aparece');
  assert.deepEqual(forcaRelativa(treinos, 0), [], 'sem peso, sem gráfico');
  assert.equal(nivelDe(3.1, [1.5, 2.25, 3]), 'elite');
});

test('sono x carga: só afirma com 3 treinos em cada grupo', async () => {
  const { sonoXCarga } = await carregar('lib/graficosSolo.ts');
  const hoje = new Date('2026-12-15T10:00:00');
  const dias = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'];
  const treinos = dias.map((d, i) => ({ done_at: iso(d), volume_kg: i < 3 ? 8000 : 10000 }));
  const sono = dias.map((d, i) => ({ check_in_date: d, sleep_hours: i < 3 ? 5 : 8 }));
  const r = sonoXCarga(treinos, sono, hoje);
  assert.equal(r.pontos.length, 6);
  assert.match(r.frase, /20% menos/);
  const pouco = sonoXCarga(treinos.slice(0, 4), sono, hoje);
  assert.equal(pouco.frase, null);
  assert.equal(sonoXCarga(treinos, [], hoje).pontos.length, 0);
});

test('minha história: primeiro treino, recorde, contagem e peso', async () => {
  const { minhaHistoria } = await carregar('lib/graficosSolo.ts');
  const treinos = Array.from({ length: 10 }, (_, i) => ({
    done_at: iso(`2026-11-${String(i + 1).padStart(2, '0')}`), title: `Treino ${i + 1}`,
    melhores: { Supino: { weight: 50 + (i === 9 ? 10 : 0), reps: 8 } },
  }));
  const m = minhaHistoria(treinos, [{ taken_at: iso('2026-10-01'), weight_kg: 90 }, { taken_at: iso('2026-12-01'), weight_kg: 86.5 }]);
  const textos = m.map((x) => x.texto);
  assert.ok(textos.includes('Primeiro treino: Treino 1'));
  assert.ok(textos.some((t) => /Recorde no Supino: 60 kg \(antes 50 kg\)/.test(t)));
  assert.equal(textos.filter((t) => /Recorde/.test(t)).length, 1, 'repetir a mesma carga não é recorde');
  assert.ok(textos.includes('10º treino feito'));
  assert.ok(textos.some((t) => /Menos 3.5 kg/.test(t)));
  assert.ok(textos.some((t) => /Maior sequência: 10 dias/.test(t)));
  assert.ok(m[0].dia >= m[m.length - 1].dia, 'mais recente primeiro');
});

test('planilha: abre no Excel (BOM e ;), escapa texto e traz séries e peso', async () => {
  const { planilhaHistorico } = await carregar('lib/graficosSolo.ts');
  const csv = planilhaHistorico(
    [{ done_at: iso('2026-12-01'), title: 'Treino A; pernas', duration_min: 50, sets: 20, volume_kg: 9000, esforco: 4, melhores: { 'Leg press': { weight: 200, reps: 10 } } }],
    [{ taken_at: iso('2026-12-02'), weight_kg: 80 }],
  );
  assert.ok(csv.startsWith('﻿Tipo;Data;'));
  assert.match(csv, /Treino;2026-12-01;"Treino A; pernas";50;20;9000;;4/);
  assert.match(csv, /Melhor série;2026-12-01;Leg press;;;;;;200;10;/);
  assert.match(csv, /Avaliação;2026-12-02;.*;80\r\n$/);
});

test('telas: gráficos novos na Evolução, contraste e planilha no Perfil', () => {
  const evo = ler('pages/evolution/page.tsx');
  for (const id of ['ano', 'forca', 'sono', 'historia']) assert.match(evo, new RegExp(`grafico === '${id}'`));
  const perfil = ler('pages/profile/page.tsx');
  assert.match(perfil, /<AltoContraste \/>/);
  assert.match(perfil, /<ExportarPlanilha uid=/);
  assert.match(ler('main.tsx'), /aplicarContraste\(\)/);
  assert.match(ler('index.css'), /html\.alto-contraste/);
});

test('aparelho ocupado: vai para o fim, bi-set anda junto, último não adia', async () => {
  const { adiarExercicio, podeAdiar } = await carregar('lib/aparelhoOcupado.ts');
  const L = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B', biset: true }, { id: 'c', name: 'C' }, { id: 'd', name: 'D' }];
  const r1 = adiarExercicio(L, 0);
  assert.deepEqual(r1.lista.map((e) => e.id), ['b', 'c', 'd', 'a']);
  assert.equal(r1.idx, 0);
  const r2 = adiarExercicio(L, 2); // C faz par com B
  assert.deepEqual(r2.lista.map((e) => e.id), ['a', 'd', 'b', 'c']);
  assert.equal(r2.lista[2].biset, true, 'o par continua junto');
  assert.equal(r2.idx, 1);
  assert.equal(podeAdiar(L, 3), false);
  assert.equal(adiarExercicio(L, 3).lista, L);
  const page = ler('pages/workout/page.tsx');
  assert.match(page, /id: 'aparelho-ocupado'/);
  assert.match(page, /<ModoTV /);
});

test('treino: aluno com ficha do coach sem questionário vai direto para o treino começado ou retomado', () => {
  const page = ler('pages/workout/page.tsx');
  assert.doesNotMatch(page, /\n  if \(!respostas\) return <WorkoutEmpty estado="no-plan" \/>;\n  if \(!treino\) \{/, 'o questionário não pode barrar um treino que já começou');
  assert.match(page, /if \(!treino\) \{\n    if \(!respostas\) return <WorkoutEmpty estado="no-plan" \/>;/);
});
