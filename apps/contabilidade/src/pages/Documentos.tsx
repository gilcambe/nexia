import React, { useState, useEffect } from 'react';
import { useLoja } from '../../../src/lib/usar';
import { empresas, salvarLancamento } from '../../../src/lib/dados';
import { lerDocumento } from '../lib/documentos';
import { dinheiro, dataCurta } from '../../../src/lib/formato';

export default function Documentos() {
  const loja = useLoja();
  const [listaEmpresas, setListaEmpresas] = useState<any[]>([]);
  const [empresaId, setEmpresaId] = useState<string>('');
  const [texto, setTexto] = useState<string>('');
  const [arquivoNome, setArquivoNome] = useState<string>('');
  const [sugestao, setSugestao] = useState<any>(null);
  const [carregando, setCarregando] = useState<boolean>(false);
  const [sucesso, setSucesso] = useState<string>('');

  useEffect(() => {
    const emps = empresas();
    setListaEmpresas(emps);
    if (emps.length > 0) {
      setEmpresaId(emps[0].id);
    }
  }, []);

  const handleArquivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setArquivoNome(file.name);
    const reader = new FileReader();
    reader.onload = async (evt) => {
      const content = evt.target?.result as string || '';
      // Se for texto ou simulação de leitura do arquivo
      setTexto(content);
      setCarregando(true);
      try {
        const res = await lerDocumento(content || file.name);
        setSugestao(res);
      } finally {
        setCarregando(false);
      }
    };
    reader.readAsText(file);
  };

  const processarTexto = async () => {
    if (!texto.trim()) return;
    setCarregando(true);
    try {
      const res = await lerDocumento(texto);
      setSugestao(res);
    } finally {
      setCarregando(false);
    }
  };

  const confirmarLancamento = () => {
    if (!sugestao || !empresaId) return;
    salvarLancamento({
      empresaId,
      tipo: sugestao.tipo === 'entrada' ? 'receita' : 'despesa',
      valor: sugestao.valor,
      data: sugestao.data,
      categoria: sugestao.categoria || 'geral',
      descricao: sugestao.descricao || arquivoNome || 'Documento fiscal',
    });
    setSucesso('Lançamento criado com sucesso a partir do documento!');
    setSugestao(null);
    setTexto('');
    setArquivoNome('');
    setTimeout(() => setSucesso(''), 4000);
  };

  return (
    <div className="p-4 max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <h1 className="text-xl font-bold text-gray-800 mb-2">Leitura de Documentos e Notas</h1>
        <p className="text-sm text-gray-500 mb-4">
          Suba um arquivo ou cole o texto do recibo/nota. A IA sugere os dados; você confere e confirma para virar lançamento.
        </p>

        {sucesso && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
            {sucesso}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Empresa</label>
            <select
              value={empresaId}
              onChange={(e) => setEmpresaId(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            >
              {listaEmpresas.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.nome || 'Empresa sem nome'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Arquivo (PDF, Imagem ou Texto)</label>
            <input
              type="file"
              onChange={handleArquivo}
              className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
            {arquivoNome && <p className="text-xs text-gray-500 mt-1">Carregado: {arquivoNome}</p>}
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-xs font-semibold text-gray-700 uppercase mb-1">Ou cole o texto do documento aqui</label>
          <textarea
            rows={4}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Ex: Nota fiscal de venda no valor de R$ 1.234,56 emitida em 10/10/2026..."
            className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>

        <button
          onClick={processarTexto}
          disabled={carregando || !texto.trim()}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors disabled:opacity-50"
        >
          {carregando ? 'Interpretando...' : 'Analisar Documento'}
        </button>
      </div>

      {sugestao && (
        <div className="bg-white rounded-xl shadow-sm p-6 border border-blue-100 bg-blue-50/30">
          <h2 className="text-lg font-bold text-gray-800 mb-3">Sugestão da IA (Confira antes de confirmar)</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-sm">
            <div className="bg-white p-3 rounded-lg border border-gray-200">
              <span className="block text-xs text-gray-400 uppercase">Tipo</span>
              <span className={`font-semibold capitalize ${sugestao.tipo === 'entrada' ? 'text-green-600' : 'text-red-600'}`}>
                {sugestao.tipo}
              </span>
            </div>
            <div className="bg-white p-3 rounded-lg border border-gray-200">
              <span className="block text-xs text-gray-400 uppercase">Valor</span>
              <span className="font-semibold text-gray-800">{dinheiro(sugestao.valor)}</span>
            </div>
            <div className="bg-white p-3 rounded-lg border border-gray-200">
              <span className="block text-xs text-gray-400 uppercase">Data</span>
              <span className="font-semibold text-gray-800">{dataCurta(sugestao.data)}</span>
            </div>
            <div className="bg-white p-3 rounded-lg border border-gray-200">
              <span className="block text-xs text-gray-400 uppercase">Categoria</span>
              <span className="font-semibold text-gray-800 capitalize">{sugestao.categoria}</span>
            </div>
          </div>

          <div className="mb-4 bg-white p-3 rounded-lg border border-gray-200 text-sm">
            <span className="block text-xs text-gray-400 uppercase mb-1">Descrição Sugerida</span>
            <input
              type="text"
              value={sugestao.descricao}
              onChange={(e) => setSugestao({ ...sugestao, descricao: e.target.value })}
              className="w-full border border-gray-200 rounded p-1 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex gap-3">
            <button
              onClick={confirmarLancamento}
              className="bg-green-600 hover:bg-green-700 text-white font-medium px-5 py-2 rounded-lg text-sm transition-colors shadow-sm"
            >
              Confirmar e Criar Lançamento
            </button>
            <button
              onClick={() => setSugestao(null)}
              className="bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium px-4 py-2 rounded-lg text-sm transition-colors"
            >
              Descartar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
