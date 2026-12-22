import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { evolucaoInfo, type ProximaAvaliacao } from '@/lib/avaliacao/coach';

// Contagem para a próxima reavaliação marcada pelo coach (15/12/2026), na Início do aluno com coach.
// Sem data marcada (ou já passou), não aparece. Os detalhes e "pôr na agenda" ficam em Perfil.
const diasAte = (data: string, agora = Date.now()) => {
  const hoje = new Date(agora - 3 * 3600000).toISOString().slice(0, 10);
  return Math.round((Date.parse(`${data}T12:00:00Z`) - Date.parse(`${hoje}T12:00:00Z`)) / 86400000);
};

export default function ProximaReavaliacao() {
  const [prox, setProx] = useState<ProximaAvaliacao | null>(null);
  useEffect(() => { evolucaoInfo().then((r) => setProx(r.coach ? r.proximaAvaliacao : null)).catch(() => setProx(null)); }, []);
  if (!prox) return null;
  const d = diasAte(prox.data);
  if (d < 0) return null;
  return (
    <Link to="/profile" className="flex items-center gap-3 rounded-2xl border border-accent-300 bg-accent-50 px-3 py-2.5" data-testid="proxima-reavaliacao">
      <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-accent-500 text-background-50">
        <span className="text-lg font-bold leading-none">{d}</span><span className="text-[11px] font-semibold uppercase">{d === 1 ? 'dia' : 'dias'}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-foreground-950">{d === 0 ? 'Reavaliação hoje' : d === 1 ? 'Reavaliação amanhã' : `Reavaliação em ${d} dias`}</span>
        <span className="block truncate text-xs text-foreground-600">{prox.data.split('-').reverse().join('/')}{prox.hora ? ` às ${prox.hora}` : ''} · toque para ver como se preparar</span>
      </span>
    </Link>
  );
}
