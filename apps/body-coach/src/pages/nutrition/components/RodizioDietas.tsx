import { useAuth } from '@/components/feature/AuthContext';
import { useEffect } from 'react';
import { chatApi } from '@/lib/chat';
import { hojeDaDieta } from '@/lib/diaDieta';
import { setUserDoc } from '@/lib/userData';
import { cicloVale, comecarHoje, hojeNoCiclo, mudarSemanas, nomeDaDieta, proximasTrocas, tirarDieta, type CicloDieta } from '@/lib/cicloDieta';
import { confirmar } from '../../../lib/dialogo';

const dataCurta = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

// Rodízio: quem tem duas ou mais dietas vê qual vale hoje, quando troca e ajusta quantas semanas dura cada uma.
export default function RodizioDietas() {
  const { user, profile, refreshProfile } = useAuth();
  const ciclo = profile?.ciclo_dieta;
  const hoje = hojeDaDieta(profile);
  // Aviso na véspera da troca: o robô precisa saber as próximas datas (só manda de novo quando elas mudam).
  const trocas = user && cicloVale(profile?.plano_nutri, ciclo) ? JSON.stringify(proximasTrocas(ciclo, hoje)) : '';
  const uid = user?.id;
  useEffect(() => {
    if (!uid || !trocas) return;
    const chave = `bc_dieta_troca_${uid}`;
    try { if (localStorage.getItem(chave) === trocas) return; } catch { /* sem armazenamento: manda sempre */ }
    chatApi({ acao: 'dieta_trocas', trocas: JSON.parse(trocas) }).then(() => { try { localStorage.setItem(chave, trocas); } catch { /* ok */ } }).catch(() => undefined);
  }, [uid, trocas]);
  if (!user || !cicloVale(profile?.plano_nutri, ciclo)) return null;
  const h = hojeNoCiclo(ciclo, hoje);
  const salvar = async (c: CicloDieta) => {
    const ativo = c.dietas[c.dietas.length > 1 ? hojeNoCiclo(c, hoje).indice : 0].plano;
    await setUserDoc(user.id, 'profile', 'main', { ciclo_dieta: c.dietas.length > 1 ? c : null, plano_nutri: ativo }, true);
    refreshProfile();
  };
  return (
    <div className="mt-3 rounded-xl bg-background-100 p-2.5" data-testid="rodizio-dietas">
      <p className="text-sm font-semibold text-foreground-950">Dia {h.dia} de {h.dias} · dia {dataCurta(h.trocaEm)} muda para {nomeDaDieta(ciclo.dietas[h.proxima].plano)}</p>
      <ul className="mt-2 space-y-2">
        {ciclo.dietas.map((d, i) => {
          const nome = nomeDaDieta(d.plano);
          const ativa = i === h.indice;
          return (
            <li key={d.plano.importado_em} className={`rounded-lg border bg-background-50 p-2 ${ativa ? 'border-primary-400' : 'border-background-200'}`}>
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 text-sm font-semibold text-foreground-900">{nome}{d.plano.totais?.kcal ? <span className="block text-xs font-normal text-foreground-500">{Math.round(d.plano.totais.kcal)} kcal por dia</span> : null}</span>
                {ativa ? <span className="rounded-full bg-primary-500 px-2 py-0.5 text-xs font-semibold text-white">hoje</span>
                  : <button type="button" onClick={() => void salvar(comecarHoje(ciclo, i, hoje))} className="rounded-lg border border-primary-300 px-2.5 py-1.5 text-xs font-semibold text-primary-700">Começar hoje</button>}
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-xs text-foreground-700">
                <button type="button" aria-label={`Menos semanas de ${nome}`} disabled={d.semanas <= 1} onClick={() => void salvar(mudarSemanas(ciclo, i, d.semanas - 1, hoje))} className="h-8 w-8 rounded-lg bg-background-100 text-base font-bold disabled:opacity-40">−</button>
                <span data-testid="semanas">{d.semanas} semana{d.semanas > 1 ? 's' : ''}</span>
                <button type="button" aria-label={`Mais semanas de ${nome}`} disabled={d.semanas >= 12} onClick={() => void salvar(mudarSemanas(ciclo, i, d.semanas + 1, hoje))} className="h-8 w-8 rounded-lg bg-background-100 text-base font-bold disabled:opacity-40">+</button>
                <button type="button" onClick={async () => { if (await confirmar(`Tirar a dieta "${nome}"?`)) void salvar(tirarDieta(ciclo, i, hoje)); }} className="ml-auto px-2 py-1.5 font-semibold text-foreground-500">Tirar</button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
