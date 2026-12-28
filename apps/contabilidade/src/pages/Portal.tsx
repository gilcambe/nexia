import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import useLoja from '../../../../src/lib/usar.ts';
import { dinheiro, dataCurta, MESES } from '../../../../src/lib/formato.js';

interface PortalProps {
  empresaId?: string;
}

export default function Portal({ empresaId }: PortalProps = {}) {
  const params = useParams<{ id: string }>();
  const id = empresaId || params.id;

  const { empresa, relatorio } = useLoja();

  const agora = new Date();
  const [ano, setAno] = useState(agora.getFullYear());
  const [mes, setMes] = useState(agora.getMonth() + 1);

  const [documento, setDocumento] = useState<any>(null);
  const [carregandoDoc, setCarregandoDoc] = useState(false);
  const [erroDoc, setErroDoc] = useState<string | null>(null);

  const dadosEmpresa = id ? empresa(id) : null;
  const rel = dadosEmpresa ? relatorio(dadosEmpresa.id, ano, mes) : null;

  const handleArquivo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCarregandoDoc(true);
    setErroDoc(null);

    try {
      let mod: any = null;
      try {
        // @ts-ignore
        mod = await import('../../../../src/lib/documentos.js');
      } catch {
        // Módulo documentos.js ainda não disponível
      }

      const lerDocumento = mod?.lerDocumento || mod?.default?.lerDocumento;
      if (typeof lerDocumento === 'function') {
        const texto = await file.text();
        const res = await lerDocumento(texto, file.name);
        setDocumento(res || { nome: file.name, carregado: true });
      } else {
        setDocumento({ nome: file.name, tamanho: file.size, carregado: true });
      }
    } catch (err: any) {
      setErroDoc(err?.message || 'Erro ao processar documento');
    } finally {
      setCarregandoDoc(false);
    }
  };

  if (!dadosEmpresa) {
    return (
      <div className="min-h-screen bg-background-50 p-6 flex flex-col items-center justify-center">
        <div className="max-w-md w-full bg-background border border-foreground-200 rounded-xl p-6 text-center shadow-xs">
          <h1 className="text-xl font-bold text-foreground-950 mb-2">Portal da Empresa</h1>
          <p className="text-sm text-foreground-600 mb-4">Empresa não encontrada ou identificador inválido.</p>
          <span className="text-xs text-foreground-400">Entre em contato com o seu contador para obter o link correto.</span>
        </div>
      </div>
    );
  }

  const regimeNome = dadosEmpresa.regime === 'presumido' ? 'Lucro Presumido' : 'Simples Nacional';

  return (
    <div className="min-h-screen bg-background-50 text-foreground-950">
      {/* Cabeçalho exclusivo do cliente (sem menu do contador) */}
      <header className="border-b border-foreground-200 bg-background px-6 py-4">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider bg-foreground-100 text-foreground-700 px-2 py-0.5 rounded">
                Portal do Cliente
              </span>
              <span className="text-xs text-foreground-500">Visão da Empresa</span>
            </div>
            <h1 className="text-2xl font-bold text-foreground-950 mt-1" data-testid="empresa-nome">
              {dadosEmpresa.nome}
            </h1>
          </div>

          <div className="text-sm text-foreground-600 flex flex-col sm:items-end">
            {dadosEmpresa.cnpj && <span className="text-xs text-foreground-500">CNPJ: {dadosEmpresa.cnpj}</span>}
            <span className="font-medium text-foreground-800" data-testid="empresa-regime">
              Regime: {regimeNome}
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-6 space-y-6">
        {/* Filtro do Período */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-background border border-foreground-200 rounded-xl p-4 shadow-xs">
          <div>
            <h2 className="text-base font-semibold text-foreground-950">Resumo do Período</h2>
            <p className="text-xs text-foreground-500">Acompanhamento contábil mensal da sua empresa.</p>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Mês"
              className="rounded-lg border border-foreground-200 bg-background px-3 py-1.5 text-sm text-foreground-900"
              value={mes}
              onChange={(e) => setMes(Number(e.target.value))}
            >
              {MESES.map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>

            <input
              aria-label="Ano"
              type="number"
              className="w-24 rounded-lg border border-foreground-200 bg-background px-3 py-1.5 text-sm text-foreground-900"
              value={ano}
              onChange={(e) => setAno(Number(e.target.value))}
            />
          </div>
        </div>

        {/* Cartões do Resumo Mensal */}
        {rel && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-background border border-foreground-200 rounded-xl p-4 shadow-xs">
              <span className="text-xs font-medium text-foreground-500">Receitas</span>
              <p className="text-xl font-bold text-emerald-600 mt-1" data-testid="resumo-receitas">
                {dinheiro(rel.receitas)}
              </p>
            </div>

            <div className="bg-background border border-foreground-200 rounded-xl p-4 shadow-xs">
              <span className="text-xs font-medium text-foreground-500">Despesas</span>
              <p className="text-xl font-bold text-rose-600 mt-1" data-testid="resumo-despesas">
                {dinheiro(rel.despesas)}
              </p>
            </div>

            <div className="bg-background border border-foreground-200 rounded-xl p-4 shadow-xs">
              <span className="text-xs font-medium text-foreground-500">Saldo / Lucro</span>
              <p
                className={`text-xl font-bold mt-1 ${
                  rel.saldo >= 0 ? 'text-foreground-950' : 'text-rose-600'
                }`}
                data-testid="resumo-saldo"
              >
                {dinheiro(rel.saldo)}
              </p>
            </div>

            <div className="bg-background border border-foreground-200 rounded-xl p-4 shadow-xs">
              <span className="text-xs font-medium text-foreground-500">Imposto Estimado</span>
              <p className="text-xl font-bold text-amber-600 mt-1" data-testid="resumo-imposto">
                {dinheiro(rel.impostoEstimado)}
              </p>
              <span className="text-[11px] text-foreground-400">
                Alíquota estimada: {Math.round((rel.aliquota || 0.06) * 100)}%
              </span>
            </div>
          </div>
        )}

        {/* Área de Envio de Documento */}
        <div className="bg-background border border-foreground-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-foreground-950">Envio de Documentos</h3>
              <p className="text-xs text-foreground-500">
                Encaminhe notas fiscais, extratos ou recibos para seu contador.
              </p>
            </div>

            <div>
              <label className="inline-flex items-center gap-2 rounded-lg bg-foreground-900 px-4 py-2 text-xs font-medium text-background hover:bg-foreground-800 cursor-pointer transition-colors">
                <span>{carregandoDoc ? 'Processando...' : 'Selecionar arquivo'}</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={handleArquivo}
                  disabled={carregandoDoc}
                />
              </label>
            </div>
          </div>

          {erroDoc && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
              {erroDoc}
            </div>
          )}

          {!documento ? (
            <div
              className="rounded-lg border border-dashed border-foreground-200 p-6 text-center"
              data-testid="aviso-documento"
            >
              <p className="text-sm font-medium text-foreground-700">Nenhum documento enviado</p>
              <p className="mt-1 text-xs text-foreground-500">
                Envio automático de notas e leitura com IA em breve.
              </p>
            </div>
          ) : (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-900 space-y-1">
              <p className="font-semibold text-sm">Documento carregado: {documento.nome || 'Arquivo'}</p>
              {documento.valor && <p>Valor reconhecido: {dinheiro(documento.valor)}</p>}
              {documento.data && <p>Data reconhecida: {dataCurta(documento.data)}</p>}
            </div>
          )}
        </div>

        {/* Lançamentos do Mês (apenas desta empresa) */}
        <div className="bg-background border border-foreground-200 rounded-xl p-5 shadow-xs">
          <h3 className="text-base font-semibold text-foreground-950 mb-3">Lançamentos do Mês</h3>

          {(!rel || rel.lancamentos.length === 0) ? (
            <div className="text-center py-8 text-foreground-400 text-sm">
              Nenhum lançamento registrado neste mês para esta empresa.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-foreground-200 text-xs font-semibold text-foreground-500">
                    <th className="py-2.5 px-3">Data</th>
                    <th className="py-2.5 px-3">Descrição</th>
                    <th className="py-2.5 px-3">Categoria</th>
                    <th className="py-2.5 px-3 text-right">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-foreground-100 text-sm">
                  {rel.lancamentos.map((l: any) => (
                    <tr key={l.id} className="hover:bg-background-50 transition-colors">
                      <td className="py-3 px-3 text-foreground-600 whitespace-nowrap">
                        {dataCurta(l.data)}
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
