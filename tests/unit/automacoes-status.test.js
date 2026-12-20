const test = require('node:test');
const assert = require('node:assert');

test('Regra de status de automações', () => {
  const agora = new Date('2026-12-20T12:00:00Z');
  
  // Função de teste da regra (simulando a lógica que vai na tela/worker)
  const verificarStatus = (nome, ultimaExecucao) => {
    const diferencaMs = agora - new Date(ultimaExecucao);
    const diferencaHoras = diferencaMs / (1000 * 60 * 60);
    
    let status = 'verde';
    if (nome === 'rotina' && diferencaHoras > 12) status = 'vermelho';
    else if (nome === 'pluggy' && diferencaHoras > 36) status = 'vermelho';
    else if (nome === 'cotacao' && diferencaHoras > 24) status = 'vermelho';
    
    return status;
  };

  assert.strictEqual(verificarStatus('rotina', '2026-12-20T10:00:00Z'), 'verde');
  assert.strictEqual(verificarStatus('rotina', '2026-12-19T20:00:00Z'), 'vermelho');
  assert.strictEqual(verificarStatus('pluggy', '2026-12-18T12:00:00Z'), 'vermelho');
});
