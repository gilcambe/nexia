'use strict';
// Dieta em colunas, rodízio de dietas, lembretes por refeição e de aula, nutricionista e busca (24/12/2026). Dados fictícios.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');
const { pathToFileURL } = require('node:url');
const { executar } = require('../../netlify/functions/body-coach-chat.js');
const { prefsLimpas, horariosDe, refeicoesDoSlot } = require('../../netlify/functions/body-coach/push.js');
const { lembrarAulas } = require('../../netlify/functions/body-coach/horarios.js');
const { crnLimpo } = require('../../netlify/functions/body-coach/profissionais.js');

const LIB = path.join(__dirname, '../../apps/body-coach/src/lib');
async function carregar(arquivo) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-ciclo-'));
  const out = ts.transpileModule(fs.readFileSync(path.join(LIB, arquivo), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  fs.writeFileSync(path.join(dir, 'm.mjs'), out);
  return import(pathToFileURL(path.join(dir, 'm.mjs')).href);
}
const pagina = (linhas) => ({ largura: 595, itens: linhas.flatMap(([y, ...cs]) => cs.map(([x, str]) => ({ str, x, y }))) });
const cab = (y) => [y, [134, 'OPÇÃO PRINCIPAL'], [351, 'OPÇÃO DE SUBSTITUIÇÃO']];
const EM_COLUNAS = [
  pagina([[95, [44, '2 Semanas (Teste)']], [96, [488, '4 REFEIÇÕES']],
    cab(140), [145, [44, '13:00']], [160, [44, 'Almoço']], [162, [134, 'Arroz 200g'], [351, 'Batata cozida'], [430, '→ 500g']],
    [185, [134, 'Peito de frango 125g'], [351, 'Carne magra'], [430, '→ 100g']], [198, [351, 'ou'], [366, 'Lombo'], [430, '→ 125g']],
    [221, [134, 'ÔMEGA 3 1 Cápsula(s) (1g)']], [250, [134, 'Observações:']], [263, [134, 'Folhas - Livre']],
    cab(300), [305, [44, '00:00']], [318, [44, 'Tomar seu']], [320, [134, 'Cafeína 200mg 1 Cápsula(s) (0.7g)']], [331, [44, 'suplemento']]]),
  pagina([cab(100), [105, [44, '02:00']], [118, [44, 'Lanche']], [122, [134, 'Morango 100g'], [351, 'Opção(ões) da lista de frutas'], [500, '→ 0.5 . (0.5g)']],
    cab(200), [205, [44, '00:00']], [218, [44, 'Tomar seu']], [220, [134, 'Magnésio 1 Porção(ões) (2.5g)']], [231, [44, 'suplemento']],
    [300, [44, '00:00']], [313, [44, 'Lista de frutas']], [800, [551, '.']]]),
  pagina([[100, [134, 'Observações:']], [113, [134, 'Melão (185g); Uva (90g).']]]),
  pagina([[80, [220, 'Relatório de nutrientes']], [100, [44, 'Refeição'], [240, 'Proteínas'], [320, 'Lipídeos'], [380, 'Carboidratos'], [480, 'Calorias']],
    [120, [44, 'Almoço'], [240, '45.0g'], [320, '13.7g'], [380, '70.2g'], [480, '584 Kcal']], [130, [44, 'Lanche'], [240, '22.0g'], [320, '0.4g'], [380, '17.7g'], [480, '162 Kcal']],
    [140, [44, 'Total das refeições'], [240, '67.0g'], [320, '14.1g'], [380, '87.9g'], [480, '746 Kcal']]]),
];

test('lê a dieta em colunas: horário à esquerda, trocas à direita, observação que vira a página', async () => {
  const { lerPlano, planoConfiavel } = await carregar('planoAlimentar.ts');
  const p = lerPlano(EM_COLUNAS, 'x.pdf');
  assert.equal(p.titulo, '2 Semanas (Teste)');
  assert.deepEqual(p.refeicoes.map((r) => [r.horario, r.nome]), [['13:00', 'Almoço'], [null, 'Tomar seu suplemento'], ['02:00', 'Lanche'], [null, 'Tomar seu suplemento (2)']]);
  assert.deepEqual(p.refeicoes[0].itens, [{ nome: 'Arroz', qtd: '200g' }, { nome: 'Peito de frango', qtd: '125g' }, { nome: 'ÔMEGA 3', qtd: '1 Cápsula(s) (1g)' }]);
  assert.deepEqual(p.refeicoes[0].trocas, [{ de: 'Arroz', por: ['Batata cozida - 500g'] }, { de: 'Peito de frango', por: ['Carne magra - 100g', 'Lombo - 125g'] }]);
  assert.deepEqual(p.refeicoes[0].obs, ['Folhas - Livre']);
  assert.deepEqual(p.refeicoes[1].itens, [{ nome: 'Cafeína 200mg', qtd: '1 Cápsula(s) (0.7g)' }]);
  assert.deepEqual(p.refeicoes[2].trocas[0].por, ['Opção(ões) da lista de frutas - 0,5 porção']);
  assert.equal(p.refeicoes[0].macros.kcal, 584);
  assert.equal(p.totais.kcal, 746);
  assert.deepEqual(p.extras, [{ titulo: 'Lista de frutas', texto: ['Melão (185g); Uva (90g).'] }]);
  assert.ok(planoConfiavel(p));
});

test('PDF que não é dieta não vira dieta embaralhada', async () => {
  const { lerPlano, planoConfiavel } = await carregar('planoAlimentar.ts');
  assert.equal(planoConfiavel(null), false);
  assert.equal(planoConfiavel(lerPlano([pagina([[10, [200, 'Relatório de vendas']], [30, [47, 'Loja A'], [283, 'boa']], [60, [200, 'Resumo']], [80, [47, 'Loja B'], [283, 'ruim']]])])), false);
});

test('rodízio: dieta de hoje, troca no dia certo, semanas e começar hoje', async () => {
  const c = await carregar('cicloDieta.ts');
  const plano = (n, titulo) => ({ arquivo: titulo, titulo, importado_em: `2026-01-0${n}T00:00:00.000Z`, refeicoes: [], totais: null, extras: [] });
  const [a, b] = [plano(1, '1 Semana (Alta)'), plano(2, '2 Semanas (Média)')];
  const ciclo = { inicio: '2026-12-24', dietas: [a, b].map(c.novaDieta) };
  assert.deepEqual(ciclo.dietas.map((d) => d.semanas), [1, 2]);
  assert.equal(c.dietaDeHoje(a, ciclo, '2026-12-30'), a);
  assert.equal(c.dietaDeHoje(a, ciclo, '2026-12-31'), b); // 8º dia
  assert.equal(c.dietaDeHoje(a, ciclo, '2027-01-13'), b); // último dia da média
  assert.equal(c.dietaDeHoje(b, ciclo, '2027-01-14'), a); // recomeça
  assert.deepEqual(c.hojeNoCiclo(ciclo, '2026-12-26'), { indice: 0, dia: 3, dias: 7, trocaEm: '2026-12-31', proxima: 1 });
  assert.equal(c.comecarHoje(ciclo, 0, '2026-12-26').inicio, '2026-12-26');
  assert.equal(c.hojeNoCiclo(c.comecarHoje(ciclo, 1, '2026-12-26'), '2026-12-26').dia, 1);
  assert.equal(c.dietaDeHoje(a, c.comecarHoje(ciclo, 1, '2026-12-26'), '2026-12-26'), b);
  // mudar as semanas de uma não muda a dieta nem o dia de hoje
  const m = c.mudarSemanas(ciclo, 0, 2, '2027-01-02');
  assert.deepEqual([c.hojeNoCiclo(m, '2027-01-02').indice, c.hojeNoCiclo(m, '2027-01-02').dia], [1, 3]);
  assert.equal(c.dietaDeHoje(b, c.tirarDieta({ ...ciclo, dietas: [...ciclo.dietas, c.novaDieta(plano(3, 'Baixa'))] }, 0, '2027-01-02'), '2027-01-02'), b);
  // o coach mandou outra dieta (ou tirou): vale a dele, não a do rodízio
  const doCoach = { ...plano(9, 'Coach'), do_coach: true };
  assert.equal(c.dietaDeHoje(doCoach, ciclo, '2026-12-31'), doCoach);
  assert.equal(c.dietaDeHoje(null, ciclo, '2026-12-31'), null);
});

test('lembrete da refeição: até 12 horários, nome certo e aviso antes', () => {
  const horas = ['13:00', '18:00', '21:00', '02:00', '05:00'];
  const p = prefsLimpas({ refeicao: { ativo: true, horas, nomes: { '13:00': 'Suplemento + Almoço', '99:99': 'x' }, antes: 10 } });
  assert.equal(p.refeicao.horas.length, 5);
  assert.deepEqual(p.refeicao.nomes, { '13:00': 'Suplemento + Almoço' });
  assert.ok(horariosDe(p).includes('12:50') && horariosDe(p).includes('01:50') && !horariosDe(p).includes('13:00'));
  assert.deepEqual(refeicoesDoSlot(p.refeicao, '12:50'), [{ hora: '13:00', nome: 'Suplemento + Almoço' }]);
  assert.equal(prefsLimpas({ aulas: false }).aulas, false);
});

function fakeDb() {
  const dados = {}; let n = 0;
  const col = (p) => {
    const lista = () => Object.entries(dados[p] || {}).map(([id, d]) => ({ id, data: () => d, ref: doc(id) }));
    const doc = (id) => ({
      id, get: async () => ({ id, exists: !!(dados[p] || {})[id], data: () => (dados[p] || {})[id] }),
      set: async (v, o) => { (dados[p] ||= {})[id] = o && o.merge ? { ...((dados[p] || {})[id] || {}), ...v } : v; },
      delete: async () => { delete (dados[p] || {})[id]; }, collection: (s) => col(`${p}/${id}/${s}`),
    });
    const q = (f) => ({ limit: () => q(f), orderBy: () => q(f), get: async () => ({ docs: lista().filter(f), empty: !lista().filter(f).length }) });
    return { doc, add: async (v) => { const id = `m${++n}`; (dados[p] ||= {})[id] = v; return { id }; }, ...q(() => true),
      where: (c, op, v) => q((d) => (op === 'array-contains' ? (d.data()[c] || []).includes(v) : d.data()[c] === v)) };
  };
  return { collection: col, dados };
}

test('lembrete da aula: 1 hora antes, uma vez só, sem cancelada nem quem saiu', async () => {
  const db = fakeDb();
  db.dados.bc_diretorio = { gil: { papel: 'coach', nome: 'Gil' }, ana: { papel: 'aluno', nome: 'Ana', coachUid: 'gil' }, bob: { papel: 'aluno', nome: 'Bob', coachUid: '' } };
  // 24/12/2026 é quinta (4). 06:00 de Brasília = 09:00 UTC; a aula é às 07:00.
  const t = Date.parse('2026-12-24T09:00:00Z');
  db.dados.bc_horarios = { gil: { fixos: [{ id: 'a', alunoUid: 'ana', dia: 4, hora: '07:00' }, { id: 'b', alunoUid: 'bob', dia: 4, hora: '07:00' }], avulsos: [], cancelados: {} } };
  await lembrarAulas(db, t, '06:00');
  assert.equal(db.dados.bc_horarios.gil.lembrou, undefined, 'agenda antiga ainda sem slots');
  await lembrarAulas(db, t, '03:00');
  assert.deepEqual(db.dados.bc_horarios.gil.slots, ['07:00']);
  await lembrarAulas(db, t, '06:00');
  assert.equal(db.dados.bc_horarios.gil.lembrou, '2026-12-24 07:00');
  db.dados.bc_horarios.gil = { ...db.dados.bc_horarios.gil, lembrou: '', cancelados: { '2026-12-24|a': true, '2026-12-24|b': true } };
  await lembrarAulas(db, t, '06:00');
  assert.equal(db.dados.bc_horarios.gil.lembrou, '', 'cancelada não avisa');
});

test('nutricionista: só com CRN, entra sem tirar o personal', async () => {
  assert.equal(crnLimpo('crn3 12345'), 'CRN-3 12345');
  assert.equal(crnLimpo('12345'), '');
  const db = fakeDb();
  db.dados.bc_diretorio = {
    rui: { papel: 'coach', nome: 'Rui', codigo: 'RUI222', buscavel: true }, nut: { papel: 'coach', nome: 'Nina', codigo: 'NIN333', buscavel: true },
    bia: { papel: 'aluno', nome: 'Bia', coachUid: 'rui' }, ze: { papel: 'aluno', nome: 'Zé', coachUid: '' },
  };
  const vai = (uid, acao, mais = {}) => executar({ acao, ...mais }, uid, db, {});
  const lista = async (tipo) => (await vai('bia', 'personais_buscar', { texto: '', tipo }))[1].personais.map((p) => p.codigo);
  assert.equal((await vai('nut', 'marca_salvar', { nome: 'Nina', cor: 'azul', profissao: 'nutricionista', crn: '' }))[0], 400);
  assert.equal((await vai('nut', 'marca_salvar', { nome: 'Nina', cor: 'azul', profissao: 'nutricionista', crn: 'CRN-3 12345' }))[0], 200);
  assert.deepEqual(await lista('nutricionista'), ['NIN333']);
  assert.deepEqual(await lista(''), ['RUI222']);
  assert.equal((await vai('bia', 'personal_pedir', { codigo: 'RUI222', tipo: 'nutricionista' }))[0], 400);
  for (const uid of ['bia', 'ze']) {
    assert.equal((await vai(uid, 'personal_pedir', { codigo: 'NIN333', tipo: 'nutricionista' }))[0], 200, uid);
    const ped = (await vai('nut', 'personal_situacao'))[1].pedidos;
    assert.equal(ped[0].parte, 'dieta');
    assert.equal((await vai('nut', 'personal_responder', { aluno: ped[0].uid, aceitar: true }))[0], 200);
  }
  const { bia, ze } = db.dados.bc_diretorio;
  assert.deepEqual([bia.coachUid, bia.parceiroUid, bia.parceiroParte], ['rui', 'nut', 'dieta']);
  assert.deepEqual([ze.coachUid, ze.parceiroUid], ['', 'nut']);
  assert.deepEqual((await vai('ze', 'contatos'))[1].contatos.map((c) => c.uid), ['nut']);
  assert.equal((await vai('bia', 'personal_pedir', { codigo: 'NIN333', tipo: 'nutricionista' }))[0], 409);
});

test('busca de ferramentas acha pela palavra do dia a dia e ignora acento', async () => {
  const { procurar, ATALHOS } = await carregar('ferramentas/busca.ts');
  const itens = [...ATALHOS, { to: '/ferramentas/dor', nome: 'Doeu? Fala comigo', desc: 'Conte onde dói', icone: '' }, { to: '/ferramentas/corrida', nome: 'Corrida com GPS', desc: 'Distância e ritmo', icone: '' }];
  assert.equal(procurar(itens, 'dieta')[0].nome, 'Minha dieta');
  assert.equal(procurar(itens, 'joelho')[0].to, '/ferramentas/dor');
  assert.equal(procurar(itens, 'avaliacao')[0].nome, 'Avaliação e balança');
  assert.deepEqual(procurar(itens, 'xyz'), []);
  // toda palavra extra aponta para uma ferramenta que existe
  const pg = fs.readFileSync(path.join(LIB, '../pages/ferramentas/page.tsx'), 'utf8');
  for (const [, id] of fs.readFileSync(path.join(LIB, 'ferramentas/busca.ts'), 'utf8').matchAll(/'\/ferramentas\/([a-z0-9-]+)'/g)) assert.ok(pg.includes(`id: '${id}'`), id);
});
