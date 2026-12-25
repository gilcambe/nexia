import { useEffect, useMemo, useState } from 'react';
import Card from '@/components/base/Card';
import { useAuth } from '@/components/feature/AuthContext';
import { listUserDocs } from '@/lib/userData';
import { useHistorico } from '@/lib/ferramentas/useHistorico';
import { descobrir, forcaPorDia, type Dia } from '@/lib/ferramentas/descobertas';
// O que funciona em você (25/12/2026): só aparece quando os seus próprios dias mostram diferença clara.
export default function Descobertas() {
  const { user } = useAuth(); const h = useHistorico(user?.id, false); const [dias, setDias] = useState<Dia[] | null>(null);
  useEffect(() => { if (user) void listUserDocs<{ check_in_date: string; sleep_hours: number | null; energy: number | null; stress: number | null; pain_level: number | null }>(user.id, 'daily_readiness', 'check_in_date', 'desc').then((l) => setDias(l.map((d) => ({ data: d.check_in_date.slice(0, 10), sono: d.sleep_hours, energia: d.energy, estresse: d.stress, dor: d.pain_level })))).catch(() => setDias([])); }, [user]);
  const l = useMemo(() => (dias ? descobrir(h.treinos, dias) : []), [h.treinos, dias]); const n = useMemo(() => forcaPorDia(h.treinos).length, [h.treinos]);
  if (h.carregando || !dias) return <p className="p-6 text-center text-sm text-foreground-600">Comparando os seus dias…</p>;
  return <div className="space-y-3" data-testid="descobertas">{l.map((d) => <Card key={d.id} padding="p-4"><p className="font-heading text-lg font-bold leading-snug text-foreground-950">{d.frase}</p><p className="mt-1 text-sm text-foreground-600">{d.detalhe} · {d.dias} treinos comparados</p></Card>)}
    {!l.length && <Card padding="p-5"><p className="font-heading text-lg font-bold text-foreground-950">Ainda estou conhecendo você</p><p className="mt-1 text-sm text-foreground-700">Tenho {n} treinos com carga e {dias.length} check-ins. Preciso de umas 3 a 6 semanas anotando a carga e o check-in do dia (sono e energia) para apontar algo de verdade.</p></Card>}
    <p className="px-1 text-xs text-foreground-600">Compara a sua força nos seus próprios dias. Mostra o que anda junto; não prova a causa.</p></div>;
}
