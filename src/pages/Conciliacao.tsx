import React, { useState, useRef } from 'react';
import { lerArquivoExtrato } from '../lib/importar';
import { lerExtrato } from '../apps/contabilidade/src/lib/conciliacao';
import { Marca } from '../components/Marca';

export default function Conciliacao() {
  const [texto, setTexto] = useState('');
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [erro, setErro] = useState('');
  const fileInputRef = useRef(null);

  const processarTexto = async (conteudo) => {
    try {
      // Tenta ler como arquivo (se o conteudo for texto, ele lida bem)
      const resultado = await lerArquivoExtrato(conteudo);
      if (!resultado.ok) {
        setErro(resultado.erro || 'Erro ao processar texto.');
      } else {
        setMovimentacoes(resultado as any);
        setErro('');
      }
    } catch (e) {
      setErro('Erro ao processar o texto colado.');
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const resultado = await lerArquivoExtrato(file);
      if (!resultado.ok) {
        setErro(resultado.erro || 'Erro ao importar arquivo.');
      } else if (resultado.precisaConferencia) {
        setErro('O arquivo foi carregado, mas precisa de conferência manual (formato complexo ou PDF escaneado).');
      } else {
        setMovimentacoes(resultado as any);
        setErro('');
      }
    } catch (e) {
      setErro('Erro inesperado ao importar o arquivo.');
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Marca className="w-8 h-8" /> Conciliação Bancária
        </h1>
      </div>

      <div className="bg-white p-6 rounded shadow mb-6">
        <h2 className="text-lg font-semibold mb-4">Importar Extrato</h2>
        <div className="flex gap-4 mb-4">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
          >
            Subir Arquivo (XLSX, CSV, PDF)
          </button>
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            onChange={handleFileUpload}
            accept=".csv,.xlsx,.xls,.pdf,.ofx"
          />
        </div>
        <textarea
          className="w-full h-32 p-2 border border-gray-300 rounded mb-4"
          placeholder="Ou cole o conteúdo do extrato (CSV/OFX) aqui..."
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <button
          onClick={() => processarTexto(texto)}
          className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 transition"
        >
          Processar texto colado
        </button>
      </div>

      {erro && <div className="p-4 mb-4 bg-red-100 text-red-700 rounded">{erro}</div>}

      {movimentacoes.length > 0 && (
        <div className="bg-white p-6 rounded shadow">
          <h2 className="text-lg font-semibold mb-4">Movimentações ({movimentacoes.length})</h2>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <th className="p-2">Data</th>
                <th className="p-2">Descrição</th>
                <th className="p-2">Valor</th>
              </tr>
            </thead>
            <tbody>
              {movimentacoes.map((mov) => (
                <tr key={mov.id} className="border-b hover:bg-gray-50">
                  <td className="p-2">{mov.data}</td>
                  <td className="p-2">{mov.descricao}</td>
                  <td className="p-2">R$ {mov.valor.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
