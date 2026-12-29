import React, { useState, useEffect } from 'react';
import { useLoja } from '../lib/usar';
import { obrigacoesDoMes } from '../lib/obrigacoes';
import { dataCurta, hoje } from '../../../src/lib/formato';

export default function Obrigacoes() {
  const { empresas, obrigacoesStatus, marcarObrigacaoFeita } = useLoja();
  const [dataAtual, setDataAtual] = useState(new Date());
  const [todasObrigacoes, setTodasObrigacoes] = useState([]);

  useEffect(() => {
    const ano = dataAtual.getFullYear();
    const mes = dataAtual.getMonth() + 1;
    
    const lista = [];
    empresas.forEach(empresa => {
      const obrs = obrigacoesDoMes(empresa.regime, ano, mes);
      obrs.forEach(obr => {
        const id = `${empresa.id}-${ano}-${mes}-${obr.nome}`;
        const status = (obrigacoesStatus && obrigacoesStatus[id]) || 'a vencer';
        lista.push({ ...obr, id, empresaNome: empresa.nome, status });
      });
    });
    setTodasObrigacoes(lista);
  }, [dataAtual, empresas, obrigacoesStatus]);

  const hojeStr = hoje();

  return (
    <div className=\"p-4 md:p-6\">
      <h1 className=\"text-2xl font-bold mb-6\">Obrigações Fiscais</h1>
      <div className=\"grid gap-4\">
        {todasObrigacoes.map(obr => (
          <div key={obr.id} className=\"bg-white p-4 rounded-lg shadow-sm border border-slate-200 flex items-center justify-between\">
            <div>
              <h3 className=\"font-semibold\">{obr.nome} <span className=\"text-xs text-slate-500 font-normal\">({obr.empresaNome})</span></h3>
              <p className=\"text-sm text-slate-600\">{obr.descricao}</p>
              <p className=\"text-xs text-slate-400 mt-1\">Vencimento: {dataCurta(obr.vencimento)}</p>
            </div>
            <div className=\"flex items-center gap-2\">
              <span className={`px-2 py-1 rounded text-xs ${
                obr.status === 'feito' ? 'bg-green-100 text-green-800' :
                obr.vencimento < hojeStr ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
              }`}>
                {obr.status}
              </span>
              {obr.status !== 'feito' && (
                <button 
                  onClick={() => marcarObrigacaoFeita(obr.id)}
                  className=\"px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition\"
                >
                  Marcar como feito
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
