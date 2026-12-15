import { useEffect, useMemo, useRef, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts';
import Card from '@/components/base/Card';
import { listUserDocs } from '@/lib/userData';
import { carregarTreinos } from '@/lib/ferramentas/useHistorico';
import { calendarioAno, forcaRelativa, minhaHistoria, sonoXCarga, type AvaliacaoBase, type DiaProntidao, type TreinoBase } from '@/lib/graficosSolo';

const eixo = { fontSize: 11, fill: 'oklch(var(--foreground-400))' };
const dataBR = (k: string) => `${k.slice(8, 10)}/${k.slice(5, 7)}/${k.slice(0, 4)}`;

// Treinos (celular + banco) e, quando pedido, prontidão e avaliações. Um carregamento só por tela.
function useDados(uid: string | undefined, extra: 'nada' | 'sono' | 'avaliacoes' = 'nada') {
  const [d, setD] = useState<{ treinos: TreinoBase[]; prontidao: DiaProntidao[]; avaliacoes: AvaliacaoBase[] } | null>(null);
  useEffect(() => {
    if (!uid) return;
    let vivo = true;
    void Promise.all([
      carregarTreinos(uid).catch(() => []),
      extra === 'sono' ? listUserDocs<DiaProntidao>(uid, 'daily_readiness', 'check_in_date', 'desc').catch(() => []) : Promise.resolve([]),
      extra === 'avaliacoes' ? listUserDocs<AvaliacaoBase>(uid, 'progress_entries', 'taken_at', 'asc').catch(() => []) : Promise.resolve([]),
    ]).then(([treinos, prontidao, avaliacoes]) => { if (vivo) setD({ treinos: treinos as TreinoBase[], prontidao, avaliacoes }); });
    return () => { vivo = false; };
  }, [uid, extra]);
  return d;
}

const CORES = ['bg-background-200', 'bg-primary-200', 'bg-primary-400', 'bg-primary-500', 'bg-primary-700'];

export function CalendarioAnoCard({ uid }: { uid: string | undefined }) {
  const d = useDados(uid);
  const cal = useMemo(() => (d ? calendarioAno(d.treinos) : null), [d]);
  const [sel, setSel] = useState<string | null>(null);
  const casa = cal?.semanas.flat().find((c) => c.dia === sel);
  // Abre mostrando as semanas mais recentes (fim da grade), não as de um ano atrás.
  const rolagem = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = rolagem.current; if (el) el.scrollLeft = el.scrollWidth; }, [cal]);
  return (
    <Card padding="p-4">
      <h2 className="font-heading text-base font-semibold text-foreground-950">Seu ano de treinos</h2>
      <p className="mb-3 text-xs text-foreground-500">Cada quadradinho é um dia. Cor mais forte = treino mais longo.</p>
      {!cal ? <p className="text-sm text-foreground-500">Carregando...</p> : (
        <>
          <div className="grid grid-cols-3 gap-2 text-center" data-testid="ano-numeros">
            <div className="rounded-xl bg-background-100 p-2"><p className="text-xl font-bold text-foreground-950">{cal.diasTreinados}</p><p className="text-[11px] text-foreground-500">dias no ano</p></div>
            <div className="rounded-xl bg-background-100 p-2"><p className="text-xl font-bold text-primary-600">{cal.sequenciaAtual}</p><p className="text-[11px] text-foreground-500">sequência atual</p></div>
            <div className="rounded-xl bg-background-100 p-2"><p className="text-xl font-bold text-foreground-950">{cal.maiorSequencia}</p><p className="text-[11px] text-foreground-500">maior sequência</p></div>
          </div>
          <div ref={rolagem} className="mt-3 overflow-x-auto pb-1" data-testid="calendario-ano">
            <div className="flex w-max gap-[3px]" dir="ltr">
              {cal.semanas.map((sem, i) => (
                <div key={i} className="flex flex-col gap-[3px]">
                  {sem.map((c) => (
                    <button key={c.dia} type="button" disabled={c.futuro} onClick={() => setSel(c.dia === sel ? null : c.dia)}
                      aria-label={`${dataBR(c.dia)}: ${c.treinos ? `${c.treinos} treino(s), ${c.minutos} min` : 'sem treino'}`}
                      className={`h-[11px] w-[11px] rounded-[3px] ${c.futuro ? 'opacity-0' : CORES[c.nivel]} ${sel === c.dia ? 'ring-2 ring-foreground-900' : ''}`} />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-foreground-500">menos {CORES.map((c) => <span key={c} className={`h-[10px] w-[10px] rounded-[3px] ${c}`} />)} mais</div>
          {casa && <p className="mt-2 rounded-lg bg-background-100 px-3 py-2 text-sm text-foreground-800">{dataBR(casa.dia)}: {casa.treinos ? `${casa.treinos} treino(s), ${casa.minutos} min` : 'sem treino'}</p>}
        </>
      )}
    </Card>
  );
}

const COR_NIVEL: Record<string, string> = { iniciante: 'bg-background-300', 'intermediário': 'bg-primary-300', 'avançado': 'bg-primary-500', elite: 'bg-primary-700' };

export function ForcaRelativaCard({ uid, peso }: { uid: string | undefined; peso: number | null }) {
  const d = useDados(uid);
  const lista = useMemo(() => (d && peso ? forcaRelativa(d.treinos, peso) : []), [d, peso]);
  return (
    <Card padding="p-4">
      <h2 className="font-heading text-base font-semibold text-foreground-950">Força em relação ao seu peso</h2>
      <p className="mb-3 text-xs text-foreground-500">Carga máxima estimada ÷ peso do corpo{peso ? ` (${peso} kg)` : ''}. Quanto maior, mais forte para o seu tamanho.</p>
      {!d ? <p className="text-sm text-foreground-500">Carregando...</p> : !peso ? (
        <p className="text-sm text-foreground-600">Registre seu peso em Corpo para ver este gráfico.</p>
      ) : lista.length === 0 ? (
        <p className="text-sm text-foreground-600">Faça agachamento, supino, terra ou remada para ver aqui seu nível de força.</p>
      ) : (
        <ul className="space-y-3" data-testid="forca-relativa">
          {lista.map((f) => (
            <li key={f.id}>
              <div className="flex items-baseline justify-between text-sm">
                <span className="font-medium text-foreground-900">{f.nome}</span>
                <span className="font-semibold text-foreground-950">{f.razao.toLocaleString('pt-BR')}x <span className="text-xs font-normal text-foreground-500">({f.carga} kg)</span></span>
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-background-200">
                <div className={`h-full rounded-full ${COR_NIVEL[f.nivel]}`} style={{ width: `${Math.min(100, Math.max(6, (f.razao / (LIMITE[f.id] ?? 3)) * 100))}%` }} />
              </div>
              <p className="mt-1 text-xs text-foreground-600">Nível <b className="capitalize">{f.nivel}</b>{f.proximo ? ` · próximo nível com ~${f.proximo} kg` : ' · topo da tabela'}</p>
              {f.meses.length >= 2 && (
                <div className="mt-1 h-16">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={f.meses} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                      <XAxis dataKey="mes" hide />
                      <YAxis hide domain={['dataMin - 0.1', 'dataMax + 0.1']} />
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => [`${v}x`, 'Força']} labelFormatter={(m: string) => `${m.slice(5, 7)}/${m.slice(0, 4)}`} />
                      <Line dataKey="razao" stroke="oklch(var(--primary-500))" strokeWidth={2} dot={{ r: 2 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-[11px] text-foreground-500">Faixas de referência para adultos treinados. Mulheres e pessoas mais velhas costumam ficar em faixas menores: use como guia, não como nota.</p>
    </Card>
  );
}
const LIMITE: Record<string, number> = { agachamento: 2.75, supino: 2.25, terra: 3.25, remada: 1.75 };

export function SonoCargaCard({ uid }: { uid: string | undefined }) {
  const d = useDados(uid, 'sono');
  const r = useMemo(() => (d ? sonoXCarga(d.treinos, d.prontidao) : null), [d]);
  return (
    <Card padding="p-4">
      <h2 className="font-heading text-base font-semibold text-foreground-950">Sono x carga</h2>
      <p className="mb-3 text-xs text-foreground-500">Cada ponto é um treino das últimas 8 semanas: horas dormidas na noite antes e o volume levantado.</p>
      {!r ? <p className="text-sm text-foreground-500">Carregando...</p> : r.pontos.length === 0 ? (
        <p className="text-sm text-foreground-600">Responda o "Como você está hoje?" (sono) nos dias de treino para ver aqui como o sono mexe na sua força.</p>
      ) : (
        <>
          <div className="h-56" data-testid="sono-carga">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(var(--background-200))" />
                <XAxis type="number" dataKey="sono" name="Sono" unit=" h" tick={eixo} domain={[3, 10]} />
                <YAxis type="number" dataKey="volume" name="Volume" unit=" kg" tick={eixo} width={52} />
                <ZAxis range={[60, 60]} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number, n: string) => [n === 'Sono' ? `${v} h` : `${v} kg`, n]} />
                <Scatter data={r.pontos} fill="oklch(var(--primary-500))" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-3 rounded-lg bg-background-100 px-3 py-2 text-sm text-foreground-800">{r.frase ?? 'Ainda poucos dados: com 3 treinos dormindo pouco (menos de 6 h) e 3 dormindo bem (7 h ou mais), o app mostra a diferença.'}</p>
        </>
      )}
    </Card>
  );
}

export function MinhaHistoriaCard({ uid }: { uid: string | undefined }) {
  const d = useDados(uid, 'avaliacoes');
  const marcos = useMemo(() => (d ? minhaHistoria(d.treinos, d.avaliacoes) : null), [d]);
  return (
    <Card padding="p-4">
      <h2 className="font-heading text-base font-semibold text-foreground-950">Minha história</h2>
      <p className="mb-3 text-xs text-foreground-500">Seus marcos: primeiro treino, recordes, contagens e avaliações.</p>
      {!marcos ? <p className="text-sm text-foreground-500">Carregando...</p> : marcos.length === 0 ? (
        <p className="text-sm text-foreground-600">Faça seu primeiro treino para começar a sua história.</p>
      ) : (
        <ol className="relative ml-2 border-l-2 border-background-200" data-testid="minha-historia">
          {marcos.slice(0, 40).map((m, i) => (
            <li key={`${m.dia}-${i}`} className="mb-3 ml-4">
              <span className="absolute -left-[11px] flex h-5 w-5 items-center justify-center rounded-full bg-primary-500 text-background-50"><i className={`${m.icone} text-xs`}></i></span>
              <p className="text-xs text-foreground-500">{dataBR(m.dia)}</p>
              <p className="text-sm text-foreground-900">{m.texto}</p>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
