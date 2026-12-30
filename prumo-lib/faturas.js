'use strict';

/**
 * Kernex Finance: Processamento de faturas e boletos recebidos por e-mail.
 * Integração com Email Routing (Cloudflare).
 */

const { doc_ler } = require('./documentos');
// Tenant será buscado via contexto do worker ou injeção de dependência em tempo de execução.

async function fatura_gravar(dados, { usuarioId }) {
  // Validação básica e persistência (adaptar conforme esquema do firestore/D1)
  if (!dados || !dados.valor || !dados.vencimento) throw new Error('Dados incompletos da fatura');
  
  // Gravação no Firestore (identificador único para evitar duplicados)
  const base = (global.base && typeof global.base.collection === 'function') 
    ? global.base 
    : (global.db && typeof global.db.collection === 'function' ? global.db : null);
  
  if (!base) throw new Error('Banco de dados não configurado');

      const faturaId = dados.id_unico || `${dados.valor}-${dados.vencimento}-${usuarioId}`;
  const ref = base.collection('lancamentos').doc(faturaId);
  const doc = await ref.get();
  
  // Evitar duplicação: mesmo valor/data para o mesmo usuário
  if (doc.exists) return { success: true, id: doc.id, duplicado: true };

      const lancamento = {
    ...dados,
    status: 'pendente',
    conferir: true,
    metodo_entrada: 'email',
    criado_em: new Date().toISOString(),
    usuarioId
  };

  await ref.set(lancamento);
  return { success: true, id: ref.id };
}

async function processarEmailFatura(emailRaw, usuarioId) {
  // 1. Extrair anexo PDF ou corpo do e-mail
  // 2. Tentar ler com doc_ler
  // 3. Se for boleto, vira lançamento futuro; se fatura, vira conta a pagar
  // 4. Marcar como "conferir"
  // 5. Tratar erro de senha (avisar)
  
  try {
    const doc = await doc_ler(emailRaw);
    if (!doc) throw new Error('Falha ao processar o conteúdo do e-mail.');

    // Tratamento de PDF protegido por senha (avisar o usuário)
    // Nota: A lógica de "protegido por senha" precisa estar na implementação de doc_ler (prumo-lib/documentos.js)
    if (doc.protegidoPorSenha) {
        throw new Error('Este PDF tem senha. Abra no app do banco e tire um print da página.');
    }

    // Validação de dados mínimos antes de gravar
    // Se não houver valor ou vencimento, consideramos apenas como "não lido" ou "ignorado" se for lixo
    if (!doc.valor || !doc.vencimento) {
        // Log para auditoria mas não interrompe o fluxo se a lógica de detecção evoluir
        console.warn('E-mail recebido mas dados insuficientes para gravar fatura:', doc);
        throw new Error('Não foi possível extrair valor ou vencimento da fatura.');
    }

    // O ID único para evitar duplicados pode vir de dados bancários/fatura extraídos pelo doc_ler
    await fatura_gravar(doc, { usuarioId });
  } catch (e) {
    console.error('Erro no processamento da fatura:', e.message);
    throw e;
  }
}

module.exports = {
  fatura_gravar,
  processarEmailFatura
};
