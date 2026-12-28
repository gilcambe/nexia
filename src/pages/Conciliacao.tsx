import React, { useState, useEffect } from 'react';
// @ts-ignore
import { sugerirConta, aprender } from '../../apps/contabilidade/src/lib/classificacao.js';
// @ts-ignore
import { conciliacao } from '../../apps/contabilidade/src/lib/conciliacao.js';

export default function Conciliacao() {
  const [excecoes, setExcecoes] = useState([]);

  useEffect(() => {
    // Carrega fila de exceções do motor existente
    const pendentes = conciliacao.obterExcecoes();
    setExcecoes(pendentes.map(m => ({
      ...m,
      sugestao: sugerirConta(m, JSON.parse(localStorage.getItem('hist-contabilidade') || '[]'), [])
    })));
  }, []);

  const handleConfirmar = (mov, conta) => {
    const historico = JSON.parse(localStorage.getItem('hist-contabilidade') || '[]');
    const novoHistorico = aprender(historico, { contraparte: mov.contraparte, conta });
    localStorage.setItem('hist-contabilidade', JSON.stringify(novoHistorico));
    setExcecoes(excecoes.filter(e => e.id !== mov.id));
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Conciliação Contábil</h1>
      <div className="space-y-4">
        {excecoes.map(item => (
          <div key={item.id} className="p-4 border rounded shadow-sm bg-white">
            <p className="font-medium">{item.descricao}</p>
            <p className="text-sm text-gray-600">Contraparte: {item.contraparte}</p>
            <div className="mt-4 flex items-center justify-between">
              <span className="text-sm">Sugestão: <strong>{item.sugestao.conta}</strong> (Confiança: {item.sugestao.confianca * 100}%)</span>
              <button 
                onClick={() => handleConfirmar(item, item.sugestao.conta)}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
              >
                Confirmar
              </button>
            </div>
          </div>
        ))}
        {excecoes.length === 0 && <p className="text-gray-500">Nenhuma exceção pendente.</p>}
      </div>
    </div>
  );
}
