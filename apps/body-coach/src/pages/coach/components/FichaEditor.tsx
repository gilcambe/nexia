import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { DIVISOES, type Divisao } from '@/lib/dayPlan';
import { type Equip, type Grupo } from '@/lib/exerciseDb';
import { BIBLIOTECA, buscarExercicios, contarPorGrupo, lerPedido } from '@/lib/bibliotecaExercicios';
import { ouvirUmaFrase, temMicrofone } from '@/lib/ouvir';
import { idDoNome, minutosDoDia, novoExercicio, rascunhoDaFicha, type ExercicioCoach, type FichaCoach } from '@/lib/coach/fichaCoach';
import { confirmar } from '../../../lib/dialogo';
import VideoDoCoach from '@/components/feature/VideoDoCoach';
import { buscarMeus, listarMeus, salvarMeu, type MeuExercicio } from '@/lib/meusExercicios';
import { TECNICAS_AVANCADAS, type TecnicaAvancada } from '@/lib/tecnicas';

const GRUPOS: { id: Grupo; nome: string }[] = [
  { id: 'peito', nome: 'Peito' }, { id: 'costas', nome: 'Costas' }, { id: 'ombros', nome: 'Ombros' }, { id: 'biceps', nome: 'Bíceps' },
  { id: 'triceps', nome: 'Tríceps' }, { id: 'quadriceps', nome: 'Quadríceps' }, { id: 'posterior', nome: 'Posterior' },
  { id: 'gluteos', nome: 'Glúteos' }, { id: 'panturrilha', nome: 'Panturrilha' }, { id: 'abdomen', nome: 'Abdômen' },
];
const EQUIP: Record<Equip, string> = { barra: 'Barra', halter: 'Halteres', maquina: 'Máquina', cabo: 'Polia/cabo', corpo: 'Peso do corpo', smith: 'Smith' };
// Repetições e descanso livres (14/12/2026): o coach escreve o que quiser; estas são só sugestões rápidas.
const SUGESTOES_REPS = ['6–8', '8–10', '8–12', '10', '10–12', '12', '12–15', '15', '15–20', '20', '12-10-8-6', 'até a falha', '30s', '45s', '1 min', '20 min'];
const MAX_DESCANSO = 600;
// Cardio na ficha: entra como 1 bloco de tempo, sem descanso (o coach muda à vontade).
export const CARDIO_FICHA = [
  'Esteira caminhada', 'Esteira inclinada', 'Esteira corrida', 'Esteira intervalada (HIIT)', 'Bike ergométrica', 'Bike intervalada (HIIT)', 'Spinning',
  'Elíptico', 'Escada (simulador)', 'Remo ergômetro', 'Corda de pular', 'Air bike', 'Caminhada ao ar livre', 'Corrida ao ar livre', 'Natação', 'Polichinelo',
].map((nome) => ({ id: `cardio-${idDoNome(nome)}`, nome, grupo: 'cardio' as const }));
const semAcento = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const LETRAS = 'ABCDEFG';
const campo = 'w-full rounded-lg border border-background-200 bg-background-50 px-2.5 py-2 text-sm text-foreground-900 outline-none focus:border-primary-300';

// Coach monta a ficha do aluno: rascunho automático pelo questionário do aluno, depois ajusta tudo à mão.
// Séries livres (1 a ${MAX_SERIES}): digita à vontade (pode apagar e escrever outro número) ou usa − e +.
// Antes o campo virava 1 ao apagar e travava em 10: o coach não conseguia trocar o 3.
const MAX_SERIES = 20;
export function CampoSeries({ valor, nome, classe, mudar }: { valor: number; nome: string; classe: string; mudar: (n: number) => void }) {
  const [texto, setTexto] = useState(String(valor));
  useEffect(() => { setTexto(String(valor)); }, [valor]);
  const fixar = (n: number) => mudar(Math.min(MAX_SERIES, Math.max(1, Math.round(n) || 1)));
  return (
    <span className="mt-0.5 flex items-stretch gap-1">
      <button type="button" onClick={() => fixar(valor - 1)} disabled={valor <= 1} aria-label={`Menos uma série em ${nome}`} className="rounded-lg border border-background-200 px-2 text-base font-bold text-foreground-700 disabled:opacity-30">−</button>
      <input type="text" inputMode="numeric" pattern="[0-9]*" value={texto}
        onChange={(e) => { const t = e.target.value.replace(/\D/g, '').slice(0, 2); setTexto(t); const n = Number(t); if (t && n >= 1 && n <= MAX_SERIES) mudar(n); }}
        onBlur={() => { const n = Number(texto); if (!texto || n < 1 || n > MAX_SERIES) fixar(n || valor); setTexto(String(Math.min(MAX_SERIES, Math.max(1, n || valor)))); }}
        className={`${classe} min-w-0 flex-1 text-center`} aria-label={`Séries de ${nome}`} data-testid="campo-series" />
      <button type="button" onClick={() => fixar(valor + 1)} disabled={valor >= MAX_SERIES} aria-label={`Mais uma série em ${nome}`} className="rounded-lg border border-background-200 px-2 text-base font-bold text-foreground-700 disabled:opacity-30">+</button>
    </span>
  );
}

// Descanso livre: digite segundos (90), minutos (2min) ou 1:30; − e + andam de 15 em 15 segundos.
export function lerDescanso(t: string): number | null {
  const s = t.trim().toLowerCase().replace(',', '.');
  if (!s) return null;
  let m = s.match(/^(\d{1,2}):(\d{1,2})$/);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  m = s.match(/^(\d+(?:\.\d+)?)\s*(?:min|m)\s*(?:(\d{1,2})\s*s?)?$/);
  if (m) return Math.round(Number(m[1]) * 60) + Number(m[2] || 0);
  m = s.match(/^(\d{1,3})\s*s?$/);
  return m ? Number(m[1]) : null;
}
export function CampoDescanso({ valor, nome, classe, mudar }: { valor: number; nome: string; classe: string; mudar: (n: number) => void }) {
  const [texto, setTexto] = useState(fmtDescanso(valor));
  useEffect(() => { setTexto(fmtDescanso(valor)); }, [valor]);
  const fixar = (n: number) => mudar(Math.min(MAX_DESCANSO, Math.max(0, Math.round(n))));
  return (
    <span className="mt-0.5 flex items-stretch gap-1">
      <button type="button" onClick={() => fixar(valor - 15)} disabled={valor <= 0} aria-label={`Menos descanso em ${nome}`} className="rounded-lg border border-background-200 px-2 text-base font-bold text-foreground-700 disabled:opacity-30">−</button>
      <input type="text" value={texto} maxLength={8}
        onChange={(e) => { setTexto(e.target.value); const n = lerDescanso(e.target.value); if (n !== null && n <= MAX_DESCANSO) mudar(n); }}
        onBlur={() => { const n = lerDescanso(texto); const f = Math.min(MAX_DESCANSO, Math.max(0, n ?? valor)); mudar(f); setTexto(fmtDescanso(f)); }}
        className={`${classe} min-w-0 flex-1 text-center`} aria-label={`Descanso de ${nome}`} data-testid="campo-descanso" />
      <button type="button" onClick={() => fixar(valor + 15)} disabled={valor >= MAX_DESCANSO} aria-label={`Mais descanso em ${nome}`} className="rounded-lg border border-background-200 px-2 text-base font-bold text-foreground-700 disabled:opacity-30">+</button>
    </span>
  );
}

export default function FichaEditor({ nomeAluno, respostas, inicial, salvando, onSalvar, onRemover, rotuloEnviar, podeRemover = !!inicial, extraVazio, extraRodape }: {
  nomeAluno: string;
  respostas: Record<string, unknown>;
  inicial: FichaCoach | null;
  salvando: boolean;
  onSalvar: (f: FichaCoach) => void;
  onRemover: () => void;
  rotuloEnviar?: string;
  podeRemover?: boolean;
  extraVazio?: ReactNode; // ex.: "Usar um modelo"
  extraRodape?: (f: FichaCoach) => ReactNode; // ex.: salvar como modelo, PDF, WhatsApp
}) {
  const [ficha, setFicha] = useState<FichaCoach | null>(inicial);
  const [dia, setDia] = useState(0);
  const [escolhendo, setEscolhendo] = useState<false | Grupo | 'cardio' | ''>(false);
  const [aberto, setAberto] = useState<number | null>(null); // só um exercício aberto por vez: a ficha cabe na tela
  const [video, setVideo] = useState<{ id: string; nome: string } | null>(null); // assistir ou gravar o vídeo do exercício
  const temQuestionario = Object.keys(respostas).some((k) => k !== 'mobility');

  if (!ficha) {
    return (
      <div className="space-y-4" data-testid="ficha-vazia">
        {nomeAluno && <p className="text-sm text-foreground-600">{nomeAluno} ainda não tem ficha montada por você. Enquanto isso, o app monta o treino sozinho.</p>}
        {extraVazio}
        <div className="rounded-2xl border border-primary-200 bg-primary-50 p-4">
          <h3 className="font-heading text-base font-bold text-foreground-950"><i className="ri-magic-line mr-1 text-primary-600"></i>Rascunho automático</h3>
          <p className="mt-1 text-sm text-foreground-700">
            {temQuestionario
              ? 'Escolha a divisão. O app monta os treinos pelo nível, objetivo, lesões e limitações do aluno, e você só ajusta.'
              : 'O aluno ainda não respondeu o questionário: o rascunho sai com um treino padrão. Ajuste à vontade.'}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {(Object.keys(DIVISOES) as Divisao[]).map((d) => (
              <button key={d} type="button" onClick={() => { setFicha(rascunhoDaFicha(respostas, d)); setDia(0); }} className="rounded-xl border border-background-200 bg-background-50 px-3 py-2.5 text-left text-sm font-semibold text-foreground-900 hover:border-primary-300">
                {DIVISOES[d].nome}<span className="block text-xs font-normal text-foreground-500">{DIVISOES[d].dias.length} treino{DIVISOES[d].dias.length > 1 ? 's' : ''}</span>
              </button>
            ))}
          </div>
        </div>
        <button type="button" onClick={() => { setFicha({ nome: 'Minha ficha', obs: '', dias: [{ titulo: 'Treino A', exercicios: [] }] }); setDia(0); }} className="w-full rounded-xl border border-background-200 bg-background-50 px-4 py-3 text-sm font-semibold text-foreground-700">
          <i className="ri-edit-2-line mr-1"></i>Montar do zero
        </button>
      </div>
    );
  }

  const d = ficha.dias[Math.min(dia, ficha.dias.length - 1)];
  const iDia = ficha.dias.indexOf(d);
  const mudarDia = (fn: (x: typeof d) => typeof d) => setFicha({ ...ficha, dias: ficha.dias.map((x, i) => (i === iDia ? fn(x) : x)) });
  const mudarEx = (j: number, campos: Partial<ExercicioCoach>) => mudarDia((x) => ({ ...x, exercicios: x.exercicios.map((e, k) => (k === j ? { ...e, ...campos } : e)) }));
  const moverEx = (j: number, para: number) => mudarDia((x) => {
    if (para < 0 || para >= x.exercicios.length) return x;
    const l = x.exercicios.slice();
    const [e] = l.splice(j, 1);
    l.splice(para, 0, e);
    return { ...x, exercicios: l };
  });
  const vazios = ficha.dias.filter((x) => !x.exercicios.length).length;

  return (
    <div className="space-y-3" data-testid="ficha-editor">
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-foreground-600">Nome da ficha
          <input value={ficha.nome} onChange={(e) => setFicha({ ...ficha, nome: e.target.value })} maxLength={60} className={`${campo} mt-1`} />
        </label>
        <label className="block text-xs font-semibold text-foreground-600">Recado para o aluno (opcional)
          <textarea value={ficha.obs} onChange={(e) => setFicha({ ...ficha, obs: e.target.value })} maxLength={500} rows={1} placeholder="Ex.: aqueça bem os ombros antes do supino." className={`${campo} mt-1`} />
        </label>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Treinos da ficha">
        {ficha.dias.map((x, i) => (
          <button key={i} type="button" onClick={() => { setDia(i); setAberto(null); }} aria-pressed={i === iDia} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${i === iDia ? 'bg-primary-500 text-background-50' : 'border border-background-200 bg-background-50 text-foreground-700'}`}>
            {x.titulo.split('·')[0].trim() || `Treino ${LETRAS[i]}`} ({x.exercicios.length})
          </button>
        ))}
        {ficha.dias.length < 7 && (
          <button type="button" onClick={() => { setFicha({ ...ficha, dias: [...ficha.dias, { titulo: `Treino ${LETRAS[ficha.dias.length]}`, exercicios: [] }] }); setDia(ficha.dias.length); }} className="rounded-full border border-dashed border-primary-300 px-3 py-1.5 text-xs font-semibold text-primary-700">
            + Treino
          </button>
        )}
      </div>

      <div className="rounded-2xl border border-background-200 bg-background-50 p-3">
        <div className="flex items-end gap-2">
          <label className="block flex-1 text-xs font-semibold text-foreground-600">Nome do treino
            <input value={d.titulo} onChange={(e) => mudarDia((x) => ({ ...x, titulo: e.target.value }))} maxLength={60} className={`${campo} mt-1`} />
          </label>
          {ficha.dias.length < 7 && d.exercicios.length > 0 && (
            <button type="button" onClick={() => { const n = ficha.dias.length; setFicha({ ...ficha, dias: [...ficha.dias, { titulo: `Treino ${LETRAS[n]}`, exercicios: d.exercicios.map((e) => ({ ...e })) }] }); setDia(n); setAberto(null); }} className="rounded-lg border border-background-200 px-3 py-2 text-xs font-semibold text-foreground-700" aria-label="Duplicar este treino" title="Duplicar este treino" data-testid="ficha-duplicar">
              <i className="ri-file-copy-line"></i>
            </button>
          )}
          {ficha.dias.length > 1 && (
            <button type="button" onClick={async () => { if (await confirmar(`Apagar o ${d.titulo}?`)) { setFicha({ ...ficha, dias: ficha.dias.filter((_, i) => i !== iDia) }); setDia(0); } }} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600" aria-label="Apagar este treino">
              <i className="ri-delete-bin-line"></i>
            </button>
          )}
        </div>

        {d.exercicios.length > 0 && <p className="mt-2 text-xs text-foreground-500" data-testid="ficha-tempo"><i className="ri-time-line mr-1"></i>{d.exercicios.length} exercício{d.exercicios.length > 1 ? 's' : ''} · cerca de {minutosDoDia(d)} min</p>}
        <ol className="mt-2 space-y-1.5">
          {d.exercicios.map((x, j) => (
            <li key={`${x.id}-${j}`} className="rounded-xl bg-background-100/70 px-2.5 py-2" data-testid="ficha-exercicio">
              <div className="flex items-center justify-between gap-2">
                <button type="button" onClick={() => setAberto(aberto === j ? null : j)} aria-expanded={aberto === j} className="min-w-0 flex-1 text-left leading-tight">
                  <span className="block truncate text-sm font-semibold text-foreground-950">{j + 1}. {x.nome}</span>
                  <span className="block truncate text-xs text-foreground-500">{x.biset && j < d.exercicios.length - 1 ? '🔗 bi-set · ' : ''}{x.series} × {x.reps || '—'} · {x.descanso ? fmtDescanso(x.descanso) : 'sem descanso'}{x.carga ? ` · ${x.carga}` : ''}{x.tecnica ? ` · ${TECNICAS_AVANCADAS.find((t) => t.id === x.tecnica)?.nome}` : ''}{x.cadencia ? ` · ${x.cadencia}` : ''}{x.obs ? ` · ${x.obs}` : ''} <i className={`ri-pencil-line ml-0.5 ${aberto === j ? 'text-primary-600' : ''}`}></i></span>
                </button>
                <div className="flex shrink-0 gap-1">
                  <button type="button" onClick={() => { moverEx(j, j - 1); setAberto(null); }} disabled={j === 0} aria-label={`Subir ${x.nome}`} className="rounded p-1 text-foreground-600 disabled:opacity-30"><i className="ri-arrow-up-line"></i></button>
                  <button type="button" onClick={() => { moverEx(j, j + 1); setAberto(null); }} disabled={j === d.exercicios.length - 1} aria-label={`Descer ${x.nome}`} className="rounded p-1 text-foreground-600 disabled:opacity-30"><i className="ri-arrow-down-line"></i></button>
                  <button type="button" onClick={() => { mudarDia((y) => ({ ...y, exercicios: y.exercicios.filter((_, k) => k !== j) })); setAberto(null); }} aria-label={`Tirar ${x.nome}`} className="rounded p-1 text-red-600"><i className="ri-close-line"></i></button>
                </div>
              </div>
              {aberto === j && (<>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                <label className="text-xs font-semibold text-foreground-500">Séries
                  <CampoSeries valor={x.series} nome={x.nome} classe={campo} mudar={(n) => mudarEx(j, { series: n })} />
                </label>
                <label className="text-xs font-semibold text-foreground-500">Repetições
                  <input value={x.reps} onChange={(e) => mudarEx(j, { reps: e.target.value })} maxLength={20} placeholder="8–12" list="sugestoes-reps" className={`${campo} mt-0.5`} aria-label={`Repetições de ${x.nome}`} data-testid="campo-reps" />
                </label>
                <label className="text-xs font-semibold text-foreground-500">Descanso
                  <CampoDescanso valor={x.descanso} nome={x.nome} classe={campo} mudar={(n) => mudarEx(j, { descanso: n })} />
                </label>
              </div>
              <Ajustes inicial={!!(x.carga || x.obs || x.tecnica || x.cadencia || x.biset)}>
              <div className="mt-2 grid grid-cols-3 gap-2">
                <label className="text-xs font-semibold text-foreground-500">Carga
                  <input value={x.carga} onChange={(e) => mudarEx(j, { carga: e.target.value })} maxLength={16} placeholder="ex.: 20 kg" className={`${campo} mt-0.5`} aria-label={`Carga de ${x.nome}`} />
                </label>
                <label className="col-span-2 text-xs font-semibold text-foreground-500">Observação
                  <input value={x.obs} onChange={(e) => mudarEx(j, { obs: e.target.value })} maxLength={200} placeholder="ex.: descida em 3 segundos" className={`${campo} mt-0.5`} aria-label={`Observação de ${x.nome}`} />
                </label>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="text-xs font-semibold text-foreground-500">Técnica na última série
                  <select value={x.tecnica ?? ''} onChange={(e) => mudarEx(j, { tecnica: e.target.value as TecnicaAvancada | '' })} className={`${campo} mt-0.5`} aria-label={`Técnica de ${x.nome}`}>
                    <option value="">Nenhuma</option>
                    {TECNICAS_AVANCADAS.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
                  </select>
                </label>
                <label className="text-xs font-semibold text-foreground-500">Cadência
                  <input value={x.cadencia ?? ''} onChange={(e) => mudarEx(j, { cadencia: e.target.value.replace(/[^0-9xX-]/g, '').slice(0, 9) })} placeholder="ex.: 3-0-1" className={`${campo} mt-0.5`} aria-label={`Cadência de ${x.nome}`} />
                </label>
              </div>
              {j < d.exercicios.length - 1 && (
                <label className="mt-2 flex items-center gap-2 text-xs font-semibold text-foreground-700">
                  <input type="checkbox" checked={!!x.biset} onChange={(e) => mudarEx(j, { biset: e.target.checked })} data-testid="ficha-biset" />
                  Bi-set com {d.exercicios[j + 1].nome} (sem descanso entre os dois)
                </label>
              )}
              </Ajustes>
              <button type="button" onClick={() => setVideo({ id: x.id, nome: x.nome })} className="mt-2 w-full rounded-lg border border-primary-200 bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700" data-testid="ficha-video">
                <i className="ri-video-line mr-1"></i>Vídeo do exercício: assistir, gravar ou enviar o seu
              </button>
              </>)}
            </li>
          ))}
        </ol>
        {d.exercicios.length < 15 && (
          <div className="mt-3 space-y-2">
            <button type="button" onClick={() => setEscolhendo('')} className="w-full rounded-xl border border-dashed border-primary-300 px-4 py-2.5 text-sm font-semibold text-primary-700">
              <i className="ri-add-line mr-1"></i>Adicionar exercício
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setEscolhendo('abdomen')} className="rounded-xl border border-background-200 px-3 py-2 text-xs font-semibold text-foreground-700" data-testid="ficha-add-abdomen"><i className="ri-focus-3-line mr-1 text-primary-600"></i>+ Abdômen</button>
              <button type="button" onClick={() => setEscolhendo('cardio')} className="rounded-xl border border-background-200 px-3 py-2 text-xs font-semibold text-foreground-700" data-testid="ficha-add-cardio"><i className="ri-riding-line mr-1 text-primary-600"></i>+ Cardio</button>
            </div>
          </div>
        )}
      </div>

      <datalist id="sugestoes-reps">{SUGESTOES_REPS.map((r) => <option key={r} value={r} />)}</datalist>
      {escolhendo !== false && (
        <EscolherExercicio
          grupoInicial={escolhendo}
          jaNoTreino={d.exercicios.map((x) => x.id)}
          onFechar={() => setEscolhendo(false)}
          onEscolher={(x) => { mudarDia((y) => ({ ...y, exercicios: [...y.exercicios, x] })); setAberto(d.exercicios.length); setEscolhendo(false); }}
          onVideo={setVideo}
        />
      )}
      {video && <JanelaVideo id={video.id} nome={video.nome} onFechar={() => setVideo(null)} />}

      {vazios > 0 && <p className="text-xs text-secondary-800">Treino sem exercício não vai para o aluno ({vazios}).</p>}
      <button type="button" disabled={salvando || ficha.dias.every((x) => !x.exercicios.length)} onClick={() => onSalvar(ficha)} className="w-full rounded-xl bg-primary-500 px-4 py-3 text-sm font-semibold text-background-50 disabled:opacity-50 dark:text-foreground-950">
        <i className={salvando ? 'ri-loader-4-line mr-1 animate-spin' : 'ri-send-plane-line mr-1'}></i>{salvando ? 'Enviando...' : rotuloEnviar ?? `Enviar ficha para ${nomeAluno}`}
      </button>
      <div className="flex gap-2">
        <button type="button" onClick={async () => { if (await confirmar('Descartar o que mudou aqui?')) { setFicha(inicial); setDia(0); } }} className="flex-1 rounded-xl border border-background-200 px-3 py-2 text-xs font-semibold text-foreground-600">Desfazer mudanças</button>
        {podeRemover && <button type="button" onClick={async () => { if (await confirmar(`Tirar a ficha de ${nomeAluno}? O app volta a montar o treino sozinho.`)) onRemover(); }} className="flex-1 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600">Tirar ficha do aluno</button>}
      </div>
      {extraRodape?.(ficha)}
    </div>
  );
}

const fmtDescanso = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}min${s % 60 ? ` ${s % 60}s` : ''}` : `${s}s`);

// Vídeo do exercício por cima da ficha: a demonstração (a do coach, se ele gravou) e o botão para gravar ou mandar da galeria.
function JanelaVideo({ id, nome, onFechar }: { id: string; nome: string; onFechar: () => void }) {
  return (
    <div className="fixed inset-0 z-[55] flex items-end justify-center bg-black/70 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={`Vídeo: ${nome}`} onClick={onFechar} data-testid="ficha-janela-video">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-background-50 p-4 shadow-xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="min-w-0 truncate font-heading text-base font-bold text-foreground-950">{nome}</h3>
          <button type="button" onClick={onFechar} aria-label="Fechar vídeo" className="rounded-lg p-1 text-foreground-500"><i className="ri-close-line text-xl"></i></button>
        </div>
        <VideoDoCoach id={id} nome={nome} className="aspect-video w-full rounded-xl" />
        <button type="button" onClick={onFechar} className="mt-3 w-full rounded-xl bg-primary-500 py-2.5 text-sm font-semibold text-background-50 dark:text-foreground-950">Voltar para a ficha</button>
      </div>
    </div>
  );
}

// Escolher exercício: biblioteca ampla (variações por grupo), busca que entende a fala do coach
// ("supino inclinado máquina", "puxada polia supinada") e exercício próprio no grupo escolhido.
// Campos avançados do exercício (carga, observação, técnica, cadência, bi-set) ficam fechados até o coach precisar.
function Ajustes({ inicial, children }: { inicial: boolean; children: ReactNode }) {
  const [aberto, setAberto] = useState(inicial);
  return (
    <div className="mt-2">
      <button type="button" onClick={() => setAberto((v) => !v)} aria-expanded={aberto} className="text-xs font-semibold text-primary-700" data-testid="ficha-ajustes">
        <i className={`${aberto ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'} mr-0.5`}></i>{aberto ? 'Menos ajustes' : 'Ajustes: carga, observação, técnica, cadência, bi-set'}
      </button>
      {aberto && children}
    </div>
  );
}

function EscolherExercicio({ grupoInicial = '', jaNoTreino, onEscolher, onFechar, onVideo }: { grupoInicial?: Grupo | 'cardio' | ''; jaNoTreino: string[]; onEscolher: (x: ExercicioCoach) => void; onFechar: () => void; onVideo: (v: { id: string; nome: string }) => void }) {
  const [busca, setBusca] = useState('');
  const [grupo, setGrupo] = useState<Grupo | 'cardio' | ''>(grupoInicial);
  const [ouvindo, setOuvindo] = useState(false);
  const pedido = useMemo(() => lerPedido(busca), [busca]);
  const lista = useMemo(() => (grupo === 'cardio' ? [] : buscarExercicios(pedido.busca, grupo)), [pedido.busca, grupo]);
  // Cardio: lista própria (esteira, bike, escada...), também achada pela busca sem grupo.
  const cardios = useMemo(() => {
    if (grupo && grupo !== 'cardio') return [];
    const q = semAcento(pedido.busca.trim());
    if (!q) return grupo === 'cardio' ? CARDIO_FICHA : [];
    return CARDIO_FICHA.filter((c) => semAcento(c.nome).includes(q) || q.includes('cardio'));
  }, [pedido.busca, grupo]);
  // Exercícios que o coach criou aparecem primeiro, marcados como "seu".
  const [meus, setMeus] = useState<MeuExercicio[]>([]);
  useEffect(() => { void listarMeus().then(setMeus); }, []);
  const meusAchados = useMemo(() => buscarMeus(meus, pedido.busca, grupo), [meus, pedido.busca, grupo]);
  const [criando, setCriando] = useState(false);
  const usarProprio = async (nome: string) => {
    setCriando(true);
    // Guarda em "Meus exercícios" para reaparecer nas próximas fichas (se já existe, usa o mesmo).
    let item: MeuExercicio | null = meus.find((e) => e.id === idDoNome(nome)) ?? null;
    if (!item) { try { item = await salvarMeu({ nome, grupo: grupo || 'outro' }); } catch { item = null; } }
    setCriando(false);
    onEscolher({ ...novoExercicio(item?.id ?? idDoNome(nome), item?.nome ?? nome), grupo: grupo || item?.grupo || '', ...detalhes });
  };
  // Séries, repetições e descanso ditos junto com o nome ("4 séries de 10, descanso 60") já entram no exercício.
  const detalhes = { ...(pedido.series ? { series: pedido.series } : {}), ...(pedido.reps ? { reps: pedido.reps } : {}), ...(pedido.descanso ? { descanso: pedido.descanso } : {}) };
  const temDetalhes = Object.keys(detalhes).length > 0;
  const falar = async () => {
    if (ouvindo) return;
    setOuvindo(true);
    try { const t = (await ouvirUmaFrase(8000).promessa).trim(); if (t) setBusca(t); } catch { /* sem fala */ } finally { setOuvindo(false); }
  };
  const escolher = (x: { id: string; nome: string; grupo: Grupo }) => onEscolher({ ...novoExercicio(x.id, x.nome), grupo: x.grupo, ...detalhes });
  const proprio = pedido.busca.trim();
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4" role="dialog" aria-label="Escolher exercício">
      <div className="flex max-h-[85vh] w-full max-w-md flex-col rounded-t-2xl bg-background-50 p-4 shadow-xl sm:rounded-2xl">
        <div className="flex items-center justify-between">
          <h3 className="font-heading text-lg font-bold text-foreground-950">Adicionar exercício</h3>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="rounded-lg p-1 text-foreground-500"><i className="ri-close-line text-xl"></i></button>
        </div>
        <p className="mt-1 text-xs text-foreground-500">{BIBLIOTECA.length} exercícios. Escreva ou fale o nome, em qualquer ordem: “remada unilateral cabo”.</p>
        <div className="mt-2 flex gap-2">
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar: supino inclinado, puxada..." aria-label="Buscar exercício" className={`${campo} min-w-0 flex-1`} autoFocus data-testid="escolher-busca" />
          {temMicrofone() && (
            <button type="button" onClick={() => void falar()} aria-label={ouvindo ? 'Ouvindo' : 'Falar o exercício'} className={`shrink-0 rounded-lg border px-3 ${ouvindo ? 'border-red-300 bg-red-50 text-red-600' : 'border-primary-300 text-primary-600'}`} data-testid="escolher-falar">
              <i className={ouvindo ? 'ri-mic-fill animate-pulse text-lg' : 'ri-mic-line text-lg'}></i>
            </button>
          )}
        </div>
        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
          <button type="button" onClick={() => setGrupo('')} className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${!grupo ? 'bg-primary-500 text-background-50' : 'bg-background-100 text-foreground-700'}`}>Todos</button>
          {GRUPOS.map((g) => <button key={g.id} type="button" onClick={() => setGrupo(g.id)} className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${grupo === g.id ? 'bg-primary-500 text-background-50' : 'bg-background-100 text-foreground-700'}`} data-testid="escolher-grupo">{g.nome} <span className="opacity-70">{contarPorGrupo(g.id)}</span></button>)}
          <button type="button" onClick={() => setGrupo('cardio')} className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${grupo === 'cardio' ? 'bg-primary-500 text-background-50' : 'bg-background-100 text-foreground-700'}`} data-testid="escolher-grupo">Cardio <span className="opacity-70">{CARDIO_FICHA.length}</span></button>
        </div>
        {temDetalhes && (
          <p className="mt-1 rounded-lg bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-700" data-testid="escolher-detalhes">
            <i className="ri-sparkling-line mr-1"></i>Vai com {pedido.series ?? 3} × {pedido.reps ?? '8–12'}{pedido.descanso ? `, descanso ${pedido.descanso >= 60 ? `${Math.floor(pedido.descanso / 60)}min${pedido.descanso % 60 ? ` ${pedido.descanso % 60}s` : ''}` : `${pedido.descanso}s`}` : ''}
          </p>
        )}
        <ul className="mt-2 flex-1 space-y-1.5 overflow-y-auto" data-testid="escolher-lista">
          {meusAchados.map((x) => (
            <li key={x.id} className="flex items-stretch gap-1.5" data-testid="escolher-meu">
              <button type="button" onClick={() => onVideo({ id: x.id, nome: x.nome })} aria-label={`Vídeo de ${x.nome}`} className="shrink-0 rounded-xl border border-background-200 px-2.5 text-primary-600 hover:border-primary-300"><i className="ri-play-circle-line text-xl"></i></button>
              <button type="button" onClick={() => onEscolher({ ...novoExercicio(x.id, x.nome), grupo: x.grupo === 'outro' ? '' : x.grupo, ...(x.dica ? { obs: x.dica } : {}), ...detalhes })} className="flex min-w-0 flex-1 items-center justify-between rounded-xl border border-primary-200 bg-primary-50 px-3 py-2.5 text-left text-sm hover:border-primary-300">
                <span><span className="font-medium text-foreground-900">{x.nome}</span><span className="block text-xs text-primary-700"><i className="ri-user-star-line mr-0.5"></i>Seu exercício{jaNoTreino.includes(x.id) ? ' · já está no treino' : ''}</span></span>
                <i className="ri-add-circle-line text-lg text-primary-500"></i>
              </button>
            </li>
          ))}
          {cardios.map((x) => (
            <li key={x.id}>
              <button type="button" onClick={() => onEscolher({ ...novoExercicio(x.id, x.nome), grupo: 'cardio', series: 1, reps: '20 min', descanso: 0, ...detalhes })} className="flex w-full items-center justify-between rounded-xl border border-background-200 px-3 py-2.5 text-left text-sm hover:border-primary-300" data-testid="escolher-cardio">
                <span><span className="font-medium text-foreground-900">{x.nome}</span><span className="block text-xs text-foreground-500">Cardio · tempo livre{jaNoTreino.includes(x.id) ? ' · já está no treino' : ''}</span></span>
                <i className="ri-add-circle-line text-lg text-primary-500"></i>
              </button>
            </li>
          ))}
          {lista.map((x) => (
            <li key={x.id} className="flex items-stretch gap-1.5">
              <button type="button" onClick={() => onVideo({ id: x.id, nome: x.nome })} aria-label={`Vídeo de ${x.nome}`} className="shrink-0 rounded-xl border border-background-200 px-2.5 text-primary-600 hover:border-primary-300" data-testid="escolher-assistir"><i className="ri-play-circle-line text-xl"></i></button>
              <button type="button" onClick={() => escolher(x)} className="flex min-w-0 flex-1 items-center justify-between rounded-xl border border-background-200 px-3 py-2.5 text-left text-sm hover:border-primary-300">
                <span><span className="font-medium text-foreground-900">{x.nome}</span><span className="block text-xs text-foreground-500">{GRUPOS.find((g) => g.id === x.grupo)?.nome} · {EQUIP[x.equip]}{jaNoTreino.includes(x.id) ? ' · já está no treino' : ''}</span></span>
                <i className="ri-add-circle-line text-lg text-primary-500"></i>
              </button>
            </li>
          ))}
          {!lista.length && !meusAchados.length && !cardios.length && <li className="rounded-xl bg-background-100 px-3 py-2 text-sm text-foreground-600">Nenhum exercício com esse nome na biblioteca.</li>}
          {proprio.length >= 3 && !meusAchados.some((m) => m.id === idDoNome(proprio)) && (
            <li>
              <button type="button" disabled={criando} onClick={() => void usarProprio(proprio)} className="w-full rounded-xl border border-dashed border-primary-300 px-3 py-2.5 text-left text-sm font-semibold text-primary-700" data-testid="escolher-proprio">
                <i className="ri-add-line mr-1"></i>Criar “{proprio}” (seu exercício{grupo ? `, ${grupo === 'cardio' ? 'Cardio' : GRUPOS.find((g) => g.id === grupo)?.nome}` : ''})
              </button>
              <p className="mt-1 text-xs text-foreground-500">Fica em “Meus exercícios”. Depois toque em “Vídeo do exercício” para gravar, mandar vídeo ou foto, ou colar um link do YouTube. Seus alunos veem.</p>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
