
import { test } from 'node:test';
import assert from 'node:assert';
import { lerArquivoExtrato } from '../../src/lib/importar.js';

test('Testar importação de arquivo', async () => {
  // Simular um arquivo (blob ou similar dependendo do ambiente de teste)
  // Para este teste, vamos assumir que lerArquivoExtrato trata o objeto File/Blob
  
  // Teste de formato desconhecido
  try {
    const arquivoErrado = new File(['conteudo invalido'], 'teste.txt', { type: 'text/plain' });
    await lerArquivoExtrato(arquivoErrado);
    assert.fail('Deveria ter lançado erro para formato desconhecido');
  } catch (e) {
    assert.strictEqual(e.message, 'Formato de arquivo não suportado');
  }
});
