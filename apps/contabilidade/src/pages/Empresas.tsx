import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { empresas, salvarEmpresa, apagarEmpresa } from '../lib/dados.js';
import { REGIMES } from '../lib/contabilidade.js';
import { useLoja } from '../lib/usar';

const vazia = { id: '', nome: '', cnpj: '', regime: 'simples', responsavel: '' };

export default function Empresas() {
  useLoja();
  const nav = useNavigate();
  const [form, setForm] = useState<any | null>(null);
  const lista = empresas();

  const guardar = () => {
    if (!form.nome.trim()) return;
    salvarEmpresa(form);
    setForm(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-tinta">Empresas</h1>
        <button onClick={() => setForm({ ...vazia })} className="px-4 py-2 rounded-full bg-kernexAzul text-white text-sm font-semibold">
          + Nova empresa
        </button>
      </div>

      <div className="space-y-2">
        {lista.length === 0 && <p className="text-slate-500 text-sm">Nenhuma empresa cadastrada.</p>}
        {lista.map((e) => (
          <div key={e.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center justify-between gap-3">
            <button onClick={() => nav(`/empresa/${e.id}`)} className="text-left flex-1">
              <div className="font-semibold text-tinta">{e.nome}</div>
              <div className="text-xs text-slate-500">{e.cnpj || 'sem CNPJ'} · {REGIMES[e.regime]} · {e.responsavel || 'sem responsável'}</div>
            </button>
            <div className="flex items-center gap-2">
              <button onClick={() => setForm({ ...e })} className="text-sm text-slate-500 hover:text-kernexAzul">Editar</button>
              <button
                onClick={() => { if (confirm(`Apagar "${e.nome}" e seus lançamentos?`)) apagarEmpresa(e.id); }}
                className="text-sm text-rose-500 hover:text-rose-700"
              >
                Apagar
              </button>
            </div>
          </div>
        ))}
      </div>

      {form && (
        <div className="fixed inset-0 z-30 bg-black/40 flex items-end sm:items-center justify-center p-4" onClick={() => setForm(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3" onClick={(ev) => ev.stopPropagation()}>
            <h2 className="font-bold text-lg text-tinta">{form.id ? 'Editar empresa' : 'Nova empresa'}</h2>
            <Campo rotulo="Nome" valor={form.nome} ao={(v) => setForm({ ...form, nome: v })} />
            <Campo rotulo="CNPJ" valor={form.cnpj} ao={(v) => setForm({ ...form, cnpj: v })} />
            <label className="block">
              <span className="text-xs text-slate-500">Regime</span>
              <select value={form.regime} onChange={(ev) => setForm({ ...form, regime: ev.target.value })} className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2">
                {Object.entries(REGIMES).map(([k, v]) => <option key={k} value={k}>{v as string}</option>)}
              </select>
            </label>
            <Campo rotulo="Responsável" valor={form.responsavel} ao={(v) => setForm({ ...form, responsavel: v })} />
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

function Campo({ rotulo, valor, ao }: { rotulo: string; valor: string; ao: (v: string) => void }) {
  return (
    <label className="block">
      <span className="text-xs text-slate-500">{rotulo}</span>
      <input value={valor} onChange={(ev) => ao(ev.target.value)} className="w-full mt-1 border border-slate-300 rounded-xl px-3 py-2" />
    </label>
  );
}
