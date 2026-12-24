'use strict';
// Escolher um personal pelo app (23/12/2026): cada coach tem um @usuário, aparece na busca se quiser,
// e quem treina sozinho manda um pedido; o coach aceita ou recusa. Nada entra na equipe sem o "aceitar".
const { avisar, avisarConversa } = require('./push');

const limpa = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const semAcento = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const usuarioLimpo = (v) => semAcento(limpa(v, 40)).replace(/^@/, '').replace(/[^a-z0-9]/g, '').slice(0, 20);
const RESERVADOS = ['amigo', 'admin', 'kernex', 'nexia', 'bodycoach', 'suporte', 'coach', 'personal'];
const DIA = 86400000;

/** Acha o coach pelo código do convite ou pelo @usuário. Devolve o documento do diretório ou null. */
async function acharCoach(db, texto) {
  const dir = db.collection('bc_diretorio');
  const t = usuarioLimpo(texto);
  if (t.length < 3) return null;
  if (t.length <= 10) {
    const d = (await dir.where('codigo', '==', t.toUpperCase()).limit(1).get()).docs[0];
    if (d) return d.data().papel === 'coach' ? d : null;
  }
  const u = (await db.collection('bc_usuarios').doc(t).get()).data?.();
  if (!u || !u.uid) return null;
  const d = await dir.doc(u.uid).get();
  return d.data?.() && d.data().papel === 'coach' ? { id: u.uid, data: () => d.data() } : null;
}

/** '' = pode usar; senão, o motivo. */
async function motivoUsuario(db, uid, u) {
  if (u.length < 4) return 'O usuário precisa ter de 4 a 20 letras ou números, sem espaço.';
  if (RESERVADOS.includes(u) || /^cv[a-z0-9]{6}$/.test(u)) return 'Esse usuário não pode ser usado. Escolha outro.';
  const dono = (await db.collection('bc_usuarios').doc(u).get()).data?.();
  if (dono && dono.uid && dono.uid !== uid) return 'Esse usuário já é de outra pessoa. Escolha outro.';
  if (u.length <= 10) {
    const c = (await db.collection('bc_diretorio').where('codigo', '==', u.toUpperCase()).limit(1).get()).docs[0];
    if (c) return 'Esse usuário não pode ser usado. Escolha outro.';
  }
  return '';
}
async function gravarUsuario(db, uid, u, antigo) {
  await db.collection('bc_usuarios').doc(u).set({ uid, em: Date.now() });
  await db.collection('bc_diretorio').doc(uid).set({ usuario: u }, { merge: true });
  if (antigo && antigo !== u) await db.collection('bc_usuarios').doc(antigo).delete();
}
/** Todo coach tem um @usuário: na primeira vez, é criado a partir do nome. */
async function garantirUsuario(db, uid, eu) {
  if (eu.usuario) return eu.usuario;
  const base = usuarioLimpo(eu.nome).slice(0, 16) || 'personal';
  for (let i = 0; i < 30; i += 1) {
    const u = i ? `${base}${i + 1}` : base;
    if (!(await motivoUsuario(db, uid, u))) { await gravarUsuario(db, uid, u, ''); return u; }
  }
  return '';
}

const pedidos = (db) => db.collection('bc_pedidos_personal');
// Quem tem CRN informado aparece na busca de nutricionistas; o pedido dela fica separado do pedido de personal.
const ehNutri = (d) => !!d.crn && ['nutricionista', 'ambos'].includes(d.profissao);
const idPedido = (uid, nutri) => (nutri ? `${uid}__nutri` : uid);
/** Pedido em aberto deste aluno, para o Hoje e a busca mostrarem. */
async function meuPedido(db, uid, nutri = false) {
  const p = (await pedidos(db).doc(idPedido(uid, nutri)).get()).data?.();
  return p && p.status === 'pendente' ? { nome: p.coachNome || 'Personal', codigo: p.coachCodigo || '', em: p.em } : null;
}

async function personal(body, uid, db, eu) {
  const acao = body.acao;
  if (typeof acao !== 'string' || !acao.startsWith('personal_')) return null;
  const dir = db.collection('bc_diretorio');

  if (acao === 'personal_pedir') {
    if (eu && eu.papel === 'coach') return [403, { error: 'Contas de coach não pedem personal.' }];
    const nutri = body.tipo === 'nutricionista';
    const meu = pedidos(db).doc(idPedido(uid, nutri));
    if (nutri && eu && eu.parceiroUid) return [409, { error: 'Você já tem dois profissionais. Tire um deles em Equipe antes de pedir outro.' }];
    if (!nutri && eu && eu.coachUid) return [409, { error: 'Você já tem um personal. Para trocar, saia da equipe dele antes.' }];
    const c = await acharCoach(db, body.codigo);
    if (!c || c.data().buscavel !== true) return [404, { error: 'Esse personal não está recebendo pedidos agora.' }];
    if (c.id === uid) return [400, { error: 'Esse é você.' }];
    if (nutri && !ehNutri(c.data())) return [400, { error: 'Esse profissional não informou o CRN de nutricionista.' }];
    if (eu && (eu.coachUid === c.id || eu.parceiroUid === c.id)) return [409, { error: 'Você já é atendido por esse profissional.' }];
    const antes = (await meu.get()).data?.();
    if (antes && antes.status === 'pendente' && antes.coachUid !== c.id) return [409, { error: `Você já fez um pedido para ${antes.coachNome}. Cancele esse pedido antes.` }];
    if (antes && antes.status === 'pendente') return [200, { pedido: await meuPedido(db, uid, nutri) }];
    if (antes && antes.status === 'recusado' && antes.coachUid === c.id && Date.now() - antes.respondidoEm < 7 * DIA) return [409, { error: 'Esse profissional não pôde aceitar agora. Tente outro ou espere alguns dias.' }];
    const nome = (eu && eu.nome) || limpa(body.nome, 60) || 'Aluno';
    if (!eu) await dir.doc(uid).set({ papel: 'aluno', nome, coachUid: '', codigo: '' }, { merge: true });
    await meu.set({ ...(nutri ? { alunoUid: uid, parte: 'dieta' } : {}), coachUid: c.id, coachNome: c.data().marca?.nome || c.data().nome || 'Personal', coachCodigo: c.data().codigo || '', nome, foto: (eu && eu.foto) || '', texto: limpa(body.texto, 200), status: 'pendente', em: Date.now() });
    await avisar(db, c.id, { titulo: '🙋 Novo pedido de aluno', corpo: `${nome} ${nutri ? 'quer você como nutricionista' : 'quer treinar com você'}. Abra para aceitar.`, url: 'coach/alunos', tag: 'pedido' }).catch(() => 0);
    return [200, { pedido: await meuPedido(db, uid, nutri) }];
  }
  if (acao === 'personal_cancelar') {
    const meu = pedidos(db).doc(idPedido(uid, body.tipo === 'nutricionista'));
    const p = (await meu.get()).data?.();
    if (p && p.status === 'pendente') await meu.delete();
    return [200, { pedido: null }];
  }

  if (!eu || eu.papel !== 'coach') return [403, { error: 'Só para coaches.' }];
  let usuario = await garantirUsuario(db, uid, eu);
  let buscavel = !!eu.buscavel;
  if (acao === 'personal_usuario') {
    const u = usuarioLimpo(body.usuario);
    const motivo = await motivoUsuario(db, uid, u);
    if (motivo) return [400, { error: motivo }];
    await gravarUsuario(db, uid, u, usuario);
    usuario = u;
  } else if (acao === 'personal_aparecer') {
    buscavel = body.sim === true;
    await dir.doc(uid).set({ buscavel }, { merge: true });
  } else if (acao === 'personal_responder') {
    const idDoPedido = limpa(body.aluno, 140);
    const p = idDoPedido ? (await pedidos(db).doc(idDoPedido).get()).data?.() : null;
    const aluno = (p && p.alunoUid) || idDoPedido;
    const nutri = !!p && p.parte === 'dieta';
    if (!p || p.coachUid !== uid || p.status !== 'pendente') return [404, { error: 'Esse pedido não existe mais.' }];
    if (body.aceitar === true) {
      const a = (await dir.doc(aluno).get()).data?.() || {};
      if (a.papel === 'coach' || (nutri ? a.parceiroUid && a.parceiroUid !== uid : a.coachUid && a.coachUid !== uid)) {
        await pedidos(db).doc(idDoPedido).delete();
        return [409, { error: 'Essa pessoa já está com outro profissional.' }];
      }
      // Nutricionista entra como segundo profissional (cuida só da dieta); o personal continua o mesmo.
      await dir.doc(aluno).set(nutri ? { papel: 'aluno', parceiroUid: uid, parceiroParte: 'dieta' } : { papel: 'aluno', coachUid: uid }, { merge: true });
      await pedidos(db).doc(idDoPedido).set({ status: 'aceito', respondidoEm: Date.now() }, { merge: true });
      if (nutri && a.coachUid && a.coachUid !== uid) await avisar(db, a.coachUid, { titulo: '🤝 Seu aluno tem nutricionista', corpo: `${eu.nome || 'Um profissional'} agora cuida da alimentação de ${p.nome}.`, url: 'coach/alunos', tag: 'equipe' }).catch(() => 0);
      const texto = `👋 Aceitei o seu pedido! Agora ${nutri ? 'cuido da sua alimentação' : 'sou o seu personal'} aqui no app. Me conte o seu objetivo.`;
      await db.collection('bc_conversas').doc([uid, aluno].sort().join('__')).collection('mensagens').add({ de: uid, texto, em: Date.now() });
      await avisarConversa(db, aluno, eu.nome || 'Seu personal', texto).catch(() => 0);
    } else {
      await pedidos(db).doc(idDoPedido).set({ status: 'recusado', respondidoEm: Date.now() }, { merge: true });
      await avisar(db, aluno, { titulo: 'Sobre o seu pedido', corpo: `${p.coachNome} não pode receber novos alunos agora. Veja outros profissionais no app.`, url: nutri ? 'ferramentas/nutricionistas' : 'ferramentas/personais', tag: 'pedido' }).catch(() => 0);
    }
  } else if (acao !== 'personal_situacao') return null;

  const lista = (await pedidos(db).where('coachUid', '==', uid).limit(100).get()).docs.map((d) => ({ uid: d.id, ...d.data() })).filter((p) => p.status === 'pendente')
    .sort((a, b) => a.em - b.em).map((p) => ({ uid: p.uid, nome: p.nome, foto: p.foto || '', texto: p.texto || '', em: p.em, ...(p.parte ? { parte: p.parte } : {}) }));
  return [200, { usuario, codigo: eu.codigo || '', buscavel, pedidos: lista }];
}

module.exports = { ehNutri, personal, acharCoach, meuPedido, usuarioLimpo, semAcento };
