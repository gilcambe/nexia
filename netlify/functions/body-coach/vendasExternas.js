'use strict';
// NEXIA Body Coach — venda pela Hotmart ou Kiwify (21/12/2026).
// 1) O coach liga um programa ao código do produto lá e cola o "endereço de aviso" (webhook) na plataforma.
// 2) Compra aprovada → guardamos a venda pelo e-mail do comprador (bc_vendas_externas).
// 3) Quando o comprador abre o app com esse e-mail (confirmado), a compra é entregue igual a um Pix confirmado.
// Reembolso/chargeback → a compra vira "reembolsado" e o conteúdo some de Minhas compras.
const crypto = require('crypto');
const { avisar } = require('./push');
const { programaKernexDaVenda, precoDeVenda, parteDoCoach } = require('./kernexVenda');

const limpa = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const emailLimpo = (v) => limpa(v, 120).toLowerCase();
const so = (v, max = 80) => limpa(v == null ? '' : String(v), max).replace(/[^a-zA-Z0-9_.-]/g, '');
const igual = (a, b) => { const x = Buffer.from(String(a)); const y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

const APROVADO_HOTMART = ['PURCHASE_APPROVED', 'PURCHASE_COMPLETE'];
const REEMBOLSO_HOTMART = ['PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK', 'PURCHASE_PROTEST', 'PURCHASE_CANCELED'];

// Lê o aviso da Hotmart (2.0) ou da Kiwify e devolve um formato único.
function normalizar(b, headers = {}) {
  if (!b || typeof b !== 'object') return null;
  const h = {};
  for (const [k, v] of Object.entries(headers || {})) h[String(k).toLowerCase()] = v;
  if (b.event && b.data && typeof b.data === 'object') {
    const ev = String(b.event).toUpperCase();
    const d = b.data;
    return {
      plataforma: 'hotmart',
      evento: APROVADO_HOTMART.includes(ev) ? 'aprovado' : REEMBOLSO_HOTMART.includes(ev) ? 'reembolso' : 'outro',
      transacao: so(d.purchase && d.purchase.transaction),
      produto: so(d.product && d.product.id, 60),
      email: emailLimpo(d.buyer && d.buyer.email),
      nome: limpa(d.buyer && d.buyer.name, 60),
      hottok: String(h['x-hotmart-hottok'] || b.hottok || ''),
    };
  }
  if (b.order_id || b.webhook_event_type || b.order_status) {
    const st = String(b.order_status || '').toLowerCase();
    const tipo = String(b.webhook_event_type || '').toLowerCase();
    const prod = b.Product || b.product || {};
    const cli = b.Customer || b.customer || {};
    return {
      plataforma: 'kiwify',
      evento: st === 'paid' || st === 'approved' || tipo === 'order_approved' ? 'aprovado' : ['refunded', 'chargedback', 'chargeback'].includes(st) || /refund|chargeback/.test(tipo) ? 'reembolso' : 'outro',
      transacao: so(b.order_id),
      produto: so(prod.product_id || prod.id, 60),
      email: emailLimpo(cli.email),
      nome: limpa(cli.full_name || cli.name, 60),
      hottok: '',
    };
  }
  return null;
}

// Aviso que chega da plataforma (sem login): a chave secreta do endereço diz de qual coach é.
async function receberVenda(db, chave, body, headers) {
  const k = so(chave, 64);
  if (k.length < 20) return [401, { error: 'Endereço de aviso inválido.' }];
  const cfg = (await db.collection('bc_vendas_chaves').doc(k).get()).data?.();
  if (!cfg || !cfg.coachUid) return [401, { error: 'Endereço de aviso inválido.' }];
  const v = normalizar(body, headers);
  if (!v) return [400, { error: 'Aviso em formato desconhecido.' }];
  if (v.plataforma === 'hotmart' && cfg.hottok && !igual(v.hottok, cfg.hottok)) return [401, { error: 'Hottok não confere.' }];
  // Eventos que não mudam nada (boleto gerado etc.) recebem 200 para a plataforma não desligar o aviso.
  if (v.evento === 'outro' || !v.transacao) return [200, { ok: true, ignorado: true }];
  const id = `${v.plataforma}_${v.transacao}`.slice(0, 140);
  const ref = db.collection('bc_vendas_externas').doc(id);
  const atual = (await ref.get()).data?.() || null;
  if (v.evento === 'reembolso') {
    if (!atual) { await ref.set({ coachUid: cfg.coachUid, plataforma: v.plataforma, transacao: v.transacao, produto: v.produto, email: v.email, nome: v.nome, status: 'reembolsado', em: Date.now() }); return [200, { ok: true }]; }
    if ((atual.contaUid || atual.coachUid) !== cfg.coachUid) return [200, { ok: true, ignorado: true }];
    await ref.set({ status: 'reembolsado', reembolsoEm: Date.now() }, { merge: true });
    if (atual.compra) await db.collection('bc_compras').doc(atual.compra).set({ status: 'reembolsado', reembolsoEm: Date.now() }, { merge: true });
    return [200, { ok: true }];
  }
  if (atual) return [200, { ok: true, repetido: true }]; // a plataforma às vezes manda o mesmo aviso 2 vezes
  if (!v.email) return [200, { ok: true, ignorado: true }];
  // Programa pronto KERNEX: o produto está na conta do dono, mas o conteúdo e o aluno são do coach daquele programa.
  const kernex = await programaKernexDaVenda(db, cfg.coachUid, v.plataforma, v.produto);
  const progs = kernex ? [] : (await db.collection('bc_programas').where('coachUid', '==', cfg.coachUid).limit(30).get()).docs;
  const p = kernex || progs.find((d) => !d.data().apagado && d.data()[v.plataforma] && d.data()[v.plataforma] === v.produto);
  const coachUid = kernex ? kernex.data().coachUid : cfg.coachUid;
  const venda = { coachUid, ...(coachUid !== cfg.coachUid ? { contaUid: cfg.coachUid } : {}), plataforma: v.plataforma, transacao: v.transacao, produto: v.produto, email: v.email, nome: v.nome, em: Date.now(),
    status: p ? 'aprovado' : 'sem_programa', ...(p ? { programa: p.id, titulo: p.data().titulo } : {}) };
  await ref.set(venda);
  const quem = v.nome || v.email;
  if (venda.contaUid) await avisar(db, cfg.coachUid, { titulo: '💰 Venda de programa KERNEX', corpo: `${quem} comprou “${p.data().titulo}”.`, url: 'admin/painel', tag: 'venda' }).catch(() => 0);
  await avisar(db, coachUid, p
    ? { titulo: `💰 Venda na ${v.plataforma === 'hotmart' ? 'Hotmart' : 'Kiwify'}`, corpo: `${quem} comprou “${p.data().titulo}”. Libera sozinho quando entrar no app com ${v.email}.`, url: 'coach/programas', tag: 'venda' }
    : { titulo: '⚠️ Venda sem programa ligado', corpo: `${quem} comprou o produto ${v.produto} na ${v.plataforma}, mas nenhum programa seu tem esse código.`, url: 'coach/programas', tag: 'venda' }).catch(() => 0);
  return [200, { ok: true }];
}

// Ações dentro do app (com login).
async function acoesVendas(body, uid, db, eu, ctx, fazerGravarPrescricao, entregarCompra) {
  const acao = body.acao;
  if (acao === 'vendas_config_ver' || acao === 'vendas_config_salvar') {
    if (!eu || eu.papel !== 'coach') return [403, { error: 'Só o coach liga a Hotmart ou a Kiwify.' }];
    const cref = db.collection('bc_vendas_config').doc(uid);
    let cfg = (await cref.get()).data?.() || {};
    if (!cfg.chave) {
      cfg = { chave: crypto.randomBytes(16).toString('hex'), hottok: '' };
      await cref.set(cfg, { merge: true });
      await db.collection('bc_vendas_chaves').doc(cfg.chave).set({ coachUid: uid, hottok: '' });
    }
    if (acao === 'vendas_config_salvar') {
      const hottok = limpa(body.hottok, 120);
      await cref.set({ hottok }, { merge: true });
      await db.collection('bc_vendas_chaves').doc(cfg.chave).set({ coachUid: uid, hottok }, { merge: true });
      cfg.hottok = hottok;
    }
    const snap = await db.collection('bc_vendas_externas').where('coachUid', '==', uid).limit(60).get();
    const vendas = snap.docs.map((d) => { const x = d.data(); return { id: d.id, plataforma: x.plataforma, produto: x.produto, titulo: x.titulo || '', nome: x.nome || '', email: x.email, status: x.status, entregue: !!x.compra, em: x.em }; })
      .sort((a, b) => b.em - a.em).slice(0, 30);
    return [200, { caminho: `/api/body-coach-venda?k=${cfg.chave}`, temHottok: !!cfg.hottok, vendas }];
  }
  if (acao === 'vendas_resgatar') {
    const email = emailLimpo(ctx && ctx.email);
    if (!email) return [200, { liberadas: [], precisaConfirmar: false }];
    const snap = await db.collection('bc_vendas_externas').where('email', '==', email).limit(20).get();
    const abertas = snap.docs.filter((d) => d.data().status === 'aprovado' && !d.data().compra && d.data().programa);
    if (!abertas.length) return [200, { liberadas: [], precisaConfirmar: false }];
    // Só libera para quem provou que o e-mail é dele (Google ou e-mail confirmado): ninguém pega a compra de outro.
    if (!ctx.emailVerificado) return [200, { liberadas: [], precisaConfirmar: true }];
    const liberadas = [];
    for (const d of abertas) {
      const v = d.data();
      const p = (await db.collection('bc_programas').doc(v.programa).get()).data?.();
      if (!p) continue;
      const coach = (await db.collection('bc_diretorio').doc(v.coachUid).get()).data?.() || {};
      const compra = { programa: v.programa, tipo: p.tipo || 'programa', titulo: p.titulo, preco: precoDeVenda(p), ...(p.kernex ? { liquido: parteDoCoach(p) } : {}), coachUid: v.coachUid, comprador: uid, nome: (eu && eu.nome) || v.nome || 'Aluno', status: 'pendente', em: Date.now(), origem: v.plataforma, transacao: v.transacao };
      const cid = (await db.collection('bc_compras').add(compra)).id;
      const util = { gravarPrescricao: fazerGravarPrescricao(db, v.coachUid, coach) };
      const [st, out] = await entregarCompra(db, util, v.coachUid, coach, cid, compra);
      if (st === 200) {
        await d.ref.set({ compra: cid, uid, entregueEm: Date.now() }, { merge: true });
        liberadas.push(p.titulo);
      } else {
        await db.collection('bc_compras').doc(cid).set({ status: 'recusado', motivo: out.error || '' }, { merge: true });
        await d.ref.set({ status: 'conflito', motivo: out.error || '', uid }, { merge: true });
        await avisar(db, v.coachUid, { titulo: '⚠️ Venda não entregue', corpo: `${compra.nome} comprou “${p.titulo}”, mas: ${out.error || 'não deu para entregar'}.`, url: 'coach/programas', tag: 'venda' }).catch(() => 0);
      }
    }
    return [200, { liberadas, precisaConfirmar: false }];
  }
  return null;
}

module.exports = { normalizar, receberVenda, acoesVendas };
