
import { lerArquivoExtrato } from '../../src/lib/importar.js';
import assert from 'node:assert';

// Fixture de CSV simples
const csvConteudo = `2023-01-01;Pagamento Fornecedor;-100.00
2023-01-02;Receita Venda;200.00`;

// Teste de importação de CSV
const resultado = lerArquivoExtrato(csvConteudo);
assert.strictEqual(resultado.ok, true);
assert.strictEqual(resultado.movimentos.length, 2);
assert.strictEqual(resultado.movimentos[0].valor, -100.00);
assert.strictEqual(resultado.movimentos[1].valor, 200.00);

// Teste de formato PDF (ainda não implementado, deve retornar status de conferência)
const resultadoPdf = lerArquivoExtrato('%PDF-1.4...');
assert.strictEqual(resultadoPdf.status, 'precisa de conferência');

console.log('Teste de importação passou!');
