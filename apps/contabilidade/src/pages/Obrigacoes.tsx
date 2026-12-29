import React, { useState } from 'react';
import { useLoja } from '../../../src/lib/usar.ts';
import { obrigacoesDoMes } from '../lib/obrigacoes.js';
import { hoje } from '../../../src/lib/formato.js';

export default function Obrigacoes() {
  const { empresas, obrigacoesStatus, marcarObrigacaoFeita } = useLoja();
  const [dataAtual, setDataAtual] = useState(hoje());
  
  const [ano, mes] = dataAtual.split('-').slice(0, 2);
  const status = obrigacoesStatus() || {};

  const lista = empresas.flatMap((emp) => {
    const obrs = obrigacoesDoMes(emp.regime, ano, mes);
    return obrs.map((o) => {
      const chave = `${emp.id}-${o.nome}-${ano}-${mes}`;
      const s = status[chave] || {};
      return { ...o, chave, empNome: emp.nome, feito: !!s.feito };
    });
  });

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Obrigações Fiscais</h1>
      <input 
        type="month" 
        value={`${ano}-${mes}`} 
        onChange={(e) => setDataAtual(e.target.value + '-01')}
        className="mb-4 p-2 border rounded"
      />
      
      <div className="space-y-2">
        {lista.length === 0 && <p>Nenhuma obrigação encontrada para este mês.</p>}
        {lista.map((o) => (
          <div key={o.chave} className={`p-4 border rounded flex justify-between items-center ${o.feito ? 'bg-green-50' : ''}`}>
            <div>
              <p className="font-semibold">{o.empNome} - {o.nome}</p>
              <p className="text-sm text-gray-600">{o.descricao}</p>
              <p className="text-xs">Vencimento: {o.vencimento}</p>
            </div>
            <button 
              onClick={() => marcarObrigacaoFeita(o.chave, !o.feito)}
              className={`px-3 py-1 rounded text-sm ${o.feito ? 'bg-green-600 text-white' : 'bg-blue-600 text-white'}`}
            >
              {o.feito ? 'Feito' : 'Marcar Feito'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
