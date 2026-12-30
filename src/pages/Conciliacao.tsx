import React, { useState } from 'react';
import { lerArquivoExtrato } from '../lib/importar';
import { lerExtrato } from '../../apps/contabilidade/src/lib/conciliacao';

export default function Conciliacao() {
  const [extrato, setExtrato] = useState('');
  const [movimentacoes, setMovimentacoes] = useState<any[]>([]);

  const processarTexto = () => {
    const movs = lerExtrato(extrato);
    setMovimentacoes(movs);
  };

  const subirArquivo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const resultado: any = await lerArquivoExtrato(file);
    if (resultado.precisaConferencia) {
      alert('Atenção: O arquivo parece precisar de conferência manual ou é um PDF escaneado complexo.');
    }
    
    if (Array.isArray(resultado)) {
      setMovimentacoes(resultado);
    } else if (resultado && typeof resultado === 'object' && resultado.movimentos) {
      setMovimentacoes(resultado.movimentos);
    } else if (resultado.erro) {
      alert(resultado.erro);
    } else {
      setMovimentacoes([]);
    }
  };

  return (
    <div className=\"p-6 max-w-4xl mx-auto\">
      <h1 className=\"text-2xl font-bold mb-6\">Conciliação Bancária</h1>
      
      <div className=\"mb-6 p-4 border rounded shadow-sm\">
        <h2 className=\"text-lg font-semibold mb-2\">Importar Extrato</h2>
        <div className=\"flex gap-4\">
          <input 
            type=\"file\" 
            accept=\".csv,.xlsx,.ofx,.pdf\" 
            onChange={subirArquivo}
            className=\"block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100\"
          />
        </div>
        <p className=\"mt-4 text-sm text-gray-600\">Ou cole o texto do extrato abaixo:</p>
        <textarea
          value={extrato}
          onChange={(e) => setExtrato(e.target.value)}
          className=\"w-full h-32 mt-2 p-2 border rounded\"
          placeholder=\"Cole aqui o conteúdo do extrato (CSV ou OFX)...\"
        />
        <button 
          onClick={processarTexto}
          className=\"mt-2 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700\"
        >
          Processar texto
        </button>
      </div>

      <div>
        <h2 className=\"text-lg font-semibold mb-2\">Movimentações ({movimentacoes.length})</h2>
        <table className=\"w-full border-collapse\">
          <thead>
            <tr className=\"border-b\">
              <th className=\"text-left py-2\">Data</th>
              <th className=\"text-left py-2\">Descrição</th>
              <th className=\"text-right py-2\">Valor</th>
            </tr>
          </thead>
          <tbody>
            {movimentacoes.map((m: any) => (
              <tr key={m.id} className=\"border-b hover:bg-gray-50\">
                <td className=\"py-2\">{m.data}</td>
                <td className=\"py-2\">{m.descricao}</td>
                <td className=\"text-right py-2\">{Number(m.valor).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
