#!/usr/bin/env node
'use strict';
// Fotos e link Shopee dos produtos da Loja do Body Coach.
//   node afiliados/fotos-loja.js --dados <pasta>
// Para cada termo de busca do catálogo (lojaCatalogo/loja/lojaDestaques), pega na API oficial de afiliados
// da Shopee o produto mais vendido: foto, preço e link de afiliado. Grava <dados>/fotos-loja.json
// (branch "afiliados-dados"), que o Worker serve ao app. Só lê: não posta em rede nenhuma.
// Os logs do Actions são públicos: nunca escreve segredo.
const fs = require('node:fs');
const path = require('node:path');
const { criarShopee } = require('./lib/shopee');

const RAIZ = path.join(__dirname, '..', 'apps', 'body-coach', 'src', 'lib', 'ferramentas');
const ARQUIVOS = ['loja.ts', 'lojaCatalogo.ts', 'lojaCatalogo2.ts', 'lojaDestaques.ts'];
const POR_RODADA = 1000; // todos os termos; o prazo da rodada é que limita
const VALIDADE = 7 * 24 * 3600 * 1000; // foto/preço com mais de 7 dias é buscada de novo

/** Termos de busca escritos no catálogo: `busca: '...'` e o 2º texto de `['Nome', 'busca', ...]`. */
function termosDoCatalogo(textos) {
  const termos = new Set();
  for (const t of textos) {
    for (const m of t.matchAll(/busca: '([^']+)'/g)) termos.add(m[1]);
    for (const m of t.matchAll(/\[\s*'[^']+',\s*'([^']+)'/g)) termos.add(m[1]);
  }
  return [...termos].map((x) => x.trim()).filter((x) => x.length >= 3 && x.length <= 80);
}

/** Primeiro os termos sem foto, depois os mais velhos; no máximo `limite`. */
function escolherTermos(termos, itens, agora, limite = POR_RODADA) {
  const idade = (t) => (itens[t] ? agora - Date.parse(itens[t].em || 0) : Infinity);
  return termos.filter((t) => idade(t) > VALIDADE).sort((a, b) => idade(b) - idade(a)).slice(0, limite);
}

// A Shopee devolve "System Error" (10000) quando os pedidos vêm rápido demais: espera e tenta de novo (até 2 vezes).
async function comNovaTentativa(fn, pausa) {
  for (let i = 0; ; i++) {
    try { return await fn(); } catch (e) {
      if (i >= 2 || !e || String(e.codigo) !== '10000') throw e;
      if (pausa) await new Promise((r) => setTimeout(r, pausa * 5 * (i + 1)));
    }
  }
}

const https = (u) => (typeof u === 'string' && /^https:\/\//.test(u) ? u : '');

// prazo: para sozinho antes do limite do Actions (a API da Shopee às vezes demora); grava a cada foto achada.
// Preço que caiu (aviso nos itens salvos): só compara o MESMO produto (mesmo título); outro produto não conta.
function novoItem(velho, p, agora) {
  const titulo = String(p.titulo).slice(0, 120);
  const preco = Number(p.preco) > 0 ? Number(p.preco) : null;
  const mesmo = velho && velho.titulo === titulo;
  const precoAntes = mesmo && velho.preco && preco && velho.preco !== preco ? velho.preco : (mesmo ? velho.precoAntes || null : null);
  const desconto = Number(p.desconto) > 0 && Number(p.desconto) < 100 ? Math.round(Number(p.desconto)) : null;
  return { imagem: https(p.imagem), link: https(p.link), preco, precoAntes, desconto, titulo, em: new Date(agora).toISOString() };
}

// Busca mais curta para quando a busca completa não acha nada: sem números/medidas, no máximo 3 palavras.
function buscaCurta(t) {
  const p = String(t).split(/\s+/).filter((w) => w && !/\d/.test(w) && !/^(de|da|do|com|para|e)$/i.test(w));
  const c = p.slice(0, 3).join(' ');
  return c && c !== t ? c : '';
}

// Ordem das tentativas: a busca completa, a curta (3 palavras) e, por fim, 2 palavras.
// Nunca 1 palavra só nem começo genérico ("livro", "kit"...): traria produto que não é o do catálogo.
const GENERICAS = /^(livro|kit|bola|barra|faixa|rolo|caixa|tapete|banda|prancha|paralelas?|despertador|vale|shot|creme|marreta|carrinho|halter|pochete|timer|chinelo|sapatilha|polaina|coleira|espaldar)$/i;
function buscasDe(t) {
  const out = [t];
  const c = buscaCurta(t);
  if (c) out.push(c);
  const p = String(c || t).split(/\s+/);
  if (p.length > 2) out.push(p.slice(0, 2).join(' '));
  return [...new Set(out)].filter((q) => q.split(/\s+/).length > 1 || !GENERICAS.test(q));
}

// Dono 14/12/2026: "sempre mostre a imagem". Rodada longa (o agendamento do GitHub falha muito), 3 buscas ao mesmo tempo.
async function rodar({ dados, shopee, agora = Date.now(), pausa = 1000, log = console.log, prazo = 45 * 60 * 1000, relogio = Date.now, juntos = 3 }) {
  const inicio = relogio();
  const arq = path.join(dados, 'fotos-loja.json');
  let atual = { itens: {} };
  try { atual = JSON.parse(fs.readFileSync(arq, 'utf8')); } catch { /* primeira vez */ }
  const itens = atual.itens && typeof atual.itens === 'object' ? atual.itens : {};
  const termos = termosDoCatalogo(ARQUIVOS.map((f) => fs.readFileSync(path.join(RAIZ, f), 'utf8')));
  // Tira termos que saíram do catálogo.
  for (const t of Object.keys(itens)) if (!termos.includes(t)) delete itens[t];
  const fila = escolherTermos(termos, itens, agora);
  let ok = 0, falhas = 0;
  fs.mkdirSync(dados, { recursive: true });
  const gravar = () => fs.writeFileSync(arq, JSON.stringify({ atualizado: new Date(agora).toISOString(), itens }, null, 1) + '\n');
  const achar = async (palavra) => {
    const [p] = await comNovaTentativa(() => shopee.buscar({ palavra, ordem: 2, limite: 1 }), pausa);
    return p && https(p.imagem) && https(p.link) ? p : null;
  };
  let prazoAcabou = false;
  let proximo = 0;
  const trabalhador = async () => {
    while (proximo < fila.length) {
      if (relogio() - inicio > prazo) { prazoAcabou = true; return; }
      const t = fila[proximo++];
      try {
        let p = null;
        for (const q of buscasDe(t)) { p = await achar(q); if (p) break; }
        if (p) { itens[t] = novoItem(itens[t], p, agora); ok++; gravar(); }
        else falhas++;
      } catch (e) {
        falhas++;
        if (e && e.codigo === 'SEM_CHAVE') throw e;
        log(`- ${t}: ${e && e.codigo ? e.codigo : 'erro'}`);
      }
      if (pausa) await new Promise((r) => setTimeout(r, pausa));
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, juntos) }, trabalhador));
  if (prazoAcabou) log('Prazo da rodada acabou; o resto fica para a próxima.');
  gravar();
  log(`Fotos da loja: ${termos.length} termos, ${Object.keys(itens).length} com foto; nesta rodada ${ok} ok, ${falhas} sem resultado.`);
  return { termos: termos.length, comFoto: Object.keys(itens).length, ok, falhas };
}

if (require.main === module) {
  const i = process.argv.indexOf('--dados');
  const dados = i >= 0 ? process.argv[i + 1] : 'dados';
  const { SHOPEE_APP_ID, SHOPEE_SECRET } = process.env;
  if (!SHOPEE_APP_ID || !SHOPEE_SECRET) { console.log('Shopee: faltam SHOPEE_APP_ID e SHOPEE_SECRET.'); process.exit(1); }
  rodar({ dados, shopee: criarShopee({ appId: SHOPEE_APP_ID, segredo: SHOPEE_SECRET }) })
    .catch((e) => { console.log(`Falhou: ${e && e.codigo ? e.codigo : 'erro'}`); process.exit(1); });
}

module.exports = { termosDoCatalogo, escolherTermos, rodar, buscaCurta, buscasDe, novoItem };
