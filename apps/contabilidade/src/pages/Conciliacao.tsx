import { useState, useMemo } from 'react';
import { empresas, lancamentos } from '../lib/dados.js';
import { lerExtrato, conciliar, filaExcecoes, porContraparte } from '../lib/conciliacao.js';
import { dinheiro, dataCurta } from '../lib/formato.js';
import { useLoja } from '../lib/usar';

// Monta um extrato de exemplo que casa com os lançamentos de teste da empresa (+1 tarifa só no banco).
function extratoExemplo(empresaId: string): string {
  const ls = lancamentos(empresaId);
  const linhas = ls.map((l: any) => `${l.data};${l.categoria || l.descricao || 'Movimento'};${l.tipo === 'saida' ? '-' : ''}${String(l.valor).replace('.', ',')}`);
  const ultima = ls[0]?.data || new Date().toISOString().slice(0, 10);
  linhas.push(`${ultima};Tarifa bancária;-29,90`);
  return linhas.join('\n');
}

export default function Conciliacao() {
  useLoja();
  const es = empresas();
  const [empresaId, setEmpresaId] = useState(es[0]?.id || '');
  const [texto, setTexto] = useState('');
  const [rodou, setRodou] = useState(false);

  const res = useMemo(() => {
    if (!rodou || !empresaId) return null;
    const r = conciliar(lerExtrato(texto), lancamentos(empresaId), { janelaDias: 3 });
    return { r, fila: filaExcecoes(r), grupos: porContraparte(r) };
  }, [rodou, texto, empresaId]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-tinta">Conciliação</h1>
        <p className="text-slate-500 text-sm">Cole o extrato do banco. A conta é exata, feita em código — sem limite de IA.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <select value={empresaId} onChange={(e) => { setEmpresaId(e.target.value); setRodou(false); }} className="border border-slate-300 rounded-xl px-3 py-2 text-sm">
            {es.map((e: any) => <option key={e.id} value={e.id}>{e.nome}</option>)}
          </select>
          <button onClick={() => { setTexto(extratoExemplo(empresaId)); setRodou(false); }} className="text-sm text-kernexAzul font-semibold">Usar extrato de exemplo</button>
          <span className="text-xs text-slate-400">aceita CSV (data;descrição;valor) ou OFX</span>
        </div>
        <textarea
          value={texto}
          onChange={(e) => { setTexto(e.target.value); setRodou(false); }}
          placeholder={'2026-12-03;Cliente ABC;8200,00\n2026-12-05;Fornecedor Farinha;-3200,00'}
          className="w-full h-40 border border-slate-300 rounded-xl p-3 font-mono text-xs"
        />
        <button onClick={() => setRodou(true)} disabled={!texto.trim()} className="px-5 py-2 rounded-full bg-kernexAzul text-white text-sm font-semibold disabled:opacity-40">
          Conciliar
        </button>
      </div>

      {res && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Mini titulo="Saldo do extrato" valor={dinheiro(res.r.saldoExtrato)} />
            <Mini titulo="Saldo do sistema" valor={dinheiro(res.r.saldoSistema)} />
            <Mini titulo="Diferença" valor={dinheiro(res.r.diferenca)} cor={res.r.bate ? 'text-emerald-600' : 'text-rose-600'} />
            <Mini titulo="Conciliado" valor={`${res.r.taxa}%`} cor="text-kernexAzul" />
          </div>

          {res.r.bate
            ? <p className="text-sm font-semibold text-emerald-600">✓ Bateu: o extrato fecha com o sistema.</p>
            : <p className="text-sm font-semibold text-rose-600">⚠ Diferença de {dinheiro(Math.abs(res.r.diferenca))} — veja a fila de exceções abaixo.</p>}

          <Secao titulo={`Casados por contraparte (${res.r.casados.length} movimentos)`}>
            {res.grupos.map((g: any) => (
              <Linha key={g.contraparte} esq={g.contraparte} dir={dinheiro(g.total)} sub={`${g.itens} movimento(s)`} cor="emerald" />
            ))}
            {res.grupos.length === 0 && <Vazio>Nada casado ainda.</Vazio>}
          </Secao>

          <Secao titulo={`Fila de exceções (${res.fila.length}) — o que conferir`}>
            {res.fila.map((f: any, i: number) => (
              <Linha key={i} esq={f.descricao || f.categoria || '—'} dir={dinheiro(f.valor)} sub={`${dataCurta(f.data)} · ${f.motivo}`} cor={f.origem === 'banco' ? 'amber' : 'slate'} />
            ))}
            {res.fila.length === 0 && <Vazio>Nenhuma exceção: tudo casou. 🎉</Vazio>}
          </Secao>
        </>
      )}
    </div>
  );
}

function Mini({ titulo, valor, cor }: { titulo: string; valor: string; cor?: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <div className="text-xs text-slate-500">{titulo}</div>
      <div className={'text-lg font-extrabold mt-1 ' + (cor || 'text-tinta')}>{valor}</div>
    </div>
  );
}
function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-sm font-semibold text-slate-500 mb-2">{titulo}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}
function Linha({ esq, dir, sub, cor }: { esq: string; dir: string; sub: string; cor: string }) {
  const barra = cor === 'emerald' ? 'bg-emerald-500' : cor === 'amber' ? 'bg-amber-500' : 'bg-slate-400';
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <span className={'w-2 h-2 rounded-full ' + barra} />
        <div className="min-w-0">
          <div className="font-medium text-tinta truncate">{esq}</div>
          <div className="text-xs text-slate-500 truncate">{sub}</div>
        </div>
      </div>
      <div className="font-semibold text-tinta whitespace-nowrap">{dir}</div>
    </div>
  );
}
function Vazio({ children }: { children: React.ReactNode }) {
  return <p className="text-slate-500 text-sm">{children}</p>;
}
