import React, { useState, useRef } from 'react';
import { lerArquivoExtrato } from '../lib/importar';

export default function Conciliacao() {
  const [movimentacoes, setMovimentacoes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setErro(null);
    try {
      const resultado = await lerArquivoExtrato(file);
      if (!resultado.ok) {
        setErro(resultado.erro || 'Erro ao processar arquivo.');
      } else if (resultado.precisaConferencia) {
        setErro('O arquivo foi lido, mas precisa de conferência manual por nossa equipe.');
      } else {
        setMovimentacoes(resultado);
      }
    } catch (e) {
      setErro('Erro inesperado ao importar arquivo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Conciliação Bancária</h1>
      
      <div className="mb-6 border-b pb-6">
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={loading}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
        >
          {loading ? 'Processando...' : 'Subir Extrato (XLSX, CSV, PDF)'}
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".xlsx,.csv,.pdf,.ofx"
          className="hidden"
        />
        {erro && <p className="text-red-600 mt-2">{erro}</p>}
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-2">Movimentações Importadas</h2>
        {movimentacoes.length === 0 ? (
          <p className="text-gray-500">Nenhuma movimentação carregada.</p>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b">
                <th className="p-2">Data</th>
                <th className="p-2">Descrição</th>
                <th className="p-2">Valor</th>
              </tr>
            </thead>
            <tbody>
              {movimentacoes.map((m: any) => (
                <tr key={m.id} className="border-b">
                  <td className="p-2">{m.data}</td>
                  <td className="p-2">{m.descricao}</td>
                  <td className="p-2">R$ {m.valor.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
