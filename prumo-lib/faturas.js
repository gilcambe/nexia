'use strict';

/**
 * Kernex Finance: Processamento de faturas e boletos recebidos por e-mail.
 * Integração com Email Routing (Cloudflare).
 */

const { doc_ler } = require('./documentos'); // Ajustar conforme estrutura real

async function fatura_gravar(dados, { usuarioId }) {
  // Validação básica e persistência (adaptar conforme esquema do firestore/D1)
  if (!dados || !dados.valor || !dados.vencimento) throw new Error('Dados incompletos da fatura');
  
  // Exemplo de estrutura gravada com status "conferir"
  const fatura = {
    ...dados,
    status: 'conferir',
    criado_em: new Date().toISOString(),
    usuarioId
  };

  // Aqui entraria a chamada ao banco (ex: db.collection('faturas').add(fatura))
  console.log('Fatura gravada com sucesso:', fatura);
  return { success: true, id: 'temp_id' };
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
