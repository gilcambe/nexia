import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/components/feature/AuthContext';
import { setUserDoc } from '@/lib/userData';
import { calcularMetas, perfilMetasDe } from '@/lib/metas';
import { montarCardapio } from '@/lib/dietPlan';
import { DIVISOES, FOCOS, LOCAIS_TREINO, ROTINAS, divisaoSugerida, objetivoPrincipal, objetivosDe } from '@/lib/dayPlan';
import { diasPorSemana, fichaDoPerfil, treinoDaFicha } from '@/lib/ficha';
import { papelGuardado } from '@/lib/papelCoach';
import EscolherPapel from './EscolherPapel';
import { nomeCompleto } from '@/lib/nome';
import { sexoDoCadastro } from '@/lib/sexoCadastro';
import { blocoDeHoje } from '@/lib/revisao4semanas';
import { esquecerTeste, respostasDoTeste } from '@/lib/experimentar';

// Primeiro acesso guiado (~30 s): 3 telas curtas e o aluno sai com treino e dieta prontos.
// 23/11/2026: eram 5 telas e ~18 perguntas e muita gente desistia aqui. O resto (tempo, foco, modalidades,
// rotina, refeições, restrições e lesões) continua, mas fica em "Quero ajustar mais (opcional)", fechado.
// Grava em profile/main.onboarding. CADA resposta muda o treino (lib/dayPlan.ts) e a dieta (lib/metas.ts):
// sexo, objetivos (mais de um), nível, dias, tempo, onde treina, foco, rotina, lesões e restrições.
const steps = [
  { key: 'voce', title: 'Sobre você', icon: 'ri-user-3-line' },
  { key: 'objetivo', title: 'Quais são seus objetivos?', icon: 'ri-trophy-line' },
  { key: 'treino', title: 'Como você treina?', icon: 'ri-run-line' },
];
const sexos = [{ v: 'F', l: 'Mulher', icon: 'ri-women-line' }, { v: 'M', l: 'Homem', icon: 'ri-men-line' }];
const locais = [
  { v: 'Academia completa', icon: 'ri-building-2-line' },
  { v: 'Academia pequena', icon: 'ri-home-gear-line' },
  { v: 'Em casa com halteres', icon: 'ri-home-4-line' },
  { v: 'Em casa sem equipamento', icon: 'ri-body-scan-line' },
];

const goals = [
  { v: 'Perda de gordura', icon: 'ri-fire-line' },
  { v: 'Hipertrofia', icon: 'ri-boxing-line' },
  { v: 'Recomposição', icon: 'ri-scales-3-line' },
  { v: 'Condicionamento', icon: 'ri-heart-pulse-line' },
  { v: 'Saúde', icon: 'ri-leaf-line' },
  { v: 'Força', icon: 'ri-weight-line' },
  { v: 'Estética', icon: 'ri-star-smile-line' },
  { v: 'Performance', icon: 'ri-speed-up-line' },
];
const modalities = ['Musculação', 'Corrida', 'Ciclismo', 'Natação', 'Cross Training', 'Lutas', 'Futebol', 'Powerlifting'];
const levels = ['Iniciante', 'Intermediário', 'Avançado'];
const days = ['2', '3', '4', '5', '6'];
const minutes = ['30', '45', '60', '75', '90'];
const meals = ['3', '4', '5', '6'];
const restricoesOpcoes = ['Sem lactose', 'Sem glúten', 'Vegetariano', 'Vegano', 'Sem ovo', 'Sem amendoim', 'Sem peixe'];

type Form = Record<string, string | string[]>;

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={`rounded-full border px-4 py-2 text-sm transition active:scale-95 ${
        ativo ? 'border-primary-300 bg-primary-500 text-background-50' : 'border-background-200 bg-background-50 text-foreground-700 hover:bg-background-100'
      }`}
    >
      {children}
    </button>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-foreground-600">{titulo}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export default function Onboarding() {
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useAuth();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Form>({ modality: ['Musculação'], level: 'Iniciante', days: '3', minutes: '60', meals: '4' });
  const [preenchido, setPreenchido] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pronto, setPronto] = useState(false);
  // Quem já é coach/aluno de coach não precisa escolher ("nenhum" é o padrão de conta nova).
  // 21/12/2026: quem chegou por link de convite também escolhe (pode treinar sozinho); o código já vem preenchido.
  const [tipoOk, setTipoOk] = useState(() => { try { const g = papelGuardado(); return g === 'coach' || g === 'aluno'; } catch { return false; } });

  // Refazendo o questionário: começa com as respostas que já existem.
  useEffect(() => {
    if (preenchido || !profile) return;
    setPreenchido(true);
    const ob = (profile.onboarding ?? {}) as Form;
    const antigos = objetivosDe(ob as Record<string, unknown>).filter((g) => goals.some((x) => x.v === g));
    setForm((f) => ({
      ...f,
      ...(respostasDoTeste() ?? {}), // o que a pessoa respondeu antes de criar a conta
      ...(antigos.length ? { goals: antigos } : {}),
      ...(!ob.sex && /^f/i.test(String(profile.gender ?? '')) ? { sex: 'F' } : !ob.sex && /^m/i.test(String(profile.gender ?? '')) ? { sex: 'M' } : !ob.sex && sexoDoCadastro() ? { sex: sexoDoCadastro() } : {}),
      ...Object.fromEntries(Object.entries(ob).filter(([, v]) => v !== undefined && v !== '')),
      ...(!ob.name && (profile.full_name || user?.user_metadata?.full_name) ? { name: (profile.full_name || user?.user_metadata?.full_name) as string } : {}),
    }));
  }, [profile, preenchido, user]);

  const setVal = (key: string, v: string | string[]) => setForm((f) => ({ ...f, [key]: v }));
  const lista = (key: string) => (Array.isArray(form[key]) ? (form[key] as string[]) : form[key] ? [String(form[key])] : []);
  const toggleMulti = (key: string, v: string) => {
    const cur = lista(key);
    setVal(key, cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]);
  };

  const peso = Number(form.weight);
  const podeAvancar = [
    String(form.name ?? '').trim().length > 0 && peso > 25 && peso < 350 && !!form.sex,
    lista('goals').length > 0,
    !!form.level && !!form.days && !!form.place && lista('modality').length > 0,
  ][step];
  // Objetivos: pode marcar até 3 (ex.: emagrecer e ganhar músculo ao mesmo tempo).
  const marcarObjetivo = (v: string) => {
    const cur = lista('goals');
    if (cur.includes(v)) setVal('goals', cur.filter((x) => x !== v));
    else setVal('goals', [...cur, v].slice(-3));
  };

  // "goal" (texto) continua existindo para as telas antigas: é o objetivo principal dos marcados.
  const goalsMarcados = lista('goals');
  const respostasFinais: Form = { ...form, goals: goalsMarcados, goal: objetivoPrincipal(goalsMarcados) || String(form.goal ?? ''), ...blocoDeHoje() };

  const finish = async () => {
    setSaving(true);
    if (user) {
      const name = String(form.name ?? '').trim();
      const height = Number(form.height);
      try {
        await setUserDoc(user.id, 'profile', 'main', {
          ...(name ? { full_name: name } : {}),
          ...(height > 0 ? { height_cm: height } : {}),
          ...(form.sex ? { gender: form.sex === 'F' ? 'Feminino' : 'Masculino' } : {}),
          onboarding: respostasFinais,
          // Respostas novas = ficha nova, montada para elas (começa no dia A).
          ficha: { divisao: divisaoSugerida(diasPorSemana(respostasFinais), respostasFinais), proximoDia: 0 },
          onboarding_done: true,
        }, true);
        esquecerTeste();
        refreshProfile();
      } catch {
        // Sem conexão ou sem permissão: o aluno segue e pode completar o perfil depois.
      }
    }
    setSaving(false);
    setPronto(true);
  };

  // Resumo do que ficou pronto: o mesmo treino e a mesma dieta que as telas do app vão mostrar.
  const resumo = useMemo(() => {
    if (!pronto) return null;
    const respostas = respostasFinais as Record<string, unknown>;
    let treino: { titulo: string; min: number; n: number; nomes: string[] } | null = null;
    try {
      const ficha = fichaDoPerfil({ onboarding: respostas });
      const t = treinoDaFicha({ ...respostas, mobility: profile?.mobility ?? [] }, ficha.divisao, ficha.proximoDia);
      treino = {
        titulo: DIVISOES[ficha.divisao].dias[ficha.proximoDia].titulo,
        min: t.sessao.estimatedMinutes,
        n: t.sessao.exercises.length,
        nomes: t.sessao.exercises.slice(0, 3).map((e) => e.name),
      };
    } catch { treino = null; }
    const m = peso > 0 ? calcularMetas(peso, String(respostas.goal ?? ''), 0, perfilMetasDe({ onboarding: respostas })) : null;
    let refeicao: { nome: string; itens: string } | null = null;
    if (m) {
      try {
        const c = montarCardapio(respostas, { kcal: m.calories, proteina: m.protein, carbo: m.carbs, gordura: m.fat });
        if (c[0]) refeicao = { nome: c[0].nome, itens: c[0].itens.map((i) => i.nome).join(', ') };
      } catch { refeicao = null; }
    }
    return { treino, metas: m, agua: peso > 0 ? Math.round(peso * 0.035 * 10) / 10 : null, refeicao };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pronto, form, peso, profile]);

  if (pronto && resumo) {
    return (
      <div className="mx-auto flex min-h-screen max-w-xl flex-col px-4 py-8">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-500 text-background-50">
          <i className="ri-check-line text-3xl"></i>
        </div>
        <h1 className="mt-4 font-heading text-2xl font-bold text-foreground-950">Seu plano está pronto!</h1>
        <p className="mt-1 text-sm text-foreground-600">Treino e dieta montados para o seu objetivo. Você pode ajustar tudo depois.</p>

        <div className="mt-6 space-y-3">
          <div className="rounded-2xl border border-background-200 bg-background-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary-600"><i className="ri-play-circle-line"></i> Seu primeiro treino</p>
            {resumo.treino ? (
              <>
                <p className="mt-1 font-heading text-lg font-bold text-foreground-950">{resumo.treino.titulo}</p>
                <p className="text-sm text-foreground-600">{resumo.treino.n} exercícios · cerca de {resumo.treino.min} min</p>
                {resumo.treino.nomes.length > 0 && <p className="mt-1 text-xs text-foreground-500">{resumo.treino.nomes.join(' · ')}…</p>}
              </>
            ) : (
              <p className="mt-1 text-sm text-foreground-600">Pronto na tela Treino.</p>
            )}
          </div>

          <div className="rounded-2xl border border-background-200 bg-background-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary-600"><i className="ri-restaurant-line"></i> Sua dieta do dia</p>
            {resumo.metas ? (
              <>
                <p className="mt-1 font-heading text-lg font-bold text-foreground-950">{resumo.metas.calories.toLocaleString('pt-BR')} kcal</p>
                <p className="text-sm text-foreground-600">
                  Proteína {resumo.metas.protein} g · Carbo {resumo.metas.carbs} g · Gordura {resumo.metas.fat} g
                </p>
                {resumo.refeicao && <p className="mt-1 text-xs text-foreground-500">{resumo.refeicao.nome}: {resumo.refeicao.itens}</p>}
              </>
            ) : (
              <p className="mt-1 text-sm text-foreground-600">Pronta na tela Nutrição.</p>
            )}
          </div>

          {resumo.agua && (
            <div className="flex items-center gap-3 rounded-2xl border border-background-200 bg-background-50 p-4">
              <i className="ri-drop-line text-2xl text-accent-600"></i>
              <p className="text-sm text-foreground-700">Meta de água: <strong className="text-foreground-950">{resumo.agua.toLocaleString('pt-BR')} L</strong> por dia</p>
            </div>
          )}
        </div>

        <div className="mt-auto space-y-2 pt-8">
          <button onClick={() => navigate('/workout', { replace: true })} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary-500 px-6 py-3.5 text-sm font-semibold text-background-50 transition hover:bg-primary-600">
            <i className="ri-play-fill text-lg"></i>Começar o primeiro treino
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => navigate('/nutrition', { replace: true })} className="rounded-xl border border-background-200 bg-background-50 px-4 py-3 text-sm font-medium text-foreground-700">Ver dieta</button>
            <button onClick={() => navigate('/', { replace: true })} className="rounded-xl border border-background-200 bg-background-50 px-4 py-3 text-sm font-medium text-foreground-700">Ir para Hoje</button>
          </div>
        </div>
      </div>
    );
  }

  if (!tipoOk) return <EscolherPapel nome={profile?.nickname || nomeCompleto(profile, user, 'Aluno')} onAluno={() => setTipoOk(true)} />;

  const current = steps[step];
  const isLast = step === steps.length - 1;

  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col px-4">
      <div className="flex items-center gap-2 py-6">
        {steps.map((s, i) => (
          <div key={s.key} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-primary-500' : 'bg-background-200'}`} />
        ))}
      </div>

      <div className="flex flex-1 flex-col">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-100 text-primary-600">
            <i className={`${current.icon} text-2xl`}></i>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary-600">Passo {step + 1} de {steps.length} · leva 30 segundos</p>
            <h1 className="font-heading text-2xl font-bold text-foreground-950">{current.title}</h1>
          </div>
        </div>

        <div className="mt-6 flex-1 space-y-5">
          {step === 0 && (
            <div className="grid grid-cols-2 gap-3">
              {[
                { k: 'name', label: 'Nome', type: 'text', ph: 'Seu nome', full: true, mode: 'text' },
                { k: 'weight', label: 'Peso (kg)', type: 'number', ph: '75', mode: 'decimal' },
                { k: 'height', label: 'Altura (cm, opcional)', type: 'number', ph: '170', mode: 'numeric' },
                { k: 'age', label: 'Idade (opcional)', type: 'number', ph: '30', mode: 'numeric' },
              ].map((f) => (
                <label key={f.k} className={`flex flex-col gap-1 ${f.full ? 'col-span-2' : ''}`}>
                  <span className="text-sm font-medium text-foreground-600">{f.label}</span>
                  <input
                    type={f.type}
                    inputMode={f.mode as 'text' | 'decimal' | 'numeric'}
                    placeholder={f.ph}
                    value={(form[f.k] as string) ?? ''}
                    onChange={(e) => setVal(f.k, e.target.value)}
                    className="rounded-lg border border-background-200 bg-background-50 px-3 py-3 text-base outline-none focus:border-primary-300"
                  />
                </label>
              ))}
              <div className="col-span-2 grid grid-cols-2 gap-2" role="group" aria-label="Sexo">
                {sexos.map((x) => (
                  <button key={x.v} type="button" onClick={() => setVal('sex', x.v)} aria-pressed={form.sex === x.v}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-semibold transition active:scale-95 ${form.sex === x.v ? 'border-primary-300 bg-primary-500 text-background-50' : 'border-background-200 bg-background-50 text-foreground-700'}`}>
                    <i className={`${x.icon} text-lg`}></i>{x.l}
                  </button>
                ))}
              </div>
              <p className="col-span-2 text-xs text-foreground-400">Sexo, idade e peso mudam o treino, as calorias e a água do dia.</p>
            </div>
          )}

          {step === 1 && (
            <>
              <p className="-mt-2 text-sm text-foreground-500">Pode marcar mais de um (até 3).</p>
              <div className="grid grid-cols-2 gap-2">
                {goals.map((g) => {
                  const ativo = lista('goals').includes(g.v);
                  return (
                    <button
                      key={g.v}
                      type="button"
                      onClick={() => marcarObjetivo(g.v)}
                      aria-pressed={ativo}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-3.5 text-left text-sm font-medium transition active:scale-95 ${
                        ativo ? 'border-primary-300 bg-primary-500 text-background-50' : 'border-background-200 bg-background-50 text-foreground-700 hover:bg-background-100'
                      }`}
                    >
                      <i className={`${ativo ? 'ri-checkbox-circle-fill' : g.icon} text-lg`}></i>{g.v}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <Grupo titulo="Seu nível">
                {levels.map((l) => <Chip key={l} ativo={form.level === l} onClick={() => setVal('level', l)}>{l}</Chip>)}
              </Grupo>
              <Grupo titulo="Dias por semana">
                {days.map((d) => <Chip key={d} ativo={form.days === d} onClick={() => setVal('days', d)}>{d} dias</Chip>)}
              </Grupo>
              <div>
                <p className="mb-2 text-sm font-medium text-foreground-600">Onde você treina?</p>
                <div className="grid grid-cols-2 gap-2">
                  {locais.filter((l) => l.v in LOCAIS_TREINO).map((l) => (
                    <button key={l.v} type="button" onClick={() => setVal('place', l.v)} aria-pressed={form.place === l.v}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-3 text-left text-sm font-medium transition active:scale-95 ${form.place === l.v ? 'border-primary-300 bg-primary-500 text-background-50' : 'border-background-200 bg-background-50 text-foreground-700'}`}>
                      <i className={`${l.icon} text-lg`}></i>{l.v}
                    </button>
                  ))}
                </div>
              </div>
              <details className="rounded-xl border border-background-200 bg-background-50 px-3 py-2">
                <summary className="cursor-pointer py-1 text-sm font-semibold text-primary-600">Quero ajustar mais (opcional)</summary>
                <p className="mt-1 text-xs text-foreground-500">Dá para mudar tudo isso depois. Se pular, o app usa o padrão.</p>
                <div className="mt-3 space-y-5">
              <Grupo titulo="Tempo por treino">
                {minutes.map((m) => <Chip key={m} ativo={form.minutes === m} onClick={() => setVal('minutes', m)}>{m} min</Chip>)}
              </Grupo>
              <Grupo titulo="Quer caprichar em alguma parte? (opcional)">
                {Object.keys(FOCOS).map((f) => <Chip key={f} ativo={lista('focus').includes(f)} onClick={() => toggleMulti('focus', f)}>{f}</Chip>)}
              </Grupo>
              <Grupo titulo="O que você pratica (pode marcar vários)">
                {modalities.map((m) => <Chip key={m} ativo={lista('modality').includes(m)} onClick={() => toggleMulti('modality', m)}>{m}</Chip>)}
              </Grupo>
              <Grupo titulo="Seu dia a dia">
                {ROTINAS.map((r) => <Chip key={r} ativo={form.lifestyle === r} onClick={() => setVal('lifestyle', r)}>{r}</Chip>)}
              </Grupo>
              <Grupo titulo="Refeições por dia">
                {meals.map((m) => <Chip key={m} ativo={form.meals === m} onClick={() => setVal('meals', m)}>{m}</Chip>)}
              </Grupo>
              <Grupo titulo="Restrições na comida (se tiver)">
                {restricoesOpcoes.map((r) => <Chip key={r} ativo={lista('restrictions').includes(r)} onClick={() => toggleMulti('restrictions', r)}>{r}</Chip>)}
              </Grupo>
              <label className="flex flex-col gap-1">
                <span className="text-sm font-medium text-foreground-600">Alguma lesão ou dor? (opcional)</span>
                <input
                  type="text"
                  placeholder="Ex.: dor no joelho direito"
                  value={(form.injuries as string) ?? ''}
                  onChange={(e) => setVal('injuries', e.target.value)}
                  className="rounded-lg border border-background-200 bg-background-50 px-3 py-3 text-base outline-none focus:border-primary-300"
                />
              </label>
              <p className="text-xs text-foreground-400">Isso não é diagnóstico. O treino evita o que pode piorar a dor.</p>
                </div>
              </details>
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 py-6">
          <button
            type="button"
            onClick={() => (step === 0 ? navigate('/') : setStep((s) => s - 1))}
            className="rounded-xl border border-background-200 bg-background-50 px-5 py-3 text-sm font-medium text-foreground-700 transition hover:bg-background-100"
          >
            {step === 0 ? 'Agora não' : 'Voltar'}
          </button>
          <button
            type="button"
            onClick={() => (isLast ? void finish() : setStep((s) => s + 1))}
            disabled={saving || !podeAvancar}
            className="inline-flex items-center gap-2 rounded-xl bg-primary-500 px-6 py-3 text-sm font-semibold text-background-50 transition hover:bg-primary-600 disabled:opacity-50"
          >
            {isLast ? (saving ? 'Montando…' : 'Montar meu plano') : 'Continuar'}
            {!isLast && <i className="ri-arrow-right-line"></i>}
          </button>
        </div>
      </div>
    </div>
  );
}
