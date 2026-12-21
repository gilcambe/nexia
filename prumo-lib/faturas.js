'use strict';

/**
 * Kernex Finance: Processamento de faturas e boletos recebidos por e-mail.
 * Integração com Email Routing (Cloudflare).
 */

const { doc_ler } = require('./documentos'); // Ajustar conforme estrutura real

async function fatura_gravar(dados, { usuarioId }) {
  // Lógica de gravação de fatura/boleto conforme definido em finance-fatura-total.test.js
  console.log('Gravando fatura:', dados);
  // Implementação pendente: validar e gravar
  return { success: true };
}

async function processarEmailFatura(emailRaw, usuarioId) {
  // 1. Extrair anexo PDF ou corpo do e-mail
  // 2. Tentar ler com doc_ler
  // 3. Se for boleto, vira lançamento futuro; se fatura, vira conta a pagar
  // 4. Marcar como "conferir"
  // 5. Tratar erro de senha (avisar)
  
  try {
    const doc = await doc_ler(emailRaw); 
    await fatura_gravar(doc, { usuarioId });
  } catch (e) {
    if (e.message.includes('senha')) {
      // Registrar pendência no banco para o usuário saber
      console.warn('PDF com senha:', e.message);
    }
    throw e;
  }
}

module.exports = {
  fatura_gravar,
  processarEmailFatura
};
