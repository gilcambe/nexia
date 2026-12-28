
import { sugerirConta, aprender } from './classificacao.js';

export function testarContabilidade() {
  const regras = [{ palavraChave: 'salário', conta: '1.2.3', categoria: 'Folha' }];
  const historico = [];

  // Teste 1: Regra
  const sugestao1 = sugerirConta({ contraparte: 'Empresa X', descricao: 'Pagamento salário' }, historico, regras);
  console.assert(sugestao1.conta === '1.2.3', 'Falhou regra salário');

  // Teste 2: Histórico
  aprender(historico, { contraparte: 'ACME', descricao: 'Compra', conta: '5.1.1', categoria: 'Despesa' });
  const sugestao2 = sugerirConta({ contraparte: 'ACME', descricao: 'Compra' }, historico, regras);
  console.assert(sugestao2.conta === '5.1.1', 'Falhou histórico ACME');

  // Teste 3: Sem nada
  const sugestao3 = sugerirConta({ contraparte: 'Desconhecido', descricao: '?' }, historico, regras);
  console.assert(sugestao3.confianca === 0.1, 'Falhou confiança baixa');
  
  console.log('Testes unitários de classificação passaram!');
}
