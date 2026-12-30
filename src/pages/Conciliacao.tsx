import React, { useState, useRef } from 'react';
import { lerArquivoExtrato } from '../lib/importar';
import { lerExtrato, conciliar } from '../apps/contabilidade/src/lib/conciliacao';

export default function Conciliacao() {
  const [extrato, setExtrato] = useState('');
  const [movimentacoes, setMovimentacoes] = useState([]);
  const fileInputRef = useRef(null);

  const processarConteudo = (conteudo, formato = 'csv') => {
    const movs = lerExtrato(conteudo, formato);
    setMovimentacoes(movs);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const resultado = await lerArquivoExtrato(file);
      if (resultado.ok) {
        setMovimentacoes(resultado.movimentos || []);
      } else {
        alert('Erro ao importar arquivo: ' + (resultado.erro || 'Formato inválido'));
      }
    } catch (err) {
      alert('Erro ao processar arquivo.');
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Conciliação Bancária</h1>
      
      <div className="mb-4">
        <label className="block mb-2 font-medium">Colar Extrato (CSV/OFX):</label>
        <textarea
          className="w-full h-32 p-2 border rounded"
          value={extrato}
          onChange={(e) => setExtrato(e.target.value)}
          placeholder="Cole aqui os dados do extrato..."
        />
        <button
          onClick={() => processarConteudo(extrato)}
          className="mt-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Processar Colado
        </button>
      </div>

      <div className="mb-6 p-4 border-2 border-dashed border-gray-300 rounded-lg">
        <label className="block mb-2 font-medium text-gray-700">Ou subir arquivo (.csv, .xlsx, .pdf, .ofx):</label>
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileUpload} 
          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100" 
          accept=".csv,.xlsx,.pdf,.ofx" 
        />
      </div>

      <div className="mt-6">
        <h2 className="text-xl font-semibold mb-2">Movimentações ({movimentacoes.length})</h2>
        <table className="w-full border-collapse border">
          <thead>
            <tr className="bg-gray-100">
              <th className="border p-2">Data</th>
              <th className="border p-2">Descrição</th>
              <th className="border p-2">Valor</th>
            </tr>
          </thead>
          <tbody>
            {movimentacoes.map((m, i) => (
              <tr key={i}>
                <td className="border p-2">{m.data}</td>
                <td className="border p-2">{m.descricao}</td>
                <td className="border p-2">{m.valor.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
