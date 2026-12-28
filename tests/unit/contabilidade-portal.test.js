import test from 'node:test';
import assert from 'node:assert';
import { empresa, salvarEmpresa, salvarLancamento, relatorio } from '../../src/lib/dados.js';

test('Portal de contabilidade exibe somente dados da empresa especificada e resumo correto', () => {
  const idEmpresa1 = 'emp_teste_' + Date.now();
  const idEmpresa2 = 'emp_outro_' + Date.now();

  salvarEmpresa({ id: idEmpresa1, nome: 'Empresa Alfa Ltda', regime: 'simples' });
  salvarEmpresa({ id: idEmpresa2, nome: 'Empresa Beta Ltda', regime: 'presumido' });

  salvarLancamento({ empresaId: idEmpresa1, tipo: 'receita', valor: 1000, data: '2026-10-01', descricao: 'Venda 1' });
  salvarLancamento({ empresaId: idEmpresa1, tipo: 'despesa', valor: 200, data: '2026-10-02', descricao: 'Custo 1' });
  salvarLancamento({ empresaId: idEmpresa2, tipo: 'receita', valor: 5000, data: '2026-10-01', descricao: 'Outra Venda' });

  const emp = empresa(idEmpresa1);
  assert.equal(emp.nome, 'Empresa Alfa Ltda');

  const rel = relatorio(idEmpresa1, 2026, 10);
  assert.equal(rel.receitas, 1000);
  assert.equal(rel.despesas, 200);
  assert.equal(rel.saldo, 800);
  assert.equal(rel.lancamentos.length, 2);
  assert(rel.lancamentos.every(l => l.empresaId === idEmpresa1));
});
