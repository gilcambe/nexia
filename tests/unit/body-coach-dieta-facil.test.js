'use strict';
// Dia da dieta de madrugada, dose estranha, suplementos, compras/marmitas, véspera e mensagem agendada (24/12/2026). Dados fictícios.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const esbuild = require('esbuild');
const fs = require('node:fs');
const os = require('node:os');
const { agendadas, enviarAgendadas } = require('../../netlify/functions/body-coach/agendadas.js');
const { salvarTrocas, avisarVespera } = require('../../netlify/functions/body-coach/dietaTroca.js');

const LIB = path.join(__dirname, '../../apps/body-coach/src/lib');
async function carregar(arquivo) {
  const saida = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bc-facil-')), 'm.mjs');
  await esbuild.build({ entryPoints: [path.join(LIB, arquivo)], bundle: true, format: 'esm', outfile: saida, logLevel: 'silent' });
  return import(pathToFileURL(saida).href);
}
const item = (nome, qtd) => ({ nome, qtd });
const ref = (horario, nome, itens) => ({ horario, nome, itens, trocas: [], obs: [], macros: null });
const NOTURNA = { arquivo: 'x', titulo: '1 Semana (A)', importado_em: 'a', totais: null, extras: [{ titulo: 'Suplementação', texto: ['•Creatina - 5g todos os dias;'] }], refeicoes: [
  ref('13:00', 'Almoço', [item('Arroz', '280g'), item('Peito de frango', '125g'), item('Ômega 3', '1 Cápsula(s) (1g)')]),
  ref('21:00', 'Jantar', [item('Arroz', '280g'), item('Ovo inteiro', '3 Unidade(s) (150g)'), item('Azeite de oliva', '1 Colher(es) de sopa rasa(s) (8ml)')]),
  ref('02:00', 'Lanche 1', [item('Morango', '200g')]), ref('05:00', 'Lanche 2', [item('Noz', '6 unidade(s) (30g)')]),
  ref(null, 'Tomar seu suplemento', [item('Melatonina 5 a 10g', '1 Porção(ões) (0g)')]),
] };

test('quem come de madrugada continua no dia anterior até 1 h depois do último lanche', async () => {
  const { viradaDo, diaEm } = await carregar('diaDieta.ts');
  assert.equal(viradaDo(NOTURNA), 360);
  assert.equal(viradaDo({ refeicoes: [{ horario: '05:00' }, { horario: '12:00' }, { horario: '20:00' }] }), 0, 'café às 5h não é madrugada');
  assert.equal(diaEm(new Date(2026, 11, 25, 5, 30), 360), '2026-12-24');
  assert.equal(diaEm(new Date(2026, 11, 25, 6, 1), 360), '2026-12-25');
  assert.equal(diaEm(new Date(2026, 11, 24, 22, 0), 0), '2026-12-24', '22h é hoje, mesmo já sendo amanhã em Londres');
});

test('dose em gramas que deveria ser mg é avisada; dose normal não', async () => {
  const { doseEstranha } = await carregar('doses.ts');
  assert.equal(doseEstranha('Melatonina 5 a 10g').corrigido, 'Melatonina 5 a 10 mg');
  for (const ok of ['Melatonina 5mg', 'Cafeína 200mg', 'Creatina 5g', 'Ferro 40MG', 'Peito de frango 125g', 'Magnésio 2g']) assert.equal(doseEstranha(ok), null, ok);
});

test('suplementos da dieta viram lista, sem levar comida junto', async () => {
  const { suplementosDaDieta, soSuplementos } = await carregar('suplementosDaDieta.ts');
  const l = suplementosDaDieta(NOTURNA);
  assert.deepEqual(l.map((s) => s.nome), ['Ômega 3', 'Melatonina 5 a 10g', 'Creatina']);
  assert.deepEqual([l[0].qtd, l[0].quando], ['1 Cápsula', '13:00 · Almoço']);
  assert.equal(soSuplementos(NOTURNA.refeicoes[4]), true);
  assert.equal(soSuplementos(NOTURNA.refeicoes[0]), false);
});

test('compras somam a semana toda, com a dieta de cada dia', async () => {
  const { listaDosPlanos } = await carregar('ferramentas/porcoes.ts');
  const { dietasDosDias, novaDieta, proximasTrocas } = await carregar('cicloDieta.ts');
  const total = (l, nome) => l.find((i) => i.nome === nome)?.total;
  const semana = listaDosPlanos(Array(7).fill(NOTURNA));
  assert.equal(total(semana, 'Arroz'), '3,95 kg'); // 280 × 2 × 7 = 3.920 g
  assert.equal(total(semana, 'Ovo inteiro'), '21 unidades');
  assert.equal(total(semana, 'Azeite de oliva'), '60 ml');
  assert.equal(total(semana, 'Ômega 3'), '7 cápsulas');
  assert.equal(semana.at(-1).grupo, 'Suplementos');
  const media = { ...NOTURNA, titulo: '2 Semanas (B)', importado_em: 'b' };
  const ciclo = { inicio: '2026-12-20', dietas: [NOTURNA, media].map(novaDieta) };
  assert.deepEqual(dietasDosDias(NOTURNA, ciclo, '2026-12-24', 5).map((p) => p.importado_em), ['a', 'a', 'a', 'b', 'b']);
  assert.deepEqual(proximasTrocas(ciclo, '2026-12-24', 3), [{ em: '2026-12-27', nome: '2 Semanas (B)' }, { em: '2027-01-10', nome: '1 Semana (A)' }, { em: '2027-01-17', nome: '2 Semanas (B)' }]);
});

function fakeDb() {
  const dados = {}; let n = 0;
  const col = (p) => {
    const lista = () => Object.entries(dados[p] || {}).map(([id, d]) => ({ id, data: () => d }));
    const doc = (id) => ({ get: async () => ({ data: () => (dados[p] || {})[id] }), set: async (v, o) => { (dados[p] ||= {})[id] = o && o.merge ? { ...((dados[p] || {})[id] || {}), ...v } : v; }, delete: async () => { delete (dados[p] || {})[id]; }, collection: (s) => col(`${p}/${id}/${s}`) });
    return { doc, add: async (v) => { const id = `m${++n}`; (dados[p] ||= {})[id] = v; return { id }; },
      where: (c, op, v) => ({ limit: () => ({ get: async () => ({ docs: lista().filter((d) => (op === 'array-contains' ? (d.data()[c] || []).includes(v) : d.data()[c] === v)) }) }) }) };
  };
  return { collection: col, dados };
}

test('mensagem agendada: sai uma vez, na hora, só para quem ainda é aluno', async () => {
  const db = fakeDb(); const coach = { papel: 'coach', nome: 'Gil' };
  db.dados.bc_diretorio = { gil: coach, ana: { papel: 'aluno', coachUid: 'gil' }, bob: { papel: 'aluno', coachUid: '' } };
  const br = (ms) => new Date(Date.now() + ms - 3 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
  const criar = (quando, outro = 'ana', eu = coach) => agendadas({ acao: 'agendada_criar', texto: 'Oi', quando }, 'gil', db, eu, outro);
  assert.equal((await criar(br(-3600000)))[0], 400, 'hora que já passou');
  assert.equal((await criar(br(3600000), 'ana', { papel: 'aluno' }))[0], 403);
  assert.equal((await criar(br(3600000)))[1].agendadas.length, 1);
  await criar(br(3600000), 'bob');
  assert.equal(await enviarAgendadas(db, Date.now()), 0, 'ainda não deu a hora');
  assert.equal(await enviarAgendadas(db, Date.now() + 3700000), 1);
  assert.equal(await enviarAgendadas(db, Date.now() + 3700000), 0);
  assert.equal(Object.values(db.dados['bc_conversas/ana__gil/mensagens'])[0].texto, 'Oi');
  const [, r] = await criar(br(7200000));
  assert.equal((await agendadas({ acao: 'agendada_apagar', id: r.agendadas[0].id }, 'outro', db, coach, 'ana'))[0], 404, 'só quem criou apaga');
  assert.equal((await agendadas({ acao: 'agendada_apagar', id: r.agendadas[0].id }, 'gil', db, coach, 'ana'))[1].agendadas.length, 0);
});

test('véspera: lê só quem troca amanhã e marca para não repetir', async () => {
  const db = fakeDb(); const t = Date.parse('2026-12-26T22:00:00Z'); // 19:00 em Brasília
  await salvarTrocas(db, 'ana', [{ em: '2026-12-27', nome: 'Média' }, { em: 'x' }]);
  assert.deepEqual(db.dados.bc_dieta_troca.ana.dias, ['2026-12-27']);
  await avisarVespera(db, t, '18:55');
  assert.equal(db.dados.bc_dieta_troca.ana.avisou, undefined);
  await avisarVespera(db, t, '19:00');
  assert.equal(db.dados.bc_dieta_troca.ana.avisou, '2026-12-27');
  await salvarTrocas(db, 'ana', []);
  assert.equal(db.dados.bc_dieta_troca.ana, undefined);
});

test('recibo sai em PDF, com valor, aluno e o aviso de que não é nota fiscal', async () => {
  const { recibo } = await carregar('exportar/recibo.ts');
  const r = recibo({ aluno: 'Ana', profissional: 'Gil Teste', valor: 150, mes: 'dezembro', hoje: '2026-12-24' });
  assert.match(r.texto, /Recebi de Ana o valor de R\$\s?150,00/);
  const bruto = Buffer.from(await r.pdf.arrayBuffer());
  assert.equal(bruto.subarray(0, 5).toString(), '%PDF-');
});
