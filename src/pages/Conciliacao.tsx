import React, { useState } from 'react';

export default function Conciliacao() {
  const [extrato, setExtrato] = useState<any[]>([]);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // TODO: Importar lerArquivoExtrato de apps/contabilidade/src/lib/conciliacao.js (atualmente apenas mock)
    try {
      // Simulação da integração futura
      const dados = [{ id: '1', descricao: 'Exemplo de transação', valor: 100 }];
      setExtrato(dados);
      alert('Arquivo processado com sucesso: ' + file.name);
    } catch (error) {
      console.error('Erro ao ler arquivo:', error);
      alert('Erro ao processar arquivo. Verifique o formato.');
    }
  };

  return (
    <div className=\"p-6\">
      <h1 className=\"text-2xl font-bold mb-4\">Conciliação Bancária</h1>
      <div className=\"border-2 border-dashed border-gray-300 p-6 rounded-lg text-center\">
        <label className=\"cursor-pointer bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600\">
          Subir Extrato (XLSX, CSV, PDF)
          <input type=\"file\" className=\"hidden\" accept=\".xlsx,.csv,.pdf\" onChange={handleFileUpload} />
        </label>
        <p className=\"mt-2 text-sm text-gray-500\">Ou cole o texto do extrato abaixo</p>
      </div>
      <div className=\"mt-6\">
        <h2 className=\"text-lg font-semibold\">Movimentações</h2>
        {extrato.length === 0 ? (
          <p className=\"text-gray-500\">Nenhuma movimentação carregada.</p>
        ) : (
          <ul>{extrato.map((m, i) => <li key={i}>{m.descricao}</li>)}</ul>
        )}
      </div>
    </div>
  );
}
