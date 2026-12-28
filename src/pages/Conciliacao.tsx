import React, { useEffect, useState } from 'react';
import { empresas, lancamentos, salvarLancamento, relatorio } from '../lib/dados.js';
// @ts-ignore
import { lerExtrato, conciliar, filaExcecoes } from '../../apps/contabilidade/src/lib/conciliacao.js';
// @ts-ignore
import { sugerirConta, aprender } from '../../apps/contabilidade/src/lib/classificacao.js';

const CHAVE_HISTORICO = 'kx_contabil_historico_classificacao';
const CHAVE_REGRAS = 'kx_contabil_regras_classificacao';

export default function Conciliacao() {
  const [listaEmpresas, setListaEmpresas] = useState<any[]>([]);
  const [empresaId, setEmpresaId] = useState<string>('');
  const [extratoTexto, setExtratoTexto] = useState<string>('');
  const [resultado, setResultado] = useState<any>(null);
  const [excecoes, setExcecoes] = useState<any[]>([]);
  const [historico, setHistorico] = useState<Record<string, any>>({});
  const [regras, setRegras] = useState<Record<string, any>>({});
  const [correcoes, setCorrecoes] = useState<Record<string, { conta: string; categoria?: string }>>({});
  const [mensagem, setMensagem] = useState<string>('');

  useEffect(() => {
    const emps = empresas();
    setListaEmpresas(emps);
    if (emps.length > 0 && !empresaId) {
      setEmpresaId(emps[0].id);
    }

    try {
      const h = localStorage.getItem(CHAVE_HISTORICO);
      if (h) setHistorico(JSON.parse(h));
      const r = localStorage.getItem(CHAVE_REGRAS);
      if (r) setRegras(JSON.parse(r));
    } catch {
      /* ignore */
    }
  }, []);

  const salvarPersistencia = (novoHist: any, novasRegras: any) => {
    try {
      localStorage.setItem(CHAVE_HISTORICO, JSON.stringify(novoHist));
      localStorage.setItem(CHAVE_REGRAS, JSON.stringify(novasRegras));
    } catch {
      /* ignore */
    }
  };

  const processarExtrato = () => {
    setMensagem('');
    try {
      const movs = lerExtrato(extratoTexto);
      const existentes = lancamentos(empresaId);
      const res = conciliar(movs, existentes);
      setResultado(res);
      const excs = filaExcecoes(res);
      setExcecoes(excs);

      // Preenche sugestões iniciais
      const novasCorrecoes: Record<string, { conta: string; categoria?: string }> = {};
      excs.forEach((exc: any, idx: number) => {
        const sug = sugerirConta(exc, historico, regras);
        if (sug && sug.conta) {
          novasCorrecoes[idx] = { conta: sug.conta, categoria: sug.categoria };
        }
      });
      setCorrecoes(novasCorrecoes);
    } catch (err: any) {
      setMensagem('Erro ao ler extrato: ' + (err?.message || err));
    }
  };

  const confirmarExcecao = (exc: any, idx: number) => {
    const dadosCorrecao = correcoes[idx];
    if (!dadosCorrecao || !dadosCorrecao.conta) {
      setMensagem('Informe a conta contábil antes de confirmar.');
      return;
    }

    const lancamentoDados = {
      empresaId: empresaId || (listaEmpresas[0] ? listaEmpresas[0].id : 'geral'),
      data: exc.data || new Date().toISOString().slice(0, 10),
      tipo: exc.valor < 0 ? 'saida' : 'entrada',
      valor: Math.abs(exc.valor),
      descricao: exc.descricao || 'Conciliação bancária',
      contraparte: exc.contraparte || '',
      conta: dadosCorrecao.conta,
      categoria: dadosCorrecao.categoria || '',
    };

    salvarLancamento(lancamentoDados);

    // Aprender com a correção
    const novoHist = { ...historico };
    aprender(novoHist, {
      movimentacao: exc,
      conta: dadosCorrecao.conta,
      categoria: dadosCorrecao.categoria,
    });
    setHistorico(novoHist);
    salvarPersistencia(novoHist, regras);

    // Remove da lista de exceções
    const novasExcs = excecoes.filter((_, i) => i !== idx);
    setExcecoes(novasExcs);
    setMensagem('Lançamento conciliado e salvo com sucesso!');
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-foreground-950">Conciliação Bancária</h1>
      
      <div className="bg-background-50 p-4 rounded-xl shadow-sm border border-background-200 space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground-700 mb-1">Empresa</label>
          <select
            value={empresaId}
            onChange={(e) => setEmpresaId(e.target.value)}
            className="w-full md:w-1/3 rounded-lg border border-background-300 p-2 text-sm bg-background-0"
          >
            {listaEmpresas.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground-700 mb-1">Extrato (CSV ou texto)</label>
          <textarea
            rows={5}
            value={extratoTexto}
            onChange={(e) => setExtratoTexto(e.target.value)}
            placeholder="Data, Descrição, Valor&#10;2026-10-01, PIX recebido ACME, 1500.00&#10;2026-10-02, Pagamento Salário, -3500.00"
            className="w-full rounded-lg border border-background-300 p-2 text-sm bg-background-0 font-mono"
          />
        </div>

        <button
          type="button"
          onClick={processarExtrato}
          className="px-4 py-2 bg-primary-600 text-white font-medium rounded-lg text-sm hover:bg-primary-700 transition"
        >
          Processar Extrato
        </button>

        {mensagem && (
          <p className="text-sm font-medium text-primary-700 bg-primary-50 p-3 rounded-lg border border-primary-200">
            {mensagem}
          </p>
        )}
      </div>

      {resultado && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-background-0 p-4 rounded-xl border border-background-200 shadow-sm">
            <h3 className="text-sm font-semibold text-foreground-600">Total de Movimentos</h3>
            <p className="text-2xl font-bold text-foreground-950 mt-1">{resultado.totalMovimentos || 0}</p>
          </div>
          <div className="bg-background-0 p-4 rounded-xl border border-background-200 shadow-sm">
            <h3 className="text-sm font-semibold text-foreground-600">Conciliados Automaticamente</h3>
            <p className="text-2xl font-bold text-success-600 mt-1">{resultado.conciliados?.length || 0}</p>
          </div>
          <div className="bg-background-0 p-4 rounded-xl border border-background-200 shadow-sm">
            <h3 className="text-sm font-semibold text-foreground-600">Exceções / Pendentes</h3>
            <p className="text-2xl font-bold text-warning-600 mt-1">{excecoes.length}</p>
          </div>
        </div>
      )}

      {excecoes.length > 0 && (
        <div className="bg-background-0 rounded-xl border border-background-200 shadow-sm overflow-hidden p-6 space-y-4">
          <h2 className="text-lg font-bold text-foreground-950">Fila de Exceções & Sugestões de Contas</h2>
          <div className="space-y-3">
            {excecoes.map((exc: any, idx: number) => {
              const sug = sugerirConta(exc, historico, regras);
              const atual = correcoes[idx] || { conta: sug?.conta || '', categoria: sug?.categoria || '' };

              return (
                <div key={idx} className="p-4 rounded-lg border border-background-200 bg-background-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1 text-sm">
                    <p className="font-semibold text-foreground-950">{exc.data} - {exc.descricao}</p>
                    <p className="text-foreground-600">Contraparte: <span className="font-medium">{exc.contraparte || 'N/A'}</span></p>
                    <p className={`font-bold ${exc.valor < 0 ? 'text-error-600' : 'text-success-600'}`}>
                      R$ {Number(exc.valor).toFixed(2)}
                    </p>
                    <p className="text-xs text-foreground-500">
                      Sugestão IA/Regra: <span className="font-semibold">{sug?.conta || 'Nenhuma'}</span> (Confiança: {Math.round((sug?.confianca || 0) * 100)}%)
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-2">
                    <input
                      type="text"
                      placeholder="Conta Contábil"
                      value={atual.conta}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCorrecoes({ ...correcoes, [idx]: { ...atual, conta: val } });
                      }}
                      className="rounded-lg border border-background-300 p-2 text-sm bg-background-0 w-full sm:w-48"
                    />
                    <button
                      type="button"
                      onClick={() => confirmarExcecao(exc, idx)}
                      className="px-3 py-2 bg-success-600 text-white text-sm font-medium rounded-lg hover:bg-success-700 transition w-full sm:w-auto shrink-0"
                    >
                      Confirmar e Aprender
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
