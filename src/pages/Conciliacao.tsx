import React, { useState } from 'react';

export default function Conciliacao() {
  const [extrato, setExtrato] = useState<any[]>([]);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      const conteudo = e.target?.result as string;
      try {
        // Ponto de integração do lerArquivoExtrato a ser criado na Lib
        // Por ora, mantemos lógica base com detecção estendida
        const { lerExtrato } = await import('../../apps/contabilidade/src/lib/conciliacao');
        
        // Simulação de detecção e aviso para PDF (ponto de entrada da IA)
        if (file.name.endsWith('.pdf')) {
           alert('PDF detectado. Esta função requer processamento avançado via IA. Marcado como \"precisa de conferência\".');
           setExtrato([{ descricao: 'Extrato PDF - pendente de processamento', data: new Date().toISOString().slice(0,10), valor: 0, status: 'precisa de conferência' }]);
           return;
        }

        const formato = file.name.endsWith('.csv') ? 'csv' : (file.name.endsWith('.xlsx') ? 'xlsx' : 'ofx');
        
        if (formato === 'xlsx') {
            alert('Formato XLSX suportado via biblioteca externa. Integre com SheetJS na Lib.');
            return;
        }

        const dados = lerExtrato(conteudo, formato);
        setExtrato(dados);
      } catch (error) {
        console.error('Erro ao ler arquivo:', error);
        alert('Erro ao processar arquivo. Verifique o formato.');
      }
    };
    reader.readAsText(file);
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
