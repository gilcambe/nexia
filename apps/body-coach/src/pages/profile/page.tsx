import { useEffect, useState } from 'react';
import Paginas from '@/components/feature/Paginas';
import CoachEvolucao from '@/pages/evolution/CoachEvolucao';
import { MenuDoPerfil } from '@/components/feature/AppShell';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/components/feature/AuthContext';
import { deleteUser } from 'firebase/auth';
import { getUserDoc, setUserDoc, deleteAllUserData } from '@/lib/userData';
import { getFirebase } from '@/lib/firebaseClient';
import { POR_ID } from '@/lib/exerciseDb';
import Card, { CardHeader } from '@/components/base/Card';
import SobreVoce from './components/SobreVoce';
import CicloCard from './components/CicloCard';
import MenopausaCard from './components/MenopausaCard';
import ConviteCoach from './components/ConviteCoach';
import { contrasteGuardado, definirContraste, definirLetra, letraGuardada, TAMANHOS } from '@/lib/letra';
import { carregarTreinos } from '@/lib/ferramentas/useHistorico';
import { listUserDocs } from '@/lib/userData';
import { planilhaHistorico, type AvaliacaoBase, type TreinoBase } from '@/lib/graficosSolo';
import { CORES, corGuardada, definirCor, definirTema, temaGuardado, TEMAS } from '@/lib/tema';
import { confirmar } from '../../lib/dialogo';
import Abas, { useAba } from '@/components/base/Abas';
import VersaoApp from './components/VersaoApp';

const ABAS = [
  { id: 'voce', label: 'Você', icone: 'ri-user-3-line' },
  { id: 'saude', label: 'Saúde', icone: 'ri-heart-pulse-line' },
  { id: 'conta', label: 'App e conta', icone: 'ri-settings-3-line' },
] as const;

// Política única da Kernex (LGPD). Trocar para https://kernex.com.br/privacidade.html quando o domínio ligar.
const PRIVACIDADE_KERNEX = 'https://kernex.pages.dev/privacidade.html';

type Answers = Record<string, string | string[] | undefined>;
interface SavedProfile {
  full_name?: string | null;
  email?: string | null;
  height_cm?: number | null;
  onboarding?: Answers;
}

const MISSING = 'Não informado';
const text = (v: unknown, suffix = '') => (typeof v === 'string' && v.trim() ? `${v.trim()}${suffix}` : MISSING);

// Modo escuro: bom para treinar à noite e economizar bateria.
function ModoEscuro() {
  const [atual, setAtual] = useState(temaGuardado);
  return (
    <div className="flex items-center gap-2">
      <span className="w-14 shrink-0 text-xs font-semibold text-foreground-700">Cores</span>
      <div className="grid flex-1 grid-cols-3 gap-1.5" role="radiogroup" aria-label="Aparência" data-testid="modo-escuro">
        {TEMAS.map((t) => (
          <button key={t.id} type="button" role="radio" aria-checked={atual === t.id} onClick={() => { definirTema(t.id); setAtual(t.id); }}
            className={`min-h-[36px] rounded-xl border-2 px-1 py-0.5 text-[11px] font-semibold leading-tight ${atual === t.id ? 'border-primary-500 bg-primary-50 text-primary-800' : 'border-background-200 text-foreground-700'}`}>
            <i className={`${t.icone} mr-0.5`}></i>{t.nome}
          </button>
        ))}
      </div>
    </div>
  );
}

// Cor de destaque do app (14/12/2026): cada pessoa escolhe a sua, neste celular.
function CorDoApp() {
  const [atual, setAtual] = useState(corGuardada);
  return (
    <div className="flex items-center gap-2">
      <span className="w-14 shrink-0 text-xs font-semibold text-foreground-700">Destaque</span>
      <div className="flex flex-1 justify-between gap-1" role="radiogroup" aria-label="Cor do app" data-testid="cor-app">
        {CORES.map((c) => (
          <button key={c.id} type="button" role="radio" aria-checked={atual === c.id} aria-label={c.nome} title={c.nome} onClick={() => { definirCor(c.id); setAtual(c.id); }}
            className={`h-8 w-8 rounded-full border-2 ${atual === c.id ? 'border-foreground-900 ring-2 ring-offset-1 ring-foreground-400' : 'border-transparent'}`} style={{ backgroundColor: c.amostra }} />
        ))}
      </div>
    </div>
  );
}

// Letra maior para quem acha pequeno: vale para o app inteiro, neste celular.
function TamanhoDaLetra() {
  const [atual, setAtual] = useState(letraGuardada);
  return (
    <div className="flex items-center gap-2">
      <span className="w-14 shrink-0 text-xs font-semibold text-foreground-700">Letra</span>
      <div className="grid flex-1 grid-cols-3 gap-1.5" role="radiogroup" aria-label="Tamanho da letra" data-testid="tamanho-letra">
        {TAMANHOS.map((t) => (
          <button key={t.id} type="button" role="radio" aria-checked={atual === t.id} onClick={() => { definirLetra(t.id); setAtual(t.id); }}
            className={`min-h-[36px] rounded-xl border-2 px-1 py-0.5 font-semibold leading-tight ${atual === t.id ? 'border-primary-500 bg-primary-50 text-primary-800' : 'border-background-200 text-foreground-700'}`}
            style={{ fontSize: `${t.pct / 100}rem` }}>
            A <span className="whitespace-nowrap text-[11px] font-medium">{t.nome}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// Alto contraste: textos e bordas mais fortes (sol forte, vista cansada). Vale para o app inteiro.
function AltoContraste() {
  const [ligado, setLigado] = useState(contrasteGuardado);
  return (
    <div className="flex items-center gap-2">
      <span className="w-14 shrink-0 text-xs font-semibold text-foreground-700">Contraste</span>
      <button type="button" role="switch" aria-checked={ligado} data-testid="alto-contraste" onClick={() => { definirContraste(!ligado); setLigado(!ligado); }}
        className={`min-h-[36px] flex-1 rounded-xl border-2 px-2 text-xs font-semibold ${ligado ? 'border-primary-500 bg-primary-50 text-primary-800' : 'border-background-200 text-foreground-700'}`}>
        <i className={`${ligado ? 'ri-checkbox-circle-fill' : 'ri-checkbox-blank-circle-line'} mr-1`}></i>Alto contraste {ligado ? 'ligado' : 'desligado'}
      </button>
    </div>
  );
}

// Baixa todo o histórico (treinos, melhores séries e peso) numa planilha que abre no Excel.
function ExportarPlanilha({ uid }: { uid: string | undefined }) {
  const [estado, setEstado] = useState<'' | 'gerando' | 'pronto' | 'erro'>('');
  const baixar = async () => {
    if (!uid) return;
    setEstado('gerando');
    try {
      const [treinos, avaliacoes] = await Promise.all([
        carregarTreinos(uid),
        listUserDocs<AvaliacaoBase>(uid, 'progress_entries', 'taken_at', 'asc').catch(() => []),
      ]);
      const blob = new Blob([planilhaHistorico(treinos as TreinoBase[], avaliacoes)], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `body-coach-historico-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      setEstado('pronto');
    } catch { setEstado('erro'); }
  };
  return (
    <button type="button" onClick={() => void baixar()} disabled={estado === 'gerando'} data-testid="exportar-planilha"
      className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:underline disabled:opacity-60">
      <i className="ri-file-excel-2-line"></i>{estado === 'gerando' ? 'Gerando...' : estado === 'pronto' ? 'Planilha baixada' : estado === 'erro' ? 'Não deu, tente de novo' : 'Baixar meu histórico (planilha)'}
    </button>
  );
}

function InfoRow({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="min-w-0 py-1">
      <span className="flex items-center gap-1 text-[11px] text-foreground-500 alto:text-sm">
        <i className={`${icon} text-primary-500`}></i>
        {label}
      </span>
      <span className="line-clamp-2 text-[13px] font-medium leading-snug text-foreground-900 alto:text-base">{value}</span>
    </div>
  );
}

function TextBlock({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="flex flex-1 items-center gap-2 py-1">
      <p className="w-24 shrink-0 text-xs text-foreground-500 alto:w-32 alto:text-sm">{label}</p>
      <p className="min-w-0 flex-1 text-[13px] text-foreground-800 alto:text-base">{text(value)}</p>
    </div>
  );
}

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth();
  // Lê o perfil salvo de novo ao abrir a página: o questionário pode ter acabado de gravar as respostas.
  const [saved, setSaved] = useState<SavedProfile | null>(null);
  const [removendoId, setRemovendoId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    getUserDoc<SavedProfile>(user.id, 'profile', 'main').then(setSaved).catch(() => {});
  }, [user]);

  const navigate = useNavigate();
  const [aba, setAba] = useAba(ABAS.map((a) => a.id), 'voce');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deleteAccount = async () => {
    if (!user) return;
    if (!await confirmar('Isso apaga sua conta e todos os seus dados (perfil, refeições, check-ins, evolução e exames). Não dá para desfazer. Continuar?')) return;
    if (!await confirmar('Tem certeza? Esta é a última confirmação: a conta e todos os dados serão apagados agora.')) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const fb = await getFirebase();
      if (!fb?.auth.currentUser) throw new Error('offline');
      await deleteAllUserData(user.id);
      try {
        Object.keys(localStorage).filter((k) => k.includes(user.id)).forEach((k) => localStorage.removeItem(k));
      } catch {
        // Sem armazenamento local: nada a limpar.
      }
      await deleteUser(fb.auth.currentUser);
      navigate('/auth');
    } catch (e) {
      const code = (e as { code?: string }).code ?? '';
      setDeleteError(
        code.includes('requires-recent-login')
          ? 'Por segurança, saia e entre de novo e depois exclua a conta.'
          : 'Não foi possível excluir a conta agora. Tente de novo.',
      );
    } finally {
      setDeleting(false);
    }
  };

  const data: SavedProfile = { ...(profile ?? {}), ...(saved ?? {}) };
  const ob: Answers = data.onboarding ?? {};
  const name = data.full_name || (typeof ob.name === 'string' && ob.name.trim()) || user?.email || MISSING;
  const height = data.height_cm ? `${data.height_cm} cm` : text(ob.height, ' cm');
  const modality = Array.isArray(ob.modality) ? ob.modality : [];

  const rawEvitar = ob.evitar ?? (data as Record<string, unknown>).evitar;
  const listaEvitar: string[] = Array.isArray(rawEvitar)
    ? (rawEvitar as string[]).map((x) => String(x ?? '').trim()).filter(Boolean)
    : typeof rawEvitar === 'string' && rawEvitar.trim()
    ? rawEvitar.split(',').map((x) => x.trim()).filter(Boolean)
    : [];

  const removerEvitar = async (idRemover: string) => {
    if (!user) return;
    const novaLista = listaEvitar.filter((x) => x !== idRemover);
    const novoOb = { ...ob, evitar: novaLista };
    setRemovendoId(idRemover);
    try {
      await setUserDoc(user.id, 'profile', 'main', { onboarding: novoOb, evitar: novaLista }, true);
      setSaved((prev) => (prev ? { ...prev, onboarding: novoOb } : { onboarding: novoOb }));
      refreshProfile();
    } catch (err) {
      console.error('Erro ao remover exercício a evitar:', err);
    } finally {
      setRemovendoId(null);
    }
  };

  return (
    <div className="tela tela-fim">
      <h1 className="font-heading text-xl font-bold text-foreground-950">Perfil</h1>
      <VersaoApp />

      {/* Redesign A10: o Perfil substitui o menu lateral (Loja, Avisos, Guia, Ferramentas, Feedback, Sair…). */}
      <MenuDoPerfil />
      {/* Privacidade com o coach (avaliações e fotos) saiu da Evolução para cá (A10). */}
      <CoachEvolucao />

      <Card padding="p-3">
        <h2 className="font-heading text-sm font-semibold text-foreground-950"><i className="ri-camera-line mr-1 text-primary-500"></i>Privacidade das fotos</h2>
        <p className="mb-3 text-[11px] text-foreground-600">
          Se você for aluno(a), pode trancar suas fotos de evolução com um PIN de 4 dígitos ou esconder da galeria do seu coach.
        </p>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
             <span className="text-xs font-semibold text-foreground-700">Esconder fotos da galeria do coach</span>
             <button type="button" role="switch" className="rounded-lg bg-background-200 px-3 py-1.5 text-xs font-semibold">
               Desativado
             </button>
          </div>
          <div className="flex items-center justify-between">
             <span className="text-xs font-semibold text-foreground-700">Trancar fotos com PIN local</span>
             <button type="button" className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white">
               Definir PIN
             </button>
          </div>
        </div>
      </Card>

      {!data.onboarding && (
        <Card padding="p-4">
          <CardHeader title="Complete seu perfil" icon="ri-user-add-line" />
          <p className="text-sm text-foreground-600">Responda o questionário inicial para o coach montar seu plano.</p>
          <Link
            to="/onboarding"
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-primary-500 px-5 py-2.5 text-sm font-semibold text-background-50 transition hover:bg-primary-600"
          >
            Responder agora <i className="ri-arrow-right-line"></i>
          </Link>
        </Card>
      )}

      {/* Três abas curtas no lugar de uma página comprida. */}
      <Abas abas={ABAS} atual={aba} onMudar={setAba} rotulo="Partes do perfil" />

      <Paginas chave={aba}>
      {aba === 'voce' && (
        <>
          <SobreVoce />
          <Card padding="p-3" className="flex flex-col">
            <div className="mb-1.5 flex items-center justify-between">
              <h2 className="font-heading text-sm font-semibold text-foreground-950"><i className="ri-sword-line mr-1 text-primary-500"></i>Seus dados e treino</h2>
              <Link to="/onboarding" className="text-xs font-semibold text-primary-600">Refazer</Link>
            </div>
            {/* Dono 13/12 (telas sem rolagem): os dados em 2 colunas, rótulo em cima do valor. */}
            <div className="grid grid-cols-2 gap-x-3" data-testid="dados-treino">
              <InfoRow icon="ri-user-3-line" label="Nome" value={name} />
              <InfoRow icon="ri-calendar-line" label="Idade e corpo" value={[text(ob.age, ' anos'), height, text(ob.weight, ' kg')].filter((x) => x !== MISSING).join(' · ') || MISSING} />
              <InfoRow icon="ri-trophy-line" label="Objetivos" value={Array.isArray(ob.goals) && ob.goals.length ? (ob.goals as string[]).join(' + ') : text(ob.goal)} />
              <InfoRow icon="ri-map-pin-line" label="Onde treina" value={text(ob.place)} />
              <InfoRow icon="ri-bar-chart-line" label="Nível" value={text(ob.level)} />
              <InfoRow icon="ri-calendar-check-line" label="Treinos" value={[text(ob.days, 'x/semana'), text(ob.minutes, ' min')].filter((x) => x !== MISSING).join(' · ') || MISSING} />
              <InfoRow icon="ri-run-line" label="Modalidades" value={modality.length ? modality.join(', ') : MISSING} />
            </div>
            <div className="mt-1.5 pt-1.5 border-t border-background-200">
              <span className={`flex items-center gap-1 text-xs font-semibold text-foreground-700 ${listaEvitar.length ? 'mb-1.5' : ''}`}>
                <i className="ri-close-circle-line text-primary-500"></i>
                Exercícios a evitar{listaEvitar.length === 0 && <span className="font-normal text-foreground-500">: nenhum</span>}
              </span>
              {listaEvitar.length === 0 ? null : (
                <ul className="space-y-1" data-testid="lista-exercicios-evitar">
                  {listaEvitar.map((id) => {
                    const ex = POR_ID[id];
                    const nome = ex?.nome ?? id;
                    return (
                      <li key={id} className="flex items-center justify-between rounded-lg bg-background-100 px-2.5 py-1.5 text-xs text-foreground-800">
                        <span className="font-medium">{nome}</span>
                        <button
                          type="button"
                          onClick={() => void removerEvitar(id)}
                          disabled={removendoId === id}
                          className="rounded bg-background-200 px-2 py-0.5 text-[11px] font-semibold text-foreground-700 hover:bg-background-300 hover:text-foreground-900 disabled:opacity-50"
                          aria-label={`Remover ${nome}`}
                        >
                          Remover
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Card>
        </>
      )}

      {aba === 'saude' && (
        <>
          <CicloCard />
          <MenopausaCard />
          <Card padding="p-3" className="flex flex-col">
            <h2 className="font-heading text-sm font-semibold text-foreground-950"><i className="ri-heart-pulse-line mr-1 text-primary-500"></i>Saúde e segurança</h2>
            <p className="text-[11px] text-foreground-500">O app não diagnostica e não altera remédios.</p>
            <div className="flex flex-1 flex-col divide-y divide-background-200">
              <TextBlock label="Histórico médico" value={ob.history} />
              <TextBlock label="Lesões anteriores" value={ob.injuries} />
              <TextBlock label="Sintomas atuais" value={ob.symptoms} />
            </div>
          </Card>
        </>
      )}

      {aba === 'conta' && (<>
      {/* Dono 13/12: letra e cores juntas num cartão só (menos caixas, sem rolagem). */}
      <Card padding="p-3" className="space-y-2">
        <h2 className="font-heading text-sm font-semibold text-foreground-950"><i className="ri-contrast-2-line mr-1 text-primary-500"></i>Tela</h2>
        <TamanhoDaLetra />
        <AltoContraste />
        <ModoEscuro />
        <CorDoApp />
      </Card>
      <ConviteCoach />
      {/* privacy */}
      <Card padding="p-3">
        <h2 className="font-heading text-sm font-semibold text-foreground-950"><i className="ri-shield-user-line mr-1 text-primary-500"></i>Privacidade</h2>
        <p className="mb-1.5 text-[11px] text-foreground-600">
          Seus dados seguem a LGPD. Leia a política ou peça a exclusão definitiva.
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <Link
            to="/privacidade"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:underline"
          >
            <i className="ri-file-text-line"></i> Termos e privacidade
          </Link>
          <ExportarPlanilha uid={user?.id} />
          <a
            href={PRIVACIDADE_KERNEX}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary-600 hover:underline"
          >
            <i className="ri-shield-check-line"></i> Privacidade e termos (Kernex)
          </a>
          <button
            type="button"
            onClick={deleteAccount}
            disabled={deleting}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-700 inline-flex items-center gap-2 disabled:opacity-60"
          >
            <i className="ri-delete-bin-line"></i> {deleting ? 'Excluindo...' : 'Excluir minha conta'}
          </button>
        </div>
        {deleteError && <p className="mt-3 text-sm text-red-600">{deleteError}</p>}
      </Card>
      </>)}
      </Paginas>
    </div>
  );
}
