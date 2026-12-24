'use strict';
// Programas prontos KERNEX vendidos pelos coaches (23/12/2026). Regras do dono:
// - o conteúdo é de CADA coach: cópia própria, com o CREF, o preço, a loja e os alunos dele. Nunca mistura;
// - o dono e o coach ganham: o produto fica na conta do dono na Hotmart/Kiwify com o coach como coprodutor, e a
//   plataforma paga a parte de cada um. O app não recebe nem repassa dinheiro.
// Caminho: coach revisa, assina e põe o preço → o dono cria o produto lá e cola código e link aqui → entra na loja do coach.
const { avisar } = require('./push');

const limpa = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const COMISSAO_PADRAO = 50;
const HOSTS = { hotmart: ['hotmart.com'], kiwify: ['kiwify.com.br', 'kiwify.com'] };

/** De qual plataforma é o link de venda: 'hotmart', 'kiwify' ou '' (não serve). O botão Comprar da loja leva para lá. */
function plataformaDoLink(v) {
  let u;
  try { u = new URL(limpa(v, 400)); } catch { return ''; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return '';
  return Object.keys(HOSTS).find((k) => HOSTS[k].some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`))) || '';
}

/** Endereço do site do coach: completa o https:// e só aceita site de internet. '' = não serve. */
function siteLimpo(v) {
  const t = limpa(v, 200);
  if (!t) return '';
  let u;
  try { u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(t) ? t : `https://${t}`); } catch { return ''; }
  return u.protocol === 'https:' && !u.username && !u.password && /\.[a-z]{2,}$/i.test(u.hostname) ? u.toString() : '';
}

const comissaoDe = (p) => (Number.isFinite(p.comissao) ? p.comissao : COMISSAO_PADRAO);
/** Preço que vale na plataforma: se o coach mudar aqui, a loja só muda quando o dono mudar lá também. */
const precoDeVenda = (p) => (p.kernex && p.precoVenda > 0 ? p.precoVenda : p.preco);
const parteDoCoach = (p, preco = precoDeVenda(p)) => Math.round(preco * comissaoDe(p)) / 100;
const liberado = (p) => !!(p.linkVenda && p.precoVenda > 0);

/** Venda que chegou no endereço do dono: é o programa de qual coach? */
async function programaKernexDaVenda(db, donoUid, plataforma, produto) {
  if (!produto) return null;
  const docs = (await db.collection('bc_programas').where(plataforma, '==', produto).limit(10).get()).docs;
  return docs.find((d) => { const p = d.data(); return p.kernex && !p.apagado && p.kernexDono === donoUid; }) || null;
}

/** Avisa o dono que um coach assinou um programa ou mudou o preço (o dono fica guardado quando abre o painel). */
async function avisarDono(db, titulo, corpo) {
  const d = (await db.collection('bc_config').doc('kernex').get()).data?.() || {};
  if (d.donoUid) await avisar(db, d.donoUid, { titulo, corpo, url: 'admin/painel', tag: 'kernex' });
}

async function kernexVenda(body, uid, db, dono) {
  const acao = body.acao;
  if (acao !== 'kernex_fila' && acao !== 'kernex_config') return null;
  if (!dono) return [403, { error: 'Só o dono do app mexe nisso.' }];
  const programas = db.collection('bc_programas');
  const cref = db.collection('bc_config').doc('kernex');
  if (((await cref.get()).data?.() || {}).donoUid !== uid) await cref.set({ donoUid: uid }, { merge: true });

  if (acao === 'kernex_config') {
    const id = limpa(body.id, 60).replace(/[^a-zA-Z0-9_-]/g, '');
    const p = id ? (await programas.doc(id).get()).data?.() : null;
    if (!p || !p.kernex || p.apagado) return [404, { error: 'Programa não encontrado.' }];
    const comissao = Math.round(Number(body.comissao));
    if (!(comissao >= 1 && comissao <= 90)) return [400, { error: 'A parte do coach vai de 1% a 90%.' }];
    const preco = Math.round((Number(body.preco) || 0) * 100) / 100;
    if (!(preco > 0 && preco <= 100000)) return [400, { error: 'Coloque o preço.' }];
    const linkVenda = limpa(body.linkVenda, 400);
    const plat = linkVenda ? plataformaDoLink(linkVenda) : '';
    const produto = limpa(String(body.produto ?? ''), 60).replace(/[^a-zA-Z0-9_-]/g, '');
    if (linkVenda && !plat) return [400, { error: 'O link de venda precisa ser da Hotmart ou da Kiwify (começa com https://).' }];
    if (linkVenda && !produto) return [400, { error: 'Cole também o código do produto: é ele que entrega o treino ao aluno.' }];
    // O mesmo programa também pode vender na outra plataforma: o código dela garante que a compra caia no coach certo.
    const plat2 = plat === 'hotmart' ? 'kiwify' : 'hotmart';
    const produto2 = body.produto2 === undefined ? (plat && p[plat2]) || '' : limpa(String(body.produto2 ?? ''), 60).replace(/[^a-zA-Z0-9_-]/g, '');
    if (produto2 && !linkVenda) return [400, { error: 'Cole primeiro o link de venda principal.' }];
    for (const [onde, codigo] of linkVenda ? [[plat, produto], [plat2, produto2]] : []) {
      if (!codigo) continue;
      // Um produto = um programa. Repetir o código entregaria o conteúdo de um coach ao aluno de outro.
      const outro = (await programas.where(onde, '==', codigo).limit(10).get()).docs.find((d) => d.id !== id && d.data().kernex && !d.data().apagado);
      if (outro) return [409, { error: `Esse produto já é do programa “${outro.data().titulo}” de outro cadastro. Crie um produto para cada coach.` }];
    }
    const novo = { comissao, preco, precoVenda: linkVenda ? preco : null, linkVenda: linkVenda || null, plataforma: plat || null, kernexDono: uid,
      hotmart: '', kiwify: '', ...(plat ? { [plat]: produto, [plat2]: produto2 } : {}) };
    await programas.doc(id).set(novo, { merge: true });
    if (linkVenda && !liberado(p)) await avisar(db, p.coachUid, { titulo: '🎉 Seu programa está à venda', corpo: `“${p.titulo}” já está na sua loja. Compartilhe o link e ganhe ${comissao}% de cada venda.`, url: 'coach/programas', tag: 'venda' }).catch(() => 0);
  }

  const docs = (await programas.where('kernex', '==', true).limit(200).get()).docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => !p.apagado);
  const nomes = {}; const lojas = {};
  await Promise.all([...new Set(docs.map((p) => p.coachUid))].map(async (c) => { const d = (await db.collection('bc_diretorio').doc(c).get()).data?.() || {}; nomes[c] = d.nome || 'Coach'; lojas[c] = d.usuario || d.codigo || ''; }));
  return [200, { programas: docs.sort((a, b) => Number(liberado(a)) - Number(liberado(b)) || b.em - a.em).map((p) => ({
    id: p.id, titulo: p.titulo, descricao: p.descricao, coach: nomes[p.coachUid], responsavel: p.responsavel || '', preco: p.preco, precoVenda: p.precoVenda || null,
    comissao: comissaoDe(p), linkVenda: p.linkVenda || '', produto: (p.plataforma ? p[p.plataforma] : p.hotmart || p.kiwify) || '', produto2: (p.plataforma && p[p.plataforma === 'hotmart' ? 'kiwify' : 'hotmart']) || '', liberado: liberado(p), vendas: p.vendas || 0, semanas: p.semanas || 8, loja: lojas[p.coachUid],
  })) }];
}

module.exports = { siteLimpo, avisarDono, kernexVenda, programaKernexDaVenda, precoDeVenda, parteDoCoach, comissaoDe, liberado, plataformaDoLink };
