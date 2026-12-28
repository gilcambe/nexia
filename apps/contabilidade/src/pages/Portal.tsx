import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { empresas, lancamentos, relatorio } from '@/lib/dados';
import { dinheiro } from '@/lib/formato';

export const Portal: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const empresa = empresas().find((e) => e.id === id);
  const [data] = useState({ ano: new Date().getFullYear(), mes: new Date().getMonth() + 1 });

  if (!empresa) {
    return <div className=\"p-8 text-center text-red-500\">Empresa não encontrada.</div>;
  }

  const rel = relatorio(empresa.id, data.ano, data.mes);

  return (
    <div className=\"min-h-screen bg-gray-50 p-6\">
      <header className=\"mb-8 border-b pb-4\">
        <h1 className=\"text-2xl font-bold text-gray-900\">Portal do Cliente: {empresa.nome}</h1>
        <p className=\"text-sm text-gray-600\">Regime: {empresa.regime === 'presumido' ? 'Lucro Presumido' : 'Simples Nacional'}</p>
      </header>

      <section className=\"grid gap-6 md:grid-cols-3\">
        <div className=\"rounded-lg bg-white p-6 shadow-sm border\">
          <h2 className=\"text-sm font-medium text-gray-500\">Receitas</h2>
          <p className=\"text-2xl font-bold text-green-600\">{dinheiro(rel.receitas)}</p>
        </div>
        <div className=\"rounded-lg bg-white p-6 shadow-sm border\">
          <h2 className=\"text-sm font-medium text-gray-500\">Despesas</h2>
          <p className=\"text-2xl font-bold text-red-600\">{dinheiro(rel.despesas)}</p>
        </div>
        <div className=\"rounded-lg bg-white p-6 shadow-sm border\">
          <h2 className=\"text-sm font-medium text-gray-500\">Imposto Estimado</h2>
          <p className=\"text-2xl font-bold text-blue-600\">{dinheiro(rel.impostoEstimado)}</p>
        </div>
      </section>

      <section className=\"mt-8 rounded-lg bg-white p-6 shadow-sm border\">
        <h2 className=\"text-lg font-bold mb-4\">Documentos</h2>
        <p className=\"text-gray-500 italic\">Funcionalidade de envio de documentos em breve.</p>
      </section>
    </div>
  );
};
