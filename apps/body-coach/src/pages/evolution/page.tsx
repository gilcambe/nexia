import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import HistoricoTreinos from './HistoricoTreinos';
import Paginas from '@/components/feature/Paginas';
import MapaCorpo from './components/MapaCorpo';
import AvisoPlato from './components/AvisoPlato';
import Card from '@/components/base/Card';
import { useAuth } from '@/components/feature/AuthContext';
import { useProgressData } from '@/hooks/useProgressData';
import { listUserDocs } from '@/lib/userData';
import { montarSerie } from '@/lib/avaliacao/serie';
import RegisterProgress from './components/RegisterProgress';
import PeriodoEAnalise from './components/PeriodoEAnalise';
import ResumoEvolucao from './ResumoEvolucao';
import LaudoExplicado from './components/LaudoExplicado';
import AbaAvaliacoes from './avaliacao/AbaAvaliacoes';
import FasesDieta from './components/FasesDieta';
import GraficosEvolucao from './avaliacao/GraficosEvolucao';
import AbaFotos from './fotos/AbaFotos';
import TreinoDietaCorpo from './avaliacao/TreinoDietaCorpo';
import { CalendarioAnoCard, ForcaRelativaCard, MinhaHistoriaCard, SonoCargaCard } from './avaliacao/GraficosSolo';

type Aba = 'resumo' | 'corpo' | 'avaliacoes' | 'fotos' | 'treinos' | 'graficos';
const GRAFICOS = [
  { id: 'medidas', label: 'Peso e medidas', icone: 'ri-line-chart-line' },
  { id: 'treino', label: 'Treino e dieta', icone: 'ri-scales-3-line' },
  { id: 'musculos', label: 'Músculos', icone: 'ri-fire-line' },
  { id: 'periodo', label: 'Período', icone: 'ri-calendar-line' },
  // 15/12/2026: ano de treinos, força x peso do corpo, sono x carga e a história de marcos.
  { id: 'ano', label: 'Ano', icone: 'ri-calendar-2-line' },
  { id: 'forca', label: 'Força', icone: 'ri-boxing-line' },
  { id: 'sono', label: 'Sono x carga', icone: 'ri-moon-line' },
  { id: 'historia', label: 'História', icone: 'ri-route-line' },
] as const;

const ABAS: { id: Aba; label: string; icone: string }[] = [
  { id: 'resumo', label: 'Resumo', icone: 'ri-dashboard-line' },
  { id: 'corpo', label: 'Corpo', icone: 'ri-user-heart-line' },
  { id: 'fotos', label: 'Fotos', icone: 'ri-camera-line' },
  // 13/12/2026 (telas sem barra de rolagem): o histórico de treinos saiu do Resumo para a própria aba.
  { id: 'treinos', label: 'Treinos', icone: 'ri-calendar-check-line' },
  { id: 'graficos', label: 'Gráficos', icone: 'ri-line-chart-line' },
];

export default function Evolution() {
  const { user } = useAuth();
  const { entries, loading, error, reload, goalBodyFat, goalWeight, perfil, height } = useProgressData(user?.id);
  const serie = useMemo(() => montarSerie(entries, perfil), [entries, perfil]);
  const [params, setParams] = useSearchParams();
  // Redesign A7: Avaliações entram em Corpo (o endereço antigo ?aba=avaliacoes continua funcionando).
  // Quem veio atrás da avaliação vê a importação primeiro (24/12/2026: ela ficava num botão fora da tela).
  const querAvaliar = params.get('aba') === 'avaliacoes';
  const pedida = querAvaliar ? 'corpo' : params.get('aba');
  const aba = (ABAS.find((a) => a.id === pedida)?.id ?? 'resumo') as Aba;
  const irPara = (pedido: Aba) => {
    setParams(pedido === 'resumo' ? {} : { aba: pedido }, { replace: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const [rapido, setRapido] = useState(false);
  const [grafico, setGrafico] = useState<(typeof GRAFICOS)[number]['id']>('medidas');

  // Séries por grupo muscular nos últimos 7 dias, a partir dos treinos salvos.
  const [volumeSemana, setVolumeSemana] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!user?.id) return;
    listUserDocs<{ done_at?: string; series_por_grupo?: Record<string, number> }>(user.id, 'workouts', 'done_at', 'desc')
      .then((lista) => {
        const corte = Date.now() - 7 * 24 * 3600 * 1000;
        const soma: Record<string, number> = {};
        for (const w of lista) {
          if (!w.done_at || new Date(w.done_at).getTime() < corte || !w.series_por_grupo) continue;
          for (const [g, n] of Object.entries(w.series_por_grupo)) soma[g] = (soma[g] ?? 0) + Number(n || 0);
        }
        setVolumeSemana(soma);
      })
      .catch(() => setVolumeSemana({}));
  }, [user?.id]);

  return (
    <div className="tela">
      <h1 className="font-heading text-xl font-bold text-foreground-950">Progresso</h1>

      <nav className="sticky top-0 z-20 -mx-1 grid grid-cols-5 gap-1 rounded-xl bg-background-100 p-1" aria-label="Seções da evolução">
        {ABAS.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => irPara(a.id)}
            aria-current={aba === a.id ? 'page' : undefined}
            className={`rounded-lg py-2 text-xs font-semibold transition ${aba === a.id ? 'bg-background-50 text-foreground-950 shadow-sm' : 'text-foreground-500'}`}
          >
            {a.label}
          </button>
        ))}
      </nav>

      {error && (
        <div className="flex items-center justify-between rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
          <span>{error}</span>
          <button onClick={reload} className="whitespace-nowrap rounded-lg bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-200">
            Tentar novamente
          </button>
        </div>
      )}
      {loading && entries.length === 0 && (
        <p className="text-center text-sm text-foreground-500"><i className="ri-loader-4-line mr-2 animate-spin"></i>Carregando...</p>
      )}

      {/* Dono 13/12: no celular, o que passa da tela vira páginas com abas (sem barra de rolagem). */}
      {/* Gráficos fica fora das páginas: o gráfico escolhido aparece sempre logo abaixo dos botões. */}
      {aba !== 'graficos' && <Paginas chave={querAvaliar ? 'avaliacoes' : aba}>
      {aba === 'resumo' && (
        <>
          <LaudoExplicado serie={serie} />
          <ResumoEvolucao parte="resumo" uid={user?.id} altura={height} serie={serie} perfil={perfil} volume={volumeSemana} metaGordura={goalBodyFat || null} metaPeso={goalWeight} irPara={irPara} onMudou={reload} />

          <Card padding="p-3">
            <button type="button" onClick={() => setRapido((r) => !r)} className="flex w-full items-center gap-2 text-left" aria-expanded={rapido}>
              <i className="ri-add-circle-line text-lg text-primary-500"></i>
              <h2 className="font-heading text-base font-semibold text-foreground-950">Registro rápido de peso</h2>
              <i className={`ml-auto text-lg text-foreground-500 ${rapido ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'}`}></i>
            </button>
            {rapido && <div className="mt-4"><RegisterProgress userId={user?.id} onSaved={reload} /></div>}
          </Card>

          <AvisoPlato uid={user?.id} />

        </>
      )}

      {querAvaliar && <AbaAvaliacoes uid={user?.id} perfil={perfil} entries={entries} serie={serie} onMudou={reload} />}
      {aba === 'corpo' && <ResumoEvolucao parte="corpo" uid={user?.id} altura={height} serie={serie} perfil={perfil} volume={volumeSemana} metaGordura={goalBodyFat || null} metaPeso={goalWeight} irPara={irPara} onMudou={reload} />}
      {aba === 'corpo' && !querAvaliar && <AbaAvaliacoes uid={user?.id} perfil={perfil} entries={entries} serie={serie} onMudou={reload} />}
      {aba === 'corpo' && <FasesDieta serie={serie} />}
      {aba === 'treinos' && <HistoricoTreinos uid={user?.id} />}
      {aba === 'fotos' && <AbaFotos uid={user?.id} entries={entries} serie={serie} onMudou={reload} />}
      </Paginas>}
      {aba === 'graficos' && (
        <div className="tela tela-fim">
          {/* Um gráfico por vez, escolhido numa grade de 4 (cabe sem rolar). */}
          <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Gráficos da evolução">
            {GRAFICOS.map((g) => (
              <button key={g.id} type="button" onClick={() => setGrafico(g.id)} aria-pressed={grafico === g.id} className={`flex flex-col items-center gap-0.5 rounded-xl border px-1 py-1.5 text-[11px] font-medium leading-tight ${grafico === g.id ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-background-200 bg-background-50 text-foreground-600'}`}>
                <i className={`${g.icone} text-lg`}></i>{g.label}
              </button>
            ))}
          </div>
          {grafico === 'medidas' && <GraficosEvolucao serie={serie} metaGordura={goalBodyFat || null} metaPeso={goalWeight} />}
          {grafico === 'treino' && <TreinoDietaCorpo uid={user?.id} serie={serie} />}
          {grafico === 'musculos' && <Card padding="p-3">
            <div className="mb-2 flex items-center gap-2">
              <i className="ri-fire-line text-lg text-primary-500"></i>
              <h2 className="font-heading text-base font-semibold text-foreground-950">Músculos treinados (7 dias)</h2>
            </div>
            <MapaCorpo series={volumeSemana} />
            <div className="my-3 border-t border-background-200"></div>
            {Object.keys(volumeSemana).length === 0 ? (
              <p className="text-sm text-foreground-500">Faça um treino para ver aqui quantas séries cada músculo recebeu.</p>
            ) : (
              <ul className="space-y-1.5">
                {Object.entries(volumeSemana).sort((x, y) => y[1] - x[1]).map(([g, n]) => {
                  const max = Math.max(...Object.values(volumeSemana), 1);
                  const faixa = n >= 18 ? 'bg-primary-600' : n >= 10 ? 'bg-primary-500' : n >= 5 ? 'bg-primary-400' : 'bg-primary-300';
                  return (
                    <li key={g}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="capitalize text-foreground-800">{g}</span>
                        <span className="font-semibold text-foreground-950">{n} séries</span>
                      </div>
                      <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-background-200">
                        <div className={`h-full rounded-full transition-all duration-700 ${faixa}`} style={{ width: `${Math.max(6, (n / max) * 100)}%` }}></div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-2 text-xs text-foreground-500">Referência por semana: 10 a 20 séries por músculo costuma funcionar bem para hipertrofia.</p>
          </Card>}

          {grafico === 'periodo' && <PeriodoEAnalise entries={entries} />}
          {grafico === 'ano' && <CalendarioAnoCard uid={user?.id} />}
          {grafico === 'forca' && <ForcaRelativaCard uid={user?.id} peso={[...serie].reverse().find((x) => x.m.peso != null)?.m.peso ?? null} />}
          {grafico === 'sono' && <SonoCargaCard uid={user?.id} />}
          {grafico === 'historia' && <MinhaHistoriaCard uid={user?.id} />}
        </div>
      )}
    </div>
  );
}
