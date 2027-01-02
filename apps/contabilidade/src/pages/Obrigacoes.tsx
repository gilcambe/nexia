import { useState } from 'react';
import { empresas, obrigacaoFeita, marcarObrigacao } from '../lib/dados.js';
import { obrigacoesDoMes, chaveObrigacao } from '../lib/obrigacoes.js';
import { obrigacoesParaCSV, baixarArquivo } from '../lib/exportar.js';
import { dataCurta, MESES } from '../lib/formato.js';
import { REGIMES } from '../lib/contabilidade.js';
import { useLoja } from '../lib/usar';

export default function Obrigacoes() {
  useLoja();
  const es = empresas();
  const agora = new Date();
  const [ano, setAno] = useState(agora.getFullYear());
  const [mes, setMes] = useState(agora.getMonth() + 1); // 1-based

  const mudarMes = (d: number) => {
    let m = mes + d, a = ano;
    if (m < 1) { m = 12; a -= 1; }
    if (m > 12) { m = 1; a += 1; }
    setMes(m); setAno(a);
  };

  // Monta as linhas de todas as empresas para o mês escolhido.
  const porEmpresa = es.map((e: any) => {
    const itens = obrigacoesDoMes(e.regime, ano, mes).map((o) => {
      const chave = chaveObrigacao(e.id, ano, mes, o.nome);
      return { ...o, chave, feita: obrigacaoFeita(chave) };
    });
    return { empresa: e, itens };
  });
  const todas = porEmpresa.flatMap((g) => g.itens);
  const pendentes = todas.filter((o) => !o.feita).length;

  const exportar = () => {
    const linhas = porEmpresa.flatMap((g) => g.itens.map((o) => ({ ...o, empresa: g.empresa.nome })));
    baixarArquivo(`obrigacoes-${ano}-${String(mes).padStart(2, '0')}.csv`, obrigacoesParaCSV(linhas));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-tinta">Obrigações do mês</h1>
          <p className="text-slate-500 text-sm">
            {pendentes === 0 ? 'Tudo em dia neste mês. 🎉' : `${pendentes} obrigação(ões) pendente(s).`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => mudarMes(-1)} className="w-9 h-9 rounded-full border border-slate-300 text-slate-600">‹</button>
          <span className="font-semibold text-tinta w-40 text-center capitalize">{MESES[mes - 1]} de {ano}</span>
          <button onClick={() => mudarMes(1)} className="w-9 h-9 rounded-full border border-slate-300 text-slate-600">›</button>
        </div>
      </div>

      {es.length === 0 && <p className="text-slate-500 text-sm">Nenhuma empresa cadastrada. Cadastre em “Empresas”.</p>}

      {todas.length > 0 && (
        <button onClick={exportar} className="text-sm text-kernexAzul font-semibold">⬇ Exportar agenda (CSV)</button>
      )}

      <div className="space-y-5">
        {porEmpresa.map(({ empresa, itens }) => (
          <section key={empresa.id}>
            <h2 className="text-sm font-semibold text-slate-500 mb-2">
              {empresa.nome} · {REGIMES[empresa.regime]}
            </h2>
            <div className="space-y-2">
              {itens.map((o) => (
                <label key={o.chave} className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={o.feita}
                    onChange={(ev) => marcarObrigacao(o.chave, ev.target.checked)}
                    className="w-5 h-5 accent-kernexAzul shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className={'font-medium ' + (o.feita ? 'text-slate-400 line-through' : 'text-tinta')}>{o.nome}</div>
                    <div className="text-xs text-slate-500 truncate">{o.descricao}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs text-slate-400">vence</div>
                    <div className={'text-sm font-semibold ' + (o.feita ? 'text-slate-400' : 'text-tinta')}>{dataCurta(o.vencimento)}</div>
                  </div>
                </label>
              ))}
            </div>
          </section>
        ))}
      </div>

      <p className="text-xs text-slate-400">
        As datas são os vencimentos padrão de cada obrigação; feriados podem antecipar. A apuração e a entrega são do contador.
      </p>
    </div>
  );
}
