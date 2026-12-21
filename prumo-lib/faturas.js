'use strict';

/**
 * Kernex Finance: Processamento de faturas e boletos recebidos por e-mail.
 * Integração com Email Routing (Cloudflare).
 */

const { doc_ler } = require('./documentos');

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

  // Gravação no Firestore (exemplo)
  if (!global.db || !global.db.collection) throw new Error('Banco de dados não configurado');
  const ref = await global.db.collection('faturas').add(fatura);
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
    // Validação se é boleto ou fatura (doc.tipo)
    await fatura_gravar(doc, { usuarioId });
  } catch (e) {
    if (/senha|password/i.test(e.message)) {
      console.warn('PDF protegido por senha, requer ação do usuário.');
      // Opcional: registrar falha de leitura no banco para exibir na tela do usuário
    }
    throw e;
  }
}

module.exports = {
  fatura_gravar,
  processarEmailFatura
};
