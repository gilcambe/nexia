import { useEffect, useState } from 'react';
import { meuCoach, MOTIVOS, pedirTroca, type Motivo } from '@/lib/coach/acompanha';

// Aluno com coach (15/12/2026): pede a troca ao coach, com o motivo. O coach aprova com um toque e a
// ficha muda sozinha. Quem treina sozinho não vê este botão (troca direto pela lista, como antes).
export default function PedirTrocaCoach({ exercicio, exId, grupo, sugestoes }: { exercicio: string; exId: string; grupo: string; sugestoes: { id: string; nome: string }[] }) {
  const [coach, setCoach] = useState<{ uid: string; nome: string } | null>(null);
  const [aberto, setAberto] = useState(false);
  const [motivo, setMotivo] = useState<Motivo>('aparelho');
  const [detalhe, setDetalhe] = useState('');
  const [estado, setEstado] = useState<'' | 'enviando' | 'ok' | 'erro'>('');
  useEffect(() => { meuCoach().then(setCoach).catch(() => setCoach(null)); }, []);
  if (!coach) return null;
  if (estado === 'ok') return <p className="mt-2 rounded-2xl bg-primary-50 px-4 py-3 text-sm font-semibold text-primary-700" data-testid="troca-pedida"><i className="ri-check-line mr-1"></i>Pedido enviado para {coach.nome}. Você recebe a resposta na conversa.</p>;
  if (!aberto) {
    return (
      <button type="button" onClick={() => setAberto(true)} className="mt-2 w-full rounded-2xl border border-primary-300 bg-background-50 px-4 py-3 text-left text-base font-semibold text-primary-700" data-testid="pedir-troca-coach">
        <i className="ri-user-voice-line mr-1"></i>Pedir a troca para {coach.nome}
      </button>
    );
  }
  const enviar = async () => {
    setEstado('enviando');
    try { await pedirTroca(coach.uid, { exercicio, exId, grupo, motivo, detalhe, sugestoes }); setEstado('ok'); } catch { setEstado('erro'); }
  };
  return (
    <div className="mt-2 rounded-2xl border border-primary-300 p-3">
      <p className="text-sm font-semibold text-foreground-900">Por que quer trocar {exercicio}?</p>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        {MOTIVOS.map((m) => (
          <button key={m.id} type="button" onClick={() => setMotivo(m.id)} aria-pressed={motivo === m.id}
            className={`rounded-xl border-2 px-2 py-2 text-xs font-semibold ${motivo === m.id ? 'border-primary-500 bg-primary-50 text-primary-800' : 'border-background-200 text-foreground-700'}`}>{m.nome}</button>
        ))}
      </div>
      <input value={detalhe} onChange={(e) => setDetalhe(e.target.value)} maxLength={300} placeholder="Quer explicar? (opcional)" className="mt-2 w-full rounded-xl border border-background-200 bg-background-50 px-3 py-2 text-sm" />
      <button type="button" onClick={() => void enviar()} disabled={estado === 'enviando'} className="mt-2 w-full rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-semibold text-background-50 disabled:opacity-60" data-testid="enviar-pedido-troca">
        {estado === 'enviando' ? 'Enviando...' : 'Enviar pedido'}
      </button>
      {estado === 'erro' && <p className="mt-1 text-sm text-rose-600">Não deu para enviar. Tente de novo.</p>}
    </div>
  );
}
