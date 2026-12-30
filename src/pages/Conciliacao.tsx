import React, { useState, useRef } from 'react';
import { lerArquivoExtrato } from '../lib/importar';

export default function Conciliacao() {
  const [extrato, setExtrato] = useState('');
  const [movimentacoes, setMovimentacoes] = useState([]);
  const fileInputRef = useRef(null);

  const processarArquivo = async (file) => {
    try {
      const resultado = await lerArquivoExtrato(file);
      if (resultado.ok) {
        setMovimentacoes(resultado);
      } else {
        alert(resultado.erro || 'Erro ao processar arquivo');
      }
    } catch (e) {
      alert('Erro crítico ao ler arquivo');
    }
  };

  return (
    <div className=\"p-4\">
      <h1 className=\"text-2xl font-bold mb-4\">Conciliação Bancária</h1>
      
      <div className=\"mb-4\">
        <button 
          onClick={() => fileInputRef.current?.click()}
          className=\"bg-blue-600 text-white px-4 py-2 rounded\"
        >
          Subir Arquivo (XLSX, CSV, PDF)
        </button>
        <input 
          type=\"file\" 
          ref={fileInputRef} 
          className=\"hidden\" 
          onChange={(e) => e.target.files?.[0] && processarArquivo(e.target.files[0])}
        />
      </div>

      <textarea
        className=\"w-full h-32 border p-2 mb-4\"
        placeholder=\"Ou cole o conteúdo do CSV/OFX aqui...\"
        value={extrato}
        onChange={(e) => setExtrato(e.target.value)}
      />

      {movimentacoes.length > 0 && (
        <div className=\"mt-4\">
          <h2 className=\"font-bold\">Movimentações Detectadas: {movimentacoes.length}</h2>
          {/* Tabela de exibição omitida por brevidade */}
        </div>
      )}
    </div>
  );
}
