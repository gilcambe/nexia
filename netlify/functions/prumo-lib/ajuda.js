'use strict';
/**
 * Kernex Finance, fase 15 (lado do usuário): aba Ajuda, LGPD e limite de leituras por plano.
 * - Mensagens usuário↔administração em prumo_users/{uid}/mensagens.
 * - Exportar e apagar MEUS dados (só do próprio uid; nunca de outra pessoa).
 * - Autorizar o suporte por um prazo (acesso excepcional), sempre registrado em auditoria.
 * - Limite de leituras de documento/print por mês, conforme o plano que o master define.
 * - Captura de faturas/boletos por e-mail (Cloudflare Email Routing):
 *   código pessoal por pessoa (só o hash fica no banco) e endereço
 *   fatura+<codigo>@kernex.com.br.
 */
const crypto = require('crypto');

const COLECOES = ['auditoria', 'conversa', 'mei', 'notas', 'mei_receitas', 'mei_das', 'vales', 'lotes', 'carteira', 'cartoes', 'cofres', 'conexoes', 'config', 'contas', 'dividas', 'dividendos', 'gastos', 'historico', 'holerites',
  'lancamentos', 'lancamentos_arquivados', 'limites', 'listas', 'milhas_compras', 'milhas_promos', 'objetivos', 'orcamento', 'pontos', 'mensagens', 'auditoria',
  'documentos', 'investimentos', 'familia', 'impostos', 'alertas', 'bancos', 'milhas', 'pagamentos', 'folhas_ponto', 'viagens', 'robos', 'robos_disparos', 'aposentadoria', 'scores', 'cortes_status', 'lixeira', 'horas_clientes', 'horas_sessoes', 'carteira_evolucao', 'leiloes', 'leiloes_vendidos', 'cofres_moeda', 'cashback_regras', 'cupons', 'promos_cartao', 'afiliado_cliques', 'vendas_itens', 'desafios', 'voos_rotas', 'emails_fatura'];
const PLANOS = { gratis: 60, pro: 600, master: Infinity };
const texto = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Conta uma leitura (doc_ler/ler_print) no mês; recusa se passou do limite do plano. */
async function contarLeitura(base, agoraIso, n = 1, master = false) {
  const mes = agoraIso.slice(0, 7);
  const [u, s] = await Promise.all([base.get(), base.collection('config').doc('uso').get()]);
  if (!u || !u.exists) await base.set({ plano: 'gratis', criado_em: agoraIso });
  const plano = master ? 'master' : (u && u.exists && u.data() && u.data().plano) || 'gratis';
  const limite = PLANOS[plano] != null ? PLANOS[plano] : PLANOS.gratis;
  const atual = s && s.exists && s.data() && s.data().mes === mes ? Number(s.data().leituras) || 0 : 0;
  if (atual + n > limite) return { ok: false, plano, limite, usadas: atual };
  await base.collection('config').doc('uso').set({ mes, leituras: atual + n, atualizado_em: agoraIso });
  return { ok: true, plano, limite, usadas: atual + n };
}
const msgLimite = (r) => `Você já usou as ${r.limite} leituras do plano ${r.plano} neste mês. Fale com a gente na aba Ajuda para aumentar.`;

const CODIGO_TAMANHO = 32;
const HASH_TAMANHO = 64;
const DOMINIO_FATURA = 'kernex.com.br';
const PREFIXO_FATURA = 'fatura+';

/** Gera o código secreto de uma pessoa (32 chars hex). Só o hash vai ao banco. */
function gerarCodigoEnderecoFatura(uid) {
  if (uid == null || typeof uid !== 'string') throw new TypeError('uid deve ser uma string nao vazia');
  return crypto.randomBytes(CODIGO_TAMANHO / 2).toString('hex').slice(0, CODIGO_TAMANHO);
}

/** Hash sha256 (64 chars hex) do codigo da fatura. */
function gerarHashCodigoFatura(codigo) {
  if (typeof codigo !== 'string') throw new TypeError('codigo deve ser uma string');
  return crypto.createHash('sha256').update(codigo).digest('hex');
}

/** Confere se o codigo bate com o hash (rejeita hash invalido). */
function validarCodigoFatura(codigo, hash) {
  if (typeof codigo !== 'string' || typeof hash !== 'string') return false;
  if (hash.length !== HASH_TAMANHO || !/^[0-9a-f]{64}$/.test(hash)) return false;
  return gerarHashCodigoFatura(codigo) === hash;
}

/** Endereço pessoal de captura: fatura+<codigo>@kernex.com.br. */
function gerarEnderecoFatura(codigo) {
  if (typeof codigo !== 'string' || codigo.length !== CODIGO_TAMANHO) throw new RangeError('codigo deve ter 32 caracteres');
  return `${PREFIXO_FATURA}${codigo}@${DOMINIO_FATURA}`;
}

async function agirAjuda(acao, body, c) {
  if (!['ajuda_enviar', 'ajuda_listar', 'meus_dados_exportar', 'meus_dados_apagar', 'suporte_autorizar', 'meu_plano'].includes(acao)) return null;
  const { base, listar, agoraIso } = c;
  const auditar = (evento, extra = {}) => base.collection('auditoria').doc(novoId()).set({ evento, em: agoraIso, ...extra });
  switch (acao) {
    case 'ajuda_enviar': {
      const t = texto(body.texto, 1500);
      if (!t) return [400, { error: 'Escreva sua mensagem.' }];
      const id = novoId();
      const u = await base.get(); if (!u || !u.exists) await base.set({ plano: 'gratis', criado_em: agoraIso });
      await base.collection('mensagens').doc(id).set({ de: 'usuario', texto: t, em: agoraIso, status: 'aberta' });
      return [200, { ok: true, id }];
    }
    case 'ajuda_listar': {
      const [msgs, sup] = await Promise.all([listar(base.collection('mensagens')), base.collection('config').doc('suporte').get()]);
      const ate = sup && sup.exists && sup.data() ? sup.data().ate || null : null;
      return [200, { mensagens: msgs.sort((a, b) => String(a.em).localeCompare(String(b.em))), suporte_ate: ate && ate > agoraIso ? ate : null }];
    }
    case 'meus_dados_exportar': {
      const colecoes = {};
      for (const n of COLECOES) { const l = await listar(base.collection(n)); if (l.length) colecoes[n] = l; }
      await auditar('exportou_dados');
      await base.collection('config').doc('backup').set({ ultimo: agoraIso }); // F08: lembrete de 7 em 7 dias no Início
      return [200, { exportado_em: agoraIso, app: 'Kernex Finance', colecoes }];
    }
    case 'meus_dados_apagar': {
      if (body.confirmacao !== 'APAGAR') return [400, { error: 'Para apagar tudo, escreva APAGAR.' }];
      let apagados = 0;
      // Dono 03/12: o link de captura das notificações fica numa coleção global (pelo hash): apaga junto.
      try { const cap = await base.collection('config').doc('captura').get(); const h = cap && cap.exists && cap.data() && cap.data().hash; if (h) await c.deps.db().collection('prumo_captura').doc(h).delete(); } catch { /* segue */ }
      for (const n of COLECOES) {
        const col = base.collection(n);
        for (const d of await listar(col)) { await col.doc(d.id).delete(); apagados++; }
      }
      if (typeof base.delete === 'function') await base.delete().catch(() => {});
      return [200, { ok: true, apagados }];
    }
    case 'suporte_autorizar': {
      const horas = Number(body.horas);
      if (![0, 24, 72].includes(horas)) return [400, { error: 'Escolha 24 horas, 72 horas ou cancelar.' }];
      const ate = horas ? new Date(Date.parse(agoraIso) + horas * 3600e3).toISOString() : null;
      await base.collection('config').doc('suporte').set({ ate, em: agoraIso });
      await auditar(horas ? 'autorizou_suporte' : 'cancelou_suporte', { ate });
      return [200, { ok: true, suporte_ate: ate }];
    }
    case 'meu_plano': {
      const [u, s] = await Promise.all([base.get(), base.collection('config').doc('uso').get()]);
      if (!u || !u.exists) await base.set({ plano: 'gratis', criado_em: agoraIso });
      const plano = (u && u.exists && u.data() && u.data().plano) || 'gratis';
      const mes = agoraIso.slice(0, 7);
      const usadas = s && s.exists && s.data() && s.data().mes === mes ? Number(s.data().leituras) || 0 : 0;
      return [200, { plano, limite: PLANOS[plano] === Infinity ? null : PLANOS[plano], usadas }];
    }
  }
  return null;
}
module.exports = { agirAjuda, contarLeitura, msgLimite, COLECOES, PLANOS, gerarCodigoEnderecoFatura, gerarHashCodigoFatura, validarCodigoFatura, gerarEnderecoFatura };
