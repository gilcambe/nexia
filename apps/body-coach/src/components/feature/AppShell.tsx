import { useEffect, useState } from 'react';
import { useNavigate, useLocation, Link, NavLink, Outlet } from 'react-router-dom';
import { CoachProvider, useCoach } from './CoachContext';
import { NutritionProvider } from './NutritionContext';
import { ReadinessProvider } from './ReadinessContext';
import { useAuth } from './AuthContext';
import CoachPanel from './CoachPanel';
import InstallButton from './InstallButton';
import { setUserDoc } from '@/lib/userData';
import { codigoIndicacao } from '@/lib/ferramentas/cartao';
import { usePapel } from '@/lib/usePapel';
import { ehDonoGuardado, guardarEhDono, mudarVerComo, verComo } from '@/lib/verComo';
import { verAcesso } from '@/lib/acesso';

// G2 (12/11): o servidor diz se a conta é do dono (acesso_ver.master). Sem login: nunca é dono.
function useEhDono(logado: boolean): boolean {
  const [dono, setDono] = useState<boolean>(() => logado && ehDonoGuardado());
  useEffect(() => {
    if (!logado) { setDono(false); return; }
    const ler = () => setDono(ehDonoGuardado());
    window.addEventListener('bc-eh-dono', ler);
    verAcesso().then((a) => guardarEhDono(!!a.master)).catch(() => { /* sem internet: fica o que estava guardado */ });
    return () => window.removeEventListener('bc-eh-dono', ler);
  }, [logado]);
  return dono;
}
import { enviarPendentes } from '@/lib/pendentes';
import { marcaGuardada, type Marca } from '@/lib/coach/profissionais';
import PortaoAcesso from './PortaoAcesso';
import ResgateVendas from './ResgateVendas';
import MiniTv from './MiniTv';
import AbasDoGrupo from './AbasDoGrupo';
import { grupoDaTela, TELAS_DE_GRUPO } from '@/lib/gruposTelas';
import TourGuiado from './TourGuiado';
import DicaDoApp from './DicaDoApp';
import PopupParceiro from './PopupParceiro';
import { guardarUltimaTela, telaParaVoltar } from '@/lib/ultimaTela';
import { nomeCompleto } from '@/lib/nome';
import { useTemPersonal } from '@/lib/temPersonal';
import { sexoGuardado } from '@/esculpir';
import { avisar } from '@/lib/dialogo';
import { TESTADOR, entrarNaListaDeTeste, registrarDiaPlay } from '@/lib/testador';
import RegistroRapido from './RegistroRapido';
import { contarTela, mandarUso } from '@/lib/usoTelas';
import { diasTreinados } from '@/lib/semanaTreinos';

// Menu enxuto: só as telas principais. As outras (Respirar, Equipe, Exames, Anti-Doping...) ficam em Ferramentas.
const navItems = [
  { to: '/', label: 'Hoje', icon: 'ri-sun-line' },
  { to: '/nutrition', label: 'Nutrição', icon: 'ri-restaurant-line' },
  { to: '/evolution', label: 'Evolução', icon: 'ri-line-chart-line' },
  { to: '/ferramentas/loja', label: 'Loja', icon: 'ri-store-2-line' },
  { to: '/plan', label: 'Ficha de treino', icon: 'ri-calendar-line' },
  { to: '/chat', label: 'Conversa', icon: 'ri-chat-3-line' },
  { to: '/feed', label: 'Feed da equipe', icon: 'ri-group-line' },
  { to: '/ferramentas', label: 'Ferramentas', icon: 'ri-apps-2-line' },
  { to: '/avisos', label: 'Avisos no celular', icon: 'ri-notification-3-line' },
  { to: '/guia', label: 'Guia do app', icon: 'ri-book-open-line' },
  { to: '/profile', label: 'Perfil', icon: 'ri-user-3-line' },
];

// Menu do coach/personal (simplificado em 13/12/2026): 4 assuntos na barra de baixo (Alunos, Agenda,
// Mensagens, Negócio) e as telas de cada assunto viram abas no topo (gruposTelas.ts). Aqui ficam só os destinos.
const coachItems = [
  { to: '/coach/alunos', label: 'Alunos', icon: 'ri-team-line' },
  { to: '/coach/agenda', label: 'Agenda e modelos', icon: 'ri-calendar-schedule-line' },
  { to: '/chat', label: 'Mensagens', icon: 'ri-chat-3-line' },
  { to: '/coach/financeiro', label: 'Negócio', icon: 'ri-store-3-line' },
  { to: '/coach/demonstracoes', label: 'Meus exercícios e vídeos', icon: 'ri-video-add-line' },
  { to: '/coach/convites', label: 'Trazer alunos', icon: 'ri-user-add-line' },
  { to: '/avisos', label: 'Avisos no celular', icon: 'ri-notification-3-line' },
  { to: '/guia', label: 'Guia do app', icon: 'ri-book-open-line' },
  { to: '/profile', label: 'Perfil', icon: 'ri-user-3-line' },
];

// Botão de feedback sempre à mão (piloto com os primeiros alunos): leva a tela de onde veio.
function FeedbackLink({ onNavigate, compact = false }: { onNavigate?: () => void; compact?: boolean }) {
  const location = useLocation();
  if (location.pathname === '/feedback') return null;
  return compact ? (
    <Link
      to="/feedback"
      state={{ de: location.pathname }}
      className="flex h-9 w-9 items-center justify-center rounded-lg text-foreground-600 hover:bg-background-100"
      aria-label="Enviar feedback"
      title="Enviar feedback"
    >
      <i className="ri-feedback-line text-xl"></i>
    </Link>
  ) : (
    <Link
      to="/feedback"
      state={{ de: location.pathname }}
      onClick={onNavigate}
      className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground-600 transition hover:bg-background-100"
    >
      <i className="ri-feedback-line text-lg"></i>
      Enviar feedback
    </Link>
  );
}

// Marca no topo: a do coach (logo, nome e cor) quando ele configurou; senão a do NEXIA.
function useMarca() {
  const [m, setM] = useState<Marca | null>(() => marcaGuardada());
  useEffect(() => {
    const ouvir = (e: Event) => setM((e as CustomEvent<Marca | null>).detail ?? null);
    window.addEventListener('bc-marca', ouvir);
    return () => window.removeEventListener('bc-marca', ouvir);
  }, []);
  return m;
}

function BrandMark({ size = 'md' }: { size?: 'md' | 'sm' }) {
  const marca = useMarca();
  const caixa = size === 'md' ? 'h-9 w-9 rounded-xl' : 'h-8 w-8 rounded-lg';
  return (
    <div className="flex items-center gap-2.5" data-testid="marca-topo">
      {marca?.logo ? (
        <img src={marca.logo} alt="" className={`${caixa} object-contain`} />
      ) : (
        <img src={`${import.meta.env.BASE_URL}logo-${sexoGuardado()}.webp`} alt="" className={`${caixa} object-cover`} data-logo-alvo />
      )}
      <div className="min-w-0 leading-none">
        <p className="max-w-[11rem] truncate font-heading font-bold tracking-tight text-foreground-950">
          {marca?.nome || 'Body Coach'}
        </p>
        {size === 'md' && (
          <p className="mt-0.5 text-xs font-medium tracking-[0.08em] text-foreground-400">
            {marca?.nome ? 'com Body Coach' : 'Seu treino, do seu jeito'}
          </p>
        )}
      </div>
    </div>
  );
}

function CoachFab() {
  const { setOpen, unread } = useCoach();
  if (usePapel(false) === 'coach') return null;
  return (
    <button
      onClick={() => setOpen(true)}
      className="fixed bottom-6 right-6 z-40 hidden h-14 w-14 items-center justify-center rounded-full bg-primary-500 text-background-50 shadow-none transition hover:bg-primary-600 lg:flex"
      aria-label="Abrir coach"
    >
      <i className="ri-robot-2-line text-2xl"></i>
      {unread > 0 && (
        <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-500 px-1 text-xs font-semibold text-background-50">
          {unread}
        </span>
      )}
    </button>
  );
}

// Barra de abas do celular (como app nativo): as telas principais ficam a um toque.
// Barra de baixo do redesign (blueprint, 09/12/2026): 4 destinos + ação central, sem "Mais" e sem menu lateral.
// Aluno/solo: Hoje · Nutrição · [Treino] · Progresso · Coach. Coach: Alunos · Evolução · [Criar] · Mensagens · Negócio.
// O Perfil (e tudo o que ficava no "Mais") abre pelo avatar no canto de cima.
const CRIAR = [
  { to: '/coach/alunos', label: 'Ficha ou dieta para um aluno', desc: 'Escolha o aluno e monte', icon: 'ri-file-list-3-line' },
  { to: '/coach/demonstracoes', label: 'Exercício, vídeo ou foto', desc: 'Crie exercício novo e mande vídeo ou foto', icon: 'ri-video-add-line' },
  { to: '/coach/convites', label: 'Trazer ou convidar alunos', desc: 'De outro app, da agenda ou por link', icon: 'ri-user-add-line' },
  { to: '/ferramentas/aula', label: 'Aula ao vivo', desc: 'Vídeo para todos os alunos', icon: 'ri-live-line' },
];

// IA no topo (aluno/solo): sempre à mão, mesmo quando o rodapé mostra "Personal".
function BotaoIA() {
  const { setOpen } = useCoach();
  return (
    <button type="button" onClick={() => setOpen(true)} className="flex h-9 w-9 items-center justify-center rounded-lg text-foreground-700 hover:bg-background-100" aria-label="Abrir a IA do Body Coach" data-testid="topo-ia">
      <i className="ri-robot-2-line text-xl"></i>
    </button>
  );
}

function BottomTabs() {
  const { setOpen, unread } = useCoach();
  const navigate = useNavigate();
  const papel = usePapel(false);
  const [criando, setCriando] = useState(false);
  const { pathname } = useLocation();
  const { user } = useAuth();
  // Aluno com personal: a última aba é a conversa com ele; a IA vai para o botão do topo.
  const temPersonal = useTemPersonal(user?.id, papel !== 'coach');
  // A aba de baixo acende em qualquer tela do mesmo assunto (ex.: Check-in acende "Alunos").
  const grupo = grupoDaTela(pathname, papel === 'coach')?.id;
  const tabG = (id: string) => ({ isActive }: { isActive: boolean }) => tab({ isActive: isActive || grupo === id });
  const tab = ({ isActive }: { isActive: boolean }) =>
    `flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition active:scale-95 ${isActive ? 'text-white' : 'text-white/55'}`;
  const centro = 'flex flex-1 flex-col items-center gap-0.5 text-[11px] font-semibold text-white active:scale-95';
  const bola = 'flex h-14 w-14 -mt-7 items-center justify-center rounded-full bg-primary-500 text-white shadow-lg shadow-primary-500/40 ring-4 ring-[oklch(var(--page))]';
  // bc-barra: some durante a série (modo treino, 22/12/2026), ver index.css.
  const barra = 'bc-barra fixed inset-x-3 bottom-[calc(10px+env(safe-area-inset-bottom))] z-40 rounded-[26px] border border-white/10 bg-[oklch(0.21_0.014_265/0.92)] shadow-2xl shadow-black/40 backdrop-blur-xl lg:hidden';
  if (papel === 'coach') {
    return (
      <>
        {criando && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-label="Criar">
            <div className="absolute inset-0 bg-foreground-950/40" onClick={() => setCriando(false)} />
            <div className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-background-50 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]" data-testid="folha-criar">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-background-300"></div>
              <h2 className="mb-2 font-heading text-lg font-bold text-foreground-950">Criar</h2>
              <ul className="divide-y divide-background-200">
                {CRIAR.map((c) => (
                  <li key={c.to}>
                    <button type="button" onClick={() => { setCriando(false); navigate(c.to); }} className="flex w-full items-center gap-3 py-3 text-left">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-lg text-primary-700"><i className={c.icon}></i></span>
                      <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-foreground-950">{c.label}</span><span className="block text-xs text-foreground-500">{c.desc}</span></span>
                      <i className="ri-arrow-right-s-line text-xl text-foreground-400"></i>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
        <nav className={barra} aria-label="Navegação principal">
          <div className="mx-auto flex max-w-md items-end px-1">
            <NavLink to="/coach/alunos" className={tabG('alunos')}><i className="ri-team-line text-xl"></i>Alunos</NavLink>
            <NavLink to="/coach/agenda" className={tabG('agenda')}><i className="ri-calendar-schedule-line text-xl"></i>Agenda</NavLink>
            <button type="button" onClick={() => setCriando(true)} className={centro} aria-label="Criar" data-testid="botao-criar">
              <span className={bola}><i className="ri-add-line text-2xl"></i></span>Criar
            </button>
            <NavLink to="/chat" className={tabG('mensagens')}><i className="ri-chat-3-line text-xl"></i>Mensagens</NavLink>
            <NavLink to="/coach/financeiro" className={tabG('negocio')}><i className="ri-store-3-line text-xl"></i>Negócio</NavLink>
          </div>
        </nav>
      </>
    );
  }
  return (
    <nav className={barra} aria-label="Navegação principal">
      <div className="mx-auto flex max-w-md items-end px-1">
        <NavLink to="/" end className={tab}><i className="ri-sun-line text-xl"></i>Hoje</NavLink>
        <NavLink to="/nutrition" className={tab}><i className="ri-restaurant-line text-xl"></i>Nutrição</NavLink>
        <button onClick={() => navigate('/workout')} className={centro} aria-label="Ir para o treino">
          <span className={bola}><i className="ri-play-fill text-2xl"></i></span>Treino
        </button>
        <NavLink to="/evolution" className={tab}><i className="ri-line-chart-line text-xl"></i>Progresso</NavLink>
        {temPersonal
          ? <NavLink to="/chat" className={tab} data-testid="aba-personal"><i className="ri-user-star-line text-xl"></i>Personal</NavLink>
          : <button onClick={() => setOpen(true)} className="relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold text-white/55 active:scale-95" aria-label="Abrir a IA do Body Coach">
          <span className="relative"><i className="ri-robot-2-line text-xl"></i>{unread > 0 && <span className="absolute -right-2 -top-1 h-2.5 w-2.5 rounded-full bg-accent-500"></span>}</span>
          Coach IA
        </button>}
      </div>
    </nav>
  );
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { setOpen } = useCoach();
  const navigate = useNavigate();
  const { profile, user, signOut } = useAuth();

  const displayName = nomeCompleto(profile, user);
  // Coach vê só o menu de coach; aluno ganha "Minha equipe" (o papel fica guardado no aparelho).
  const papel = usePapel(!!user);
  const ehCoach = papel === 'coach';
  const itens = ehCoach
    ? coachItems
    : papel === 'aluno' ? [...navItems.slice(0, 5), { to: '/equipe', label: 'Minha equipe', icon: 'ri-user-heart-line' }, ...navItems.slice(5).filter((i) => i.to !== '/feed')]
    // Sem coach (treina sozinho): sem Conversa e Feed da equipe; quem tiver um personal entra pelo link de convite dele.
    : [...navItems.filter((i) => i.to !== '/chat' && i.to !== '/feed'), { to: '/acesso', label: 'Minha assinatura', icon: 'ri-vip-crown-line' }]
  const ehAdmin = useEhDono(!!user);
  // Na gaveta do celular (aberta pelo "Mais" de baixo) não repete o que já está na barra de baixo.
  const naGaveta = !!onNavigate;
  const naBarra = ehCoach ? ['/coach/alunos', '/coach/agenda', '/chat', '/coach/financeiro'] : ['/', '/nutrition', '/evolution'];
  const itensMenu = naGaveta ? itens.filter((i) => !naBarra.includes(i.to)) : itens;
  const comAdmin = ehAdmin ? [...itensMenu, { to: '/admin/painel', label: 'Painel do dono', icon: 'ri-dashboard-line' }, { to: '/admin/acessos', label: 'Acessos (admin)', icon: 'ri-shield-user-line' }] : itensMenu;


  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pt-6 pb-5">
        <BrandMark />
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {comAdmin.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-primary-100 text-primary-700'
                  : 'text-foreground-600 hover:bg-background-100'
              }`
            }
          >
            <i className={`${item.icon} text-lg`}></i>
            {item.label}
          </NavLink>
        ))}

        {!ehCoach && !naGaveta && <button
          onClick={() => {
            navigate('/workout');
            onNavigate?.();
          }}
          className="mt-3 flex w-full items-center gap-3 rounded-lg bg-primary-500 px-3 py-3 text-sm font-semibold text-background-50 transition hover:bg-primary-600"
        >
          <i className="ri-play-circle-line text-lg"></i>
          Iniciar treino
        </button>}

        <InstallButton />

{!ehCoach && !naGaveta && <button
          onClick={() => setOpen(true)}
          className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground-600 transition hover:bg-background-100"
        >
          <i className="ri-mic-line text-lg"></i>
          Falar com a IA
        </button>}

        <FeedbackLink onNavigate={onNavigate} />
      </nav>

      <div className="px-4 py-4">
        <div className="rounded-xl border border-background-200 bg-background-100/60 p-3">
          <div className="flex items-center gap-2">
            {profile?.photo_data ? <img src={profile.photo_data} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" /> : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-700">{displayName.charAt(0).toUpperCase()}</span>}
            <p className="truncate text-xs font-semibold text-foreground-700">{profile?.nickname || displayName}</p>
          </div>
          <p className="mt-0.5 text-xs text-foreground-400">{user?.email}</p>
          <div className="mt-2 flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full bg-accent-500`}></span>
            <span className={`text-xs text-accent-700`}>
              Conectado
            </span>
          </div>
          <button
            onClick={handleSignOut}
            className="mt-3 flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-background-200 bg-background-50 px-3 py-2 text-xs font-medium text-foreground-600 transition hover:bg-background-100"
          >
            <i className="ri-logout-box-r-line"></i>
            Sair
          </button>
        </div>
      </div>
    </div>
  );
}

// Perfil substitui o menu lateral (blueprint A10): tudo o que ficava no "Mais" vira uma lista aqui, sem repetir a barra de baixo.
export function MenuDoPerfil() {
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();
  const papel = usePapel(!!user);
  const ehCoach = papel === 'coach';
  const ehAdmin = useEhDono(!!user);
  const nome = profile?.nickname || nomeCompleto(profile, user, 'Você');
  const naBarra = ehCoach ? ['/coach/alunos', '/coach/agenda', '/chat', '/coach/financeiro', '/profile'] : ['/', '/nutrition', '/evolution', '/profile'];
  const base = ehCoach
    ? coachItems
    : papel === 'aluno' ? [...navItems.slice(0, 5), { to: '/equipe', label: 'Minha equipe', icon: 'ri-user-heart-line' }, ...navItems.slice(5).filter((i) => i.to !== '/feed')]
    : [...navItems.filter((i) => i.to !== '/chat' && i.to !== '/feed'), { to: '/acesso', label: 'Minha assinatura', icon: 'ri-vip-crown-line' }];
  const itens = [
    ...base.filter((i) => !naBarra.includes(i.to)),
    { to: '/feedback', label: 'Enviar feedback', icon: 'ri-feedback-line' },
    ...(ehAdmin ? [{ to: '/admin/painel', label: 'Painel do dono', icon: 'ri-dashboard-line' }, { to: '/admin/acessos', label: 'Acessos (admin)', icon: 'ri-shield-user-line' }] : []),
  ];
  // Dono 13/12: no máximo 2 linhas de atalhos; o resto fica agrupado em "Mais" (nada some, só agrupa).
  const [todos, setTodos] = useState(false);
  const agrupa = itens.length > 7 && !todos;
  const visiveis = agrupa ? itens.slice(0, 6) : itens;
  return (
    <div className="space-y-2">
    <div className="flex items-center gap-3 rounded-[20px] border border-background-200/70 bg-background-50 p-2" data-testid="cartao-conta">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-100 font-heading text-lg font-bold text-primary-700">{profile?.photo_data ? <img src={profile.photo_data} alt="" className="h-full w-full object-cover" /> : nome.charAt(0).toUpperCase()}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-heading text-base font-bold text-foreground-950">{nome}</span>
        <span className="block truncate text-xs text-foreground-500">{user?.email}</span>
        <span className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>{ehCoach ? 'Coach' : papel === 'aluno' ? 'Aluno' : 'Conectado'}</span>
      </span>
    </div>
    {/* Grade de atalhos (13/12/2026: telas sem barra de rolagem): ícone em cima, nome embaixo, 4 por linha. */}
    <div className="rounded-[20px] border border-background-200/70 bg-background-50 p-1.5" data-testid="menu-perfil">
      <ul className="grid grid-cols-4 gap-1">
        {visiveis.map((i) => (
          <li key={i.to}>
            <Link to={i.to} className="flex h-full flex-col items-center gap-1 rounded-xl px-1 py-2 text-center active:bg-background-100">
              {/* Dono 13/12: a Loja fica em destaque (cor de destaque e selo). */}
              <span className={`relative flex h-9 w-9 items-center justify-center rounded-xl text-lg ${i.to === '/ferramentas/loja' ? 'bg-primary-500 text-white' : 'bg-background-100 text-foreground-700'}`}><i className={i.icon}></i>{i.to === '/ferramentas/loja' && <span className="absolute -right-1.5 -top-1.5 rounded-full bg-red-500 px-1 text-[11px] font-bold leading-4 text-white">Ofertas</span>}</span>
              <span className="line-clamp-2 text-[11px] font-medium leading-tight text-foreground-900">{i.label}</span>
            </Link>
          </li>
        ))}
        {agrupa && (
          <li>
            <button type="button" onClick={() => setTodos(true)} data-testid="perfil-mais" className="flex h-full w-full flex-col items-center gap-1 rounded-xl px-1 py-2 text-center text-[11px] font-semibold text-foreground-700 active:bg-background-100">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-background-100 text-lg"><i className="ri-more-line"></i></span>Mais ({itens.length - 6})
            </button>
          </li>
        )}
        <li>
          <button type="button" onClick={() => { void signOut().then(() => navigate('/auth')); }} className="flex h-full w-full flex-col items-center gap-1 rounded-xl px-1 py-2 text-center text-[11px] font-semibold text-foreground-700 active:bg-background-100">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-background-100 text-lg"><i className="ri-logout-box-r-line"></i></span>Sair
          </button>
        </li>
      </ul>
    </div>
    </div>
  );
}

// Telas principais (sem botão de voltar) e o avatar que abre o Perfil em qualquer tela.
const RAIZES = ['/', '/nutrition', '/workout', '/evolution', ...TELAS_DE_GRUPO];
function AvatarPerfil() {
  const { profile, user } = useAuth();
  const nome = profile?.full_name || user?.email || '?';
  return (
    <Link to="/profile" aria-label="Abrir perfil" className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-primary-100 text-sm font-semibold text-primary-700">
      {profile?.photo_data ? <img src={profile.photo_data} alt="" className="h-full w-full object-cover" /> : nome.charAt(0).toUpperCase()}
    </Link>
  );
}

function Shell() {
  const navigate = useNavigate();
  const location = useLocation();
  // Veio de um link de convite do coach: depois do login/cadastro, vai para a conversa que conclui a entrada na equipe.
  // Entrou por um link de indicação: grava no perfil quem indicou (uma vez só, nunca a si mesmo).
  const { user, profile } = useAuth();
  const papelShell = usePapel(!!user);
  const criadaEm = profile?.created_at;
  useEffect(() => { if (user) entrarNaListaDeTeste(user.id, criadaEm); }, [user, criadaEm]);
  // Aberto pelo app da Play: conta o dia de teste em qualquer tela e para qualquer papel (coach, aluno, sozinho).
  useEffect(() => {
    if (!user) return;
    const contar = () => { if (document.visibilityState === 'visible') void registrarDiaPlay().then((r) => {
      if (r?.bonus) void avisar(`Obrigado por testar! Você abriu o app ${r.dias} dias e ganhou mais ${TESTADOR.diasPremium} dias de Premium.`);
    }); };
    contar();
    document.addEventListener('visibilitychange', contar); // o app costuma ficar aberto de um dia para o outro
    return () => document.removeEventListener('visibilitychange', contar);
  }, [user]);
  // Abertura e logo do topo na versão do sexo da pessoa (homem ou mulher esculpindo o corpo).
  useEffect(() => {
    const sx = String((profile?.onboarding as { sex?: string } | null | undefined)?.sex ?? profile?.gender ?? '');
    if (!sx) return;
    try { localStorage.setItem('bc_sexo', /^f/i.test(sx) ? 'f' : 'm'); } catch { /* sem armazenamento */ }
  }, [profile]);
  // O dono usa o app no dia a dia como quem treina sozinho (e troca a visão no Painel do dono).
  const ehDono = useEhDono(!!user);
  useEffect(() => { if (ehDono && !verComo()) mudarVerComo('nenhum'); }, [ehDono]);
  useEffect(() => {
    if (!user || !profile || profile.indicado_por) return;
    let ref: string | null = null;
    try { ref = localStorage.getItem('bc_indicado_por'); } catch { /* sem armazenamento */ }
    if (!ref) return;
    try { localStorage.removeItem('bc_indicado_por'); } catch { /* sem armazenamento */ }
    if (ref === codigoIndicacao(user.id)) return;
    void setUserDoc(user.id, 'profile', 'main', { indicado_por: ref, indicado_em: new Date().toISOString() }, true).catch(() => {});
  }, [user, profile]);
  // Abertura instantânea: reaberto na tela inicial pouco depois, volta para a última tela (uma vez por abertura).
  useEffect(() => {
    if (location.pathname !== '/') return;
    try { if (sessionStorage.getItem('bc_voltou')) return; sessionStorage.setItem('bc_voltou', '1'); } catch { return; }
    const ultima = telaParaVoltar();
    if (ultima) navigate(ultima, { replace: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { guardarUltimaTela(location.pathname + location.search); }, [location.pathname, location.search]);
  // O que as pessoas usam: conta no aparelho e manda uma vez por dia, só números (24/12/2026).
  useEffect(() => { contarTela(location.pathname); }, [location.pathname]);
  const respondeu = !!profile?.onboarding;
  useEffect(() => {
    if (!user || !profile) return;
    const t = setTimeout(() => { void mandarUso(user.id, { questionario: respondeu, treino: diasTreinados(user.id).length > 0 }).catch(() => undefined); }, 6000);
    return () => clearTimeout(t);
  }, [user, respondeu, !!profile]); // eslint-disable-line react-hooks/exhaustive-deps
  // Treinos salvos sem internet vão sozinhos quando a conexão volta.
  useEffect(() => {
    if (!user) return;
    const enviar = () => { void enviarPendentes(user.id); };
    enviar();
    window.addEventListener('online', enviar);
    return () => window.removeEventListener('online', enviar);
  }, [user]);
  useEffect(() => {
    try { if (localStorage.getItem('bc_convite') && !sessionStorage.getItem('bc_convite_depois') && location.pathname !== '/chat') navigate('/chat', { replace: true }); } catch { /* sem armazenamento */ }
  }, [location.pathname, navigate]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[oklch(var(--page))]">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 overflow-y-auto border-r border-background-200 bg-background-50 lg:block">
        <SidebarContent />
      </aside>

      {/* barra de cima do celular (redesign): sem logo repetido; voltar nas subtelas e avatar que abre o Perfil. Some na Hoje. */}
      {location.pathname !== '/' && (
        <header className="sticky top-0 z-30 flex items-center justify-between bg-[oklch(var(--page)/0.9)] px-3 py-1.5 backdrop-blur lg:hidden">
          <div className="flex items-center gap-2">
            {RAIZES.includes(location.pathname) && <img src={`${import.meta.env.BASE_URL}logo-${sexoGuardado()}.webp`} alt="Body Coach" className="h-9 w-9 rounded-xl object-cover" data-logo-alvo data-testid="logo-topo" />}
            {!RAIZES.includes(location.pathname) && (
              <button onClick={() => navigate(-1)} className="flex h-9 w-9 items-center justify-center rounded-lg text-foreground-600 hover:bg-background-100" aria-label="Voltar">
                <i className="ri-arrow-left-line text-xl"></i>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <InstallButton compact />
            {papelShell !== 'coach' && <BotaoIA />}
            <RegistroRapido />
            {location.pathname !== '/profile' && <AvatarPerfil />}
          </div>
        </header>
      )}

      {/* main */}
      <main className="min-w-0 break-words lg:min-h-screen lg:pl-60">
        {/* Coluna da altura da tela (menos o cabeçalho): cada página pode crescer até o menu de baixo, sem sobrar vazio. */}
        <div className="mx-auto flex min-h-[calc(100dvh-52px)] max-w-6xl flex-col px-3 [&>*]:w-full pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-2 sm:px-4 md:px-6 md:py-8 lg:min-h-screen lg:pb-8">
          <AbasDoGrupo coach={papelShell === 'coach'} />
          <ResgateVendas logado={!!user} />
          <PortaoAcesso><Outlet /></PortaoAcesso>
        </div>
      </main>

      <MiniTv />
      <CoachFab />
      <BottomTabs />
      <CoachPanel />
      <TourGuiado />
      <DicaDoApp />
      <PopupParceiro />
    </div>
  );
}

export default function AppShell() {
  return (
    <ReadinessProvider>
      <CoachProvider>
        <NutritionProvider>
          <Shell />
        </NutritionProvider>
      </CoachProvider>
    </ReadinessProvider>
  );
}