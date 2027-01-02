const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

// Importa o handler que será testado
const automatico = require('../../prumo-lib/automatico');

// Mock simples para a dependência de gravação de fatura/ boleto
const dbMock = {
  faturas: [],
  boletos: [],
  // Simula a função que grava fatura
  fatura_gravar: function (dados) {
    this.faturas.push(dados);
    return { status: 'ok' };
  },
  // Simula a função que grava boleto
  boleto_gravar: function (dados) {
    this.boletos.push(dados);
    return { status: 'ok' };
  },
  // Simula verificação de código já processado
  processados: new Set(),
  marcarProcessado: function (id) { this.processados.add(id); },
  jaProcessado: function (id) { return this.processados.has(id); }
};

// Helper para criar um email fixture
function criarEmail({ id, codigo, assunto, pdfBase64 }) {
  return {
    id, // identificador único do email (usado para deduplicação)
    from: 'bank@example.com',
    to: `fatura+${codigo}@kernex.com.br`,
    subject: assunto,
    // corpo simplificado, apenas para teste de fallback (não usado aqui)
    text: 'Email de teste',
    // anexos simulados como array de objetos { filename, content (base64) }
    attachments: [{ filename: 'fatura.pdf', content: pdfBase64 }]
  };
}

describe('automatico.email handler', async () => {
  // Caso comum: email válido com PDF cria fatura
  await test('processa email com PDF válido', async () => {
    const email = criarEmail({
      id: 'email-001',
      codigo: 'ABC123',
      assunto: 'Sua fatura',
      pdfBase64: Buffer.from('%PDF-1.4\n...').toString('base64')
    });

    const resultado = await automatico.email(email, dbMock);
    assert.strictEqual(resultado, 'ok');
    // Verifica que a fatura foi gravada
    assert.strictEqual(dbMock.faturas.length, 1);
    const f = dbMock.faturas[0];
    assert.ok(f.valor > 0, 'valor positivo');
    assert.ok(f.vencimento instanceof Date, 'vencimento é data');
  });

  // Caso de borda: email com código desconhecido deve ser ignorado
  await test('ignora email com código desconhecido', async () => {
    const email = criarEmail({
      id: 'email-002',
      codigo: 'CODIGO_INEXISTENTE',
      assunto: 'Fatura',
      pdfBase64: Buffer.from('%PDF-1.4\n...').toString('base64')
    });

    const resultado = await automatico.email(email, dbMock);
    assert.strictEqual(resultado, 'ignored');
    // Nenhuma nova fatura nem boleto deve ser criado
    assert.strictEqual(dbMock.faturas.length, 1);
    assert.strictEqual(dbMock.boletos.length, 0);
  });

  // Entrada inválida: mesmo email recebido duas vezes não deve duplicar
  await test('não duplica fatura ao receber o mesmo email duas vezes', async () => {
    const email = criarEmail({
      id: 'email-003',
      codigo: 'ABC123',
      assunto: 'Sua fatura',
      pdfBase64: Buffer.from('%PDF-1.4\n...').toString('base64')
    });

    // Primeiro processamento – deve criar fatura
    const r1 = await automatico.email(email, dbMock);
    assert.strictEqual(r1, 'ok');
    const totalAposPrimeiro = dbMock.faturas.length;

    // Segundo processamento – deve ser ignorado
    const r2 = await automatico.email(email, dbMock);
    assert.strictEqual(r2, 'ignored');
    assert.strictEqual(dbMock.faturas.length, totalAposPrimeiro, 'não adiciona nova fatura');
  });
});
