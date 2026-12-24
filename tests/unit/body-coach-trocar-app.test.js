'use strict';
// Vir de outro app, fila do coach, uso, laudo em 3 frases, próximo passo e revisão de 4 semanas (24/12/2026). Dados fictícios.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const esbuild = require('esbuild');
const { executar } = require('../../netlify/functions/body-coach-chat.js');
const { usoPublico, usoEnviar, resumoUso } = require('../../netlify/functions/body-coach/uso.js');

const SRC = path.join(__dirname, '../../apps/body-coach/src');
function carregar(codigo) {
  const r = esbuild.buildSync({ stdin: { contents: codigo, resolveDir: SRC, loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': SRC }, define: { 'import.meta.env': '{"BASE_URL":"/"}' }, logLevel: 'silent' });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', r.outputFiles[0].text)(m, m.exports, require);
  return m.exports;
}
function fakeDb(dados) {
  let n = 0;
  const docs = (p, f = () => true) => Object.entries(dados[p] || {}).filter(([, d]) => f(d)).map(([id, d]) => ({ id, exists: true, data: () => d }));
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
const FICHA = { nome: 'ABC', dias: [{ titulo: 'Treino A', exercicios: [{ id: 'supino', nome: 'Supino reto com barra', series: 4, reps: '8-10', descanso: 90 }] }] };
const equipe = () => fakeDb({ bc_diretorio: {
  c1: { papel: 'coach', nome: 'Coach Um', codigo: 'ABC123', coachUid: '' }, c2: { papel: 'coach', nome: 'Coach Dois', codigo: 'XYZ789', coachUid: '' }, a1: { papel: 'aluno', nome: 'Ana Souza', coachUid: '' }, a2: { papel: 'aluno', nome: 'Beto', coachUid: 'c1' } } });

const HEVY = `"title","start_time","end_time","description","exercise_title","superset_id","exercise_notes","set_index","set_type","weight_kg","reps","distance_km","duration_seconds","rpe"
"Treino A","28 Mar 2024, 17:29","28 Mar 2024, 18:31","","Bench Press (Barbell)","","dica, com vírgula
e outra linha",0,"warmup",20,12,,,
"Treino A","28 Mar 2024, 17:29","28 Mar 2024, 18:31","","Bench Press (Barbell)","","",1,"normal",60.5,10,,,
"Treino A","28 Mar 2024, 17:29","28 Mar 2024, 18:31","","Bench Press (Barbell)","","",2,"normal",70,8,,,
"Treino B","30 Mar 2024, 08:00","30 Mar 2024, 08:50","","Leg Press (Machine)","","",0,"normal",180,12,,,
"Treino B","30 Mar 2024, 08:00","30 Mar 2024, 08:50","","Esteira","","",0,"normal",,,2,600,`;

test('Hevy: lê os treinos, pula aquecimento e série sem repetição, e traduz os exercícios', () => {
  const { lerHistorico, paraSalvar, fichaDoHistorico, idImportado } = carregar("export * from './lib/migrar/historicoApps'");
  const h = lerHistorico(HEVY);
  assert.equal(h.app, 'Hevy'); assert.equal(h.treinos.length, 2); assert.equal(h.treinos[0].titulo, 'Treino B'); assert.equal(h.unidadeIncerta, false);
  const a = h.treinos[1];
  assert.equal(a.series.length, 2); assert.equal(a.minutos, 62);
  const w = paraSalvar(a, 'u1', h.app);
  assert.deepEqual(w.melhores, { 'Supino reto com barra': { weight: 70, reps: 8 } });
  assert.equal(w.volume_kg, 1165); assert.equal(typeof w.title, 'string'); assert.match(w.done_at, /^2024-03-28T/);
  assert.equal(idImportado(a), idImportado(lerHistorico(HEVY).treinos[1]), 'importar de novo cai no mesmo lugar');
  const f = fichaDoHistorico(h.treinos);
  assert.deepEqual(f.dias.map((d) => d.titulo), ['Treino A', 'Treino B']);
  assert.deepEqual([f.dias[0].exercicios[0].series, f.dias[0].exercicios[0].reps, f.dias[0].exercicios[0].carga], [2, '8-10', '70 kg']);
});

test('Strong: sem unidade no arquivo, pergunta; libras viram quilos. Planilha em português também serve', () => {
  const { lerHistorico } = carregar("export * from './lib/migrar/historicoApps'");
  const s = 'Date;Workout Name;Duration;Exercise Name;Set Order;Weight;Reps\n2024-05-02 07:10:00;Push;1h 5m;Lateral Raise (Dumbbell);1;20;15\n2024-05-02 07:10:00;Push;1h 5m;Lateral Raise (Dumbbell);Rest Timer;0;0\n';
  const h = lerHistorico(s);
  assert.equal(h.unidadeIncerta, true); assert.equal(h.treinos[0].minutos, 65); assert.equal(h.treinos[0].series[0].kg, 20); assert.equal(h.treinos[0].series[0].exercicio, 'Elevação lateral');
  assert.equal(lerHistorico(s, 'lb').treinos[0].series[0].kg, 9.1);
  const p = lerHistorico('Data,Exercício,Carga,Repetições\n03/06/2024,Rosca direta,"12,5",10\n');
  assert.deepEqual(p.treinos[0].series[0], { exercicio: 'Rosca direta', kg: 12.5, reps: 10 });
  assert.equal(lerHistorico('nome,telefone\nAna,11988887777'), null);
  assert.equal(lerHistorico('Data,Exercício,Repetições\n03/06/2199,Rosca,10'), null, 'data no futuro não entra');
});

test('todo nome traduzido existe no app (senão a carga antiga não apareceria)', () => {
  const m = carregar("export { NOMES_TRADUZIDOS } from './lib/migrar/historicoApps'; export { EXERCICIOS } from './lib/exerciseDb'; export { BIBLIOTECA } from './lib/bibliotecaExercicios'");
  const nomes = new Set([...m.EXERCICIOS, ...m.BIBLIOTECA].map((e) => e.nome));
  assert.deepEqual(m.NOMES_TRADUZIDOS.filter((n) => !nomes.has(n)), []);
});

test('vários prints viram uma ficha só e cada arquivo acha o seu dono', () => {
  const { juntarFichas, alunoDoArquivo, nomesSoltos, pedacos } = carregar("export * from './lib/migrar/fichas'");
  const d = (titulo, ...n) => ({ titulo, exercicios: n.map((nome) => ({ id: nome, nome, grupo: '', series: 3, reps: '10', descanso: 60, carga: '', obs: '' })) });
  const f = juntarFichas([{ nome: 'X', obs: '', dias: [d('Treino A', 'Supino', 'Crucifixo')] }, { nome: 'Y', obs: '', dias: [d('treino a', 'Crucifixo', 'Flexão'), d('Treino B', 'Remada')] }]);
  assert.deepEqual(f.dias.map((x) => x.exercicios.map((e) => e.nome)), [['Supino', 'Crucifixo', 'Flexão'], ['Remada']]);
  assert.equal(juntarFichas([]), null);
  const alunos = [{ nome: 'Ana Souza' }, { nome: 'Ana Lima' }, { nome: 'João Pedro Alves' }];
  assert.equal(alunoDoArquivo('ficha-ana-lima.pdf', '', alunos).nome, 'Ana Lima');
  assert.equal(alunoDoArquivo('print1.png', 'Aluno: João Alves\nTreino A', alunos).nome, 'João Pedro Alves');
  assert.equal(alunoDoArquivo('ana.png', '', alunos), null, 'duas Anas: quem decide é o coach');
  assert.deepEqual(nomesSoltos('Alunos\n1. Maria Silva\nMaria Silva\n(11) 98888-7777\n• Zé'), ['Maria Silva'].concat([]));
  assert.deepEqual(pedacos(['a'.repeat(4000), 'b'.repeat(4000)], 6000).map((x) => x.length), [4000, 4000]);
});

test('a ficha espera no convite e entra no app do aluno quando ele aceita', async () => {
  const db = equipe();
  const [, r] = await executar({ acao: 'convites_importar', lista: [{ nome: 'Ana Souza', soNome: true }, { nome: 'ana souza', soNome: true }, { nome: 'Sem Nada' }] }, 'c1', db);
  assert.deepEqual([r.importados, r.repetidos, r.invalidos], [1, 1, 1]);
  const id = Object.keys(db.dados.bc_convites)[0];
  assert.equal((await executar({ acao: 'convite_ficha', id, ficha: FICHA }, 'c2', db))[0], 404, 'outro coach não mexe');
  assert.equal((await executar({ acao: 'convite_ficha', id, ficha: { dias: [] } }, 'c1', db))[0], 400);
  assert.equal((await executar({ acao: 'convite_ficha', id, ficha: FICHA }, 'c1', db))[0], 200);
  assert.equal((await executar({ acao: 'convites_ver' }, 'c1', db))[1].convites[0].ficha, 'ABC');
  const [st, v] = await executar({ acao: 'vincular', codigo: 'ABC123', convite: id }, 'a1', db);
  assert.equal(st, 200); assert.equal(v.ficha, 'ABC');
  const perfil = db.dados['bodycoach_users/a1/profile'].main;
  assert.equal(perfil.ficha_coach.dias[0].exercicios[0].nome, 'Supino reto com barra'); assert.equal(perfil.ficha_coach.coach, 'Coach Um');
  assert.equal(db.dados.bc_convites[id].ficha, null);
  assert.equal((await executar({ acao: 'convite_ficha', id, ficha: FICHA }, 'c1', db))[0], 409);
});

test('fila do coach: mensagem sem resposta aparece e some quando ele responde', async () => {
  const db = equipe();
  await executar({ acao: 'enviar', com: 'c1', texto: 'Posso trocar o agachamento?' }, 'a2', db);
  let [, h] = await executar({ acao: 'coach_hoje' }, 'c1', db);
  assert.deepEqual(h.semResposta.map((x) => [x.uid, x.texto]), [['a2', 'Posso trocar o agachamento?']]);
  await executar({ acao: 'enviar', com: 'a2', texto: 'Pode sim' }, 'c1', db);
  [, h] = await executar({ acao: 'coach_hoje' }, 'c1', db);
  assert.equal(h.semResposta.length, 0);

  const { filaDoDia } = carregar("export * from './lib/coach/fila'");
  const a = (uid, x) => ({ uid, nome: `${uid} Teste`, foto: '', treinouHoje: false, diasSemTreinar: 1, temFicha: true, temDieta: true, pago: true, avisou: false, ...x });
  const alunos = [a('u1', { diasSemTreinar: 5, pago: false }), a('u2', { temFicha: false }), a('u3'), a('u4', { pago: false }), a('u5', { diasSemTreinar: 9 })];
  const hoje = { semResposta: [{ uid: 'u4', nome: 'u4', em: Date.now() - 5 * 3600000, texto: 'Oi' }], alertasCheckin: [] };
  const f = filaDoDia(alunos, hoje, true, () => 'volta', () => '');
  assert.deepEqual(f.map((x) => `${x.uid}:${x.motivo}`), ['u4:responder', 'u2:ficha', 'u1:pagamento', 'u5:sumiu']);
  assert.ok(!filaDoDia(alunos, null, false, () => '', () => '').some((x) => x.motivo === 'pagamento'), 'sem Pix cadastrado não cobra');
});

test('uso: só números, uma vez por dia por conta, e o funil soma certo', async () => {
  const db = fakeDb({ bc_acesso: {} });
  const t = Date.now();
  assert.equal((await usoPublico({ evento: 'qualquer' }, db))[0], 400);
  await usoPublico({ evento: 'visita' }, db, t); await usoPublico({ evento: 'visita' }, db, t); await usoPublico({ evento: 'experimentou' }, db, t);
  const corpo = { telas: { 'ferramentas/loja': 3, hoje: 9999, 'coach/alunos/AbCd1234': 5, '../x': 1 }, marcos: ['questionario', 'inventado'] };
  await usoEnviar(corpo, 'u1', db, t); await usoEnviar(corpo, 'u1', db, t);
  const dia = Object.values(db.dados.bc_uso)[0];
  assert.deepEqual(dia.telas, { 'ferramentas/loja': 3, hoje: 50 }); assert.deepEqual(dia.pessoas, { 'ferramentas/loja': 1, hoje: 1 });
  assert.deepEqual(Object.keys(db.dados.bc_acesso.u1.marcos), ['questionario']);
  const r = resumoUso([dia, {}], [{ uid: 'u1', inicio: t, marcos: { questionario: t, treino: t } }, { uid: 'u2', inicio: t }, { uid: 'u3', inicio: t, tipo: 'coach' }, { uid: 'u4', inicio: 1 }], new Set(['u1']), t);
  assert.deepEqual(r.funil, { visitas: 2, experimentou: 1, quisSalvar: 0, contas: 2, questionario: 1, treino: 1, pagou: 1 });
  const { nomeDaTela } = carregar("export { nomeDaTela } from './lib/usoTelas'");
  assert.deepEqual(['/', '/ferramentas/desafio7', '/coach/alunos/AbC123xyz', '/evolution/relatorio/1700000000'].map(nomeDaTela), ['hoje', 'ferramentas/desafio7', 'coach/alunos', 'evolution/relatorio']);
});

test('laudo em 3 frases: diz o que melhorou, o que piorou e no que focar', () => {
  const { explicarLaudo } = carregar("export * from './lib/explicarLaudo'");
  const s = (data, m) => ({ data, m });
  const e = explicarLaudo([s('2026-10-01', { gordura: 22, mlg: 60, cintura: 90 }), s('2026-11-01', { gordura: 19.5, mlg: 58, cintura: 90.4 })]);
  assert.equal(e.desde, '01/10/2026'); assert.match(e.melhorou, /gordura desceu de 22 para 19,5%/); assert.match(e.piorou, /massa magra desceu de 60 para 58 kg/); assert.match(e.foco, /proteína/);
  assert.doesNotMatch(e.piorou, /cintura/, 'variação pequena não conta');
  assert.equal(explicarLaudo([s('2026-10-01', { gordura: 22 })]), null);
  assert.equal(explicarLaudo([s('2026-10-01', { gordura: 22 }), s('2026-11-01', { cintura: 80 })]), null, 'sem o mesmo número dos dois lados não inventa');
});

test('próximo passo: refeição na hora, sem repetir a que já foi registrada', () => {
  const { refeicaoAgora } = carregar("export * from './lib/proximoPasso'");
  const p = { refeicoes: [{ nome: 'Café', horario: '07:00' }, { nome: 'Almoço', horario: '12:30' }, { nome: 'Jantar', horario: '20:00' }] };
  const as = (h, m) => new Date(2026, 11, 24, h, m);
  assert.deepEqual(refeicaoAgora(p, {}, [], as(12, 15)), { nome: 'Almoço', hora: '12:30', naHora: true });
  assert.deepEqual(refeicaoAgora(p, {}, ['Almoço (plano)'], as(12, 40)), { nome: 'Jantar', hora: '20:00', naHora: false });
  assert.equal(refeicaoAgora(p, { Almoço: '13:30' }, [], as(12, 15)).naHora, false);
  assert.equal(refeicaoAgora(p, {}, [], as(22, 0)), null); assert.equal(refeicaoAgora(null, {}, []), null);
});

test('revisão de 4 semanas: nada muda sem aceitar e a proposta mostra o que sai e o que entra', () => {
  const m = carregar("export * from './lib/revisao4semanas'; export { blocoAtual } from './lib/dayPlan'; export { treinoDaFicha } from './lib/ficha'");
  const agora = Date.parse('2026-12-24T12:00:00Z'); const b = m.blocoAtual(agora);
  const ob = { name: 'Ana', sex: 'F', goals: ['Hipertrofia'], goal: 'Hipertrofia', level: 'Intermediário', place: 'Academia completa', days: '4', bloco: String(b - 1), bloco_em: '2026-11-20T12:00:00Z' };
  assert.equal(m.precisaGuardarBloco({}), true); assert.equal(m.temRevisao(ob, agora), true);
  assert.equal(m.temRevisao({ ...ob, bloco_em: '2026-12-20T12:00:00Z' }, agora), false, 'com 4 dias de treino não diz que já fez 4 semanas');
  assert.equal(m.temRevisao({ ...ob, bloco: String(b) }, agora), false); assert.equal(m.temRevisao({ ...ob, bloco_visto: String(b) }, agora), false);
  const nomes = (r) => m.treinoDaFicha(r, 'upper_lower', 0).sessao.exercises.map((e) => e.name).join();
  assert.equal(nomes(ob), nomes({ ...ob }), 'com o bloco guardado o treino fica igual');
  const t = m.oQueMuda({ onboarding: ob }, agora);
  assert.ok(t.length > 0); assert.ok(t.every((d) => d.sai.length === d.entra.length));
});

test('ferramentas: as usadas sobem e as nunca abertas ficam em "Ver todas"', () => {
  const { ordenarPorUso } = carregar("export { ordenarPorUso } from './lib/ferramentas/busca'");
  const l = Array.from({ length: 12 }, (_, i) => ({ to: `/f${i}` }));
  const r = ordenarPorUso(l, { '/f10': 4, '/f3': 1 });
  assert.deepEqual(r.primeiras.slice(0, 3).map((x) => x.to), ['/f10', '/f3', '/f0']); assert.equal(r.primeiras.length, 8); assert.equal(r.primeiras.length + r.resto.length, 12);
});
