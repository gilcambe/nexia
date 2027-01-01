import React from 'react';
import { useParams } from 'react-router-dom';
import { empresa, relatorio } from '../../../src/lib/dados.js';
import { dinheiro, MESES } from '../../../src/lib/formato.js';

export default function Portal() {
  const { id } = useParams<{ id: string }>();
  const emp = id ? empresa(id) : null;
  const hoje = new Date();
  const rel = emp ? relatorio(id!, hoje.getFullYear(), hoje.getMonth() + 1) : null;

  if (!emp) {
    return <div className=\"p-8 text-center text-foreground-500\">Empresa não encontrada.</div>;
  }

  return (
    <div className=\"max-w-4xl mx-auto p-6 space-y-8\">
      <header className=\"border-b border-foreground-200 pb-6\">
        <h1 className=\"text-3xl font-bold text-foreground-950\">{emp.nome}</h1>
        <p className=\"text-foreground-500\">Portal do Cliente - {emp.regime === 'simples' ? 'Simples Nacional' : 'Lucro Presumido'}</p>
      </header>

      <section className=\"grid grid-cols-1 md:grid-cols-3 gap-4\">
        <div className=\"bg-background p-4 rounded-xl border border-foreground-200 shadow-xs\">
          <p className=\"text-sm text-foreground-500\">Receitas ({MESES[hoje.getMonth()]})</p>
          <p className=\"text-2xl font-bold text-emerald-600\">{dinheiro(rel?.receitas || 0)}</p>
        </div>
        <div className=\"bg-background p-4 rounded-xl border border-foreground-200 shadow-xs\">
          <p className=\"text-sm text-foreground-500\">Despesas ({MESES[hoje.getMonth()]})</p>
          <p className=\"text-2xl font-bold text-rose-600\">{dinheiro(rel?.despesas || 0)}</p>
        </div>
        <div className=\"bg-background p-4 rounded-xl border border-foreground-200 shadow-xs\">
          <p className=\"text-sm text-foreground-500\">Saldo</p>
          <p className=\"text-2xl font-bold text-foreground-950\">{dinheiro(rel?.saldo || 0)}</p>
        </div>
      </section>

      <section className=\"bg-background p-6 rounded-xl border border-foreground-200 shadow-xs\">
        <h2 className=\"text-xl font-semibold text-foreground-950 mb-4\">Enviar Documento</h2>
        <div className=\"p-8 border-2 border-dashed border-foreground-200 rounded-xl text-center text-foreground-500\">
          <p>Funcionalidade de envio de documentos em breve.</p>
        </div>
      </section>
    </div>
  );
}
