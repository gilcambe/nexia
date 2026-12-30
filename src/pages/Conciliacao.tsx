import React, { useState } from 'react';
import { lerArquivoExtrato } from '../lib/importar';
import { lerExtrato, porContraparte } from '../apps/contabilidade/src/lib/conciliacao';

export default function Conciliacao() {
  const [texto, setTexto] = useState('');
  const [movs, setMovs] = useState([]);
  const [carregando, setCarregando] = useState(false);

  const processar = (dados) => {
    setMovs(dados);
  };

  const handlePaste = (e) => {
    const data = e.clipboardData.getData('text');
    setTexto(data);
    processar(lerExtrato(data));
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCarregando(true);
    try {
      const resultado = await lerArquivoExtrato(file);
      processar(resultado);
    } catch (err) {
      alert('Erro ao importar arquivo: ' + err.message);
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className=\"p-6 max-w-4xl mx-auto\">
      <h1 className=\"text-2xl font-bold mb-6\">Conciliação Bancária</h1>
      
      <div className=\"grid gap-6\">
        <section className=\"bg-white p-4 rounded shadow\">
          <h2 className=\"text-lg font-semibold mb-2\">Importar Extrato</h2>
          <div className=\"flex items-center gap-4\">
            <label className=\"cursor-pointer bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700\">
              {carregando ? 'Processando...' : 'Subir Arquivo (XLSX, CSV, PDF)'}
              <input type=\"file\" className=\"hidden\" onChange={handleFile} accept=\".xlsx,.csv,.pdf,.ofx\" />
            </label>
            <span className=\"text-sm text-gray-500\">ou cole texto abaixo</span>
          </div>
          <textarea
            className=\"w-full h-32 mt-4 p-2 border rounded\"
            placeholder=\"Cole o conteúdo do seu extrato CSV ou OFX aqui...\"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onPaste={handlePaste}
          />
        </section>

        {movs.length > 0 && (
          <section className=\"bg-white p-4 rounded shadow\">
            <h2 className=\"text-lg font-semibold mb-2\">Movimentações Importadas ({movs.length})</h2>
            <div className=\"overflow-x-auto\">
              <table className=\"w-full text-left\">
                <thead>
                  <tr className=\"border-b\">
                    <th className=\"p-2\">Data</th>
                    <th className=\"p-2\">Descrição</th>
                    <th className=\"p-2 text-right\">Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {movs.map((m, i) => (
                    <tr key={i} className=\"border-b hover:bg-gray-50\">
                      <td className=\"p-2\">{m.data}</td>
                      <td className=\"p-2\">{m.descricao}</td>
                      <td className=\"p-2 text-right\">R$ {Number(m.valor).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
