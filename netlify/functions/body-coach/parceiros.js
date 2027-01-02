'use strict';

// NEXIA Body Coach — parcerias: empresas que fecham com a KERNEX e ganham divulgação no app
// (tela de Parcerias + pop-up) com cupom de desconto para os alunos.
// Guardado em bc_config/parceiros = { lista: [ {id,nome,categoria,descricao,logo,cor,instagram,whatsapp,site,cupom,ativo,popup} ] }.
// Ler é grátis para qualquer aluno logado; só o dono do app edita (ehDonoDoApp). Passa pelo servidor,
// então não precisa abrir regras do Firestore.
const { ehDonoDoApp } = require('./acesso');

const texto = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const https = (v, max = 400) => { const s = texto(v, max + 20); return /^https:\/\/[^\s]{4,}$/.test(s) ? s.slice(0, max) : ''; };
const slug = (v) => texto(v, 40).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Deixa um parceiro válido e seguro. Logo: link https, imagem colada (data URL até ~400 KB) ou caminho do app.
function limpo(p) {
  if (!p || typeof p !== 'object') return null;
  const id = slug(p.id || p.nome);
  const nome = texto(p.nome, 40);
  const descricao = texto(p.descricao, 400);
  const logoRaw = typeof p.logo === 'string' ? p.logo.trim() : '';
  const logo = https(logoRaw, 500)
    || (/^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]{10,}$/.test(logoRaw) && logoRaw.length < 420000 ? logoRaw : '')
    || (/^[A-Za-z0-9/_.-]{1,120}\.(png|jpe?g|webp)$/.test(logoRaw) ? logoRaw : '');
  if (!id || !nome || !descricao || !logo) return null;
  const c = p.cupom && typeof p.cupom === 'object' ? p.cupom : {};
  const desconto = texto(c.desconto, 60);
  const cupom = desconto ? { desconto, regra: texto(c.regra, 140) || undefined, codigo: texto(c.codigo, 24) || undefined } : undefined;
  const out = {
    id, nome, descricao, logo,
    categoria: texto(p.categoria, 60) || undefined,
    cor: /^#[0-9a-fA-F]{6}$/.test(String(p.cor || '')) ? String(p.cor) : undefined,
    instagram: https(p.instagram) || undefined,
    whatsapp: https(p.whatsapp) || undefined,
    msgWhatsapp: texto(p.msgWhatsapp, 300) || undefined,
    site: https(p.site) || undefined,
    cupom,
    ativo: p.ativo !== false,
    popup: p.popup !== false,
  };
  // Tira os campos vazios para não guardar lixo.
  Object.keys(out).forEach((k) => out[k] === undefined && delete out[k]);
  return out;
}

async function parceirosAcoes(body, uid, db, ctx) {
  const acao = body.acao;
  const doc = db.collection('bc_config').doc('parceiros');

  if (acao === 'parcerias_listar') {
    const c = (await doc.get()).data?.() || {};
    const lista = (Array.isArray(c.lista) ? c.lista.map(limpo).filter(Boolean) : []).filter((p) => p.ativo !== false);
    return [200, { parceiros: lista }];
  }
  if (acao === 'parcerias_todos') {
    if (!ehDonoDoApp(ctx)) return [403, { error: 'Só o dono vê a lista completa.' }];
    const c = (await doc.get()).data?.() || {};
    return [200, { parceiros: Array.isArray(c.lista) ? c.lista.map(limpo).filter(Boolean) : [] }];
  }
  if (acao === 'parcerias_salvar') {
    if (!ehDonoDoApp(ctx)) return [403, { error: 'Só o dono mexe nas parcerias.' }];
    const lista = Array.isArray(body.lista) ? body.lista.map(limpo).filter(Boolean).slice(0, 50) : [];
    await doc.set({ lista });
    return [200, { ok: true, parceiros: lista }];
  }
  return null;
}

module.exports = { parceirosAcoes, limpo };
