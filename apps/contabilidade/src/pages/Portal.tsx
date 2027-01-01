import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import useLoja from '../../../../src/lib/usar.ts';
import { relatorio } from '../../../../src/lib/dados.js';
import { dinheiro, dataCurta } from '../../../../src/lib/formato.js';

export default function Portal() {
  const { id } = useParams();
  const { empresas } = useLoja();
  const empresa = empresas().find((e: any) => e.id === id);

  if (!empresa) {
    return <div className=\"p-8 text-center text-foreground-500\">Empresa não encontrada.</div>;
  }

  const hoje = new Date();
  const rel = relatorio(empresa.id, hoje.getFullYear(), hoje.getMonth() + 1);

  return (
    <div className=\"max-w-4xl mx-auto p-6 space-y-8\">
      <header className=\"border-b border-foreground-200 pb-6\">
        <h1 className=\"text-3xl font-bold text-foreground-950\">Portal {empresa.nome}</h1>
        <p className=\"text-foreground-500\">Regime: {empresa.regime === 'simples' ? 'Simples Nacional' : 'Lucro Presumido'}</p>
      </header>

      <div className=\"grid grid-cols-1 md:grid-cols-3 gap-6\">
        <div className=\"bg-background border border-foreground-200 p-6 rounded-xl shadow-xs\">
          <h3 className=\"text-sm font-medium text-foreground-500\">Receitas (Mês)</h3>
          <p className=\"text-2xl font-bold text-emerald-600\">{dinheiro(rel.receitas)}</p>
        </div>
        <div className=\"bg-background border border-foreground-200 p-6 rounded-xl shadow-xs\">
          <h3 className=\"text-sm font-medium text-foreground-500\">Despesas (Mês)</h3>
          <p className=\"text-2xl font-bold text-rose-600\">{dinheiro(rel.despesas)}</p>
        </div>
        <div className=\"bg-background border border-foreground-200 p-6 rounded-xl shadow-xs\">
          <h3 className=\"text-sm font-medium text-foreground-500\">Imposto Estimado</h3>
          <p className=\"text-2xl font-bold text-foreground-950\">{dinheiro(rel.impostoEstimado)}</p>
        </div>
      </div>

      <div className=\"bg-background border border-foreground-200 p-6 rounded-xl shadow-xs\">
        <h2 className=\"text-lg font-semibold text-foreground-950 mb-4\">Documentos</h2>
        <div className=\"p-8 border-2 border-dashed border-foreground-200 rounded-lg text-center text-foreground-400\">
          Funcionalidade de envio de documentos em breve.
        </div>
      </div>
    </div>
  );
}
