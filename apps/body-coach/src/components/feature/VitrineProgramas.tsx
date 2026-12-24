import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { programasVitrine, type ProgramaVitrine } from '@/lib/coach/divulgar';
import { reais } from '@/lib/ferramentas/pix';
import { abertoPelaPlay } from '@/lib/testador';

const CHAVE = 'bc_vitrine_fechada';
const SETE_DIAS = 7 * 86400000;
const fechada = () => { try { return Date.now() - Number(localStorage.getItem(CHAVE) || 0) < SETE_DIAS; } catch { return false; } };

// Primeiro o programa que combina com o objetivo que a pessoa marcou no questionário.
const COMBINA: Record<string, RegExp> = { 'Perda de gordura': /emagre|gordura|sec[ao]/i, Hipertrofia: /hipertrof|massa|glúteo/i, 'Recomposição': /hipertrof|emagre|glúteo/i, 'Estética': /glúteo|hipertrof/i, 'Força': /força/i, 'Saúde': /saúde|60|joelho|coluna|iniciante/i };
const pontos = (p: ProgramaVitrine, objetivos: string[]) => objetivos.reduce((n, o, i) => n + (COMBINA[o]?.test(p.titulo) ? objetivos.length - i : 0), 0);

// Programas de personal à venda. Compacto (tela Hoje): um só, com X que esconde por 7 dias.
// Fora do app da Google Play, que tem regra própria para venda digital dentro do app.
export default function VitrineProgramas({ compacto = false }: { compacto?: boolean }) {
  const { profile } = useAuth();
  const [todos, setLista] = useState<ProgramaVitrine[]>([]);
  const ob = profile?.onboarding as { goal?: string; goals?: string[] } | undefined;
  const objetivos = Array.isArray(ob?.goals) ? ob.goals : ob?.goal ? [ob.goal] : [];
  const lista = [...todos].sort((a, b) => pontos(b, objetivos) - pontos(a, objetivos));
  const [some, setSome] = useState(() => abertoPelaPlay() || (compacto && fechada()));
  useEffect(() => {
    if (some) return;
    let vivo = true;
    programasVitrine().then((l) => { if (vivo) setLista(l); }).catch(() => undefined);
    return () => { vivo = false; };
  }, [some]);
  if (some || !lista.length) return null;
  if (compacto) {
    const p = lista[0];
    return (
      <div className="flex items-center rounded-[20px] border border-background-200 bg-background-50" data-testid="vitrine-hoje">
        <Link to={`/loja/${p.codigo}`} className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-3">
          <i className="ri-calendar-check-line text-xl text-primary-600"></i>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-foreground-900">{p.titulo}</span><span className="block truncate text-xs text-foreground-500">{p.coach} · {reais(p.preco)}</span></span>
        </Link>
        <button type="button" aria-label="Esconder por 7 dias" onClick={() => { try { localStorage.setItem(CHAVE, String(Date.now())); } catch { /* sem armazenamento */ } setSome(true); }} className="px-3 py-3 text-lg text-foreground-500"><i className="ri-close-line"></i></button>
      </div>
    );
  }
  return (
    <section className="rounded-2xl border border-primary-200 bg-primary-50 p-3" data-testid="vitrine-loja">
      <h2 className="font-heading text-sm font-bold text-foreground-950">Programas de personal</h2>
      <ul className="mt-1 divide-y divide-background-300">
        {lista.map((p) => (
          <li key={p.id} className="flex items-center gap-3 py-2">
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-foreground-950">{p.titulo}</span><span className="block text-xs text-foreground-600">{p.responsavel || p.coach} · {p.semanas} semanas · {reais(p.preco)}</span></span>
            <Link to={`/loja/${p.codigo}`} className="shrink-0 rounded-lg bg-primary-500 px-3 py-2 text-xs font-bold text-white">Ver</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
