
export function calcularStatus(item, agoraIso = new Date().toISOString()) {
  if (!item.ultima_execucao) return 'vermelho';
  const agora = new Date(agoraIso).getTime();
  const ultimaVez = new Date(item.ultima_execucao).getTime();
  const diffHoras = (agora - ultimaVez) / (1000 * 60 * 60);

  if (item.id === 'rotina' && diffHoras > 12) return 'vermelho';
  if (item.id === 'pluggy' && diffHoras > 36) return 'vermelho';
  if (item.id === 'cotacoes' && diffHoras > 24) return 'vermelho';
  if (item.id === 'notificacao' && diffHoras > 72) return 'vermelho';
  
  if (diffHoras > 12) return 'amarelo';
  return 'verde';
}
