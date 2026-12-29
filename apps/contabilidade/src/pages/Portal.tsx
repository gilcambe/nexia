import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { empresa, relatorio } from '../../lib/dados';

export default function Portal() {
  const { id } = useParams<{ id: string }>();
  const [emp, setEmp] = useState<any>(null);
  const [data, setData] = useState<any>(null);
  const hoje = new Date();

  useEffect(() => {
    if (id) {
      const e = empresa(id);
      setEmp(e);
      if (e) {
        setData(relatorio(id, hoje.getFullYear(), hoje.getMonth() + 1));
      }
    }
  }, [id]);

  if (!emp) return <div className=\"p-8\">Empresa não encontrada.</div>;

  return (
    <div className=\"min-h-screen bg-gray-50 p-6\">
      <header className=\"mb-8\">
        <h1 className=\"text-2xl font-bold text-gray-900\">Portal do Cliente</h1>
        <p className=\"text-gray-600\">{emp.nome} - {emp.regime === 'presumido' ? 'Lucro Presumido' : 'Simples Nacional'}</p>
      </header>

      <section className=\"grid grid-cols-1 md:grid-cols-2 gap-6 mb-8\">
        <div className=\"bg-white p-6 rounded-lg shadow-sm border border-gray-200\">
          <h2 className=\"text-lg font-semibold mb-4\">Resumo Mensal</h2>
          {data ? (
            <div className=\"space-y-2\">
              <p>Receitas: R$ {data.receitas.toFixed(2)}</p>
              <p>Despesas: R$ {data.despesas.toFixed(2)}</p>
              <p className=\"font-bold\">Saldo: R$ {data.saldo.toFixed(2)}</p>
            </div>
          ) : <p>Carregando resumo...</p>}
        </div>

        <div className=\"bg-white p-6 rounded-lg shadow-sm border border-gray-200\">
          <h2 className=\"text-lg font-semibold mb-4\">Documentos</h2>
          <div className=\"p-4 border-2 border-dashed border-gray-300 rounded text-center text-gray-500\">
            Em breve
          </div>
        </div>
      </section>
    </div>
  );
}
