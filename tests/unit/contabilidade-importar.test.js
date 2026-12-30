
import { strictEqual, ok } from 'node:assert';
import { lerArquivoExtrato } from '../../src/lib/importar.js';

// Teste de importação de CSV simples
const csvFixture = `data,descricao,valor
01/01/2024,Venda,100.00
02/01/2024,Pagamento,-50.00`;

const csvResultado = await lerArquivoExtrato(csvFixture);
strictEqual(csvResultado.length, 2);
strictEqual(csvResultado[0].valor, 100);
strictEqual(csvResultado[1].valor, -50);

// Teste de formato desconhecido
const desconhecidoResultado = await lerArquivoExtrato("arquivo-invalido-12345");
ok(!desconhecidoResultado.ok);
strictEqual(desconhecidoResultado.status, 'erro');
