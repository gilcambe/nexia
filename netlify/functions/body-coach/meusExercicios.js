'use strict';
// Exercícios criados pelo coach (ex.: "Supino inclinado pronado", que não está na biblioteca do app).
// Ficam numa lista por coach; o aluno dele vê a mesma lista (nome, grupo, dica) e a mídia que o coach mandou.
const MAX = 500;
const GRUPOS = new Set(['peito', 'costas', 'ombros', 'biceps', 'triceps', 'quadriceps', 'posterior', 'gluteos', 'panturrilha', 'abdomen', 'outro']);
const limpa = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const idDoNome = (nome) => `livre-${nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50)}`;

const ref = (db, coach) => db.collection('bc_exercicios_coach').doc(coach);
async function lista(db, coach) {
  if (!coach) return [];
  const d = (await ref(db, coach).get()).data?.() || {};
  return Array.isArray(d.itens) ? d.itens : [];
}

// eu = registro do diretório (papel, coachUid). Devolve [status, corpo] ou null se a ação não é daqui.
async function meusExercicios(acao, body, uid, eu, db) {
  if (acao === 'meus_ex_listar') {
    const coach = eu && eu.papel === 'coach' ? uid : eu && eu.coachUid;
    return [200, { itens: await lista(db, coach) }];
  }
  if (acao !== 'meus_ex_salvar' && acao !== 'meus_ex_apagar') return null;
  if (!eu || eu.papel !== 'coach') return [403, { error: 'Só o coach cria exercícios.' }];
  const itens = await lista(db, uid);
  if (acao === 'meus_ex_salvar') {
    const nome = limpa(body.nome, 60);
    if (nome.length < 3) return [400, { error: 'Escreva o nome do exercício (pelo menos 3 letras).' }];
    const grupo = GRUPOS.has(body.grupo) ? body.grupo : 'outro';
    const dica = limpa(body.dica, 300);
    const antigo = typeof body.id === 'string' && /^livre-[a-z0-9-]{1,50}$/.test(body.id) ? body.id : '';
    // Editar mantém o id (a mídia e as fichas continuam ligadas); criar gera o id pelo nome.
    const id = antigo || idDoNome(nome);
    if (id === 'livre-') return [400, { error: 'Nome inválido.' }];
    if (!antigo && itens.some((e) => e.id === id)) return [409, { error: 'Você já tem um exercício com esse nome.', id }];
    const item = { id, nome, grupo, dica, em: Date.now() };
    const novos = [...itens.filter((e) => e.id !== id), item].slice(-MAX);
    await ref(db, uid).set({ itens: novos, em: Date.now() });
    return [200, { item }];
  }
  // meus_ex_apagar: tira da lista e apaga a mídia do coach para esse exercício.
  const id = typeof body.id === 'string' ? body.id : '';
  if (!itens.some((e) => e.id === id)) return [404, { error: 'Exercício não encontrado.' }];
  await ref(db, uid).set({ itens: itens.filter((e) => e.id !== id), em: Date.now() });
  await db.collection('bc_demos').doc(`${uid}__${id}`).delete();
  const idx = db.collection('bc_demos_idx').doc(uid);
  const l = ((await idx.get()).data?.() || {}).lista || [];
  await idx.set({ lista: l.filter((e) => e !== id), em: Date.now() });
  return [200, { ok: true }];
}

module.exports = { meusExercicios, idDoNome };
