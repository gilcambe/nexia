import React, { useState, useEffect } from 'react';
import { useLoja } from '../../../src/lib/usar';
import { obrigacoesDoMes } from '../lib/obrigacoes';
import { empresas } from '../../../src/lib/dados';

export default function Obrigacoes() {
  const { loja, setLoja } = useLoja();
  const [ano, setAno] = useState(new Date().getFullYear());
  const [mes, setMes] = useState(new Date().getMonth() + 1);
  const [listaEmpresas, setListaEmpresas] = useState([]);
  
  useEffect(() => {
    setListaEmpresas(empresas());
  }, []);

  const marcarFeito = (empId, nomeObrigacao) => {
    const key = `kx_contabil_feito_${empId}_${ano}_${mes}_${nomeObrigacao}`;
    setLoja(prev => ({ ...prev, [key]: new Date().toISOString() }));
  };

  const ehFeito = (empId, nomeObrigacao) => {
    return !!loja[`kx_contabil_feito_${empId}_${ano}_${mes}_${nomeObrigacao}`];
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Obrigações Fiscais</h1>
      <div className="flex gap-4 mb-6">
        <input type="number" value={ano} onChange={e => setAno(Number(e.target.value))} className="border p-2 rounded" />
        <select value={mes} onChange={e => setMes(Number(e.target.value))} className="border p-2 rounded">
          {[1,2,3,4,5,6,7,8,9,10,11,12].map(m => <option key={m} value={m}>{m}</option>)}
        </select>
      </div>

      <div className="space-y-8">
        {listaEmpresas.map(emp => (
          <div key={emp.id} className="border rounded-lg p-4 bg-white shadow-sm">
            <h2 className="text-lg font-semibold mb-3">{emp.nome} ({emp.regime})</h2>
            <ul className="space-y-2">
              {obrigacoesDoMes(emp.regime, ano, mes).map(obg => {
                const feito = ehFeito(emp.id, obg.nome);
                return (
                  <li key={obg.nome} className={`flex justify-between items-center p-2 rounded ${feito ? 'bg-green-50' : 'bg-gray-50'}`}>
                    <div>
                      <span className="font-medium">{obg.nome}</span>
                      <span className="text-sm text-gray-500 ml-2">{obg.vencimento}</span>
                    </div>
                    {!feito && (
                      <button onClick={() => marcarFeito(emp.id, obg.nome)} className="text-sm bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700">
                        Marcar como feito
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
