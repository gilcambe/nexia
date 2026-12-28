import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/components/feature/AuthContext';
import { DIVISOES } from '@/lib/dayPlan';
import { fichaDoPerfil, treinoDaFicha } from '@/lib/ficha';
import { guardarTeste, type RespostasTeste } from '@/lib/experimentar';
import { contarVisitante } from '@/lib/usoTelas';

// Experimentar sem cadastro (24/12/2026): 3 toques e a pessoa vê o treino de verdade. A conta só é pedida para salvar.
const PERGUNTAS: { id: 'goal' | 'place' | 'level'; titulo: string; opcoes: { v: string; l: string; icon: string }[] }[] = [
  { id: 'goal', titulo: 'O que você quer?', opcoes: [
    { v: 'Perda de gordura', l: 'Emagrecer', icon: 'ri-fire-line' }, { v: 'Hipertrofia', l: 'Ganhar músculo', icon: 'ri-boxing-line' },
    { v: 'Condicionamento', l: 'Ter mais fôlego', icon: 'ri-heart-pulse-line' }, { v: 'Saúde', l: 'Cuidar da saúde', icon: 'ri-leaf-line' }] },
  { id: 'place', titulo: 'Onde você vai treinar?', opcoes: [
    { v: 'Academia completa', l: 'Academia', icon: 'ri-building-2-line' }, { v: 'Em casa com halteres', l: 'Em casa, com halteres', icon: 'ri-home-4-line' }, { v: 'Em casa sem equipamento', l: 'Em casa, sem nada', icon: 'ri-body-scan-line' }] },
  { id: 'level', titulo: 'Você já treina?', opcoes: [
    { v: 'Iniciante', l: 'Estou começando', icon: 'ri-seedling-line' }, { v: 'Intermediário', l: 'Já treino há alguns meses', icon: 'ri-run-line' }, { v: 'Avançado', l: 'Treino há anos', icon: 'ri-medal-line' }] },
];

export default function Experimentar() {
  const { user } = useAuth();
  const { search } = useLocation();
  const [r, setR] = useState<Partial<Record<'goal' | 'place' | 'level', string>>>({});
  const passo = PERGUNTAS.findIndex((p) => !r[p.id]);
  const pronto = passo < 0;
  useEffect(() => { document.title = 'Veja o seu treino agora · Body Coach'; }, []);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (!pronto) return;
    contarVisitante('experimentou');
    guardarTeste({ goals: [r.goal!], goal: r.goal!, place: r.place!, level: r.level! } satisfies RespostasTeste);
  }, [pronto, r]);
  const treino = useMemo(() => {
    if (!pronto) return null;
    const respostas = { goals: [r.goal!], goal: r.goal!, place: r.place!, level: r.level!, days: '3', minutes: '60', modality: ['Musculação'] };
    const f = fichaDoPerfil({ onboarding: respostas });
    const t = treinoDaFicha(respostas, f.divisao, 0);
    return { titulo: DIVISOES[f.divisao].dias[0].titulo, dias: DIVISOES[f.divisao].dias.length, sessao: t.sessao };
  }, [pronto, r]);
  if (user) return <Navigate to="/" replace />;

  const p = pronto ? null : PERGUNTAS[passo];
  const criar = `/auth${search ? `${search}&` : '?'}modo=criar`;
  return (
    <div className="min-h-screen bg-background-50 px-4 pb-32 pt-4 text-foreground-950" data-testid="experimentar">
      <div className="mx-auto max-w-md">
        <button type="button" onClick={() => { if (pronto) setR({}); else if (passo > 0) setR((x) => { const n = { ...x }; delete n[PERGUNTAS[passo - 1].id]; return n; }); else window.history.back(); }} className="flex items-center gap-1 py-2 text-sm font-semibold text-foreground-600"><i className="ri-arrow-left-line"></i>{pronto ? 'Mudar as respostas' : 'Voltar'}</button>
        {p && (
          <>
            <p className="mt-4 text-sm text-foreground-500">Pergunta {passo + 1} de 3</p>
            <h1 className="mt-1 font-heading text-3xl font-extrabold">{p.titulo}</h1>
            <div className="mt-6 space-y-3">
              {p.opcoes.map((o) => (
                <button key={o.v} type="button" onClick={() => setR((x) => ({ ...x, [p.id]: o.v }))} className="flex w-full items-center gap-4 rounded-2xl border border-background-300 bg-background-50 px-4 py-4 text-left text-lg font-bold active:scale-[0.98]">
                  <i className={`${o.icon} text-2xl text-primary-600`}></i>{o.l}
                </button>
              ))}
            </div>
          </>
        )}
        {treino && (
          <div data-testid="treino-teste">
            <h1 className="mt-3 font-heading text-3xl font-extrabold">O seu treino fica assim</h1>
            <p className="mt-1 text-sm text-foreground-600">{treino.titulo} · {treino.sessao.exercises.length} exercícios · cerca de {treino.sessao.estimatedMinutes} min</p>
            <ol className="mt-4 divide-y divide-background-200 rounded-2xl border border-background-200">
              {treino.sessao.exercises.map((e, i) => (
                <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-700">{i + 1}</span>
                  <span className="min-w-0 flex-1 text-base font-semibold">{e.name}</span>
                  <span className="shrink-0 text-sm text-foreground-600">{e.targetSets} × {e.targetReps}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-sm text-foreground-700">Com a conta grátis o app ajusta ao seu corpo, mostra como fazer cada exercício e guarda as suas cargas. São {treino.dias} treinos em rodízio, mais a dieta.</p>
          </div>
        )}
      </div>
      {treino && (
        <div className="fixed inset-x-0 bottom-0 border-t border-background-200 bg-background-50 px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3">
          <div className="mx-auto max-w-md text-center">
            <Link to={criar} onClick={() => contarVisitante('quis_salvar')} className="flex items-center justify-center rounded-2xl bg-[#c2410c] py-3.5 text-base font-bold text-white">Salvar e começar grátis</Link>
            <p className="mt-1.5 text-xs text-foreground-600">Sem cartão. Leva menos de 1 minuto.</p>
          </div>
        </div>
      )}
    </div>
  );
}
