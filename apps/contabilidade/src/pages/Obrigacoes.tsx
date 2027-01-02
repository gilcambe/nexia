import React, { useState, useMemo } from 'react';
import { empresas, obrigacoesStatus, marcarObrigacaoFeita, marcarObrigacaoLembrar } from '../lib/dados';
import { obrigacoesDoMes } from '../lib/obrigacoes';
import { hoje } from '../../../src/lib/formato';

export default function Obrigacoes() {
  const [data, setData] = useState(new Date());
  const ano = data.getFullYear();
  const mes = data.getMonth() + 1;
  const statusObrigacoes = obrigacoesStatus();

  const todasEmpresas = empresas();
  
  const listaObrigacoes = useMemo(() => {
    const items = [];
    const hojeStr = hoje().slice(0, 10);
    
    todasEmpresas.forEach(emp => {
      const obrs = obrigacoesDoMes(emp.regime, ano, mes);
      obrs.forEach(obr => {
        const chave = `${emp.id}_${ano}_${mes}_${obr.nome}`;
        const st = statusObrigacoes[chave] || {};
        
        items.push({
          ...obr,
          chave,
          empresa: emp.nome,
          feito: !!st.feito,
          vencido: obr.vencimento < hojeStr && !st.feito
        });
      });
    });
    return items.sort((a, b) => a.vencimento.localeCompare(b.vencimento));
  }, [todasEmpresas, ano, mes, statusObrigacoes]);

  const toggleFeito = (chave, atual) => {
    marcarObrigacaoFeita(chave, !atual);
  };

  return (
    <div className="p-4 space-y-4">
      <h1 className="text-2xl font-bold">Agenda de Obrigações</h1>
      <div className="flex gap-2 items-center">
        <button onClick={() => setData(new Date(ano, mes - 2))} className="p-2 border rounded">&lt;</button>
        <span className="font-medium">{ano}/{String(mes).padStart(2, '0')}</span>
        <button onClick={() => setData(new Date(ano, mes))} className="p-2 border rounded">&gt;</button>
      </div>
      
      <div className="bg-white shadow rounded-lg overflow-hidden">
        {listaObrigacoes.length === 0 ? (
          <p className="p-4 text-gray-500">Nenhuma obrigação encontrada.</p>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-2">Empresa</th>
                <th className="p-2">Obrigação</th>
                <th className="p-2">Vencimento</th>
                <th className="p-2">Status</th>
                <th className="p-2">Ação</th>
              </tr>
            </thead>
            <tbody>
              {listaObrigacoes.map((item) => (
                <tr key={item.chave} className={`border-t ${item.vencido ? 'bg-red-50' : ''}`}>
                  <td className="p-2">{item.empresa}</td>
                  <td className="p-2">{item.nome}</td>
                  <td className="p-2">{item.vencimento}</td>
                  <td className="p-2">
                    {item.feito ? <span className="text-green-600 font-bold">Feito</span> : 
                     item.vencido ? <span className="text-red-600 font-bold">Vencido</span> : 'A vencer'}
                  </td>
                  <td className="p-2">
                    <button 
                      onClick={() => toggleFeito(item.chave, item.feito)}
                      className={`px-3 py-1 rounded text-sm ${item.feito ? 'bg-gray-200' : 'bg-blue-600 text-white'}`}
                    >
                      {item.feito ? 'Reabrir' : 'Marcar Feito'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
