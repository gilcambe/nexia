import { useState } from 'react';
import { useAuth } from '@/components/feature/AuthContext';
import { confirmar } from '@/lib/dialogo';
import { lerGuiados, limparGuiado, paraTreinoPronto, salvarGuiados, type MeuGuiado } from '@/lib/ferramentas/meusGuiados';
import { duracaoMin, type TreinoPronto } from '@/lib/ferramentas/treinosProntos';

const campo = 'w-full rounded-lg border border-background-200 bg-background-50 px-2.5 py-2 text-sm text-foreground-900';

// "Meus treinos": monta, edita, apaga e toca o próprio treino guiado.
export default function MeusGuiados({ onTocar }: { onTocar: (t: TreinoPronto) => void }) {
  const { user } = useAuth();
  const uid = user?.id ?? 'anon';
  const [lista, setLista] = useState<MeuGuiado[]>(() => lerGuiados(uid));
  const [edit, setEdit] = useState<{ id?: string; nome: string; texto: string; trabalho: string; descanso: string; voltas: string } | null>(null);
  const [erro, setErro] = useState('');
  const gravar = (l: MeuGuiado[]) => { setLista(l); salvarGuiados(uid, l); };
  const salvar = () => {
    if (!edit) return;
    const g = limparGuiado({ id: edit.id, nome: edit.nome, exercicios: edit.texto.split(/\n|,/), trabalho: Number(edit.trabalho), descanso: Number(edit.descanso), voltas: Number(edit.voltas) });
    if (!g) { setErro('Escreva pelo menos um exercício.'); return; }
    gravar(edit.id ? lista.map((x) => (x.id === g.id ? g : x)) : [g, ...lista]);
    setEdit(null); setErro('');
  };
  if (edit) {
    return (
      <div className="space-y-2 rounded-2xl border border-background-200 bg-background-50 p-3" data-testid="meu-guiado-form">
        <input value={edit.nome} onChange={(e) => setEdit({ ...edit, nome: e.target.value })} placeholder="Nome do treino (ex.: Pernas em casa)" className={campo} aria-label="Nome do treino" />
        <textarea value={edit.texto} onChange={(e) => setEdit({ ...edit, texto: e.target.value })} rows={5} placeholder={'Um exercício por linha:\nAgachamento\nFlexão\nPrancha'} className={campo} aria-label="Exercícios" />
        <div className="grid grid-cols-3 gap-2">
          <label className="text-xs font-semibold text-foreground-500">Trabalho (s)<input inputMode="numeric" value={edit.trabalho} onChange={(e) => setEdit({ ...edit, trabalho: e.target.value.replace(/\D/g, '') })} className={`${campo} mt-0.5`} /></label>
          <label className="text-xs font-semibold text-foreground-500">Descanso (s)<input inputMode="numeric" value={edit.descanso} onChange={(e) => setEdit({ ...edit, descanso: e.target.value.replace(/\D/g, '') })} className={`${campo} mt-0.5`} /></label>
          <label className="text-xs font-semibold text-foreground-500">Voltas<input inputMode="numeric" value={edit.voltas} onChange={(e) => setEdit({ ...edit, voltas: e.target.value.replace(/\D/g, '') })} className={`${campo} mt-0.5`} /></label>
        </div>
        {erro && <p className="text-xs text-red-600">{erro}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={salvar} className="flex-1 rounded-xl bg-primary-500 py-2.5 text-sm font-semibold text-white" data-testid="meu-guiado-salvar">Salvar</button>
          <button type="button" onClick={() => { setEdit(null); setErro(''); }} className="flex-1 rounded-xl border border-background-200 py-2.5 text-sm font-semibold text-foreground-700">Cancelar</button>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-2" data-testid="meus-guiados">
      <button type="button" onClick={() => setEdit({ nome: '', texto: '', trabalho: '30', descanso: '15', voltas: '3' })} className="w-full rounded-xl border border-dashed border-primary-300 py-2.5 text-sm font-semibold text-primary-700" data-testid="meu-guiado-novo">
        <i className="ri-add-line mr-1"></i>Montar meu treino guiado
      </button>
      {!lista.length && <p className="text-center text-xs text-foreground-500">Monte um treino com os seus exercícios e tempos. O app conta o tempo e fala cada exercício.</p>}
      {lista.map((g) => (
        <div key={g.id} className="flex items-center gap-2 rounded-xl border border-background-200 bg-background-50 p-2.5">
          <button type="button" onClick={() => onTocar(paraTreinoPronto(g))} className="flex min-w-0 flex-1 items-center gap-2 text-left">
            <i className="ri-play-circle-fill text-2xl text-primary-500"></i>
            <span className="min-w-0"><b className="block truncate text-sm text-foreground-950">{g.nome}</b><span className="text-xs text-foreground-500">{g.exercicios.length} exercícios · {g.voltas} voltas · {duracaoMin(paraTreinoPronto(g))} min</span></span>
          </button>
          <button type="button" aria-label={`Editar ${g.nome}`} onClick={() => setEdit({ id: g.id, nome: g.nome, texto: g.exercicios.join('\n'), trabalho: String(g.trabalho), descanso: String(g.descanso), voltas: String(g.voltas) })} className="p-1 text-foreground-500"><i className="ri-pencil-line"></i></button>
          <button type="button" aria-label={`Apagar ${g.nome}`} onClick={async () => { if (await confirmar(`Apagar "${g.nome}"?`)) gravar(lista.filter((x) => x.id !== g.id)); }} className="p-1 text-red-600"><i className="ri-delete-bin-line"></i></button>
        </div>
      ))}
    </div>
  );
}
