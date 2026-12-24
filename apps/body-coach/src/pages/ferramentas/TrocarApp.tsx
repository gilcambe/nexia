import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Card from '@/components/base/Card';
import { useAuth } from '@/components/feature/AuthContext';
import ImportarFicha from '@/components/feature/ImportarFicha';
import FichaEditor from '@/pages/coach/components/FichaEditor';
import { temFichaCoach, type FichaCoach } from '@/lib/coach/fichaCoach';
import { confirmar } from '@/lib/dialogo';
import { deleteUserDoc, getUserDoc, listUserDocs, setUserDoc } from '@/lib/userData';
import { marcarDiaTreino } from '@/lib/semanaTreinos';
import { fichaDoHistorico, lerHistorico, MAX_TREINOS, paraSalvar, type HistoricoLido } from '@/lib/migrar/historicoApps';
import { comIds } from '@/lib/migrar/lerFicha';

// "Vim de outro app" (24/12/2026): treino, histórico, dieta e avaliação num lugar só. A pessoa confere antes de salvar.
const APPS: { nome: string; como: string }[] = [
  { nome: 'MFIT', como: 'Abra cada treino e tire um print da tela com os exercícios. Se o seu personal mandou a ficha em PDF, use o PDF. Escolha todos os prints de uma vez.' },
  { nome: 'Hevy', como: 'No Hevy: Perfil › Configurações › Exportar e importar dados › Exportar treinos. Ele gera um arquivo .csv: traga em "Meu histórico".' },
  { nome: 'Strong', como: 'No Strong, exporte os dados (arquivo .csv) nas configurações e traga em "Meu histórico".' },
  { nome: 'Outro', como: 'Serve print de tela, foto da ficha de papel, PDF ou o texto copiado do WhatsApp.' },
];

export default function TrocarApp() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [app, setApp] = useState(0);
  const [ficha, setFicha] = useState<FichaCoach | null>(null);
  const [doCoach, setDoCoach] = useState(false);
  const [texto, setTexto] = useState('');
  const [lido, setLido] = useState<HistoricoLido | null>(null);
  const [unidade, setUnidade] = useState<'kg' | 'lb'>('kg');
  const [passo, setPasso] = useState('');
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [trazidos, setTrazidos] = useState<string[]>([]);
  const arq = useRef<HTMLInputElement>(null);

  const conferir = () => { if (user?.id) void listUserDocs<{ importado?: string }>(user.id, 'workouts', 'done_at', 'desc').then((l) => setTrazidos(l.filter((w) => w.importado).map((w) => w._docId))).catch(() => undefined); };
  useEffect(conferir, [user?.id]);
  useEffect(() => { if (user?.id) void getUserDoc<{ ficha_coach?: unknown }>(user.id, 'profile', 'main').then((p) => setDoCoach(temFichaCoach(p?.ficha_coach) && !!p.ficha_coach.coach && p.ficha_coach.coach !== 'Importada por você')).catch(() => undefined); }, [user?.id]);

  const abrir = async (f?: File) => {
    if (arq.current) arq.current.value = '';
    if (!f) return;
    setErro(''); setOk('');
    const t = await f.text().catch(() => '');
    const h = lerHistorico(t);
    if (!h) { setErro('Esse arquivo não tem uma lista de treinos. Use o .csv que o outro app exporta. Prints e PDF da ficha vão em "Meu treino", aqui em cima.'); return; }
    setTexto(t); setUnidade('kg'); setLido(h);
  };
  const mudarUnidade = (u: 'kg' | 'lb') => { setUnidade(u); setLido(lerHistorico(texto, u)); };
  const treinos = lido?.treinos.slice(0, MAX_TREINOS) ?? [];
  const salvarHistorico = async () => {
    if (!user?.id || !lido) return;
    setErro('');
    try {
      for (let i = 0; i < treinos.length; i += 10) {
        setPasso(`Guardando ${Math.min(i + 10, treinos.length)} de ${treinos.length}…`);
        await Promise.all(treinos.slice(i, i + 10).map((w) => { const d = paraSalvar(w, user.id, lido.app); return setUserDoc(user.id, 'workouts', d.id, d); }));
      }
      const semana = Date.now() - 8 * 86400000;
      for (const w of treinos) if (new Date(w.quando).getTime() > semana) marcarDiaTreino(user.id, new Date(w.quando));
      setOk(`${treinos.length} ${treinos.length === 1 ? 'treino guardado' : 'treinos guardados'}. As suas cargas já aparecem no próximo treino.`);
      const f = doCoach ? null : fichaDoHistorico(treinos);
      setLido(null); setTexto(''); conferir();
      if (f && await confirmar(`Quer continuar treinando com os mesmos treinos (${f.dias.map((d) => d.titulo).join(', ')})? Eu monto a ficha e você confere.`)) setFicha(comIds(f));
    } catch { setErro('Não consegui guardar tudo. Confira a internet e toque de novo: o que já entrou não repete.'); } finally { setPasso(''); }
  };
  const apagarTrazidos = async () => {
    if (!user?.id || !await confirmar(`Apagar os ${trazidos.length} treinos que você trouxe de outro app? Os feitos no Body Coach ficam.`)) return;
    setErro('');
    try { for (let i = 0; i < trazidos.length; i += 10) { setPasso('Apagando…'); await Promise.all(trazidos.slice(i, i + 10).map((id) => deleteUserDoc(user.id, 'workouts', id))); } setTrazidos([]); setOk('Treinos trazidos apagados.'); }
    catch { setErro('Não consegui apagar tudo agora. Tente de novo.'); conferir(); } finally { setPasso(''); }
  };
  const salvarFicha = async (f: FichaCoach) => {
    if (!user?.id) return;
    setPasso('Salvando a ficha…'); setErro('');
    try { await setUserDoc(user.id, 'profile', 'main', { ficha_coach: { ...f, coach: 'Importada por você', em: Date.now() }, ficha_coach_dia: 0 }, true); setFicha(null); setOk('Ficha salva. Ela já é o seu treino de hoje.'); window.scrollTo({ top: 0 }); }
    catch { setErro('Não consegui salvar agora. Tente de novo.'); } finally { setPasso(''); }
  };

  if (ficha) return (
    <div className="space-y-3">
      <p className="text-sm text-foreground-700">Confira a ficha, corrija o que precisar e salve.</p>
      {erro && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}
      <FichaEditor nomeAluno="você" respostas={(profile?.onboarding ?? {}) as Record<string, unknown>} inicial={ficha} salvando={!!passo} rotuloEnviar="Salvar minha ficha" podeRemover={false} onSalvar={(f) => void salvarFicha(f)} onRemover={() => setFicha(null)} />
      <button type="button" onClick={() => setFicha(null)} className="w-full rounded-xl border border-background-200 px-3 py-2 text-sm font-semibold text-foreground-600">Cancelar</button>
    </div>
  );

  const linha = 'flex w-full items-center gap-3 rounded-xl border border-background-200 px-3 py-3 text-left';
  return (
    <div className="space-y-3" data-testid="trocar-app">
      {ok && <div role="status" className="rounded-lg bg-accent-50 px-3 py-2 text-sm font-medium text-accent-800"><i className="ri-check-line mr-1"></i>{ok} <button type="button" onClick={() => navigate('/')} className="font-bold underline">Ver meu treino</button></div>}
      {erro && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{erro}</p>}
      <Card padding="p-4">
        <p className="text-sm font-semibold text-foreground-950">De qual app você vem?</p>
        <div className="mt-2 grid grid-cols-4 gap-1.5">{APPS.map((a, i) => <button key={a.nome} type="button" aria-pressed={app === i} onClick={() => setApp(i)} className={`rounded-xl border px-1 py-2 text-xs font-semibold ${app === i ? 'border-primary-400 bg-primary-500 text-white' : 'border-background-200 text-foreground-700'}`}>{a.nome}</button>)}</div>
        <p className="mt-2 text-sm text-foreground-700">{APPS[app].como}</p>
      </Card>
      <Card padding="p-4">
        <h2 className="mb-2 font-heading text-base font-semibold text-foreground-950">1. Meu treino</h2>
        {doCoach ? <p className="text-sm text-foreground-600">A sua ficha é do seu coach. Mande o print para ele, que ele monta no app.</p> : <ImportarFicha onFicha={setFicha} />}
      </Card>
      <Card padding="p-4">
        <h2 className="font-heading text-base font-semibold text-foreground-950">2. Meu histórico e minhas cargas</h2>
        <p className="mt-1 text-xs text-foreground-600">Arquivo .csv do Hevy, do Strong ou uma planilha com data, exercício, carga e repetições.</p>
        <input ref={arq} type="file" className="hidden" data-testid="historico-arquivo" onChange={(e) => void abrir(e.target.files?.[0])} />
        {lido ? (
          <div className="mt-3 space-y-2" data-testid="historico-lido">
            <p className="text-sm text-foreground-900">Achei <strong>{lido.treinos.length} {lido.treinos.length === 1 ? 'treino' : 'treinos'}</strong>, de {new Date(lido.treinos[lido.treinos.length - 1].quando).toLocaleDateString('pt-BR')} a {new Date(lido.treinos[0].quando).toLocaleDateString('pt-BR')}.{lido.treinos.length > MAX_TREINOS ? ` Vou guardar os ${MAX_TREINOS} mais novos.` : ''}</p>
            <ul className="text-xs text-foreground-700">{treinos.slice(0, 3).map((w) => { const m = [...w.series].sort((a, b) => b.kg - a.kg)[0]; return <li key={w.quando + w.titulo} className="truncate py-0.5">{new Date(w.quando).toLocaleDateString('pt-BR')} · {w.titulo} · {m.exercicio} {m.kg ? `${String(m.kg).replace('.', ',')} kg` : ''} × {m.reps}</li>; })}</ul>
            {lido.unidadeIncerta && <div className="flex items-center gap-2 text-sm text-foreground-800">No outro app a carga era em {(['kg', 'lb'] as const).map((u) => <button key={u} type="button" aria-pressed={unidade === u} onClick={() => mudarUnidade(u)} className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${unidade === u ? 'border-primary-400 bg-primary-500 text-white' : 'border-background-200'}`}>{u === 'kg' ? 'quilos' : 'libras'}</button>)}</div>}
            <button type="button" disabled={!!passo} onClick={() => void salvarHistorico()} className="w-full rounded-xl bg-primary-500 px-4 py-3 text-sm font-bold text-white disabled:opacity-60">{passo || 'Guardar no Body Coach'}</button>
            <button type="button" disabled={!!passo} onClick={() => setLido(null)} className="w-full py-1 text-sm font-semibold text-foreground-600">Cancelar</button>
          </div>
        ) : <button type="button" disabled={!!passo} onClick={() => arq.current?.click()} className="mt-2 w-full rounded-xl border border-dashed border-primary-300 px-4 py-3 text-sm font-semibold text-primary-600"><i className="ri-file-upload-line mr-1"></i>{passo || 'Escolher o arquivo .csv'}</button>}
        {trazidos.length > 0 && !lido && <button type="button" disabled={!!passo} onClick={() => void apagarTrazidos()} className="mt-2 w-full py-1 text-xs font-semibold text-red-600">Apagar os {trazidos.length} treinos que eu trouxe</button>}
      </Card>
      <Card padding="p-4">
        <h2 className="mb-2 font-heading text-base font-semibold text-foreground-950">3. Dieta, avaliação e fotos</h2>
        <div className="space-y-2">
          <Link to="/nutrition?aba=cardapio" className={linha}><i className="ri-restaurant-line text-xl text-primary-600"></i><span className="flex-1 text-sm font-semibold text-foreground-900">Minha dieta<span className="block text-xs font-normal text-foreground-600">PDF, foto ou texto</span></span><i className="ri-arrow-right-s-line text-lg text-foreground-500"></i></Link>
          <Link to="/evolution?aba=avaliacoes" className={linha}><i className="ri-body-scan-line text-xl text-primary-600"></i><span className="flex-1 text-sm font-semibold text-foreground-900">Avaliações e balança<span className="block text-xs font-normal text-foreground-600">Laudo em PDF, planilha ou foto</span></span><i className="ri-arrow-right-s-line text-lg text-foreground-500"></i></Link>
          <Link to="/evolution?aba=fotos" className={linha}><i className="ri-camera-line text-xl text-primary-600"></i><span className="flex-1 text-sm font-semibold text-foreground-900">Fotos antigas<span className="block text-xs font-normal text-foreground-600">Várias de uma vez</span></span><i className="ri-arrow-right-s-line text-lg text-foreground-500"></i></Link>
        </div>
      </Card>
    </div>
  );
}
