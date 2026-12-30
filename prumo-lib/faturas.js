'use strict';

/**
 * Kernex Finance: Processamento de faturas e boletos recebidos por e-mail.
 * Integração com Email Routing (Cloudflare).
 */

const { doc_ler } = require('./documentos');
const { pessoa_pelo_hash } = require('./tenant');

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
  
  // Evitar duplicação: verifica se já existe uma entrada com esse identificador único
  if (doc.exists) {
    console.log('Fatura duplicada detectada, ignorando:', faturaId);
    return { success: true, id: doc.id, duplicado: true };
  }

  const lancamento = {
    ...dados,
    status: dados.tipo === 'boleto' ? 'futuro' : 'pendente',
    conferir: true,
    metodo_entrada: 'email',
    criado_em: new Date().toISOString(),
    usuarioId
  };

  await ref.set(lancamento);
  return { success: true, id: ref.id };
}

async function processarEmailFatura(emailRaw, usuarioId) {
  try {
    const doc = await doc_ler(emailRaw);
    if (!doc) throw new Error('Conteúdo do e-mail vazio ou não processável.');

    if (doc.protegidoPorSenha) {
      throw new Error('Este PDF tem senha. Abra no app do banco e tire um print da página.');
    }

    if (!doc.valor || !doc.vencimento) {
      throw new Error('Dados insuficientes (valor/vencimento não encontrados).');
    }

    return await fatura_gravar(doc, { usuarioId });
  } catch (e) {
    console.error('Erro no processamento da fatura via e-mail:', e.message);
    throw e;
  }
}

module.exports = {
  fatura_gravar,
  processarEmailFatura
};
