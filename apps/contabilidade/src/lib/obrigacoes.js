/**
 * Lógica de obrigações contábeis.
 * Puro ESM.
 */
import { obrigacoesDoMes as baseObrigacoes } from './contabilidade.js';

export { baseObrigacoes as obrigacoesDoMes };

export function statusObrigacao(feito, vencimento, hoje = new Date().toISOString().slice(0, 10)) {
  if (feito) return 'feito';
  if (vencimento < hoje) return 'vencido';
  return 'a-vencer';
}
