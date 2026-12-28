'use strict';
// Aluno mexe na agenda, pacote de aulas, aula experimental, pausa, nota do mês e interessados (24/12/2026). Dados fictícios.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const esbuild = require('esbuild');
const { executar } = require('../../netlify/functions/body-coach-chat.js');
const { emPausa, avisarAniversarios } = require('../../netlify/functions/body-coach/cuidar.js');

function fakeDb(dados) {
  let n = 0;
  const docs = (p, f = () => true) => Object.entries(dados[p] || {}).filter(([, d]) => f(d)).map(([id, d]) => ({ id, ref: ref(p, id), exists: true, data: () => d }));
  const ref = (p, id) => ({
    get: async () => ({ id, exists: !!(dados[p] || {})[id], data: () => (dados[p] || {})[id] }),
    set: async (v, o) => { (dados[p] ||= {})[id] = o && o.merge ? { ...((dados[p] || {})[id] || {}), ...v } : v; },
    delete: async () => { delete (dados[p] || {})[id]; },
    collection: (s) => col(`${p}/${id}/${s}`),
  });
  const consulta = (p, f) => ({ where: (c, _o, v) => consulta(p, (d) => f(d) && d[c] === v), orderBy: () => consulta(p, f), limit: () => consulta(p, f), get: async () => ({ docs: docs(p, f), empty: !docs(p, f).length }) });
  const col = (p) => ({ ...consulta(p, () => true), doc: (id) => ref(p, id), add: async (v) => { const id = `x${++n}`; (dados[p] ||= {})[id] = v; return { id }; } });
  return { collection: col, dados };
}
const hoje = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
const mais = (k) => new Date(Date.parse(`${hoje}T12:00:00Z`) + k * 86400000).toISOString().slice(0, 10);
const base = () => fakeDb({
  bc_diretorio: {
    c1: { papel: 'coach', nome: 'Coach Um', codigo: 'ABC123', coachUid: '', buscavel: true },
    a1: { papel: 'aluno', nome: 'Ana', coachUid: 'c1' }, a2: { papel: 'aluno', nome: 'Beto', coachUid: 'c1' }, a3: { papel: 'aluno', nome: 'Caio', coachUid: 'c1' },
  },
  bc_horarios: { c1: { coachUid: 'c1', fixos: [], cancelados: {}, avulsos: [
    { id: 'aula1', alunoUid: 'a1', data: mais(1), hora: '08:00', duracao: 60, local: 'Academia' },
    { id: 'vaga1', alunoUid: 'LIVRE', data: mais(2), hora: '09:00', duracao: 60, local: 'Academia' },
  ] } },
});
const pedir = (db, uid, body) => executar(body, uid, db);

test('o aluno remarca a aula num horário livre e o antigo fica livre para outro', async () => {
  const db = base();
  let [st, r] = await pedir(db, 'a1', { acao: 'livres_ver' });
  assert.equal(st, 200); assert.deepEqual([r.livres.length, r.minhas.length], [1, 1]);
  [st, r] = await pedir(db, 'a1', { acao: 'livre_pegar', id: 'vaga1', trocar: { id: 'aula1', data: mais(1) } });
  assert.equal(st, 200, JSON.stringify(r));
  assert.equal(r.minhas.length, 1); assert.equal(r.minhas[0].data, mais(2));
  assert.equal(r.livres.length, 1); assert.equal(r.livres[0].data, mais(1));
  // o mesmo horário não vai para duas pessoas
  [st] = await pedir(db, 'a2', { acao: 'livre_pegar', id: 'vaga1' });
  assert.equal(st, 409);
});

test('desmarcar abre vaga; lista de espera entra e sai; aluno não desmarca aula dos outros', async () => {
  const db = base();
  let [st, r] = await pedir(db, 'a2', { acao: 'espera_mudar', sim: true });
  assert.equal(r.espera, true);
  [st] = await pedir(db, 'a3', { acao: 'aula_desmarcar', id: 'aula1', data: mais(1) });
  assert.equal(st, 404);
  [st, r] = await pedir(db, 'a1', { acao: 'aula_desmarcar', id: 'aula1', data: mais(1) });
  assert.equal(st, 200); assert.equal(r.minhas.length, 0); assert.equal(r.livres.length, 2);
  [st, r] = await pedir(db, 'a2', { acao: 'livre_pegar', id: 'vaga1' });
  assert.equal(r.espera, false);
});

test('aula experimental: só com o coach aceitando, uma por pessoa, e o visitante aparece em interessados', async () => {
  const db = base();
  let [st, r] = await pedir(db, 'v1', { acao: 'livre_pegar', id: 'vaga1', codigo: 'ABC123', nome: 'Vera' });
  assert.equal(st, 403);
  assert.equal((await pedir(db, 'a1', { acao: 'agenda_config', experimental: true }))[0], 403);
  assert.equal((await pedir(db, 'c1', { acao: 'agenda_config', experimental: true }))[0], 200);
  [st, r] = await pedir(db, 'v1', { acao: 'livre_pegar', id: 'vaga1', codigo: 'ABC123', nome: 'Vera' });
  assert.equal(st, 200, JSON.stringify(r)); assert.equal(r.pacote, null);
  db.dados.bc_horarios.c1.avulsos.push({ id: 'vaga2', alunoUid: 'LIVRE', data: mais(3), hora: '10:00', duracao: 60, local: '' });
  [st] = await pedir(db, 'v1', { acao: 'livre_pegar', id: 'vaga2', codigo: 'ABC123' });
  assert.equal(st, 409);
  [st, r] = await pedir(db, 'c1', { acao: 'interessados_listar' });
  assert.equal(r.interessados.length, 1); assert.equal(r.interessados[0].nome, 'Vera');
  [st, r] = await pedir(db, 'c1', { acao: 'horarios_ver' });
  assert.equal(r.experimental, true);
  assert.ok(r.avulsos.some((a) => a.experimental && a.nome === 'Vera'));
});

test('pacote: conta a aula dada, desfaz e não passa do total', async () => {
  const db = base();
  assert.equal((await pedir(db, 'a1', { acao: 'pacote_salvar', aluno: 'a1', total: 5 }))[0], 403);
  await pedir(db, 'c1', { acao: 'pacote_salvar', aluno: 'a1', total: 1 });
  let [st, r] = await pedir(db, 'c1', { acao: 'pacote_aula', aluno: 'a1', aula: `${hoje}|x` });
  assert.equal(r.pacote.restam, 0);
  [st] = await pedir(db, 'c1', { acao: 'pacote_aula', aluno: 'a1', aula: `${hoje}|y` });
  assert.equal(st, 409);
  [st, r] = await pedir(db, 'c1', { acao: 'pacote_aula', aluno: 'a1', aula: `${hoje}|x` });
  assert.equal(r.pacote.restam, 1);
  [st, r] = await pedir(db, 'a1', { acao: 'livres_ver' });
  assert.deepEqual(r.pacote.restam, 1);
});

test('pausa e nota do mês ficam certas; aniversário avisa o coach uma vez só', async () => {
  const db = base();
  assert.equal((await pedir(db, 'a1', { acao: 'pausa_salvar', ate: mais(200) }))[0], 400);
  assert.equal((await pedir(db, 'a1', { acao: 'pausa_salvar', ate: mais(5), motivo: 'viagem' }))[0], 200);
  assert.equal(emPausa(db.dados.bc_diretorio.a1), true);
  await pedir(db, 'a1', { acao: 'pausa_salvar', ate: '' });
  assert.equal(emPausa(db.dados.bc_diretorio.a1), false);
  assert.equal((await pedir(db, 'a1', { acao: 'satisfacao_responder', nota: 11 }))[0], 400);
  await pedir(db, 'a1', { acao: 'satisfacao_responder', nota: 9 });
  await pedir(db, 'a2', { acao: 'satisfacao_responder', nota: 6, texto: 'Quero mais variedade' });
  const [, r] = await pedir(db, 'c1', { acao: 'satisfacao_painel' });
  assert.equal(r.media, 7.5);
  assert.equal((await pedir(db, 'a1', { acao: 'satisfacao_painel' }))[0], 403);
  await pedir(db, 'a1', { acao: 'aniversario_salvar', dia: hoje.slice(5) });
  await avisarAniversarios(db, Date.now(), '09:00');
  assert.equal(db.dados.bc_diretorio.a1.parabens, hoje);
  assert.equal(await avisarAniversarios(db, Date.now(), '09:00'), 0);
});

async function carregar(arquivo) {
  const saida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bc-ag-')), 'm.mjs');
  await esbuild.build({ entryPoints: [path.join(__dirname, '../../apps/body-coach/src/lib', arquivo)], bundle: true, format: 'esm', outfile: saida, logLevel: 'silent' });
  return import(pathToFileURL(saida).href);
}
test('montagem de fotos: separa pelas faixas brancas e pela emenda', async () => {
  const { separarFotos, dividir } = await carregar('separarFotos.ts');
  // 210x200: duas linhas; cada uma com duas fotos coladas (cinza claro e escuro) e uma faixa branca antes da terceira
  const width = 210; const height = 200; const data = new Uint8ClampedArray(width * height * 4).fill(255);
  const pinta = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y += 1) for (let x = x0; x < x0 + w; x += 1) data.set([c, c, c, 255], (y * width + x) * 4); };
  for (const y of [5, 105]) { pinta(5, y, 50, 90, 60); pinta(55, y, 50, 90, 160); pinta(120, y, 50, 90, 60); }
  const l = separarFotos({ data, width, height });
  assert.equal(l.length, 6);
  assert.deepEqual(l[1], { x: 54, y: 5, w: 51, h: 90 });
  const [a, b] = dividir({ x: 0, y: 0, w: 101, h: 10 });
  assert.equal(a.w + b.w, 101);
});
test('fases da dieta e resumo da consulta usam só o que foi medido', async () => {
  const { fasesDaDieta } = await carregar('fasesDieta.ts');
  const plano = (t) => ({ titulo: t, arquivo: t, importado_em: '', refeicoes: [], extras: [], totais: null });
  const c = { inicio: '2026-11-02', dietas: [{ plano: plano('Alta'), semanas: 1 }, { plano: plano('Média'), semanas: 2 }] };
  const f = fasesDaDieta(c, [{ data: '2026-11-02', peso: 80 }, { data: '2026-11-08', peso: 80.6 }, { data: '2026-11-20', peso: 79.9 }], '2026-11-21');
  assert.equal(f.length, 2); assert.equal(f[1].peso, 0.6); assert.equal(f[0].peso, -0.7);
  const { linhasDaConsulta } = await carregar('ferramentas/consulta.ts');
  const t = linhasDaConsulta({ desde: '2026-11-01', medidas: [{ data: '2026-11-02', peso: 80 }], refeicoes: [], treinos: [], dieta: '', duvidas: ['Posso tomar café?'] }).map((x) => x.texto);
  assert.ok(t.includes('Peso: 80 kg (02/11)')); assert.ok(t.includes('Nenhuma refeição registrada.')); assert.ok(t.includes('- Posso tomar café?'));
});
test('fotos: descobre o ângulo pelos pontos do corpo e separa pessoas coladas', async () => {
  const { anguloDe, separarPessoas } = await carregar('anguloFoto.ts');
  const corpo = (oe, od, nariz, orelha, cx = 0) => { const p = Array.from({ length: 33 }, () => ({ x: cx + 0.5, y: 0.5 })); const q = (i, x, y) => { p[i] = { x: cx + x, y }; }; q(11, oe, 0.25); q(12, od, 0.25); q(23, 0.5 + (oe - 0.5) / 2, 0.55); q(24, 0.5 + (od - 0.5) / 2, 0.55); q(0, nariz, 0.1); q(7, orelha, 0.1); q(8, orelha, 0.1); q(27, 0.5, 0.95); return p; };
  assert.equal(anguloDe(corpo(0.7, 0.3, 0.5, 0.5), 300, 600), 'frente');
  assert.equal(anguloDe(corpo(0.3, 0.7, 0.5, 0.5), 300, 600), 'costas');
  assert.equal(anguloDe(corpo(0.52, 0.48, 0.6, 0.5), 300, 600), 'direita');
  assert.equal(anguloDe(corpo(0.52, 0.48, 0.4, 0.5), 300, 600), 'esquerda');
  assert.equal(anguloDe(null, 300, 600), null);
  const caixa = { x: 10, y: 0, w: 600, h: 600 };
  const meio = (cx) => corpo(0.55, 0.45, 0.5, 0.5, cx);
  const l = separarPessoas([meio(0.25), meio(-0.25)], caixa);
  assert.deepEqual(l.map((c) => [c.x, c.w]), [[10, 300], [310, 300]]);
  assert.deepEqual(separarPessoas([meio(0)], caixa), [caixa]);
});
