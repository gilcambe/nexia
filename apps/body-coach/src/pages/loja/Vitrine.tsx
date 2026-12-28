import { Link } from 'react-router-dom';
import type { CoachPublico } from '@/lib/coach/negocio';
import { reais } from '@/lib/ferramentas/pix';

// Página de vendas do coach (15/12/2026): especialidades, acompanhamento mensal e depoimentos que o
// coach escolheu mostrar (Minha marca). Só aparece o que ele preencheu.
export default function Vitrine({ coach, codigo }: { coach: CoachPublico; codigo: string }) {
  const esps = coach.especialidades ?? [];
  const deps = coach.depoimentos ?? [];
  if (!esps.length && !deps.length && !coach.mensalidade) return null;
  return (
    <section className="space-y-3" data-testid="vitrine">
      {esps.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {esps.map((e) => <span key={e} className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700">{e}</span>)}
          {coach.cidade && <span className="rounded-full bg-background-100 px-3 py-1 text-xs font-semibold text-foreground-700"><i className="ri-map-pin-line mr-0.5"></i>{coach.cidade}</span>}
        </div>
      )}
      {coach.mensalidade ? (
        <div className="rounded-2xl border-2 border-primary-400 bg-background-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary-600">Acompanhamento mensal</p>
          <p className="mt-1 font-heading text-3xl font-bold text-foreground-950">{reais(coach.mensalidade)}<span className="text-sm font-medium text-foreground-500"> /mês</span></p>
          <ul className="mt-2 space-y-1 text-sm text-foreground-700">
            <li><i className="ri-check-line mr-1 text-primary-500"></i>Treino e dieta montados para você no app</li>
            <li><i className="ri-check-line mr-1 text-primary-500"></i>Conversa direta e correção de técnica por vídeo</li>
            <li><i className="ri-check-line mr-1 text-primary-500"></i>Metas e evolução acompanhadas toda semana</li>
          </ul>
          <Link to={`/convite/${codigo}`} className="mt-3 block rounded-xl bg-primary-500 px-4 py-3 text-center text-sm font-semibold text-white" data-testid="vitrine-contratar">Quero ser aluno</Link>
          <p className="mt-1 text-center text-[11px] text-foreground-500">Pagamento por Pix direto para o coach, dentro do app.</p>
        </div>
      ) : null}
      {deps.length > 0 && (
        <div>
          <h2 className="mb-2 font-heading text-lg font-bold text-foreground-950">O que dizem os alunos</h2>
          <ul className="space-y-2">
            {deps.map((d, i) => (
              <li key={i} className="rounded-2xl bg-background-100 p-3">
                <p className="text-sm italic text-foreground-800">“{d.texto}”</p>
                <p className="mt-1 text-xs font-semibold text-foreground-600">— {d.nome}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
