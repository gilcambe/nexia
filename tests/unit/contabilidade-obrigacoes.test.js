
import { obrigacoesDoMes } from '../lib/obrigacoes';
import { useLoja } from '../../../src/lib/usar';

export function ObrigacoesDoMesTest() {
  const simples = obrigacoesDoMes('simples', 2023, 10);
  const presumido = obrigacoesDoMes('presumido', 2023, 10);

  if (simples.some(o => !o.vencimento.startsWith('2023-10'))) throw new Error('Simples data errada');
  if (presumido.some(o => !o.vencimento.startsWith('2023-10'))) throw new Error('Presumido data errada');

  if (!simples.find(o => o.nome === 'DAS')) throw new Error('Simples falta DAS');
  if (!presumido.find(o => o.nome === 'DARF IRPJ/CSLL')) throw new Error('Presumido falta DARF');
  
  console.log('Teste passou');
}
ObrigacoesDoMesTest();
