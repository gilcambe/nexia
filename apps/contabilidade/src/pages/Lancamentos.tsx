import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useLoja from '../../../../src/lib/usar.ts';
import { dinheiro, dataCurta, hoje } from '../../../../src/lib/formato.js';

export default function Lancamentos() {
  const navigate = useNavigate();
  const { empresas, lancamentos, salvarLancamento, apagarLancamento } = useLoja();
  const listaEmpresas = empresas();

  const [empresaId, setEmpresaId] = useState(listaEmpresas[0]?.id || 'todas');
  const [tipo, setTipo] = useState('receita');
  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [data, setData] = useState(hoje());
  const [categoria, setCategoria] = useState('geral');
  const [busca, setBusca] = useState('');

  const listaLancs = lancamentos(empresaId);

  const lancaFiltro = listaLancs.filter((l: any) => {
    if (!busca) return true;
    const txt = `${l.descricao} ${l.categoria}`.toLowerCase();
    return txt.includes(busca.toLowerCase());
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao.trim() || !valor) return;
    const targetEmpresaId = empresaId === 'todas' ? listaEmpresas[0]?.id : empresaId;
    if (!targetEmpresaId) return;

    salvarLancamento({
      empresaId: targetEmpresaId,
      tipo,
      descricao: descricao.trim(),
      valor: Number(valor),
      data,
      categoria,
    });

    setDescricao('');
    setValor('');
  };

  const portalId = empresaId === 'todas' ? listaEmpresas[0]?.id : empresaId;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground-950">Lançamentos Fiscais</h1>
          <p className="text-sm text-foreground-500">Controle de receitas e despesas por empresa.</p>
        </div>

        <div className="flex items-center gap-3">
          <select
            className="rounded-lg border border-foreground-200 bg-background px-3 py-2 text-sm text-foreground-900"
            value={empresaId}
            onChange={(e) => setEmpresaId(e.target.value)}
          >
            <option value="todas">Todas as Empresas</option>
            {listaEmpresas.map((e: any) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>

          {portalId && (
            <button
              type="button"
              onClick={() => navigate(`/portal/${portalId}`)}
              className="inline-flex items-center gap-2 rounded-lg bg-foreground-900 px-4 py-2 text-sm font-medium text-background hover:bg-foreground-800 transition-colors"
            >
              Abrir portal do cliente
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-background border border-foreground-200 rounded-xl p-5 shadow-xs">
          <h2 className="text-lg font-semibold text-foreground-950 mb-4">Novo Lançamento</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-foreground-700 mb-1">Tipo</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTipo('receita')}
                  className={`py-2 text-sm font-medium rounded-lg border transition-colors ${
                    tipo === 'receita'
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                      : 'border-foreground-200 text-foreground-700 hover:bg-background-50'
                  }`}
                >
                  Receita
                </button>
                <button
                  type="button"
                  onClick={() => setTipo('despesa')}
                  className={`py-2 text-sm font-medium rounded-lg border transition-colors ${
                    tipo === 'despesa'
                      ? 'bg-rose-50 border-rose-500 text-rose-700'
                      : 'border-foreground-200 text-foreground-700 hover:bg-background-50'
                  }`}
                >
                  Despesa
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground-700 mb-1">Descrição</label>
              type="text"
              <input
                type="text"
                className="w-full rounded-lg border border-foreground-200 px-3 py-2 text-sm text-foreground-900"
                placeholder="Ex: Venda de software, Aluguel..."
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-foreground-700 mb-1">Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  className="w-full rounded-lg border border-foreground-200 px-3 py-2 text-sm text-foreground-900"
                  placeholder="0,00"
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground-700 mb-1">Data</label>
                <input
                  type="date"
                  className="w-full rounded-lg border border-foreground-200 px-3 py-2 text-sm text-foreground-900"
                  value={data}
                  onChange={(e) => setData(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground-700 mb-1">Categoria</label>
              <select
                className="w-full rounded-lg border border-foreground-200 px-3 py-2 text-sm text-foreground-900"
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
              >
                <option value="geral">Geral</option>
                <option value="vendas">Vendas / Faturamento</option>
                <option value="servicos">Prestação de Serviços</option>
                <option value="operacional">Despesas Operacionais</option>
                <option value="impostos">Impostos e Taxas</option>
                <option value="pessoal">Pessoal / Pró-labore</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-foreground-900 py-2.5 text-sm font-medium text-background hover:bg-foreground-800 transition-colors"
            >
              Adicionar Lançamento
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-background border border-foreground-200 rounded-xl p-5 shadow-xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <h2 className="text-lg font-semibold text-foreground-950">Histórico</h2>
            <input
              type="text"
              placeholder="Buscar lançamento..."
              className="rounded-lg border border-foreground-200 px-3 py-1.5 text-sm text-foreground-900 w-full sm:w-60"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <div className="flex-1 overflow-x-auto">
            {lancaFiltro.length === 0 ? (
              <div className="text-center py-12 text-foreground-400 text-sm">
                Nenhum lançamento encontrado.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-foreground-200 text-xs font-semibold text-foreground-500">
                    <th className="py-2.5 px-3">Data</th>
                    <th className="py-2.5 px-3">Empresa</th>
                    <th className="py-2.5 px-3">Descrição</th>
                    <th className="py-2.5 px-3">Categoria</th>
                    <th className="py-2.5 px-3 text-right">Valor</th>
                    <th className="py-2.5 px-3 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-foreground-100 text-sm">
                  {lancaFiltro.map((l: any) => {
                    const empObj = listaEmpresas.find((e: any) => e.id === l.empresaId);
                    return (
                      <tr key={l.id} className="hover:bg-background-50 transition-colors">
                        <td className="py-3 px-3 text-foreground-600 whitespace-nowrap">
                          {dataCurta(l.data)}
                        </td>
                        <td className="py-3 px-3 font-medium text-foreground-900 truncate max-w-[120px]">
                          {empObj ? empObj.nome : l.empresaId}
                        </td>
                        <td className="py-3 px-3 text-foreground-900">{l.descricao}</td>
                        <td className="py-3 px-3 text-foreground-500 capitalize">{l.categoria}</td>
                        <td
                          className={`py-3 px-3 text-right font-semibold whitespace-nowrap ${
                            l.tipo === 'despesa' ? 'text-rose-600' : 'text-emerald-600'
                          }`}
                        >
                          {l.tipo === 'despesa' ? '-' : '+'}
                          {dinheiro(l.valor)}
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => apagarLancamento(l.id)}
                            className="text-foreground-400 hover:text-rose-600 transition-colors text-xs font-medium"
                          >
                            Excluir
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
