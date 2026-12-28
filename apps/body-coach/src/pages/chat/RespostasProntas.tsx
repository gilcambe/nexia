import { useState } from 'react';
import AgendarMensagem from './AgendarMensagem';
import { perguntar } from '@/lib/coachAI';
import { aplicarModelo, lerRespostas, salvarRespostas, type Resposta } from '@/lib/respostasProntas';

// Respostas prontas do coach (15/12/2026): um toque põe o texto na caixa, já com o nome do aluno.
// O coach cria, edita e apaga as suas. Ficam guardadas neste celular.
export default function RespostasProntas({ nomeAluno, aluno, texto, conversa, onUsar }: { nomeAluno: string; aluno: string; texto: string; conversa: () => string; onUsar: (texto: string) => void }) {
  const [aberto, setAberto] = useState(false);
  const [lista, setLista] = useState<Resposta[]>(lerRespostas);
  const [edit, setEdit] = useState<Resposta | null>(null);
  const [agendar, setAgendar] = useState(false);
  const [resumo, setResumo] = useState('');
  const resumir = async () => {
    setResumo('Lendo a conversa...');
    try { setResumo((await perguntar('coach', `Resuma esta conversa entre coach e aluno em até 5 linhas curtas: como o aluno está, dores ou queixas, o que ele pediu e o que o coach ficou de fazer. Só o que está escrito.\n\n${conversa()}`, {})).trim() || 'Não consegui resumir agora.'); } catch (e) { setResumo((e as Error).message); }
  };
  const guardar = (l: Resposta[]) => { setLista(l); salvarRespostas(l); };
  return (
    <>
      <button type="button" onClick={() => setAberto(true)} aria-label="Respostas prontas" title="Respostas prontas" data-testid="respostas-prontas"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-background-200 text-foreground-600"><i className="ri-chat-quote-line"></i></button>
      {aberto && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4" role="dialog" aria-label="Respostas prontas">
          <div className="flex max-h-[85vh] w-full max-w-md flex-col rounded-t-3xl bg-background-50 p-4 shadow-xl sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-foreground-950">Mensagens</h3>
              <button type="button" onClick={() => { setAberto(false); setEdit(null); }} aria-label="Fechar" className="flex h-10 w-10 items-center justify-center rounded-full text-foreground-500"><i className="ri-close-line text-2xl"></i></button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-background-100 p-1 text-sm font-semibold" role="tablist">
              {([[false, 'Prontas'], [true, 'Agendar']] as const).map(([v, n]) => <button key={n} type="button" role="tab" aria-selected={agendar === v} onClick={() => setAgendar(v)} className={`rounded-lg py-2 ${agendar === v ? 'bg-background-50 text-foreground-950 shadow-sm' : 'text-foreground-600'}`}>{n}</button>)}
            </div>
            <button type="button" onClick={() => void resumir()} className="mt-2 w-full rounded-xl border border-background-200 py-2.5 text-sm font-semibold text-foreground-800"><i className="ri-file-list-line mr-1"></i>Resumir esta conversa</button>
            {resumo && <p className="mt-2 max-h-40 overflow-y-auto whitespace-pre-line rounded-xl bg-background-100 p-3 text-sm text-foreground-900" data-testid="resumo-conversa">{resumo}</p>}
            {agendar ? <div className="overflow-y-auto"><AgendarMensagem aluno={aluno} nome={nomeAluno} inicial={texto} /></div> : <>
            <p className="mt-2 text-xs text-foreground-500">Use {'{nome}'} para o primeiro nome do aluno.</p>
            {edit ? (
              <div className="mt-2 space-y-2">
                <input value={edit.titulo} onChange={(e) => setEdit({ ...edit, titulo: e.target.value })} maxLength={40} placeholder="Nome (ex.: Parabéns)" className="w-full rounded-xl border border-background-200 bg-background-50 px-3 py-2 text-sm" />
                <textarea value={edit.texto} onChange={(e) => setEdit({ ...edit, texto: e.target.value })} rows={4} maxLength={1500} className="w-full rounded-xl border border-background-200 bg-background-50 px-3 py-2 text-sm" />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setEdit(null)} className="text-sm text-foreground-600">Cancelar</button>
                  <button type="button" disabled={!edit.titulo.trim() || !edit.texto.trim()} onClick={() => { guardar(lista.some((r) => r.id === edit.id) ? lista.map((r) => (r.id === edit.id ? edit : r)) : [...lista, edit]); setEdit(null); }}
                    className="rounded-xl bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 disabled:opacity-50">Salvar</button>
                </div>
              </div>
            ) : (
              <>
                <ul className="mt-2 flex-1 space-y-2 overflow-y-auto">
                  {lista.map((r) => (
                    <li key={r.id} className="rounded-xl border border-background-200 p-2">
                      <button type="button" onClick={() => { onUsar(aplicarModelo(r.texto, nomeAluno)); setAberto(false); }} className="w-full text-left" data-testid="usar-resposta">
                        <p className="text-sm font-semibold text-foreground-900">{r.titulo}</p>
                        <p className="line-clamp-2 text-xs text-foreground-600">{aplicarModelo(r.texto, nomeAluno)}</p>
                      </button>
                      <div className="mt-1 flex justify-end gap-3 text-xs font-semibold">
                        <button type="button" onClick={() => setEdit(r)} className="text-primary-600">Editar</button>
                        <button type="button" onClick={() => { if (confirm(`Apagar "${r.titulo}"?`)) guardar(lista.filter((x) => x.id !== r.id)); }} className="text-rose-600">Apagar</button>
                      </div>
                    </li>
                  ))}
                </ul>
                <button type="button" onClick={() => setEdit({ id: Date.now().toString(36), titulo: '', texto: '' })} className="mt-2 w-full rounded-xl border-2 border-dashed border-primary-300 px-4 py-2.5 text-sm font-semibold text-primary-700">
                  <i className="ri-add-line mr-1"></i>Nova resposta
                </button>
              </>
            )}
            </>}
          </div>
        </div>
      )}
    </>
  );
}
