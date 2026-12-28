import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/components/feature/AuthContext';
import { useNutrition } from '@/components/feature/NutritionContext';
import { refeicaoAgora } from '@/lib/proximoPasso';
import { andamentoRecente, lerAndamento } from '@/lib/treinoAndamento';
import type { PlanoAlimentar } from '@/lib/planoAlimentar';
import TodayCard from './TodayCard';

// Uma ação por vez (24/12/2026): o cartão grande é sempre o próximo passo. Hora da refeição vem antes; depois o treino;
// treino feito, vem a próxima refeição ou a água que falta. O treino nunca some: vira uma linha logo abaixo.
export default function ProximoPasso({ treinouHoje }: { treinouHoje: boolean }) {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { meals, water, waterGoal, addWater, loading } = useNutrition();
  const plano = (profile?.plano_nutri ?? null) as PlanoAlimentar | null;
  const treinando = !!user?.id && andamentoRecente(lerAndamento(user.id));
  const ref = loading || treinando ? null : refeicaoAgora(plano, profile?.horarios_refeicoes ?? {}, meals.map((m) => m.name));
  const falta = Math.max(0, waterGoal - water);
  const caixa = 'relative overflow-hidden rounded-[24px] bg-gradient-to-br from-primary-400 via-primary-500 to-primary-700 p-4 text-white shadow-xl shadow-primary-700/30';
  const botao = 'mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#ffffff] py-3 text-base font-extrabold text-[#c2410c] active:scale-[0.98]';

  if (ref && (ref.naHora || treinouHoje)) {
    const comKcal = !!plano?.refeicoes.find((r) => r.nome === ref.nome)?.macros?.kcal;
    return (
      <>
        <section className={caixa} data-testid="passo-refeicao">
          <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">{ref.naHora ? 'Agora' : 'Próxima refeição'}</p>
          <h2 className="mt-0.5 font-heading text-[22px] font-extrabold leading-tight">{ref.nome} · {ref.hora}</h2>
          <button type="button" onClick={() => navigate('/nutrition?aba=cardapio')} className={botao}><i className="ri-restaurant-line text-lg"></i>Ver o que comer</button>
          {comKcal && ref.naHora && <button type="button" onClick={() => navigate(`/nutrition?aba=cardapio&comi=${ref.hora}`)} className="mt-1.5 w-full py-1.5 text-sm font-bold text-white">Já comi</button>}
        </section>
        <TodayCard treinouHoje={treinouHoje} compacto />
      </>
    );
  }
  if (treinouHoje && !treinando && profile?.onboarding) {
    return (
      <>
        <section className={caixa} data-testid="passo-agua">
          <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">Treino de hoje feito ✓</p>
          <h2 className="mt-0.5 font-heading text-[22px] font-extrabold leading-tight">{falta > 0.05 ? `Faltam ${falta.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} L de água` : 'Dia completo. Descanse bem!'}</h2>
          {falta > 0.05
            ? <button type="button" onClick={() => void addWater(0.25)} className={botao}><i className="ri-drop-line text-lg"></i>Bebi um copo (250 ml)</button>
            : <button type="button" onClick={() => navigate('/evolution')} className={botao}><i className="ri-line-chart-line text-lg"></i>Ver meu progresso</button>}
        </section>
        <TodayCard treinouHoje={treinouHoje} compacto />
      </>
    );
  }
  return <TodayCard treinouHoje={treinouHoje} />;
}
