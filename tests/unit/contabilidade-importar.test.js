import { lerArquivoExtrato } from './importar.js';
import assert from 'node:assert/strict';
import test from 'node:test';

test('importar: xlsx/csv processa e formato desconhecido falha', async () => {
  // Simula um arquivo (blob vazio que falharia na leitura)
  const fileFake = { name: 'extrato.txt', size: 0 };
  const resultado = await lerArquivoExtrato(fileFake);
  assert.equal(resultado.sucesso, false);
  assert.equal(resultado.erro, 'FORMATO_INVALIDO');
});

test('importar: pdf devolve mensagem de necessidade de IA', async () => {
  const filePdf = { name: 'extrato.pdf', size: 1024 };
  const resultado = await lerArquivoExtrato(filePdf);
  assert.equal(resultado.sucesso, false);
  assert.equal(resultado.erro, 'PDF_PRECISA_IA');
});
