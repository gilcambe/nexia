import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/components/feature/AuthContext';
import { blocoAtual } from '@/lib/dayPlan';
import { temFichaCoach } from '@/lib/coach/fichaCoach';
import { blocoDeHoje, oQueMuda, precisaGuardarBloco, temRevisao } from '@/lib/revisao4semanas';
import { gravarOuGuardar } from '@/lib/pendentes';

// Quem treina sozinho: a cada 4 semanas o app propõe trocar alguns exercícios e a pessoa decide (24/12/2026).
export default function RevisaoTreino() {
  const { user, profile, refreshProfile } = useAuth();
  const [vendo, setVendo] = useState(false);
  const [saiu, setSaiu] = useState(false);
  const ob = profile?.onboarding as Record<string, unknown> | undefined;
  const p = profile as unknown as { ficha_coach?: unknown; ficha?: { divisao?: string }; mobility?: string[] } | null;
  const sozinho = !!ob && !temFichaCoach(p?.ficha_coach);
  const guardar = (m: Record<string, unknown>) => (user?.id ? gravarOuGuardar(user.id, 'profile', 'main', { onboarding: { ...ob, ...m } }, true).then(() => refreshProfile()).catch(() => undefined) : undefined);
  // Primeira vez: guarda o treino que a pessoa já está usando, para nada mudar sem ela aceitar.
  const falta = sozinho && precisaGuardarBloco(ob);
  useEffect(() => { if (falta) void guardar(blocoDeHoje()); }, [falta]); // eslint-disable-line react-hooks/exhaustive-deps
  const mostra = sozinho && temRevisao(ob) && !saiu;
  const trocas = useMemo(() => { if (!mostra) return []; try { return oQueMuda({ ficha: p?.ficha, onboarding: ob, mobility: p?.mobility }); } catch { return []; } }, [mostra]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!mostra || !trocas.length) return null;
  const n = trocas.reduce((t, d) => t + d.entra.length, 0);
  const decidir = (aceita: boolean) => { setSaiu(true); void guardar(aceita ? blocoDeHoje() : { bloco_visto: String(blocoAtual()) }); };
  return (
    <div className="rounded-[20px] border border-primary-200 bg-primary-50 p-3" data-testid="revisao-treino">
      <p className="text-sm font-semibold text-foreground-950">Hora de renovar o treino</p>
      <p className="mt-0.5 text-xs text-foreground-700">Você já fez 4 semanas com estes exercícios. Troco {n} para o corpo não se acostumar; os principais ficam.</p>
      {vendo && <ul className="mt-2 space-y-1.5 text-xs text-foreground-800">{trocas.map((d) => <li key={d.dia}><strong>{d.dia}</strong>{d.sai.length > 0 && <span className="block">Sai: {d.sai.join(', ')}</span>}{d.entra.length > 0 && <span className="block">Entra: {d.entra.join(', ')}</span>}</li>)}</ul>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => decidir(true)} className="rounded-xl bg-primary-500 px-4 py-2.5 text-sm font-bold text-white">Aceitar a troca</button>
        <button type="button" onClick={() => decidir(false)} className="rounded-xl border border-background-300 px-3 py-2.5 text-sm font-semibold text-foreground-700">Manter o atual</button>
        <button type="button" onClick={() => setVendo((v) => !v)} className="px-1 py-2 text-sm font-semibold text-primary-700">{vendo ? 'Esconder' : 'Ver o que muda'}</button>
      </div>
    </div>
  );
}
