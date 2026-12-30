import React, { useState, useRef } from 'react';
import { lerArquivoExtrato } from '../lib/importar';
import { filaExcecoes } from '../apps/contabilidade/src/lib/conciliacao';

export default function Conciliacao() {
  const [extratoTexto, setExtratoTexto] = useState('');
  const [resultado, setResultado] = useState<any>(null);
  const [erro, setErro] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processarTexto = () => {
    try {
      const movimentos = lerArquivoExtrato(extratoTexto);
      const excecoes = filaExcecoes(movimentos);
      setResultado(excecoes);
      setErro(null);
    } catch (e) {
      setErro('Erro ao processar texto: ' + (e instanceof Error ? e.message : String(e)));
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const res = await lerArquivoExtrato(file as any);
      if (!res.ok) {
        setErro(res.erro || 'Erro ao importar arquivo');
        return;
      }
      const excecoes = filaExcecoes(res);
      setResultado(excecoes);
      setErro(null);
    } catch (e) {
      setErro('Erro ao importar arquivo: ' + (e instanceof Error ? e.message : String(e)));
    }
  };

  return (
    <div className=\"p-6 max-w-4xl mx-auto\">
      <h1 className=\"text-2xl font-bold mb-6\">Conciliação Bancária</h1>
      
      <div className=\"bg-white p-6 rounded shadow mb-6\">
        <div className=\"mb-4\">
          <label className=\"block font-semibold mb-2\">Colar Extrato (CSV/OFX):</label>
          <textarea 
            className=\"w-full h-32 border p-2 rounded\"
            value={extratoTexto}
            onChange={(e) => setExtratoTexto(e.target.value)}
          />
        </div>
        
        <div className=\"flex gap-4\">
          <button 
            className=\"bg-blue-600 text-white px-4 py-2 rounded\"
            onClick={processarTexto}
          >
            Processar Texto
          </button>
          
          <button 
            className=\"bg-gray-600 text-white px-4 py-2 rounded\"
            onClick={() => fileInputRef.current?.click()}
          >
            Subir Arquivo (XLSX/CSV/PDF)
          </button>
          <input 
            type=\"file\" 
            ref={fileInputRef} 
            className=\"hidden\" 
            accept=\".csv,.xlsx,.xls,.pdf,.ofx\"
            onChange={handleFileUpload} 
          />
        </div>
      </div>

      {erro && <div className=\"bg-red-100 text-red-800 p-4 rounded mb-4\">{erro}</div>}

      {resultado && (
        <div className=\"bg-white p-6 rounded shadow\">
          <h2 className=\"text-xl font-semibold mb-4\">Resultado da Conciliação ({resultado.length} pendências)</h2>
          {resultado.map((ex: any, i: number) => (
            <div key={i} className=\"border-b py-2\">
              {ex.movimentacao.data} - {ex.movimentacao.descricao} - R$ {ex.movimentacao.valor.toFixed(2)}
              <span className=\"ml-2 text-sm text-gray-500\">({ex.status})</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
