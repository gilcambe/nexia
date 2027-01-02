import React, { useState, useRef, useMemo } from 'react';
// @ts-ignore
import { conciliar, filaExcecoes, porContraparte } from '../../apps/contabilidade/src/lib/conciliacao.js';
// @ts-ignore
import { lerArquivoExtrato, lerExtrato } from '../lib/importar.js';

interface Movimento {
  id?: string;
  data: string;
  descricao: string;
  valor: number;
  tipo?: 'entrada' | 'saida';
  categoria?: string;
}

const DADOS_EXEMPLO_EXTRATO = `Data;Descricao;Valor
2023-10-01;RECEBIMENTO CLIENTE ALPHA;1200,00
2023-10-02;PAGAMENTO ALUGUEL ESCRITORIO;-800,00
2023-10-03;DEBITO TARIFA MENSAL CONTA;-45,00
2023-10-04;HOSTING NUVEM SERVICOS;-150,00
2023-10-05;TED RECEBIDA VENDA DIVERSOS;450,00`;

const DADOS_EXEMPLO_LANCAMENTOS: Movimento[] = [
  { id: 'lan_1', data: '2023-10-01', descricao: 'Venda de produtos Cliente Alpha', valor: 1200.0, tipo: 'entrada', categoria: 'Receita Operacional' },
  { id: 'lan_2', data: '2023-10-02', descricao: 'Aluguel do escritório central', valor: -800.0, tipo: 'saida', categoria: 'Instalações' },
  { id: 'lan_3', data: '2023-10-03', descricao: 'Serviço de servidores em nuvem', valor: -150.0, tipo: 'saida', categoria: 'TI e Software' },
  { id: 'lan_4', data: '2023-10-05', descricao: 'Venda avulsa no balcão', valor: 450.0, tipo: 'entrada', categoria: 'Vendas' },
  { id: 'lan_5', data: '2023-10-06', descricao: 'Compra de material de limpeza', valor: -65.0, tipo: 'saida', categoria: 'Manutenção' },
];

function formatarMoeda(val: number): string {
  const v = Number(val) || 0;
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function Conciliacao() {
  const [textoExtrato, setTextoExtrato] = useState('');
  const [movimentosExtrato, setMovimentosExtrato] = useState<Movimento[]>([]);
  const [lancamentos, setLancamentos] = useState<Movimento[]>(DADOS_EXEMPLO_LANCAMENTOS);
  const [carregando, setCarregando] = useState(false);
  const [nomeArquivo, setNomeArquivo] = useState<string | null>(null);
  const [formatoDetectado, setFormatoDetectado] = useState<string | null>(null);
  const [precisaConferencia, setPrecisaConferencia] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: 'sucesso' | 'aviso' | 'erro'; texto: string } | null>(null);
  const [abaAtiva, setAbaAtiva] = useState<'casados' | 'excecoes' | 'contrapartes'>('casados');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const processarListaMovimentos = (lista: any[]): Movimento[] => {
    return (lista || []).map((m, idx) => ({
      id: m.id || `mov_${idx}`,
      data: m.data || '',
      descricao: m.descricao || 'Sem descrição',
      valor: typeof m.valor === 'number' ? m.valor : 0,
      tipo: m.tipo || (m.valor >= 0 ? 'entrada' : 'saida'),
      categoria: m.categoria,
    }));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCarregando(true);
    setMensagem(null);
    setNomeArquivo(file.name);

    try {
      const res = await lerArquivoExtrato(file);
      const formato = res.formato || file.name.split('.').pop() || 'desconhecido';
      setFormatoDetectado(formato);
      setPrecisaConferencia(Boolean(res.precisaConferencia));

      if (!res.ok && res.erro) {
        setMensagem({ tipo: 'erro', texto: res.erro });
        setMovimentosExtrato([]);
      } else {
        const movs = processarListaMovimentos(res);
        setMovimentosExtrato(movs);

        if (res.precisaConferencia) {
          setMensagem({
            tipo: 'aviso',
            texto: 'Arquivo requer conferência manual (ex.: PDF com dados não estruturados ou imagem).',
          });
        } else {
          setMensagem({
            tipo: 'sucesso',
            texto: `${movs.length} movimentações importadas com sucesso de "${file.name}".`,
          });
        }
      }
    } catch (err: any) {
      setMensagem({ tipo: 'erro', texto: err?.message || 'Falha ao processar arquivo.' });
      setMovimentosExtrato([]);
    } finally {
      setCarregando(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleTextoChange = (val: string) => {
    setTextoExtrato(val);
    setNomeArquivo(null);
    setPrecisaConferencia(false);

    if (!val.trim()) {
      setMovimentosExtrato([]);
      setFormatoDetectado(null);
      return;
    }

    try {
      const parsed = lerExtrato(val);
      const movs = processarListaMovimentos(parsed);
      setMovimentosExtrato(movs);
      setFormatoDetectado(val.includes('<STMTTRN>') ? 'OFX' : 'CSV');
      setMensagem({ tipo: 'sucesso', texto: `${movs.length} movimentações lidas do texto colado.` });
    } catch {
      setMensagem({ tipo: 'erro', texto: 'Não foi possível ler o texto do extrato.' });
    }
  };

  const carregarExemplo = () => {
    setTextoExtrato(DADOS_EXEMPLO_EXTRATO);
    setNomeArquivo(null);
    setPrecisaConferencia(false);
    const parsed = lerExtrato(DADOS_EXEMPLO_EXTRATO);
    setMovimentosExtrato(processarListaMovimentos(parsed));
    setLancamentos(DADOS_EXEMPLO_LANCAMENTOS);
    setFormatoDetectado('CSV (Exemplo)');
    setMensagem({ tipo: 'sucesso', texto: 'Dados de teste carregados com sucesso.' });
  };

  const limpar = () => {
    setTextoExtrato('');
    setMovimentosExtrato([]);
    setNomeArquivo(null);
    setFormatoDetectado(null);
    setPrecisaConferencia(false);
    setMensagem(null);
  };

  const resultado = useMemo(() => {
    if (movimentosExtrato.length === 0 && lancamentos.length === 0) return null;
    const res = conciliar(movimentosExtrato, lancamentos);
    const excecoes = filaExcecoes(res);
    const grupos = porContraparte(res);
    return { ...res, excecoes, grupos };
  }, [movimentosExtrato, lancamentos]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground-950">Conciliação Bancária</h1>
          <p className="text-sm text-gray-500">
            Importe arquivos de extrato (.xlsx, .csv, .ofx, .pdf) ou cole o texto para conciliar com o razão contábil.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={carregarExemplo}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm hover:bg-gray-50"
          >
            Carregar exemplo
          </button>
          <button
            type="button"
            onClick={limpar}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-sm hover:bg-gray-50"
          >
            Limpar
          </button>
        </div>
      </header>

      {/* Seção de Entrada do Extrato */}
      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Extrato Bancário</h2>
            <p className="text-xs text-gray-500">Importe seu arquivo de extrato ou cole o conteúdo diretamente.</p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".xlsx,.xls,.csv,.ofx,.pdf"
              className="hidden"
              id="input-extrato-arquivo"
              data-testid="input-arquivo"
            />
            <label
              htmlFor="input-extrato-arquivo"
              data-testid="btn-subir-arquivo"
              className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 focus:outline-none"
            >
              {carregando ? 'Importando...' : 'Subir arquivo (.xlsx, .csv, .pdf, .ofx)'}
            </label>
          </div>
        </div>

        {nomeArquivo && (
          <div className="flex items-center gap-2 text-xs text-gray-600 bg-gray-50 px-3 py-2 rounded-lg border border-gray-100">
            <span className="font-medium text-gray-800">Arquivo importado:</span>
            <span>{nomeArquivo}</span>
            {formatoDetectado && (
              <span className="ml-auto uppercase rounded bg-gray-200 px-2 py-0.5 text-[10px] font-semibold text-gray-700">
                {formatoDetectado}
              </span>
            )}
          </div>
        )}

        {precisaConferencia && (
          <div
            data-testid="aviso-conferencia"
            className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800"
          >
            <strong>Aviso de Conferência:</strong> Este arquivo precisa de conferência manual. Algumas informações podem
            requerer validação do contador antes do fechamento.
          </div>
        )}

        {mensagem && (
          <div
            className={`rounded-lg border p-3 text-xs ${
              mensagem.tipo === 'sucesso'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : mensagem.tipo === 'aviso'
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {mensagem.texto}
          </div>
        )}

        <div>
          <label htmlFor="textarea-extrato" className="block text-xs font-medium text-gray-700 mb-1">
            Ou cole o texto do extrato (CSV ou OFX):
          </label>
          <textarea
            id="textarea-extrato"
            data-testid="textarea-extrato"
            rows={4}
            value={textoExtrato}
            onChange={(e) => handleTextoChange(e.target.value)}
            placeholder="Ex: 2023-10-01;PAGAMENTO FORNECEDOR;-150,00"
            className="w-full rounded-lg border border-gray-300 p-2.5 font-mono text-xs focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div className="text-right text-xs text-gray-500">
          Movimentos carregados: <strong className="text-gray-800">{movimentosExtrato.length}</strong>
        </div>
      </section>

      {/* Painel de Resultados */}
      {resultado && (
        <section className="space-y-4" data-testid="resumo-conciliacao">
          {/* Métricas Principais */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <span className="text-xs font-medium text-gray-500">Saldo Extrato</span>
              <p className="mt-1 text-lg font-bold text-gray-900">{formatarMoeda(resultado.saldoExtrato)}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <span className="text-xs font-medium text-gray-500">Saldo Sistema</span>
              <p className="mt-1 text-lg font-bold text-gray-900">{formatarMoeda(resultado.saldoSistema)}</p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <span className="text-xs font-medium text-gray-500">Diferença</span>
              <p
                className={`mt-1 text-lg font-bold ${
                  resultado.bate ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {formatarMoeda(resultado.diferenca)}
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <span className="text-xs font-medium text-gray-500">Taxa de Conciliação</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-lg font-bold text-gray-900">{resultado.taxa}%</span>
                <span
                  className={`text-xs font-semibold ${
                    resultado.bate ? 'text-emerald-600' : 'text-amber-600'
                  }`}
                >
                  {resultado.bate ? 'Conciliado' : 'Divergência'}
                </span>
              </div>
            </div>
          </div>

          {/* Abas de Detalhamento */}
          <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
            <div className="flex border-b border-gray-200 bg-gray-50">
              <button
                type="button"
                onClick={() => setAbaAtiva('casados')}
                className={`px-4 py-3 text-xs font-semibold border-b-2 ${
                  abaAtiva === 'casados'
                    ? 'border-indigo-600 text-indigo-600 bg-white'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                Casados ({resultado.casados.length})
              </button>
              <button
                type="button"
                onClick={() => setAbaAtiva('excecoes')}
                className={`px-4 py-3 text-xs font-semibold border-b-2 ${
                  abaAtiva === 'excecoes'
                    ? 'border-indigo-600 text-indigo-600 bg-white'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                Fila de Exceções ({resultado.excecoes.length})
              </button>
              <button
                type="button"
                onClick={() => setAbaAtiva('contrapartes')}
                className={`px-4 py-3 text-xs font-semibold border-b-2 ${
                  abaAtiva === 'contrapartes'
                    ? 'border-indigo-600 text-indigo-600 bg-white'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                Por Contraparte ({resultado.grupos.length})
              </button>
            </div>

            <div className="p-4">
              {abaAtiva === 'casados' && (
                <div className="overflow-x-auto">
                  {resultado.casados.length === 0 ? (
                    <p className="text-center py-6 text-xs text-gray-500">Nenhuma movimentação casada ainda.</p>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-gray-50 text-gray-600">
                        <tr>
                          <th className="py-2 px-3">Data Extrato</th>
                          <th className="py-2 px-3">Descrição Extrato</th>
                          <th className="py-2 px-3">Data Sistema</th>
                          <th className="py-2 px-3">Descrição Sistema</th>
                          <th className="py-2 px-3 text-right">Valor</th>
                          <th className="py-2 px-3 text-center">Diferença (dias)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {resultado.casados.map((c: any, i: number) => (
                          <tr key={i} className="hover:bg-gray-50">
                            <td className="py-2 px-3 text-gray-700">{c.extrato.data}</td>
                            <td className="py-2 px-3 font-medium text-gray-900">{c.extrato.descricao}</td>
                            <td className="py-2 px-3 text-gray-700">{c.lancamento.data}</td>
                            <td className="py-2 px-3 text-gray-800">{c.lancamento.descricao}</td>
                            <td
                              className={`py-2 px-3 text-right font-medium ${
                                c.extrato.valor >= 0 ? 'text-emerald-600' : 'text-gray-900'
                              }`}
                            >
                              {formatarMoeda(c.extrato.valor)}
                            </td>
                            <td className="py-2 px-3 text-center text-gray-500">
                              {c.dias === 0 ? 'Mesmo dia' : `${c.dias} d`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {abaAtiva === 'excecoes' && (
                <div className="overflow-x-auto">
                  {resultado.excecoes.length === 0 ? (
                    <p className="text-center py-6 text-xs text-emerald-600 font-medium">
                      Tudo conciliado! Nenhuma pendência na fila de exceções.
                    </p>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-gray-50 text-gray-600">
                        <tr>
                          <th className="py-2 px-3">Origem</th>
                          <th className="py-2 px-3">Data</th>
                          <th className="py-2 px-3">Descrição</th>
                          <th className="py-2 px-3 text-right">Valor</th>
                          <th className="py-2 px-3">Motivo Sugerido</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {resultado.excecoes.map((ex: any, i: number) => (
                          <tr key={i} className="hover:bg-gray-50">
                            <td className="py-2 px-3">
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                  ex.origem === 'banco'
                                    ? 'bg-sky-100 text-sky-800'
                                    : 'bg-purple-100 text-purple-800'
                                }`}
                              >
                                {ex.origem === 'banco' ? 'Banco' : 'Sistema'}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-gray-700">{ex.data}</td>
                            <td className="py-2 px-3 font-medium text-gray-900">{ex.descricao}</td>
                            <td
                              className={`py-2 px-3 text-right font-medium ${
                                ex.valor >= 0 ? 'text-emerald-600' : 'text-rose-600'
                              }`}
                            >
                              {formatarMoeda(ex.valor)}
                            </td>
                            <td className="py-2 px-3 text-gray-600 italic">{ex.motivo}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {abaAtiva === 'contrapartes' && (
                <div className="overflow-x-auto">
                  {resultado.grupos.length === 0 ? (
                    <p className="text-center py-6 text-xs text-gray-500">Sem agrupamentos de contraparte.</p>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-gray-50 text-gray-600">
                        <tr>
                          <th className="py-2 px-3">Contraparte / Categoria</th>
                          <th className="py-2 px-3 text-center">Itens Casados</th>
                          <th className="py-2 px-3 text-right">Volume Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {resultado.grupos.map((g: any, i: number) => (
                          <tr key={i} className="hover:bg-gray-50">
                            <td className="py-2 px-3 font-medium text-gray-900">{g.contraparte}</td>
                            <td className="py-2 px-3 text-center text-gray-600">{g.itens}</td>
                            <td className="py-2 px-3 text-right font-medium text-gray-900">
                              {formatarMoeda(g.total)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
