'use strict';
// Acompanhamento coach x aluno (15/12/2026): notas privadas, pedido de troca, versões da ficha, metas e linha do tempo.
const test = require('node:test');
const assert = require('node:assert/strict');
const { executar } = require('../../netlify/functions/body-coach-chat.js');
const { diferencas, progressoMeta } = require('../../netlify/functions/body-coach/acompanha.js');

function fakeDb() {
  const dados = {};
  let n = 0;
  const lista = (p) => Object.entries(dados[p] || {}).map(([id, d]) => ({ id, data: () => d }));
  const col = (p) => ({
    doc: (id) => ({
      get: async () => ({ id, exists: !!(dados[p] || {})[id], data: () => (dados[p] || {})[id] }),
      set: async (v, o) => { (dados[p] ||= {})[id] = o && o.merge ? { ...((dados[p] || {})[id] || {}), ...v } : v; },
      delete: async () => { delete (dados[p] || {})[id]; },
      collection: (sub) => col(`${p}/${id}/${sub}`),
    }),
    add: async (v) => { const id = `m${++n}`; (dados[p] ||= {})[id] = v; return { id }; },
    where: (campo, op, val) => ({ limit: () => ({ get: async () => ({ docs: lista(p).filter((d) => d.data()[campo] === val) }) }) }),
    orderBy: () => ({ limit: (k) => ({ get: async () => ({ docs: lista(p).slice(0, k) }) }) }),
  });
  return { collection: col, dados };
}

async function montar() {
  const db = fakeDb();
  const [, c] = await executar({ acao: 'perfil', papel: 'coach', nome: 'Gil' }, 'coach1', db);
  await executar({ acao: 'perfil', papel: 'aluno', nome: 'Ana' }, 'ana', db);
  await executar({ acao: 'vincular', codigo: c.perfil.codigo }, 'ana', db);
  await executar({ acao: 'perfil', papel: 'aluno', nome: 'Eva' }, 'eva', db); // sem coach
  return db;
}
const FICHA = { nome: 'Hipertrofia', obs: '', dias: [{ titulo: 'Treino A', exercicios: [
  { id: 'supino_reto', nome: 'Supino reto', grupo: 'peito', series: 4, reps: '8-10', descanso: 90, carga: '', obs: '' },
  { id: 'leg_press', nome: 'Leg press', grupo: 'pernas', series: 3, reps: '10-12', descanso: 90, carga: '', obs: '' },
] }] };

test('notas privadas: só o coach escreve, edita, fixa, apaga e lê', async () => {
  const db = await montar();
  let [st, r] = await executar({ acao: 'nota_salvar', com: 'ana', texto: 'Joelho esquerdo dói no agachamento' }, 'coach1', db);
  assert.equal(st, 200);
  const id = r.notas[0].id;
  [, r] = await executar({ acao: 'nota_salvar', com: 'ana', id, texto: 'Joelho esquerdo: evitar agachamento fundo', fixa: true }, 'coach1', db);
  assert.equal(r.notas.length, 1);
  assert.equal(r.notas[0].fixa, true);
  assert.match(r.notas[0].texto, /fundo/);
  assert.equal((await executar({ acao: 'nota_listar', com: 'coach1' }, 'ana', db))[0], 403, 'aluno nunca lê as notas');
  assert.equal((await executar({ acao: 'nota_listar', com: 'ana' }, 'eva', db))[0], 403, 'quem não é vinculado não lê');
  [, r] = await executar({ acao: 'nota_apagar', com: 'ana', id }, 'coach1', db);
  assert.equal(r.notas.length, 0);
});

test('troca: aluno pede, coach aprova e a ficha muda guardando a versão anterior', async () => {
  const db = await montar();
  await executar({ acao: 'ficha_salvar', com: 'ana', ficha: FICHA }, 'coach1', db);
  const [st, p] = await executar({ acao: 'troca_pedir', com: 'coach1', exercicio: 'Supino reto', exId: 'supino_reto', motivo: 'aparelho', sugestoes: [{ id: 'supino_halter', nome: 'Supino com halteres' }] }, 'ana', db);
  assert.equal(st, 200);
  assert.equal((await executar({ acao: 'troca_pedir', com: 'ana', exercicio: 'X' }, 'coach1', db))[0], 403, 'coach não pede troca');
  const [, lista] = await executar({ acao: 'troca_pedidos', com: 'ana' }, 'coach1', db);
  assert.equal(lista.pedidos.length, 1);
  assert.equal(lista.pedidos[0].sugestoes[0].nome, 'Supino com halteres');
  assert.equal((await executar({ acao: 'troca_responder', com: 'coach1', id: p.pedido.id, aprovar: true, novoNome: 'X' }, 'ana', db))[0], 403);
  const [, resp] = await executar({ acao: 'troca_responder', com: 'ana', id: p.pedido.id, aprovar: true, novoId: 'supino_halter', novoNome: 'Supino com halteres' }, 'coach1', db);
  assert.equal(resp.naFicha, true);
  const ficha = db.dados['bodycoach_users/ana/profile'].main.ficha_coach;
  assert.equal(ficha.dias[0].exercicios[0].nome, 'Supino com halteres');
  assert.equal(ficha.dias[0].exercicios[0].series, 4, 'séries e reps continuam');
  assert.equal((await executar({ acao: 'troca_responder', com: 'ana', id: p.pedido.id, aprovar: false }, 'coach1', db))[0], 409, 'não responde duas vezes');
  // versões: a ficha antes da troca ficou guardada e dá para voltar
  const [, v] = await executar({ acao: 'versoes_listar', com: 'ana' }, 'coach1', db);
  assert.equal(v.versoes.length, 1);
  assert.ok(v.versoes[0].mudou.some((t) => /Supino com halteres/.test(t)));
  // 24/12/2026: o aluno vê o que mudou na ficha dele, mas não volta versão nem vê a de outro aluno.
  assert.equal((await executar({ acao: 'versoes_listar', com: 'coach1' }, 'ana', db))[0], 200);
  assert.equal((await executar({ acao: 'versao_voltar', com: 'coach1', id: 'x' }, 'ana', db))[0], 403);
  assert.equal((await executar({ acao: 'versoes_listar', com: 'coach1' }, 'eva', db))[0], 403);
  await executar({ acao: 'versao_voltar', com: 'ana', id: v.versoes[0].id }, 'coach1', db);
  assert.equal(db.dados['bodycoach_users/ana/profile'].main.ficha_coach.dias[0].exercicios[0].nome, 'Supino reto');
  assert.equal((await executar({ acao: 'versoes_listar', com: 'ana' }, 'coach1', db))[1].versoes.length, 2, 'voltar também guarda a versão de antes');
});

test('metas: coach cria, aluno vê o progresso real, meta batida avisa uma vez', async () => {
  const db = await montar();
  assert.equal((await executar({ acao: 'meta_salvar', com: 'coach1', tipo: 'treinos_semana', alvo: 2 }, 'ana', db))[0], 403);
  assert.equal((await executar({ acao: 'meta_salvar', com: 'ana', tipo: 'carga', alvo: 100 }, 'coach1', db))[0], 400, 'carga pede o exercício');
  await executar({ acao: 'meta_salvar', com: 'ana', tipo: 'treinos_semana', alvo: 2, titulo: '2 treinos por semana' }, 'coach1', db);
  let [, m] = await executar({ acao: 'meta_listar', com: 'coach1' }, 'ana', db);
  assert.equal(m.metas[0].pct, 0);
  await executar({ acao: 'treino_feito', minutos: 40, titulo: 'A' }, 'ana', db);
  await executar({ acao: 'treino_feito', minutos: 40, titulo: 'B', feitoEm: Date.now() - 60000 }, 'ana', db);
  [, m] = await executar({ acao: 'meta_listar', com: 'coach1' }, 'ana', db);
  assert.equal(m.metas[0].pct, 100);
  assert.ok(m.metas[0].batidaEm > 0);
  const [, t] = await executar({ acao: 'acompanhamento_ver', com: 'coach1' }, 'ana', db);
  assert.ok(t.linha.some((x) => x.tipo === 'conquista'));
  assert.ok(t.linha.some((x) => x.tipo === 'meta'), 'a mensagem da meta nova entra na linha do tempo');
  assert.ok(t.linha.some((x) => x.tipo === 'treino'));
  const id = m.metas[0].id;
  [, m] = await executar({ acao: 'meta_apagar', com: 'ana', id }, 'coach1', db);
  assert.equal(m.metas.length, 0);
});

test('diferenças e progresso: funções puras', () => {
  const depois = { dias: [{ titulo: 'A', exercicios: [{ id: 'x', nome: 'Supino', series: 4, reps: '8', carga: '40 kg' }, { id: 'y', nome: 'Remada', series: 3, reps: '10' }] }] };
  const antes = { dias: [{ titulo: 'A', exercicios: [{ id: 'x', nome: 'Supino', series: 3, reps: '8', carga: '40 kg' }, { id: 'z', nome: 'Rosca', series: 3, reps: '12' }] }] };
  const d = diferencas(antes, depois);
  assert.ok(d.includes('Supino: 3x8 40 kg → 4x8 40 kg'));
  assert.ok(d.includes('+ Remada (A)'));
  assert.ok(d.includes('- Rosca (A)'));
  assert.equal(progressoMeta({ tipo: 'peso', alvo: 80, inicio: 90 }, {}, 85).pct, 50);
  assert.equal(progressoMeta({ tipo: 'carga', alvo: 100, exercicio: 'Supino' }, { progressao: { s: { nome: 'Supino', melhor: { kg: 80 } } } }, null).pct, 80);
});

test('grade de constância: 28 dias por aluno, menos constante primeiro, só o coach', async () => {
  const db = await montar();
  await executar({ acao: 'treino_feito', minutos: 30, titulo: 'A' }, 'ana', db);
  const [st, g] = await executar({ acao: 'alunos_constancia' }, 'coach1', db);
  assert.equal(st, 200);
  assert.equal(g.datas.length, 28);
  assert.equal(g.linhas[0].nome, 'Ana');
  assert.equal(g.linhas[0].total, 1);
  assert.equal(g.linhas[0].marcas[27], true, 'hoje marcado');
  assert.equal((await executar({ acao: 'alunos_constancia' }, 'ana', db))[0], 403);
  const { gradeConstancia } = require('../../netlify/functions/body-coach/acompanha.js');
  const agora = Date.parse('2026-12-15T15:00:00Z');
  const r = gradeConstancia([{ uid: 'a', nome: 'Zé', historico: [{ em: agora }, { em: agora - 86400000 }] }, { uid: 'b', nome: 'Bia', historico: [] }], agora);
  assert.deepEqual(r.linhas.map((l) => [l.nome, l.total]), [['Bia', 0], ['Zé', 2]]);
});

test('correção de técnica: coach manda a foto marcada, aluno abre; imagem inválida recusada', async () => {
  const db = await montar();
  const img = 'data:image/jpeg;base64,' + Buffer.from('abc').toString('base64');
  assert.equal((await executar({ acao: 'imagem_enviar', com: 'ana', imagem: 'data:text/html;base64,AAAA' }, 'coach1', db))[0], 400);
  const [st, r] = await executar({ acao: 'imagem_enviar', com: 'ana', imagem: img, texto: 'Desça até 90°' }, 'coach1', db);
  assert.equal(st, 200);
  assert.ok(r.mensagem.imagem);
  const [, v] = await executar({ acao: 'video_ver', id: r.mensagem.imagem }, 'ana', db);
  assert.equal(v.imagem, img);
  assert.equal((await executar({ acao: 'video_ver', id: r.mensagem.imagem }, 'eva', db))[0], 404, 'quem não é da conversa não vê');
});

test('ângulo e respostas prontas: funções puras', async () => {
  const fs = require('fs'); const os = require('os'); const path = require('path'); const ts = require('typescript'); const { pathToFileURL } = require('url');
  const carregar = async (f) => {
    const out = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../../apps/body-coach/src', f), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ES2022, target: 'ES2022' } }).outputText;
    const arq = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ac-')), 'm.mjs'); fs.writeFileSync(arq, out); return import(pathToFileURL(arq).href);
  };
  const { anguloEntre } = await carregar('lib/anguloTecnica.ts');
  assert.equal(anguloEntre({ x: 0, y: 0 }, { x: 0, y: 10 }, { x: 10, y: 10 }), 90);
  assert.equal(anguloEntre({ x: 0, y: 0 }, { x: 5, y: 5 }, { x: 10, y: 10 }), 180);
  assert.equal(anguloEntre({ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 2 }), 0);
  const { aplicarModelo, PADRAO } = await carregar('lib/respostasProntas.ts');
  assert.equal(aplicarModelo('Boa, {nome}!', 'Ana Souza'), 'Boa, Ana!');
  assert.equal(PADRAO.length, 5);
  assert.ok(PADRAO.every((r) => r.texto.includes('{nome}')));
});

test('página de vendas: depoimentos e mensalidade salvos pelo coach aparecem na loja pública', async () => {
  const db = await montar();
  const [st] = await executar({ acao: 'marca_salvar', nome: '', cor: 'laranja', logo: '', depoimentos: [{ nome: 'Ana', texto: 'Perdi 8 kg!' }, { nome: '', texto: 'sem nome' }], mensalidade: 199.9, especialidades: ['Emagrecimento'] }, 'coach1', db);
  assert.equal(st, 200);
  const [, m] = await executar({ acao: 'marca_ver' }, 'coach1', db);
  assert.equal(m.depoimentos.length, 1, 'depoimento sem nome é descartado');
  assert.equal(m.mensalidade, 199.9);
  const { lojaVer } = require('../../netlify/functions/body-coach/negocio.js');
  const codigo = db.dados.bc_diretorio.coach1.codigo;
  const fake = { collection: (c) => ({ ...db.collection(c), where: (campo, op, val) => ({ limit: () => ({ get: async () => ({ docs: Object.entries(db.dados[c] || {}).filter(([, d]) => d[campo] === val).map(([id, d]) => ({ id, data: () => d })) }) }) }) }) };
  const [s2, loja] = await lojaVer({ codigo }, fake);
  assert.equal(s2, 200);
  assert.equal(loja.coach.mensalidade, 199.9);
  assert.equal(loja.coach.depoimentos[0].texto, 'Perdi 8 kg!');
  assert.deepEqual(loja.coach.especialidades, ['Emagrecimento']);
});
