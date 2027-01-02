import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { empresa, lancamentos, salvarLancamento, apagarLancamento, relatorio } from '../lib/dados.js';
import { lancamentosParaCSV, baixarArquivo } from '../lib/exportar.js';
import { dinheiro, dataCurta, hoje, MESES } from '../lib/formato.js';
import { useLoja } from '../lib/usar';

export default function Lancamentos() {
  useLoja();
  const { id } = useParams();
  const nav = useNavigate();
  const emp = empresa(id!);
  const [form, setForm] = useState<any | null>(null);

  if (!emp) {
    return (
      <div className="space-y-3">
        <p className="text-slate-500">Empresa não encontrada.</p>
        <button onClick={() => nav('/empresas')} className="text-kernexAzul font-semibold">← Empresas</button>
      </div>
    );
  }

  const agora = new Date();
  const rel = relatorio(emp.id, agora.getFullYear(), agora.getMonth());
  const ls = lancamentos(emp.id);
  const novo = () => ({ id: '', empresaId: emp.id, tipo: 'entrada', data: hoje(), valor: '', categoria: '', descricao: '' });

  const guardar = () => {
    if (!form.data || !(Number(form.valor) > 0)) return;
    salvarLancamento({ ...form, valor: Number(form.valor) });
    setForm(null);
  };

  return (
    <div className="space-y-5">
      <button onClick={() => nav('/empresas')} className="text-sm text-slate-500 hover:text-kernexAzul">← Empresas</button>
      <div>
        <h1 className="text-2xl font-extrabold text-tinta">{emp.nome}</h1>
        <p className="text-slate-500 text-sm">{emp.regime === 'presumido' ? 'Lucro Presumido' : 'Simples Nacional'} · livro-caixa de {MESES[agora.getMonth()]}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Mini titulo="Entradas" valor={dinheiro(rel.entradas)} cor="text-emerald-600" />
        <Mini titulo="Saídas" valor={dinheiro(rel.saidas)} cor="text-rose-600" />
        <Mini titulo="Resultado" valor={dinheiro(rel.resultado)} cor={rel.resultado >= 0 ? 'text-emerald-600' : 'text-rose-600'} />
        <Mini titulo={`Imposto estimado (${Math.round(rel.aliquota * 100)}%)`} valor={dinheiro(rel.impostoEstimado)} cor="text-tinta" />
      </div>
      <p className="text-xs text-slate-400 -mt-2">Imposto é só uma estimativa sobre o faturamento. A apuração oficial é do contador.</p>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-500">Lançamentos</h2>
        <div className="flex items-center gap-3">
          {ls.length > 0 && (
            <>
              <button onClick={() => baixarArquivo(`lancamentos-${emp.nome.replace(/\s+/g, '-').toLowerCase()}.csv`, lancamentosParaCSV(ls))} className="text-sm text-slate-500 hover:text-kernexAzul font-semibold">⬇ CSV</button>
              <button onClick={() => window.print()} className="text-sm text-slate-500 hover:text-kernexAzul font-semibold">🖨 Imprimir</button>
            </>
          )}
          <button onClick={() => setForm(novo())} className="px-4 py-2 rounded-full bg-kernexAzul text-white text-sm font-semibold">+ Lançar</button>
        </div>
      </div>

      <div className="space-y-2">
        {ls.length === 0 && <p className="text-slate-500 text-sm">Nenhum lançamento neste mês.</p>}
        {ls.map((l) => (
          <div key={l.id} className="bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className={'w-2 h-2 rounded-full ' + (l.tipo === 'entrada' ? 'bg-emerald-500' : 'bg-rose-500')} />
              <div className="min-w-0">
                <div className="font-medium text-tinta truncate">{l.categoria || (l.tipo === 'entrada' ? 'Entrada' : 'Saída')}</div>
                <div className="text-xs text-slate-500 truncate">{dataCurta(l.data)} · {l.descricao || '—'}</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={'font-semibold ' + (l.tipo === 'entrada' ? 'text-emerald-600' : 'text-rose-600')}>
                {l.tipo === 'entrada' ? '+' : '−'} {dinheiro(l.valor)}
              </span>
              <button onClick={() => setForm({ ...l, valor: String(l.valor) })} className="text-xs text-slate-500 hover:text-kernexAzul">Editar</button>
              <button onClick={() => { if (confirm('Apagar este lançamento?')) apagarLancamento(l.id); }} className="text-xs text-rose-500 hover:text-rose-700">Apagar</button>
            </div>
          </div>
        ))}
      </div>

      {form && (
        <div className="fixed inset-0 z-30 bg-black/40 flex items-end sm:items-center justify-center p-4" onClick={() => setForm(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3" onClick={(ev) => ev.stopPropagation()}>
            <h2 className="font-bold text-lg text-tinta">{form.id ? 'Editar lançamento' : 'Novo lançamento'}</h2>
            <div className="flex gap-2">
              {(['entrada', 'saida'] as const).map((t) => (
                <button key={t} onClick={() => setForm({ ...form, tipo: t })}
                  className={'flex-1 py-2 rounded-xl text-sm font-semibold border ' + (form.tipo === t ? (t === 'entrada' ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-rose-500 text-white border-rose-500') : 'border-slate-300 text-slate-600')}>
                  {t === 'entrada' ? 'Entrada' : 'Saída'}
                </button>
              ))}
            </div>
            <label className="block"><span className="text-xs text-slate-500">Data</span>
              <input type="date" value={form.data} onChange={(ev) => setForm({ ...form, data: ev.target.value })} className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2" /></label>
            <label className="block"><span className="text-xs text-slate-500">Valor (R$)</span>
              <input type="number" inputMode="decimal" value={form.valor} onChange={(ev) => setForm({ ...form, valor: ev.target.value })} className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2" /></label>
            <label className="block"><span className="text-xs text-slate-500">Categoria</span>
              <input value={form.categoria} onChange={(ev) => setForm({ ...form, categoria: ev.target.value })} className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2" /></label>
            <label className="block"><span className="text-xs text-slate-500">Descrição</span>
              <input value={form.descricao} onChange={(ev) => setForm({ ...form, descricao: ev.target.value })} className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2" /></label>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setForm(null)} className="px-4 py-2 text-sm text-slate-500">Cancelar</button>
              <button onClick={guardar} className="px-4 py-2 rounded-full bg-kernexAzul text-white text-sm font-semibold">Salvar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Mini({ titulo, valor, cor }: { titulo: string; valor: string; cor: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <div className="text-xs text-slate-500">{titulo}</div>
      <div className={'text-lg font-extrabold mt-1 ' + cor}>{valor}</div>
    </div>
  );
}
