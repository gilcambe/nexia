import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { lancamentosDaEmpresa } from '../../../src/lib/contabilidade';
import { empresas } from '../../../src/lib/dados';

export default function Lancamentos({ empresaId }: { empresaId: string }) {
  const navigate = useNavigate();
  const [lista, setLista] = useState([]);
  const [empresa, setEmpresa] = useState<any>(null);

  useEffect(() => {
    const carregar = async () => {
      const todasEmpresas = await empresas();
      const emp = todasEmpresas.find((e: any) => e.id === empresaId);
      setEmpresa(emp);
      // Aqui você carregaria os lançamentos reais; mantendo simples para o exemplo
    };
    carregar();
  }, [empresaId]);

  return (
    <div className=\"p-6\">
      <h1 className=\"text-2xl font-bold mb-4\">Lançamentos</h1>
      <button
        onClick={() => navigate(`/portal/${empresaId}`)}
        className=\"bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition\"
      >
        Abrir portal do cliente
      </button>
      {/* Restante da tabela de lançamentos */}
    </div>
  );
}
